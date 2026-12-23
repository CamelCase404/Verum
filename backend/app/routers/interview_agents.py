from __future__ import annotations

import json
import re

from app.gigachat_client import ask_chat
from app.prompts import (
    STAGE_DESCRIPTIONS,
    SYSTEM_EVALUATOR_BASE,
    SYSTEM_EVALUATOR_RUBRICS,
    SYSTEM_GENERATOR,
)
from app.routers.interview_constants import STAGE_NAMES
from app.routers.interview_topics import (
    code_repeats,
    modern_block,
    obsolete_hits,
    question_repeats,
    sanitize_question,
    topic_repeats,
)
from app.topic_catalog import match_topic, topics_for
from fastapi import HTTPException


def _get_history(it) -> list[dict]:
    history = []
    for t in it.turns:
        if t.role == "user":
            score_info = f" [Оценка ответа системой: {t.score if t.score is not None else 0}/100 баллов]"
            history.append({"role": "user", "content": t.content + score_info})
        else:
            history.append({"role": "assistant", "content": t.content})
    return history


_LIB_ALIASES = {
    "pytorch": ("torch", "pytorch"),
    "tensorflow": ("tensorflow", "keras"),
    "aspnet": (
        "aspnetcore",
        "aspnet",
        "webapplication",
        "mapget",
        "mappost",
        "mapput",
        "mapdelete",
        "resultsok",
        "resultsnotfound",
        "builder",
        "apprun",
        "minimalapi",
        "microsoftaspnetcore",
        "iservicecollection",
    ),
    "compose": ("compose", "androidx"),
    "rn": ("reactnative", "react"),
    "spring": ("springframework", "spring"),
    "postgres": ("postgres", "psql", "select", "join"),
    "clickhouse": ("clickhouse", "mergetree", "summap"),
    "numpy": ("numpy", "ndarray", "axis"),
    "powerbi": ("dax", "calculate", "summarizecolumns"),
    "tableau": ("tableau", "lod", "fixed"),
    "laravel": ("laravel", "illuminate", "eloquent", "routeget", "artisan"),
    "symfony": ("symfony", "httpfoundation", "httpkernel", "containerbuilder"),
    "unreal": ("unreal", "coreuobject"),
    "godot": ("godot", "gdscript", "ready", "process"),
    "unity": ("unityengine", "unity"),
    "tidyverse": ("tidyverse", "dplyr", "ggplot2"),
    "nestjs": ("nestjs",),
    "gin": ("gingonic", "gin"),
    "fiber": ("gofiber", "fiber"),
    "next": ("next",),
}

_JSON_KEYS = (
    "question",
    "code",
    "reference_answer",
    "topic",
    "chosen_domain",
    "total_score",
    "feedback",
    "rubric",
)


def _escape_ctrl_in_strings(text: str) -> str:
    # Экранирует реальные переносы строк внутри JSON-строк
    out, in_str, esc = [], False, False
    for ch in text:
        if in_str:
            if esc:
                out.append(ch)
                esc = False
                continue
            if ch == "\\":
                out.append(ch)
                esc = True
                continue
            if ch == '"':
                out.append(ch)
                in_str = False
                continue
            if ch == "\n":
                out.append("\\n")
                continue
            if ch == "\r":
                out.append("\\r")
                continue
            if ch == "\t":
                out.append("\\t")
                continue
            out.append(ch)
        else:
            if ch == '"':
                in_str = True
            out.append(ch)
    return "".join(out)


def _extract_json_fields(text: str) -> dict:
    # Достаёт поля вручную, если JSON сломан полностью
    pos = []
    for k in _JSON_KEYS:
        for m in re.finditer(r'"' + k + r'"\s*:\s*"', text):
            pos.append((m.start(), m.end(), k))
    pos.sort()
    out = {}
    for i, (s, e, k) in enumerate(pos):
        end = pos[i + 1][0] if i + 1 < len(pos) else len(text)
        chunk = text[e:end].rstrip()
        chunk = re.sub(r'"\s*[,}]?\s*$', "", chunk)
        chunk = chunk.replace("\\n", "\n").replace("\\t", "\t")
        chunk = chunk.replace('\\"', '"').replace("\\\\", "\\")
        out[k] = chunk.strip()
    if "total_score" in out:
        m = re.search(r"\d+", str(out["total_score"]))
        out["total_score"] = int(m.group()) if m else 0
    return out


def _strip_json_comments(text: str) -> str:
    """Убирает // и /* */ комментарии вне строковых литералов."""
    out, i, n = [], 0, len(text)
    in_str, esc = False, False
    while i < n:
        ch = text[i]
        if in_str:
            out.append(ch)
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                in_str = False
            i += 1
            continue
        if ch == '"':
            in_str = True
            out.append(ch)
            i += 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "/":
            while i < n and text[i] != "\n":
                i += 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "*":
            i += 2
            while i + 1 < n and not (text[i] == "*" and text[i + 1] == "/"):
                i += 1
            i = min(n, i + 2)
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def _decode_first_json_object(text: str) -> dict | None:
    """Ищет первый валидный JSON-объект начиная с каждой '{' (raw_decode)."""
    decoder = json.JSONDecoder()
    for i, ch in enumerate(text or ""):
        if ch != "{":
            continue
        try:
            obj, _ = decoder.raw_decode(text[i:])
            if isinstance(obj, dict) and obj:
                return obj
        except Exception:
            continue
    return None


_SECTION_RE = re.compile(
    r"===\s*(question|code|reference_answer|reference|topic|эталон)\s*===",
    re.IGNORECASE,
)


def _parse_sections(content: str) -> dict:
    """Разбирает ответ генератора в формате секций ===CODE=== / ===QUESTION=== / ...

    Не зависит от экранирования: код может содержать кавычки и переносы строк.
    Если модель вернула JSON вместо секций — вернёт {} (вызывающий попробует _parse_json).
    """
    text = (content or "").replace("\ufeff", "").strip()
    fence = re.match(r"^```[a-zA-Z]*\s*\n([\s\S]*?)```\s*$", text)
    if fence:
        text = fence.group(1).strip()
    marks = list(_SECTION_RE.finditer(text))
    if not marks:
        return {}
    out: dict = {}
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        key = m.group(1).lower()
        if key in ("reference", "эталон"):
            key = "reference_answer"
        if key in out:
            continue
        out[key] = text[m.end() : end].strip()
    out.setdefault("code", "")
    if not (out.get("question") or out.get("topic") or out.get("reference_answer")):
        return {}
    return out


