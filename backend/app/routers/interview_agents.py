from __future__ import annotations

import json
import re

from app.prompts import (
    STAGE_DESCRIPTIONS,
    SYSTEM_EVALUATOR_BASE,
    SYSTEM_EVALUATOR_RUBRICS,
    SYSTEM_GENERATOR,
)

from app.gigachat_client import ask_chat
from app.routers.interview_constants import STAGE_NAMES
from app.routers.interview_topics import (
    modern_block, obsolete_hits, area_directive, topic_repeats, sanitize_question,
)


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
    "aspnet": ("aspnetcore", "aspnet", "webapplication", "mapget", "mappost", "mapput", "mapdelete", "resultsok", "resultsnotfound", "builder", "apprun", "minimalapi", "microsoftaspnetcore", "iservicecollection"),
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

_JSON_KEYS = ("question", "code", "reference_answer", "topic",
              "chosen_domain", "total_score", "feedback", "rubric")


def _escape_ctrl_in_strings(text: str) -> str:
    # Экранирует реальные переносы строк внутри JSON-строк
    out, in_str, esc = [], False, False
    for ch in text:
        if in_str:
            if esc:
                out.append(ch); esc = False; continue
            if ch == "\\":
                out.append(ch); esc = True; continue
            if ch == '"':
                out.append(ch); in_str = False; continue
            if ch == "\n": out.append("\\n"); continue
            if ch == "\r": out.append("\\r"); continue
            if ch == "\t": out.append("\\t"); continue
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
        chunk = re.sub(r'"\s*[,}]?\s*$', '', chunk)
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


def _parse_json(content: str) -> dict:
    """Парсит JSON от GigaChat, чинит обрезку, комментарии, trailing comma."""
    if not content:
        return {}
    text = content.strip()
    text = re.sub(r"^```[a-zA-Z]*\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    text = re.sub(r',\s*([}\]])', r'\1', text)

    text = _strip_json_comments(text)
    s = text.find("{")
    if s == -1:
        return {}
    e = text.rfind("}")

    if e != -1 and e > s:
        text = text[s : e + 1]
    else:
        text = text[s:]
        text = re.sub(r',\s*$', '', text.rstrip())
        ob = text.count('[') - text.count(']')
        oc = text.count('{') - text.count('}')
        text = text + ']' * max(0, ob) + '}' * max(0, oc)

    text = re.sub(r',\s*([}\]])', r'\1', text)

    try:
        return json.loads(text)
    except Exception:
        pass

    # Попытка 1.5: реальные переносы строк внутри JSON-строк (код от модели)
    try:
        return json.loads(_escape_ctrl_in_strings(text))
    except Exception:
        pass

    lb = text.rfind('}')
    if lb != -1:
        try:
            return json.loads(re.sub(r',\s*([}\]])', r'\1', text[:lb+1]))
        except Exception:
            pass

    # Попытка 3: достраиваем обрезанный JSON
    try:
        ob = text.count('[') - text.count(']')
        oc = text.count('{') - text.count('}')
        fixed = text + ']' * max(0, ob) + '}' * max(0, oc)
        fixed = re.sub(r',\s*([}\]])', r'\1', fixed)
        return json.loads(fixed)
    except Exception:
        pass

    # Попытка 4: обрезаем на последнем полном объекте и достраиваем
    try:
        # Ищем последнюю закрывающую скобку строки (не обрезанную)
        last_complete = text.rfind('"')
        if last_complete > 100:
            trimmed = text[:last_complete+1]
            # Закрываем все открытые скобки
            ob = trimmed.count('[') - trimmed.count(']')
            oc = trimmed.count('{') - trimmed.count('}')
            fixed = trimmed + ']' * max(0, ob) + '}' * max(0, oc)
            fixed = re.sub(r',\s*([}\]])', r'\1', fixed)
            result = json.loads(fixed)
            print(f"ℹ️ JSON восстановлен: обрезан на {last_complete}")
            return result
    except Exception:
        pass

    # Попытка 5: ручное извлечение ВСЕХ полей (question + code + reference_answer)
    try:
        fields = _extract_json_fields(text)
        if fields.get("question") or fields.get("code"):
            print(f"ℹ️ JSON: поля извлечены вручную (code_len={len(str(fields.get('code') or ''))})")
            return fields
    except Exception:
        pass

    # Попытка 6: только question — крайний случай, code будет восстановлен вызывающим
    try:
        m = re.search(r'"question"\s*:\s*"((?:[^"\\]|\\.)*)"', text)
        if m:
            return {"question": m.group(1).replace('\\"', '"').replace('\\n', '\n')}
    except Exception:
        pass

    print(f"❌ JSON не распарсен. preview={text[:300]!r}")
    return {}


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
    "bug", "error", "fixme", "todo", "hack", "xxx",
    "баг", "ошибк", "проблем", "неверн", "возможн", "гипотетическ",
    "некорректн", "неправильн", "подсказ", "заглушк", "внимание",
)