def _parse_json(content: str) -> dict:
    """Парсит JSON от GigaChat, чинит обрезку, комментарии, trailing comma."""
    if not content:
        return {}
    text = content.replace("\ufeff", "").replace("\u200b", "").strip()
    fence = re.search(r"```(?:json|JSON)?\s*([\s\S]*?)```", text)
    if fence:
        text = fence.group(1).strip()
    text = re.sub(r"^```[a-zA-Z]*\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    text = re.sub(r",\s*([}\]])", r"\1", text)

    text = _strip_json_comments(text)
    stripped = text.strip()
    if stripped.startswith("["):
        try:
            arr = json.loads(re.sub(r",\s*([}\]])", r"\1", stripped))
            if isinstance(arr, list):
                return {"rubric": arr}
        except Exception:
            try:
                arr = json.loads(_escape_ctrl_in_strings(stripped))
                if isinstance(arr, list):
                    return {"rubric": arr}
            except Exception:
                pass
    s = text.find("{")
    if s == -1:
        return {}
    e = text.rfind("}")

    if e != -1 and e > s:
        text = text[s : e + 1]
    else:
        text = text[s:]
        text = re.sub(r",\s*$", "", text.rstrip())
        ob = text.count("[") - text.count("]")
        oc = text.count("{") - text.count("}")
        text = text + "]" * max(0, ob) + "}" * max(0, oc)

    text = re.sub(r",\s*([}\]])", r"\1", text)

    try:
        obj = json.loads(text)
        if isinstance(obj, dict):
            return obj
    except Exception:
        pass

    # Попытка 1.5: реальные переносы строк внутри JSON-строк (код от модели)
    try:
        obj = json.loads(_escape_ctrl_in_strings(text))
        if isinstance(obj, dict):
            return obj
    except Exception:
        pass

    # Попытка 2: raw_decode с каждой позиции '{'
    try:
        obj = _decode_first_json_object(_escape_ctrl_in_strings(text))
        if obj:
            return obj
    except Exception:
        pass

    lb = text.rfind("}")
    if lb != -1:
        try:
            return json.loads(re.sub(r",\s*([}\]])", r"\1", text[: lb + 1]))
        except Exception:
            pass

    # Попытка 3: достраиваем обрезанный JSON
    try:
        ob = text.count("[") - text.count("]")
        oc = text.count("{") - text.count("}")
        fixed = text + "]" * max(0, ob) + "}" * max(0, oc)
        fixed = re.sub(r",\s*([}\]])", r"\1", fixed)
        return json.loads(fixed)
    except Exception:
        pass

    # Попытка 4: обрезаем на последнем полном объекте и достраиваем
    try:
        # Ищем последнюю закрывающую скобку строки (не обрезанную)
        last_complete = text.rfind('"')
        if last_complete > 100:
            trimmed = text[: last_complete + 1]
            # Закрываем все открытые скобки
            ob = trimmed.count("[") - trimmed.count("]")
            oc = trimmed.count("{") - trimmed.count("}")
            fixed = trimmed + "]" * max(0, ob) + "}" * max(0, oc)
            fixed = re.sub(r",\s*([}\]])", r"\1", fixed)
            result = json.loads(fixed)
            print(f"ℹ️ JSON восстановлен: обрезан на {last_complete}")
            return result
    except Exception:
        pass

    # Попытка 4.5: python-литерал (словарь/список в одинарных кавычках)
    try:
        import ast as _ast

        obj = _ast.literal_eval(text)
        if isinstance(obj, dict) and obj:
            return obj
    except Exception:
        pass

    # Попытка 5: ручное извлечение ВСЕХ полей (question + code + reference_answer)
    try:
        fields = _extract_json_fields(text)
        if fields.get("question") or fields.get("code"):
            print(
                f"ℹ️ JSON: поля извлечены вручную (code_len={len(str(fields.get('code') or ''))})"
            )
            return fields
    except Exception:
        pass

    # Попытка 6: только question — крайний случай, code будет восстановлен вызывающим
    try:
        m = re.search(r'"question"\s*:\s*"((?:[^"\\]|\\.)*)"', text)
        if m:
            return {"question": m.group(1).replace('\\"', '"').replace("\\n", "\n")}
    except Exception:
        pass

    print(f"❌ JSON не распарсен. preview={text[:300]!r}")
    return {}


async def _repair_json_with_ai(raw: str, schema_hint: str, label: str) -> str:
    """Просит модель переформатировать сырой ответ в строгий JSON или секции."""
    if not raw or not raw.strip():
        return ""
    if "===" in schema_hint:
        fmt = (
            "четырьмя секциями с маркерами ===CODE===, ===QUESTION===, ===REFERENCE===, "
            "===TOPIC=== (маркеры ровно в таком виде, содержимое — между маркерами), "
            "без markdown и текста снаружи"
        )
    else:
        fmt = "ОДИН строго валидный JSON-объект без markdown, без комментариев и без текста снаружи"
    prompt = (
        f"Ниже сырой ответ модели для задачи «{label}». "
        f"Преобразуй его в {fmt}. Сохрани все смысловые данные.\n\n"
        f"Требуемая схема / ключи: {schema_hint}\n\n"
        f"Сырой ответ:\n{raw[:14000]}"
    )
    try:
        repaired = await ask_chat(
            "Ты — валидатор JSON. Отвечай только одним валидным JSON-объектом.",
            [],
            prompt,
            temperature=0.0,
        )
        return (repaired or "").strip()
    except Exception as e:
        print(f"⚠️ JSON-repair LLM не удался ({label}): {e}")
        return ""


async def _json_from_llm(
    system_prompt: str,
    history: list[dict],
    user_prompt: str,
    schema_hint: str,
    label: str,
    temperature: float = 0.3,
    required_keys: tuple[str, ...] = (),
    prefer_sections: bool = False,
) -> tuple[dict | None, str]:
    """Один запрос к LLM + парсинг (секции/JSON) + при необходимости repair через LLM."""
    try:
        raw = (
            await ask_chat(system_prompt, history, user_prompt, temperature=temperature)
            or ""
        ).strip()
    except Exception as e:
        print(f"⚠️ LLM-запрос не удался ({label}): {e}")
        return None, f"LLM недоступна: {e}"

    def _ok(d) -> bool:
        return bool(d) and all(
            k in d and d.get(k) not in (None, "") for k in required_keys
        )

    def _parse(raw_text: str) -> dict:
        best: dict = {}
        if prefer_sections:
            best = _parse_sections(raw_text)
        if not best or not _ok(best):
            j = _parse_json(raw_text)
            if j and (not best or _ok(j)):
                best = j
        return best

    parsed = _parse(raw)
    if parsed and _ok(parsed):
        return parsed, ""
    repaired_raw = await _repair_json_with_ai(raw, schema_hint, label)
    if repaired_raw:
        repaired = _parse(repaired_raw)
        if repaired and _ok(repaired):
            print(f"ℹ️ JSON восстановлен через LLM-repair ({label})")
            return repaired, ""
    if parsed:
        return parsed, ""
    return None, "JSON не распознан"


async def _ask_json(
    system_prompt: str,
    history: list[dict],
    user_prompt: str,
    schema_hint: str,
    label: str,
    *,
    temperature: float = 0.3,
    attempts: int = 3,
    required_keys: tuple[str, ...] = (),
    validate=None,
) -> dict:
    """Гарантированно возвращает валидный JSON-объект или поднимает 503."""
    last_error = "неизвестная ошибка"
    for attempt in range(attempts):
        suffix = (
            f"\n\nПредыдущий ответ отклонён: {last_error}. "
            "Верни ТОЛЬКО один валидный JSON-объект по схеме, без markdown и текста снаружи."
            if attempt > 0
            else ""
        )
        data, err = await _json_from_llm(
            system_prompt,
            history,
            user_prompt + suffix,
            schema_hint,
            label,
            temperature=temperature,
            required_keys=required_keys,
        )
        if data is None:
            last_error = err
            print(f"⚠️ {label}: попытка {attempt + 1}/{attempts} — {err}")
            continue
        missing = [
            k for k in required_keys if k not in data or data.get(k) in (None, "")
        ]
        if missing:
            last_error = f"нет обязательных полей: {', '.join(missing)}"
            print(f"⚠️ {label}: попытка {attempt + 1}/{attempts} — {last_error}")
            continue
        validation_error = None
        if validate:
            try:
                validation_error = validate(data)
            except Exception as e:
                validation_error = f"ошибка валидации ответа: {e}"
        if validation_error:
            last_error = validation_error
            print(f"⚠️ {label}: попытка {attempt + 1}/{attempts} — {last_error}")
            continue
        return data
    raise HTTPException(
        503,
        f"ИИ не вернул корректный ответ ({label}). Попробуйте ещё раз.",
    )


def _code_uses_lib(code: str, lib: str) -> bool:
    flat = re.sub(r"[^a-z0-9]", "", (code or "").lower())
    key = re.sub(r"[^a-z0-9]", "", (lib or "").lower())
    if not key:
        return True
    for alias in _LIB_ALIASES.get(key, ()):
        if re.sub(r"[^a-z0-9]", "", alias) in flat:
            return True
    parts = [p for p in re.split(r"[^a-z0-9]+", (lib or "").lower()) if p]
    if "".join(parts) in flat:
        return True
    return any(len(p) >= 4 and p in flat for p in parts)


def _clean_code(code: str) -> str:
    if not code:
        return ""
    code = re.sub(r"^```[a-zA-Z]*\n", "", code.strip())
    code = re.sub(r"\n```$", "", code)
    return code.strip()


_HINT_WORDS = (
    "bug",
    "error",
    "fixme",
    "todo",
    "hack",
    "xxx",
    "баг",
    "ошибк",
    "проблем",
    "неверн",
    "возможн",
    "гипотетическ",
    "некорректн",
    "неправильн",
    "подсказ",
    "заглушк",
    "внимание",
)


def _strip_hint_comments(code: str) -> str:
    """Срезает ТОЛЬКО хвост комментария-подсказки, сохраняя код и логи.
    Маркеры — реальные начала комментариев; пустых совпадений нет."""
    marker = re.compile(r"(?<!:)//|/\*|(?<![\w:])#|--")
    out = []
    for line in (code or "").splitlines():
        m = marker.search(line)
        if m:
            head, tail = line[: m.start()], line[m.start() :]
            if any(w in tail.lower() for w in _HINT_WORDS):
                head = head.rstrip()
                if not head.strip():
                    continue
                line = head
        out.append(line)
    return "\n".join(out)


def _is_too_complex_for_junior(question: str) -> bool:
    """Только продвинутые концепции. Тип задания (найти дефект,
    диагностировать инцидент) сложностью НЕ считается."""
    q = (question or "").lower()
    advanced = (
        "гонк",
        "race condition",
        "deadlock",
        "транзакц",
        "transaction",
        "консистентн",
        "распределён",
        "distributed",
        "circuit breaker",
        "обратное давление",
        "backpressure",
        "инвариант",
        "шард",
        "sharding",
        "outbox",
        "идемпотентн",
        "под нагрузк",
        "p99",
        "rps",
    )
    return any(w in q for w in advanced)


def _has_ai_advice(question) -> bool:
    """Проверяет, есть ли в вопросе совет ИИ-ассистента (обязательно для stage 2)."""
    s = (
        _to_str(question) if not isinstance(question, str) else (question or "")
    ).lower()
    if any(
        w in s for w in ("ассистент", "копилот", "copilot", "chatgpt", "ии-ассистент")
    ):
        return True
    return bool(re.search(r"\bии\b", s))


def _is_review_task(question) -> bool:
    """Проверяет, что stage 1 — именно поиск дефекта, а не реализация."""
    s = (
        _to_str(question) if not isinstance(question, str) else (question or "")
    ).lower()
    return any(
        w in s
        for w in (
            "найд",
            "дефект",
            "ошибк",
            "баг",
            "причин",
            "не так",
            "ревью",
            "аудит",
            "нарушен",
            "укажите",
            "исправ",
            "не работает",
            "падает",
            "авария",
            "сбой",
            "find the",
            "what is wrong",
            "fix the",
        )
    )