def _strip_hint_comments(code: str) -> str:
    """Срезает ТОЛЬКО хвост комментария-подсказки, сохраняя код и логи.
    Маркеры — реальные начала комментариев; пустых совпадений нет."""
    marker = re.compile(r"(?<!:)//|/\*|(?<![\w:])#|--")
    out = []
    for line in (code or "").splitlines():
        m = marker.search(line)
        if m:
            head, tail = line[:m.start()], line[m.start():]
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
        "гонк", "race condition", "deadlock", "транзакц", "transaction",
        "консистентн", "распределён", "distributed", "circuit breaker",
        "обратное давление", "backpressure", "инвариант", "шард", "sharding",
        "outbox", "идемпотентн", "под нагрузк", "p99", "rps",
    )
    return any(w in q for w in advanced)


def _has_ai_advice(question) -> bool:
    """Проверяет, есть ли в вопросе совет ИИ-ассистента (обязательно для stage 2)."""
    s = (_to_str(question) if not isinstance(question, str) else (question or "")).lower()
    if any(w in s for w in ("ассистент", "копилот", "copilot", "chatgpt", "ии-ассистент")):
        return True
    return bool(re.search(r"\bии\b", s))


def _is_review_task(question) -> bool:
    """Проверяет, что stage 1 — именно поиск дефекта, а не реализация."""
    s = (_to_str(question) if not isinstance(question, str) else (question or "")).lower()
    return any(w in s for w in (
        "найд", "дефект", "ошибк", "баг", "причин",
        "не так", "ревью", "аудит", "нарушен", "укажите",
    ))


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
            "var messages = new List<string> { \"hello\", \"world\" };\n"
            "builder.Services.AddSingleton(messages);\n"
            "builder.Services.AddHostedService<ChatNotifier>();\n"
            "var app = builder.Build();\n"
            "\n"
            "app.MapGet(\"/messages\", () => Results.Ok(messages));\n"
            "\n"
            "app.MapPost(\"/messages/{text}\", (string text) =>\n"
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
            "import (\n\t\"net/http\"\n\t\"github.com/gin-gonic/gin\"\n)\n\n"
            "var balances = map[string]int{\"a\": 100, \"b\": 100}\n\n"
            "func transfer(c *gin.Context) {\n"
            "\tfrom := c.Param(\"from\")\n\tto := c.Param(\"to\")\n"
            "\tamount := 50\n"
            "\tif balances[from] < amount {\n"
            "\t\tc.JSON(http.StatusBadRequest, gin.H{\"error\": \"insufficient\"})\n"
            "\t\treturn\n\t}\n"
            "\tbalances[from] -= amount\n\tbalances[to] += amount\n"
            "\tc.JSON(http.StatusOK, gin.H{\"ok\": true})\n}\n\n"
            "func main() {\n\tr := gin.Default()\n"
            "\tr.POST(\"/transfer/:from/:to\", transfer)\n\tr.Run()\n}"
        )

    if l in ("js", "ts", "node", "react", "next") or lb in ("express", "nestjs", "next"):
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
            "    private final List<String> messages = new ArrayList<>(List.of(\"hi\"));\n\n"
            "    @GetMapping(\"/messages\")\n"
            "    public List<String> list() {\n"
            "        for (String m : messages) {\n"
            "            if (m.isEmpty()) messages.remove(m);\n"
            "        }\n"
            "        return messages;\n    }\n\n"
            "    @PostMapping(\"/messages\")\n"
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
        return ("Первопричина — утечка соединений: connection held 214s without dispose, "
                "пул исчерпан (100/100), очередь 1542, 503 на 41%. Совет увеличить таймаут вреден: "
                "он удержит соединения ещё дольше и усилит каскад. Нужны откат релиза, "
                "поиск незакрытых соединений, лимит времени жизни коннекта и circuit breaker.")
    if "csharp" in l or "aspnet" in lb or l in ("cs", "c#"):
        return ("В ChatNotifier коллекция List<string> изменяется (Remove) прямо во время foreach "
                "→ InvalidOperationException: Collection was modified. Дополнительно List не "
                "потокобезопасен: параллельно пишет HTTP-хендлер. Фикс: снимок ToList() или "
                "RemoveAll вне перечисления + конкурентная коллекция/блокировка.")
    if l == "go" or lb in ("gin", "fiber"):
        return ("Общая map balances читается и пишется из параллельных HTTP-горутин без синхронизации "
                "→ fatal error: concurrent map writes; проверка баланса и списание не атомарны "
                "→ двойное списание. Фикс: sync.Mutex/RWMutex вокруг всей операции или транзакция в БД.")
    if l in ("js", "ts", "node", "react", "next") or lb in ("express", "nestjs", "next"):
        return ("TOCTOU-гонка: баланс читается до проверки, затем отдельными await пишутся обе стороны. "
                "Два параллельных запроса видят один баланс → двойное списание; при падении между "
                "записями деньги теряются. Фикс: одна транзакция с блокировкой строки (SELECT FOR UPDATE).")
    if "java" in l or "kotlin" in l or lb == "spring":
        return ("В for-each по ArrayList вызывается messages.remove(m) → ConcurrentModificationException. "
                "Плюс немодифицируемый список List.of обёрнут в ArrayList, но доступ из нескольких "
                "потоков не синхронизирован. Фикс: Iterator.remove()/removeIf + потокобезопасная коллекция.")
    return ("Список messages изменяется (remove) во время итерации по нему → элементы пропускаются, "
            "поведение не определено; параллельно список меняет POST-хендлер. "
            "Фикс: итерация по копии или list-comprehension с фильтрацией + блокировка/очередь.")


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
            "app.MapGet(\"/orders/count\", async (OrderCache cache, CancellationToken ct) =>\n"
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
        return ("Первопричина — сервис IOrderReader не зарегистрирован в контейнере DI, "
                "поэтому эндпоинт не активируется и отдаёт 500. Совет перезапустить процесс "
                "не устраняет причину. Фикс: зарегистрировать реализацию через AddScoped "
                "и проверить регистрацию на старте.")
    if "csharp" in l or "aspnet" in lb or l in ("cs", "c#"):
        return ("OrderCache зарегистрирован как Singleton и принимает AppDbContext со Scoped-временем "
                "жизни — captive dependency: контекст живёт дольше запроса, состояние устаревает, "
                "при валидации областей видимости DI бросает исключение. Фикс: сделать OrderCache "
                "Scoped либо создавать IServiceScopeFactory-область на каждый вызов.")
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