def _fallback_code(lang: str, lib: str, stage: int) -> str:
    """Детерминированный сниппет/логи, когда модель не вернула code.
    Содержит реальные API библиотеки и ровно один скрытый дефект."""
    l = (lang or "").lower()
    lb = (lib or "").lower()

    if stage == 2:
        return (
            "ERROR 2024-01-15 14:32:01 [pool] Connection pool exhausted (size=100, in_use=100)\n"
            "ERROR 2024-01-15 14:32:02 [db] Timeout waiting for connection after 30s\n"
            "WARN  2024-01-15 14:32:03 [api] Request queue depth: 1542\n"
            "ERROR 2024-01-15 14:32:05 [db] Too many connections (max: 100)\n"
            "WARN  2024-01-15 14:32:07 [gc] Gen2 collections: 48 in 60s\n"
            "ERROR 2024-01-15 14:32:09 [api] 503 returned for 41% of requests\n"
            "INFO  2024-01-15 14:32:11 [deploy] Release 2024.01.15-rc2 rolled out 6 minutes ago\n"
            "ERROR 2024-01-15 14:32:14 [pool] Leaked connection detected: held 214s without dispose"
        )

    if "csharp" in l or "aspnet" in lb or l in ("cs", "c#"):
        return (
            "var builder = WebApplication.CreateBuilder(args);\n"
            'var messages = new List<string> { "hello", "world" };\n'
            "builder.Services.AddSingleton(messages);\n"
            "builder.Services.AddHostedService<ChatNotifier>();\n"
            "var app = builder.Build();\n"
            "\n"
            'app.MapGet("/messages", () => Results.Ok(messages));\n'
            "\n"
            'app.MapPost("/messages/{text}", (string text) =>\n'
            "{\n"
            "    messages.Add(text);\n"
            "    return Results.Ok(messages.Count);\n"
            "});\n"
            "\n"
            "app.Run();\n"
            "\n"
            "class ChatNotifier : IHostedService\n"
            "{\n"
            "    private readonly List<string> _messages;\n"
            "    public ChatNotifier(List<string> messages) => _messages = messages;\n"
            "\n"
            "    public Task StartAsync(CancellationToken ct)\n"
            "    {\n"
            "        _ = Task.Run(async () =>\n"
            "        {\n"
            "            while (!ct.IsCancellationRequested)\n"
            "            {\n"
            "                foreach (var m in _messages)\n"
            "                {\n"
            "                    if (m.Length == 0) _messages.Remove(m);\n"
            "                }\n"
            "                await Task.Delay(50, ct);\n"
            "            }\n"
            "        }, ct);\n"
            "        return Task.CompletedTask;\n"
            "    }\n"
            "\n"
            "    public Task StopAsync(CancellationToken ct) => Task.CompletedTask;\n"
            "}"
        )

    if "go" == l or lb in ("gin", "fiber"):
        return (
            "package main\n\n"
            'import (\n\t"net/http"\n\t"github.com/gin-gonic/gin"\n)\n\n'
            'var balances = map[string]int{"a": 100, "b": 100}\n\n'
            "func transfer(c *gin.Context) {\n"
            '\tfrom := c.Param("from")\n\tto := c.Param("to")\n'
            "\tamount := 50\n"
            "\tif balances[from] < amount {\n"
            '\t\tc.JSON(http.StatusBadRequest, gin.H{"error": "insufficient"})\n'
            "\t\treturn\n\t}\n"
            "\tbalances[from] -= amount\n\tbalances[to] += amount\n"
            '\tc.JSON(http.StatusOK, gin.H{"ok": true})\n}\n\n'
            "func main() {\n\tr := gin.Default()\n"
            '\tr.POST("/transfer/:from/:to", transfer)\n\tr.Run()\n}'
        )

    if l in ("js", "ts", "node", "react", "next") or lb in (
        "express",
        "nestjs",
        "next",
    ):
        return (
            "const express = require('express');\n"
            "const app = express();\n"
            "const balances = new Map([['a', 100], ['b', 100]]);\n\n"
            "app.post('/transfer/:from/:to', async (req, res) => {\n"
            "  const { from, to } = req.params;\n"
            "  const amount = 50;\n"
            "  const bal = await readBalance(from);\n"
            "  if (bal < amount) return res.status(400).json({ error: 'insufficient' });\n"
            "  await writeBalance(from, bal - amount);\n"
            "  await writeBalance(to, (await readBalance(to)) + amount);\n"
            "  res.json({ ok: true });\n});\n\n"
            "app.listen(3000);"
        )

    if "java" in l or "kotlin" in l or lb == "spring":
        return (
            "@RestController\n"
            "public class ChatController {\n"
            '    private final List<String> messages = new ArrayList<>(List.of("hi"));\n\n'
            '    @GetMapping("/messages")\n'
            "    public List<String> list() {\n"
            "        for (String m : messages) {\n"
            "            if (m.isEmpty()) messages.remove(m);\n"
            "        }\n"
            "        return messages;\n    }\n\n"
            '    @PostMapping("/messages")\n'
            "    public int add(@RequestBody String text) {\n"
            "        messages.add(text);\n        return messages.size();\n    }\n}"
        )

    return (
        "from fastapi import FastAPI\n"
        "app = FastAPI()\n"
        "messages: list[str] = ['hello', 'world']\n\n"
        "@app.get('/messages')\n"
        "def get_messages():\n"
        "    for m in messages:\n"
        "        if not m:\n"
        "            messages.remove(m)\n"
        "    return messages\n\n"
        "@app.post('/messages/{text}')\n"
        "def add_message(text: str):\n"
        "    messages.append(text)\n"
        "    return {'count': len(messages)}"
    )


def _fallback_reference(lang: str, lib: str, stage: int) -> str:
    """Эталон, соответствующий именно резервному сниппету из _fallback_code."""
    l = (lang or "").lower()
    lb = (lib or "").lower()
    if stage == 2:
        return (
            "Первопричина — утечка соединений: connection held 214s without dispose, "
            "пул исчерпан (100/100), очередь 1542, 503 на 41%. Совет увеличить таймаут вреден: "
            "он удержит соединения ещё дольше и усилит каскад. Нужны откат релиза, "
            "поиск незакрытых соединений, лимит времени жизни коннекта и circuit breaker."
        )
    if "csharp" in l or "aspnet" in lb or l in ("cs", "c#"):
        return (
            "В ChatNotifier коллекция List<string> изменяется (Remove) прямо во время foreach "
            "→ InvalidOperationException: Collection was modified. Дополнительно List не "
            "потокобезопасен: параллельно пишет HTTP-хендлер. Фикс: снимок ToList() или "
            "RemoveAll вне перечисления + конкурентная коллекция/блокировка."
        )
    if l == "go" or lb in ("gin", "fiber"):
        return (
            "Общая map balances читается и пишется из параллельных HTTP-горутин без синхронизации "
            "→ fatal error: concurrent map writes; проверка баланса и списание не атомарны "
            "→ двойное списание. Фикс: sync.Mutex/RWMutex вокруг всей операции или транзакция в БД."
        )
    if l in ("js", "ts", "node", "react", "next") or lb in (
        "express",
        "nestjs",
        "next",
    ):
        return (
            "TOCTOU-гонка: баланс читается до проверки, затем отдельными await пишутся обе стороны. "
            "Два параллельных запроса видят один баланс → двойное списание; при падении между "
            "записями деньги теряются. Фикс: одна транзакция с блокировкой строки (SELECT FOR UPDATE)."
        )
    if "java" in l or "kotlin" in l or lb == "spring":
        return (
            "В for-each по ArrayList вызывается messages.remove(m) → ConcurrentModificationException. "
            "Плюс немодифицируемый список List.of обёрнут в ArrayList, но доступ из нескольких "
            "потоков не синхронизирован. Фикс: Iterator.remove()/removeIf + потокобезопасная коллекция."
        )
    return (
        "Список messages изменяется (remove) во время итерации по нему → элементы пропускаются, "
        "поведение не определено; параллельно список меняет POST-хендлер. "
        "Фикс: итерация по копии или list-comprehension с фильтрацией + блокировка/очередь."
    )


def _junior_fallback(lang: str, lib: str, stage: int) -> str:
    l = (lang or "").lower()
    lb = (lib or "").lower()
    if stage == 2:
        return (
            "fail: Microsoft.AspNetCore.Server.Kestrel[13]\n"
            "      An unhandled exception was thrown by the application.\n"
            "      System.InvalidOperationException: Unable to resolve service for type\n"
            "      'App.Services.IOrderReader' while attempting to activate 'App.Endpoints.OrdersEndpoint'.\n"
            "warn: App.Endpoints.OrdersEndpoint[0] GET /orders returned 500 for 100% of requests\n"
            "info: Microsoft.Hosting.Lifetime[0] Application started. Hosting environment: Production\n"
            "info: App[0] Release 2024.11 rolled out 4 minutes ago"
        )
    if "csharp" in l or "aspnet" in lb or l in ("cs", "c#"):
        return (
            "using Microsoft.EntityFrameworkCore;\n"
            "\n"
            "var builder = WebApplication.CreateBuilder(args);\n"
            "builder.Services.AddDbContext<AppDbContext>(o => o.UseNpgsql(cs));\n"
            "builder.Services.AddSingleton<OrderCache>();\n"
            "var app = builder.Build();\n"
            "\n"
            'app.MapGet("/orders/count", async (OrderCache cache, CancellationToken ct) =>\n'
            "    Results.Ok(await cache.CountAsync(ct)));\n"
            "\n"
            "app.Run();\n"
            "\n"
            "class OrderCache\n"
            "{\n"
            "    private readonly AppDbContext _db;\n"
            "    public OrderCache(AppDbContext db) => _db = db;\n"
            "    public Task<int> CountAsync(CancellationToken ct) => _db.Orders.CountAsync(ct);\n"
            "}"
        )
    return _fallback_code(lang, lib, stage)


def _junior_reference(lang: str, lib: str, stage: int) -> str:
    l = (lang or "").lower()
    lb = (lib or "").lower()
    if stage == 2:
        return (
            "Первопричина — сервис IOrderReader не зарегистрирован в контейнере DI, "
            "поэтому эндпоинт не активируется и отдаёт 500. Совет перезапустить процесс "
            "не устраняет причину. Фикс: зарегистрировать реализацию через AddScoped "
            "и проверить регистрацию на старте."
        )
    if "csharp" in l or "aspnet" in lb or l in ("cs", "c#"):
        return (
            "OrderCache зарегистрирован как Singleton и принимает AppDbContext со Scoped-временем "
            "жизни — captive dependency: контекст живёт дольше запроса, состояние устаревает, "
            "при валидации областей видимости DI бросает исключение. Фикс: сделать OrderCache "
            "Scoped либо создавать IServiceScopeFactory-область на каждый вызов."
        )
    return _fallback_reference(lang, lib, stage)


def _to_str(v) -> str:
    """Безопасно превращает значение JSON в строку.
    GigaChat иногда возвращает list вместо str — объединяем."""
    if v is None:
        return ""
    if isinstance(v, list):
        parts = []
        for item in v:
            if isinstance(item, str):
                parts.append(item.strip())
            elif isinstance(item, dict):
                parts.append("; ".join(str(v) for v in item.values() if v))
            else:
                parts.append(str(item).strip())
        return "\n".join(p for p in parts if p)
    if isinstance(v, dict):
        return "; ".join(str(v) for v in v.values() if v)
    return str(v).strip()


def _is_prompting_task(question: str) -> bool:
    q = (question or "").lower()
    return any(
        w in q
        for w in (
            "промпт",
            "тз",
            "техническ",
            "задание для ии",
            "ии-ассистент",
            "копилот",
            "copilot",
            "ассистент",
            "нейросет",
            "chatgpt",
            "для ии",
        )
    )


_MIDDLE_MARKERS = (
    "ошибк",
    "дефект",
    "исключ",
    "валид",
    "таймаут",
    "транзакц",
    "блокир",
    "кэш",
    "контекст",
    "жизн",
    "поток",
    "асинхрон",
    "async",
    "очеред",
    "ретрай",
    "повтор",
    "идемпотент",
    "миграц",
    "индекс",
    "соединен",
    "огранич",
    "конкурент",
    "событ",
    "webhook",
    "middleware",
    "зависимост",
    "scope",
    "lifespan",
    "состояни",
    "прод",
    "производств",
    "нагрузк",
    "отказ",
    "деград",
    "сбой",
    "логи",
    "диагност",
    "оптимиз",
    "память",
    "утечк",
    "ресурс",
    "пул",
    "запрос",
    "endpoint",
    "эндпоинт",
    "api",
    "агрег",
    "групп",
    "окн",
    "rolling",
    "window",
    "join",
    "merge",
    "concat",
    "reshap",
    "pivot",
    "null",
    "nan",
    "дубл",
    "фильтрац",
    "выборк",
    "типизац",
    "приведен",
    "каст",
    "cast",
    "дат",
    "времён",
    "времен",
    "таймзон",
    "tz",
    "производит",
    "перформанс",
    "performance",
    "векториз",
    "индексац",
    "индексирован",
    "плон запроса",
    "explain",
    "оконн",
    "cte",
    "подзапрос",
    "представлен",
    "view",
    "материализ",
    "-etl",
    "конвейер",
    "пайплайн",
    "pipeline",
    "качеств данн",
    "чистк данн",
    "очистк",
    "пропуск",
    "выброс",
    "аномал",
    "статистик",
    "дисперс",
    "корреляц",
    "распределен",
    "выборочн",
    "метик",
    "a/b",
    "сплит",
    "когорт",
    "сегмент",
    "отчёт",
    "отчет",
    "дашборд",
    "dashboard",
    "визуализ",
    "отчетн",
)