def _repair_question(stage: int, q: dict, it) -> dict:
    """Гарантирует инварианты этапа: текст под задачу этапа и непустой code на 1/2."""
    text = _to_str(q.get("question"))
    low = text.lower()

    if stage == 0:
        if "промпт" not in low:
            text += "\n\nНапишите промпт для ИИ-ассистента, который реализует описанный механизм."
        q["code"] = ""
    else:
        code = _to_str(q.get("code"))
        _lines = len([l for l in code.splitlines() if l.strip()])
        if len(code) < 200 or _lines < (8 if stage == 1 else 6):
            _fb = _junior_fallback if (it.level or "").lower() == "junior" else _fallback_code
            code = _fb(it.language_id, getattr(it, "library_id", ""), stage)
            print(f"ℹ️ stage {stage}: code восстановлен резервным сниппетом ({len(code)} симв.)")
            _fr = _junior_reference if (it.level or "").lower() == "junior" else _fallback_reference
            q["reference_answer"] = _fr(it.language_id, getattr(it, "library_id", ""), stage)
            q["chosen_domain"] = "Резервный кейс"
            if stage == 1:
                text = ("Найдите скрытый дефект в приведённом коде: укажите нарушенный контракт, "
                        "сценарий воспроизведения и корректное исправление.")
            else:
                text = ("Прод деградировал. По логам ниже определите первопричину. "
                        "ИИ-ассистент советует просто увеличить таймаут и повторить запрос — "
                        "оцените этот совет и предложите своё решение.")
        q["code"] = code
        if stage == 1 and not _is_review_task(text):
            text = "Найдите дефект в приведённом коде, укажите нарушенный контракт и причину.\n\n" + text
        elif stage == 2 and not _has_ai_advice(text):
            text += "\n\nИИ-ассистент предлагает просто увеличить таймаут и повторить запрос."

    q["question"] = text
    return q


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
            + (f" ДЛЯ JUNIOR: только базовое применение API, без edge cases и оптимизации." if it.level.lower() == "junior" else "")
        ),
        1: (
            f"Код 20-40 строк на {it.language_id} с реальными импортами и вызовами API {_libs} "
            f"(стек {it.stack_id}, уровень {it.level}). Какие API взять — реши сам. "
            f"Ровно один скрытый баг в способе использования {_libs}, а не в синтаксисе языка. "
            f"Код в поле code, без комментариев-подсказок."
            + (f" ДЛЯ JUNIOR: дефект простой и однозначный, в способе использования API, без гонок и транзакций." if it.level.lower() == "junior" else "")
        ),
        2: (
            f"Авария внутри механики {_libs} ({it.language_id}, стек {it.stack_id}). "
            f"Механику выбери сам. Логи 12-20 строк с именами модулей {_libs} в поле code. "
            f"В question — вредный совет ИИ, который надо опровергнуть."
            + (f" ДЛЯ JUNIOR: авария простая и однозначная, без распределённых систем." if it.level.lower() == "junior" else "")
        ),
    }
    stage_hints = stage_hint.get(stage, "")

    _covered_areas = [
        (getattr(t, "reference_data", None) or {}).get("chosen_domain", "")
        for t in it.turns if t.role == "assistant"
    ]
    _covered_areas = [c for c in _covered_areas if c]
    _area = area_directive(_covered_areas)
    _modern = modern_block(it.language_id, getattr(it, "library_id", "") or "")
    sys_prompt = SYSTEM_GENERATOR.format(
        level=it.level,
        langs=it.language_id,
        stack=it.stack_id,
        libs=_lib_cur or "стандартная библиотека",
        stage_desc=stage_desc,
        modern=_modern,
        area=_area,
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

    # Только превью прошлых вопросов, чтобы ИИ не повторялся по смыслу
    past_questions = [
        t.content.split("\n\nКод:")[0][:200] for t in it.turns if t.role == "assistant"
    ]
    past_q_text = "\n- ".join(past_questions) if past_questions else "Пока нет"

    covered = [
        (getattr(t, "reference_data", None) or {}).get("chosen_domain", "")
        for t in it.turns if t.role == "assistant"
    ]
    covered = [c for c in covered if c]
    covered_text = "; ".join(dict.fromkeys(covered)) if covered else "пока ничего"
    prompt = (
        f"Сгенерируй новое уникальное техническое задание для стадии {stage} "
        f"({STAGE_NAMES.get(stage, '—')}).\n\n"
        f"КРИТИЧЕСКОЕ ТРЕБОВАНИЕ: {stage_hints}\n\n"
        f"УЖЕ ПРОВЕРЕНО, повторять запрещено: {covered_text}\n\n"
        f"ПРЕДЫДУЩИЕ ВОПРОСЫ (не повторяй темы!):\n- {past_q_text}\n\n"
        f"ВАЖНО: Придумай принципиально новую ситуацию. Верни ТОЛЬКО валидный JSON.\n"
        f"ПОРЯДОК ПОЛЕЙ: сначала code, затем question, затем topic и reference_answer.\n"
        f"ЛИМИТЫ: code 20-40 строк, question до 900 символов, reference_answer до 600 символов.\n"
        f"Для стадии 1 и 2 поле code ОБЯЗАТЕЛЬНО и НЕ может быть пустым."
    )

    for attempt in range(5):
        try:
            raw = (await ask_chat(sys_prompt, history, prompt, temperature=0.9)).strip()
            parsed = _parse_json(raw)
            if not parsed or not (parsed.get("question") or "").strip():
                print(f"⚠️ attempt {attempt+1}: question отсутствует после парсинга")
                if attempt < 4:
                    continue
                break

            if "code" in parsed:
                parsed["code"] = _strip_hint_comments(_clean_code(parsed["code"]))
            _topic = _to_str(parsed.get("topic"))[:120]
            if not _topic:
                _topic = " ".join(_to_str(parsed.get("question")).split()[:6])[:120]
            parsed["reference_answer"] = _to_str(parsed.get("reference_answer"))
            if len(parsed["reference_answer"]) < 60:
                if attempt < 4:
                    print(f"⚠️ attempt {attempt+1}: пустой эталон (ref_len={len(parsed['reference_answer'])})")
                    continue
                parsed["reference_answer"] = (
                    f"Ответ обязан раскрыть: {_topic}. "
                    "Ожидается: входные и выходные данные, границы задачи, обработка ошибок, "
                    "способ проверки корректности результата."
                )
                print("ℹ️ эталон восстановлен из темы вопроса")
            parsed["question"] = sanitize_question(_to_str(parsed.get("question")))
            parsed["chosen_domain"] = _topic
            parsed["topic"] = _topic

            q_len = len(_to_str(parsed.get("question")))
            if q_len < 60:
                print(f"⚠️ attempt {attempt+1}: question слишком короткий ({q_len} симв.)")
                if attempt < 4:
                    continue
                break

            needs_code = stage in (1, 2)
            _code_txt = (parsed.get("code") or "").strip()
            code_len = len(_code_txt)
            code_lines = len([l for l in _code_txt.splitlines() if l.strip()])
            _min_lines = 8 if stage == 1 else 6
            if needs_code and (code_len < 200 or code_lines < _min_lines) and attempt < 4:
                print(f"⚠️ attempt {attempt+1}: stage {stage} код-огрызок (len={code_len}, lines={code_lines}, нужно ≥{_min_lines})")
                continue

            if attempt < 2:
                if stage == 1 and _lib_cur and not _code_uses_lib(parsed.get("code") or "", _lib_cur):
                    print(f"⚠️ attempt {attempt+1}: код без API {_lib_cur}")
                    continue
                if stage == 1 and not _is_review_task(parsed.get("question") or ""):
                    print(f"⚠️ attempt {attempt+1}: stage 1 не задание на поиск дефекта")
                    continue
                if stage == 2 and not _has_ai_advice(parsed.get("question") or ""):
                    print(f"⚠️ attempt {attempt+1}: stage 2 без совета ИИ")
                    continue

            if _topic and topic_repeats(_topic, _covered_areas) and attempt < 4:
                print(f"⚠️ attempt {attempt+1}: тема повторяется ({_topic}) — перегенерация")
                continue
            _blob = " ".join(str(parsed.get(k) or "") for k in ("question", "code", "reference_answer"))
            _legacy = obsolete_hits(_blob, it.language_id, getattr(it, "library_id", "") or "")
            if _legacy and attempt < 4:
                print(f"⚠️ attempt {attempt+1}: устаревший API {_legacy[:3]} — перегенерация")
                continue
            q = _repair_question(stage, parsed, it)
            q["topic"] = _topic
            q["chosen_domain"] = _topic
            print(f"🎯 stage={stage} topic={_topic}")

            # Проверка сложности для Junior

            if it.level.lower() == "junior" and stage in (1, 2) and _is_too_complex_for_junior(_to_str(q.get("question"))):

                print(f"⚠️ attempt {attempt+1}: вопрос слишком сложен для Junior, перегенерация")

                if attempt < 4:

                    continue

            print(f"✅ stage={stage} q_len={len(q.get('question') or '')} code_len={len(q.get('code') or '')} ref_len={len(q.get('reference_answer') or '')}")

            return q
        except Exception as e:
            print(f"⚠️ Generator attempt {attempt+1} error: {e}")

    # Фоллбэк по стадиям — на 1/2 всегда есть код/логи
    fallback_by_stage = {
        0: {
            "question": f"Составьте техническое задание для ИИ-копилота на разработку модуля на {it.language_id} ({it.level}, {_lib_cur or 'стандартная библиотека'}). Опишите требования, ограничения и критерии приёмки.",
            "code": "",
            "reference_answer": "Ожидается структурированное ТЗ с архитектурными требованиями и обработкой ошибок.",
            "chosen_domain": "Свободная тема",
        },
        1: {
            "question": f"Найдите скрытую логическую ошибку в следующем коде на {it.language_id}:",
            "code": f"# Production-код на {it.language_id}\n# Найдите логическую ошибку\ndef process_data(items):\n    result = []\n    for i in range(len(items) + 1):\n        result.append(items[i].upper())\n    return result",
            "reference_answer": "Ошибка: range(len(items) + 1) приводит к IndexError. Должно быть range(len(items)).",
            "chosen_domain": "Свободная тема",
        },
        2: {
            "question": f"Диагностируйте инцидент по логам. ИИ-ассистент советует 'просто перезапустить сервис'. Оцените совет:",
            "code": "ERROR 2024-01-15 14:32:01 [pool] Connection pool exhausted\nERROR 2024-01-15 14:32:02 [db] Timeout waiting for connection (30s)\nWARN 2024-01-15 14:32:05 [api] Request queue depth: 1542\nERROR 2024-01-15 14:32:10 [db] Too many connections (max: 100)",
            "reference_answer": "Исчерпан пул соединений БД. Совет ИИ неверен. Нужны: проверка утечек, таймауты, оптимизация запросов.",
            "chosen_domain": "Свободная тема",
        },
    }
    if "csharp" in (it.language_id or "").lower() or (_lib_cur or "") == "aspnet":
        fallback_by_stage[1] = {
            "question": f"Найдите скрытую логическую ошибку в следующем коде на {it.language_id}:",
            "code": "var builder = WebApplication.CreateBuilder(args);\nvar app = builder.Build();\nvar users = new List<string> { \"a\", \"b\", \"c\" };\napp.MapGet(\"/user/{i}\", (int i) => users[i]);\napp.Run();",
            "reference_answer": "Ошибка: users[i] без проверки границ → IndexOutOfRangeException при i>=3. Нужна валидация i.",
            "chosen_domain": "Свободная тема",
        }
    print(f"❌ FALLBACK stage={stage} lib={_lib_cur} level={it.level} — генерация не удалась")
    return fallback_by_stage.get(stage, fallback_by_stage[0])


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
        f"Оценивай СМЫСЛ, а не дословное совпадение с эталоном. Кандидат может выражать идеи своими словами."
    )

    clean_history = [{"role": t.role, "content": t.content} for t in it.turns]
    raw = (await ask_chat(sys_prompt, clean_history, prompt, temperature=0.4)).strip()
    if '"criterion"' in raw and '"rubric"' not in raw:
        raw = '{"rubric": [' + raw.strip().lstrip("[").rstrip("]").rstrip(",") + "]}"
        print("ℹ️ оценщик вернул голый массив рубрик — обёрнут в rubric")
    parsed = _parse_json(raw)

    # ── Попытка 1: total_score из JSON ──
    if parsed and "total_score" in parsed:
        try:
            score = int(parsed["total_score"])
            return max(0, min(100, score))
        except (ValueError, TypeError):
            pass

    # ── Попытка 2: сумма awarded из rubric[] ──
    if parsed and isinstance(parsed.get("rubric"), list):
        _sc = _rubric_score(parsed["rubric"])
        if _sc is not None:
            print(f"ℹ️ score из rubric (нормировка на max_points): {_sc}")
            return _sc

    # ── Попытка 3: regex — число после "total_score" ──
    m = re.search(r'"total_score"\s*:\s*(\d+)', raw)
    if m:
        score = int(m.group(1))
        print(f"ℹ️ score regex total_score: {score}")
        return max(0, min(100, score))

    # ── Попытка 3.5: сумма awarded из обрезанного rubric ──
    _sc = _rubric_from_text(raw)
    if _sc is not None:
        print(f"ℹ️ score из обрезанного rubric (нормировка): {_sc}")
        return _sc

    # ── Попытка 4: любое число 15-100 рядом со словом score/балл ──
    m = re.search(r'(?:score|балл|оценк)[^\d]{0,20}(\d{2,3})', raw, re.I)
    if m:
        score = int(m.group(1))
        if 15 <= score <= 100:
            print(f"ℹ️ score regex loose: {score}")
            return score

    # ── Попытка 5: повтор с жёстким требованием JSON ──
    if len((answer or "").strip()) > 80:
        try:
            _strict = prompt + "\n\nВЕРНИ ТОЛЬКО JSON: {\"rubric\": [...], \"total_score\": N}. Без markdown, без комментариев //, без текста снаружи."
            raw2 = (await ask_chat(sys_prompt, clean_history, _strict, temperature=0.2)).strip()
            p2 = _parse_json(raw2)
            if p2 and "total_score" in p2:
                try:
                    sc2 = int(p2["total_score"])
                    print(f"ℹ️ score после повторного запроса: {sc2}")
                    return max(0, min(100, sc2))
                except (ValueError, TypeError):
                    pass
            m2 = re.search(r'"total_score"\s*:\s*(\d+)', raw2)
            if m2:
                sc2 = int(m2.group(1))
                print(f"ℹ️ score regex после повтора: {sc2}")
                return max(0, min(100, sc2))
            _sc2 = _rubric_from_text(raw2)
            if _sc2 is not None:
                print(f"ℹ️ score rubric после повтора (нормировка): {_sc2}")
                return _sc2
        except Exception as _e2:
            print(f"⚠️ повтор оценщика не удался: {_e2}")
    # ── Фоллбэк: НЕ ставим 0 за содержательный ответ! ──
    answer_len = len((answer or "").strip())
    if answer_len > 80:
        print(f"⚠️ Оценщик не вернул валидный балл (answer_len={answer_len}) → дефолт 50")
        print(f"   raw[:200]={raw[:200]!r}")
        return 50
    elif answer_len > 20:
        print(f"⚠️ Короткий ответ без оценки (len={answer_len}) → 25")
        return 25
    else:
        return 10