_SENIOR_MARKERS = (
    "гонк",
    "race",
    "deadlock",
    "livelock",
    "транзакц",
    "transaction",
    "консистент",
    "распредел",
    "distributed",
    "circuit",
    "backpressure",
    "обратное давление",
    "инвариант",
    "шард",
    "sharding",
    "outbox",
    "идемпотент",
    "нагрузк",
    "p99",
    "rps",
    "latency",
    "задержк",
    "масштаб",
    "конкурент",
    "блокировк",
    "пул",
    "connection pool",
    "утечк",
    "время жизни",
    "жизни",
    "жизнен",
    "деград",
    "отказоустой",
    "кэширован",
    "асинхрон",
    "параллел",
    "очеред",
    "батч",
    "batch",
    "throttl",
    "rate limit",
    "ретрай",
    "согласован",
    "eventual",
    "ordering",
    "порядок сообщений",
    "сериализац",
    "атомарн",
    "архитектур",
    # мобильный/клиентский домен
    "рекомпозиц",
    "recomposition",
    "рендер",
    "перерисов",
    "interop",
    "диспетчер",
    "dispatcher",
)


def _is_too_easy_for_level(question: str, code: str, level: str) -> bool:
    blob = f"{question or ''} {code or ''}".lower()
    lvl = (level or "").lower()
    if lvl == "senior":
        return not any(w in blob for w in _SENIOR_MARKERS)
    if lvl == "middle":
        return not any(w in blob for w in _MIDDLE_MARKERS)
    return False


def _validate_generated_question(
    stage: int,
    parsed: dict,
    it,
    lib_cur: str,
    covered_areas: list[str],
    past_questions: list[str],
    past_codes: list[str] | None = None,
    allowed_topics: list[dict] | None = None,
    relaxed_topic: bool = False,
) -> tuple[dict | None, str]:
    """Строгая валидация без заглушек. Возвращает (нормализованный dict, ошибка).

    allowed_topics — выданный модели список тем из topic_catalog; если задан,
    тема обязана входить в список (дедупликация серверная, topic_repeats не нужен).
    relaxed_topic — на последней попытке допускается ближайшее совпадение темы
    (тема всё равно пишется каноническим текстом из списка).
    """
    q = sanitize_question(_to_str(parsed.get("question")))

    # Stage 0: если модель не сформулировала задание на промпт — достраиваем
    # требующее предложение ДО проверок длины (иначе спасаемый вопрос бракается).
    if stage == 0 and not _is_prompting_task(q):
        q = (
            q
            + "\n\nНапишите промпт для ИИ-ассистента, который реализует описанный механизм."
        )

    if len(q) < 60:
        return None, f"question слишком короткий ({len(q)} симв.)"
    if len(q) > 1200:
        return None, f"question слишком длинный ({len(q)} симв.)"

    code = _strip_hint_comments(_clean_code(_to_str(parsed.get("code"))))
    ref = _to_str(parsed.get("reference_answer"))
    topic = _to_str(parsed.get("topic"))[:120] or " ".join(q.split()[:6])[:120]

    generic = False
    if allowed_topics is not None:
        canonical = match_topic(topic, allowed_topics, relaxed=relaxed_topic)
        if canonical is None:
            return None, (
                "тема не из разрешённого списка: выбери ровно одну тему из списка "
                "и скопируй её текст в поле topic"
            )
        topic = canonical["topic"]
        generic = canonical["generic"]

    if len(ref) < 60:
        return None, f"reference_answer слишком короткий ({len(ref)} симв.)"
    if len(topic) < 2:
        return None, "не заполнена тема вопроса"

    if stage == 0:
        code = ""
        if not _is_prompting_task(q):
            return None, "stage 0 не является заданием на промпт/ТЗ"
    else:
        min_lines = 8 if stage == 1 else 6
        code_lines = len([line for line in code.splitlines() if line.strip()])
        if len(code) < 200 or code_lines < min_lines:
            return None, (
                f"stage {stage}: код-огрызок (len={len(code)}, "
                f"lines={code_lines}, нужно ≥{min_lines})"
            )

    if stage == 1 and not (_is_review_task(q) or _is_review_task(ref)):
        return None, "stage 1 не является заданием на поиск дефекта"
    if stage == 2 and not _has_ai_advice(q):
        return None, "stage 2 не содержит совета ИИ-ассистента"

    if lib_cur and not generic:
        if stage == 0 and not _code_uses_lib(f"{q} {ref}", lib_cur):
            return None, f"вопрос/эталон не опираются на API {lib_cur}"
        if stage == 1 and not _code_uses_lib(code, lib_cur):
            return None, f"код не использует API {lib_cur}"
        if stage == 2 and not _code_uses_lib(f"{q} {code} {ref}", lib_cur):
            return None, f"логи/задание не относятся к механике {lib_cur}"

    blob = " ".join((q, code, ref))
    legacy = obsolete_hits(blob, it.language_id, getattr(it, "library_id", "") or "")
    if legacy:
        return None, f"устаревший API: {', '.join(legacy[:3])}"

    if allowed_topics is None and topic_repeats(topic, covered_areas):
        return None, f"повтор темы: {topic}"
    if question_repeats(q, past_questions):
        return None, "повтор формулировки/смысла предыдущего вопроса"
    if code and code_repeats(code, past_codes or []):
        return None, "повтор кода: сниппет слишком похож на один из предыдущих"

    lvl = (it.level or "").lower()
    if lvl == "junior" and _is_too_complex_for_junior(f"{q}\n{code}"):
        return None, "слишком сложно для Junior"
    if _is_too_easy_for_level(f"{q}\n{code}\n{ref}", code, lvl):
        return None, f"слишком просто для уровня {it.level}"

    out = dict(parsed)
    out["question"] = q
    out["code"] = code
    out["reference_answer"] = ref
    out["topic"] = topic
    out["chosen_domain"] = topic
    return out, ""


async def _generate_pure_question(stage: int, it) -> dict:
    _libs_all = [x.strip() for x in (it.library_id or "").split(",") if x.strip()]
    _qnum = len([t for t in it.turns if t.role == "assistant"])
    _lib_cur = _libs_all[_qnum % len(_libs_all)] if _libs_all else ""
    stage_desc = STAGE_DESCRIPTIONS[stage].format(
        langs=it.language_id,
        level=it.level,
        stack=it.stack_id,
        libs=_lib_cur or "стандартная библиотека",
    )
    _libs = _lib_cur or "стандартная библиотека"
    stage_hint = {
        0: (
            f"ОДИН механизм {_libs} ({it.language_id}, стек {it.stack_id}, уровень {it.level}). "
            f"Механизм выбери сам из API {_libs}. Кандидат пишет промпт для ИИ. "
            f"НЕ приложение и НЕ сервис целиком. Поле code — пустая строка."
            + (
                f" ДЛЯ JUNIOR: только базовое применение API, без edge cases и оптимизации."
                if it.level.lower() == "junior"
                else ""
            )
        ),
        1: (
            f"Код 20-40 строк на {it.language_id} с реальными импортами и вызовами API {_libs} "
            f"(стек {it.stack_id}, уровень {it.level}). Какие API взять — реши сам. "
            f"Ровно один скрытый баг в способе использования {_libs}, а не в синтаксисе языка. "
            f"Код в поле code, без комментариев-подсказок. "
            f"В question ОБЯЗАТЕЛЬНО формулировка «Найдите дефект/ошибку в коде» или близкая по смыслу "
            f"(иначе задание не пройдёт валидацию)."
            + (
                f" ДЛЯ JUNIOR: дефект простой и однозначный, в способе использования API, без гонок и транзакций."
                if it.level.lower() == "junior"
                else ""
            )
        ),
        2: (
            f"Авария внутри механики {_libs} ({it.language_id}, стек {it.stack_id}). "
            f"Механику выбери сам. Логи 12-20 строк с именами модулей {_libs} в поле code. "
            f"В question — вредный совет ИИ, который надо опровергнуть."
            + (
                f" ДЛЯ JUNIOR: авария простая и однозначная, без распределённых систем."
                if it.level.lower() == "junior"
                else ""
            )
        ),
    }
    stage_hints = stage_hint.get(stage, "")

    _covered_areas = [
        (getattr(t, "reference_data", None) or {}).get("chosen_domain", "")
        for t in it.turns
        if t.role == "assistant"
    ]
    _covered_areas = [c for c in _covered_areas if c]
    # Кластер тем: нераскрытые механизмы под язык/библиотеку/уровень/стадию.
    # Дедупликация тем серверная — модель выбирает только из выданного списка.
    _pool = topics_for(
        it.language_id, _lib_cur, it.level, _covered_areas, limit=28, stage=stage
    )
    _modern = modern_block(it.language_id, getattr(it, "library_id", "") or "")
    sys_prompt = SYSTEM_GENERATOR.format(
        level=it.level,
        langs=it.language_id,
        stack=it.stack_id,
        libs=_lib_cur or "стандартная библиотека",
        stage_desc=stage_desc,
        modern=_modern,
    )

    # История БЕЗ used_domains — просто вопросы и оценки
    history = []
    for t in it.turns:
        if t.role == "user":
            score_info = f" [Оценка ответа системой: {t.score or 0}/100 баллов]"
            history.append({"role": "user", "content": t.content + score_info})
        else:
            clean_content = t.content.split("\n\nКод:")[0]
            # ВАЖНО: не передаём chosen_domain, пусть ИИ сам видит тему по тексту
            history.append({"role": "assistant", "content": clean_content})

    # Превью прошлых вопросов для промпта; полная версия — для semantic-dedup
    past_questions = [
        t.content.split("\n\nКод:")[0] for t in it.turns if t.role == "assistant"
    ]
    past_q_text = (
        "\n- ".join(p[:300] for p in past_questions) if past_questions else "Пока нет"
    )
    # Прошлые коды/логи — для дедупликации сниппетов
    past_codes = [
        t.content.split("\n\nКод:\n", 1)[1]
        for t in it.turns
        if t.role == "assistant" and "\n\nКод:\n" in t.content
    ]

    covered = [
        (getattr(t, "reference_data", None) or {}).get("chosen_domain", "")
        for t in it.turns
        if t.role == "assistant"
    ]
    covered = [c for c in covered if c]
    covered_text = "; ".join(dict.fromkeys(covered)) if covered else "пока ничего"
    prompt = (
        f"Сгенерируй новое уникальное техническое задание для стадии {stage} "
        f"({STAGE_NAMES.get(stage, '—')}).\n\n"
        f"КРИТИЧЕСКОЕ ТРЕБОВАНИЕ: {stage_hints}\n\n"
        f"УЖЕ ПРОВЕРЕНО, повторять запрещено: {covered_text}\n\n"
        f"ПРЕДЫДУЩИЕ ВОПРОСЫ (не повторяй темы!):\n- {past_q_text}\n\n"
        f"ВАЖНО: Придумай принципиально новую ситуацию строго под выбранную тему. "
        f"Верни ТОЛЬКО секции ===CODE===, ===QUESTION===, ===REFERENCE===, ===TOPIC===.\n"
        f"ПОРЯДОК СЕКЦИЙ: ===CODE===, ===QUESTION===, ===REFERENCE===, ===TOPIC===.\n"
        f"ЛИМИТЫ: code 20-40 строк, question до 1200 символов, reference_answer до 600 символов.\n"
        f"Для стадии 1 и 2 секция ===CODE=== ОБЯЗАТЕЛЬНА и не может быть пустой. "
        f"Внутри секций — реальные переносы строк, ничего не экранируй.\n"
        f"СТРОГО СООТВЕТСТВУЙ УРОВНЮ {it.level} и используй актуальные API без устаревших конструкций.\n"
        + (
            f"Библиотека {_lib_cur}: вопрос/код/эталон ОБЯЗАТЕЛЬНО должны опираться на её реальный API.\n"
            if _lib_cur
            else ""
        )
        + (
            "Для Junior: только базовый механизм, без гонок, транзакций, распределённых систем, circuit breaker, инвариантов и нагрузки.\n"
            if (it.level or "").lower() == "junior"
            else ""
        )
        + (
            "Для Middle: производственный нюанс (ошибки, валидация, транзакция, таймаут, кэш, контекст, соединение или ограничение), не базовый CRUD.\n"
            if (it.level or "").lower() == "middle"
            else ""
        )
        + (
            "Для Senior: обязательна сложная концепция — гонка/конкурентность, транзакция/консистентность, инвариант, нагрузка/p99, жизненный цикл/утечка, деградация или архитектурный trade-off.\n"
            if (it.level or "").lower() == "senior"
            else ""
        )
    )

    _schema_hint = (
        "Секции: ===CODE===, ===QUESTION===, ===REFERENCE===, ===TOPIC===; "
        "topic — точный текст темы из разрешённого списка."
    )
    _attempts = 7
    _last_reason = ""
    for attempt in range(_attempts):
        # Ротация батча тем между попытками: при отказах модель видит другой срез списка
        batch = _pool
        if _pool:
            start = (attempt * 7) % len(_pool)
            batch = [
                _pool[(start + i) % len(_pool)] for i in range(min(12, len(_pool)))
            ]
        topics_block = (
            "СПИСОК РАЗРЕШЁННЫХ ТЕМ (выбери ровно одну; поле topic = точный текст темы):\n- "
            + "\n- ".join(t["topic"] for t in batch)
            if batch
            else ""
        )
        attempt_prompt = (
            prompt
            + (f"\n\n{topics_block}" if topics_block else "")
            + (
                f"\n\nПРЕДЫДУЩАЯ ПОПЫТКА ОТКЛОНЕНА: {_last_reason}. "
                "Исправь проблему и верни другой корректный ответ в секциях."
                if _last_reason
                else ""
            )
        )
        parsed, err = await _json_from_llm(
            sys_prompt,
            history,
            attempt_prompt,
            _schema_hint,
            f"вопрос stage {stage}",
            temperature=0.9,
            required_keys=("question", "reference_answer", "topic"),
            prefer_sections=True,
        )
        if parsed is None:
            _last_reason = err or "JSON не распознан"
            print(f"⚠️ attempt {attempt+1}/{_attempts}: {_last_reason}")
            continue
        try:
            q, validation_error = _validate_generated_question(
                stage,
                parsed,
                it,
                _lib_cur,
                _covered_areas,
                past_questions,
                past_codes,
                allowed_topics=batch if batch else None,
                # С 4-й попытки из 7: тема засчитывается по ближайшему совпадению
                # (пишется каноническим текстом из списка) — GigaChat Lite часто
                # парфит формулировку, раньше это гнало 7/7 отказов и 503
                relaxed_topic=(attempt >= _attempts - 4),
            )
        except Exception as e:
            _last_reason = f"ошибка валидации: {e}"
            print(f"⚠️ attempt {attempt+1}/{_attempts}: {_last_reason}")
            continue
        if validation_error:
            _last_reason = validation_error
            print(f"⚠️ attempt {attempt+1}/{_attempts}: {validation_error}")
            continue
        print(
            f"✅ stage={stage} q_len={len(q.get('question') or '')} "
            f"code_len={len(q.get('code') or '')} "
            f"ref_len={len(q.get('reference_answer') or '')}"
        )
        print(f"🎯 stage={stage} topic={q.get('topic')}")
        return q

    print(
        f"❌ Генерация stage={stage} lib={_lib_cur} level={it.level} "
        f"не удалась после {_attempts} попыток: {_last_reason}"
    )
    raise HTTPException(
        503,
        "Не удалось получить корректный вопрос от ИИ. Попробуйте ещё раз.",
    )


def _rubric_score(items) -> int | None:
    """Балл из рубрики. Обрезанная рубрика нормируется на max_points,
    иначе неполный список занижает оценку в разы."""
    aw = mx = 0
    for c in items or []:
        if not isinstance(c, dict):
            continue
        try:
            aw += int(c.get("awarded", 0) or 0)
            mx += int(c.get("max_points", 0) or 0)
        except (TypeError, ValueError):
            continue
    if mx > 0:
        return max(0, min(100, round(aw / mx * 100)))
    return max(0, min(100, aw)) if aw > 0 else None


def _rubric_from_text(raw: str) -> int | None:
    """Пары max_points/awarded из обрезанного JSON → нормированный балл."""
    pairs = re.findall(r'"max_points"\s*:\s*(\d+)\s*,\s*"awarded"\s*:\s*(\d+)', raw)
    if pairs:
        mx = sum(int(a) for a, _ in pairs)
        aw = sum(int(b) for _, b in pairs)
        if mx > 0:
            return max(0, min(100, round(aw / mx * 100)))
    got = [int(x) for x in re.findall(r'"awarded"\s*:\s*(\d+)', raw)]
    tot = sum(got)
    return tot if 0 < tot <= 100 else None


def _score_from_eval(data: dict) -> int | None:
    if not isinstance(data, dict):
        return None
    if "total_score" in data:
        try:
            v = float(str(data["total_score"]).replace(",", ".").strip())
            if 0 <= v <= 100:
                return int(round(v))
        except (TypeError, ValueError):
            pass
    rubric = data.get("rubric")
    if isinstance(rubric, list):
        return _rubric_score(rubric)
    return None


async def _evaluate_answer(
    stage: int, it, question: str, answer: str, is_skip: bool
) -> int:
    if is_skip:
        return 0

    assistant_turns = [t for t in it.turns if t.role == "assistant"]
    ref_text = ""
    if assistant_turns:
        ref_data = getattr(assistant_turns[-1], "reference_data", None)
        if ref_data and isinstance(ref_data, dict):
            ref_text = ref_data.get("reference_answer", "")

    rubric_spec = SYSTEM_EVALUATOR_RUBRICS.get(stage, SYSTEM_EVALUATOR_RUBRICS[0])
    sys_prompt = SYSTEM_EVALUATOR_BASE.format(
        stage_name=STAGE_NAMES.get(stage, "—"), rubric_spec=rubric_spec
    )

    prompt = (
        f"Текущая стадия интервью: {stage} ({STAGE_NAMES.get(stage, '—')}).\n"
        f"Вопрос к кандидату: {question}\n"
        f"Эталон (примеры того, что может быть в хорошем ответе, но НЕ обязательный список): {ref_text}\n\n"
        f"Ответ кандидата для оценки:\n<candidate_answer>\n{answer}\n</candidate_answer>\n\n"
        f"Оценивай СМЫСЛ, а не дословное совпадение с эталоном. "
        f"Кандидат может выражать идеи своими словами. Верни только строго валидный JSON."
    )
    schema_hint = (
        '{"rubric":[{"criterion":"...","max_points":40,"awarded":35,'
        '"comment":"..."}],"total_score":85,"feedback":"..."}'
    )
    clean_history = [{"role": t.role, "content": t.content} for t in it.turns]

    parsed = await _ask_json(
        sys_prompt,
        clean_history,
        prompt,
        schema_hint,
        f"оценка stage {stage}",
        temperature=0.4,
        attempts=4,
        validate=lambda d: (
            None
            if _score_from_eval(d) is not None
            else "нет корректного total_score или rubric"
        ),
    )
    score = _score_from_eval(parsed)
    if score is None:
        raise HTTPException(503, "ИИ не вернул корректную оценку ответа.")
    if isinstance(parsed.get("rubric"), list):
        print(f"ℹ️ score из rubric (нормировка на max_points): {score}")
    print(f"ℹ️ score={score} stage={stage} (total_score/рубрика)")
    return score
