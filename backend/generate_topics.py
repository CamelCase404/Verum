"""Генерация дополнительных кластеров тем для собеседований через GigaChat.

Курируемый каталог лежит в app/topic_catalog.py; сгенерированные темы пишутся
в app/topic_catalog_extra.json и сливаются в каталог при импорте
(app/topic_catalog.py::_load_extra_catalog). Дубликаты отсекаются и при
генерации, и при слиянии.

Темы размечаются по стадиям интервью (stages):
  0 — AI-Driven Prompting (кандидат пишет промпт для ИИ),
  1 — Ревью ИИ-кода (поиск скрытого дефекта),
  2 — Стресс-тест (инцидент, диагностируемый по логам).
Для stages=2 используется отдельный промпт-генератор сценариев аварий.

Запуск (из каталога backend/):
  .venv/bin/python generate_topics.py --languages kotlin --per-level 60
  .venv/bin/python generate_topics.py --all --per-level 80
  .venv/bin/python generate_topics.py --languages swift --levels S --stages 2
  .venv/bin/python generate_topics.py --languages kotlin --stages 01 --dry-run

--dry-run печатает темы, не записывая файл. Запись инкрементальная:
после каждого языка файл сохраняется, прерывание run не теряет результат.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.gigachat_client import ask_chat
from app.topic_catalog import TOPIC_CATALOG, _fields, _norm_topic

OUT_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "app", "topic_catalog_extra.json"
)

# Библиотеки языка для тегирования тем (id, варианты упоминания в тексте темы)
_LIB_TAGS: dict[str, list[tuple[str, tuple[str, ...]]]] = {
    "kotlin": [("compose", ("compose", "androidx", "jetpack"))],
    "swift": [("swiftui", ("swiftui",)), ("uikit", ("uikit",))],
    "js": [
        ("react", ("react",)),
        ("vue", ("vue",)),
        ("angular", ("angular",)),
        ("next", ("next.js", "nextjs", "next")),
        ("rn", ("react native", "reactnative")),
    ],
    "node": [("express", ("express",)), ("nestjs", ("nest",))],
    "python": [
        ("django", ("django",)),
        ("fastapi", ("fastapi",)),
        ("flask", ("flask",)),
        ("pandas", ("pandas",)),
        ("pytorch", ("pytorch", "torch")),
        ("tensorflow", ("tensorflow", "keras")),
    ],
    "go": [("gin", ("gin",)), ("fiber", ("fiber",))],
    "java": [("spring", ("spring",))],
    "csharp": [
        ("aspnet", ("asp.net", "aspnet", ".net")),
        ("unity", ("unity",)),
    ],
    "php": [("laravel", ("laravel",)), ("symfony", ("symfony",))],
    "sql": [("postgres", ("postgres",)), ("clickhouse", ("clickhouse",))],
    "r": [
        (
            "tidyverse",
            ("tidyverse", "dplyr", "ggplot2", "purrr", "tidyr", "shiny"),
        )
    ],
    "cpp": [("unreal", ("unreal",))],
    "gdscript": [("godot", ("godot",))],
}

_LANG_LIBS = {
    lang: ", ".join(sorted({lib for lib, _ in tags}))
    for lang, tags in _LIB_TAGS.items()
}

LEVEL_HINTS = {
    "J": "базовое применение API, типовые сценарии, без edge cases, гонок и транзакций",
    "M": "производственные нюансы: ошибки, валидация, таймауты, кэш, жизненный цикл, конкурентный доступ",
    "S": "глубокие темы: внутреннее устройство, инварианты, производительность под нагрузкой, время жизни ресурсов, trade-offs",
}

PROMPT = """Ты составляешь банк тем для технических собеседований платформы Verum.
Язык: {lang}
Уровень кандидата: {level_name} ({level})
Библиотеки/фреймворки языка: {libs}

Сгенерируй РОВНО {n} тем-механизмов для вопросов по этому языку и уровню.

Требования к каждой теме:
- конкретный механизм API, паттерн, инструмент или аспект языка (не «темы вообще»);
- 3-8 слов, на русском, одна тема = одна строка;
- без нумерации, без markdown, без пояснений и кавычек;
- сложность соответствует уровню: {level_hint};
- темы покрывают разные области языка, смысл между темами не повторяется;
- НЕ повторяй уже существующие темы (список ниже), даже другими словами.

Уже существующие темы (НЕ повторять):
{existing}

Верни только список тем — по одной на строку, без заголовков и вступлений."""

INCIDENT_PROMPT = """Ты составляешь банк тем для стресс-теста (stage 3) технических
собеседований платформы Verum: кандидат диагностирует производственную аварию по логам
и опровергает вредный совет ИИ-ассистента.
Язык: {lang}
Уровень кандидата: {level_name} ({level})
Библиотеки/фреймворки языка: {libs}

Сгенерируй РОВНО {n} тем-ИЦИДЕНТОВ — готовых сценариев аварий внутри механизмов
этого языка, которые диагностируются по логам production-системы.

Требования к каждой теме:
- формат «Инцидент: <симптом/первопричина> в <механизм>», 5-12 слов, на русском;
- одна тема = одна строка, без нумерации, без markdown и пояснений;
- классы аварий: утечки ресурсов, исчерпание пулов, дедлоки, блокировка основного
  потока/ event loop, деградация под нагрузкой, рассинхронизация состояния,
  каскадные отказы, ошибки конфигурации в production;
- первопричина должна выводиться из логов, а не быть очевидной из названия;
- сложность соответствует уровню: {level_hint};
- НЕ повторяй уже существующие темы (список ниже), даже другими словами.

Уже существующие темы (НЕ повторять):
{existing}

Верни только список тем — по одной на строку, без заголовков и вступлений."""


def _clean_line(line: str) -> str:
    t = line.strip()
    t = re.sub(r"^[-*•]\s*", "", t)
    t = re.sub(r"^\d+[.)]\s*", "", t)
    t = t.strip().strip("\"'«»").rstrip(",;.")
    return t.strip()


def _tokens(topic: str) -> set[str]:
    return {w for w in re.findall(r"[a-zа-я0-9#+]{3,}", topic.lower())}


def _is_dup(topic: str, seen_norm: set[str], seen_tokens: list[set[str]]) -> bool:
    t = _norm_topic(topic)
    if not t or t in seen_norm:
        return True
    toks = _tokens(topic)
    for other in seen_tokens:
        if not toks or not other:
            continue
        inter = len(toks & other)
        smaller = min(len(toks), len(other))
        if smaller and inter / smaller >= 0.75:
            return True
    return False


def _tag_libs(topic: str, lang: str) -> tuple[str, ...]:
    flat = re.sub(r"[^a-z0-9#+]", "", topic.lower())
    libs = []
    for lib, aliases in _LIB_TAGS.get(lang, ()):
        if any(re.sub(r"[^a-z0-9#+]", "", a) in flat for a in aliases):
            libs.append(lib)
    return tuple(libs)


def _existing_topics(lang: str) -> list[str]:
    out = []
    for e in TOPIC_CATALOG.get(lang, []):
        f = _fields(e)
        if f:
            out.append(f[0])
    return out


async def generate_for_level(lang: str, level: str, n: int, stages: str) -> list[str]:
    existing = _existing_topics(lang)
    # В промпт — не более 200 существующих тем (лимит контекста модели)
    existing_block = "\n".join(f"- {t}" for t in existing[:200]) or "- (пока нет)"
    prompt_fn = INCIDENT_PROMPT if stages == "2" else PROMPT
    prompt = prompt_fn.format(
        lang=lang,
        level=level,
        level_name={"J": "Junior", "M": "Middle", "S": "Senior"}[level],
        libs=_LANG_LIBS.get(lang, "не заданы"),
        n=n,
        level_hint=LEVEL_HINTS[level],
        existing=existing_block,
    )
    raw = await ask_chat(
        "Ты — редактор технического банка вопросов. Отвечай ровно списком тем, "
        "по одной на строку, без нумерации и пояснений.",
        [],
        prompt,
        temperature=0.9,
    )
    topics = []
    for line in (raw or "").splitlines():
        t = _clean_line(line)
        if 8 <= len(t) <= 110:
            topics.append(t)
    return topics


def _save(out_path: str, data: dict) -> None:
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)


async def run(
    languages: list[str], per_level: int, levels: list[str], stages: str, dry: bool
) -> None:
    # Текущее состояние extra-файла (ранее сгенерированное уже слито в каталог
    # при импорте, но храним файл как источник для инкрементальной дозаписи)
    existing_file: dict[str, list] = {}
    if os.path.exists(OUT_PATH):
        try:
            with open(OUT_PATH, encoding="utf-8") as f:
                existing_file = json.load(f)
        except Exception as e:
            print(f"⚠️ Не удалось прочитать {OUT_PATH}: {e}")

    total_new = 0
    for lang in languages:
        if lang not in TOPIC_CATALOG and lang not in _LIB_TAGS:
            print(f"⚠️ Язык {lang} не поддерживается — пропуск")
            continue
        seen_norm: set[str] = set()
        seen_tokens: list[set[str]] = []
        # Дедупликация против всего каталога (курируемый + extra + файл)
        for t in _existing_topics(lang):
            seen_norm.add(_norm_topic(t))
            seen_tokens.append(_tokens(t))
        for e in existing_file.get(lang, []):
            try:
                t = str(e[0])
                seen_norm.add(_norm_topic(t))
                seen_tokens.append(_tokens(t))
            except Exception:
                continue

        collected: list[tuple[str, str]] = []
        for level in levels:
            try:
                topics = await generate_for_level(lang, level, per_level, stages)
            except Exception as e:
                print(f"⚠️ {lang}/{level}: генерация не удалась: {e}")
                continue
            fresh = []
            for t in topics:
                if _is_dup(t, seen_norm, seen_tokens):
                    continue
                seen_norm.add(_norm_topic(t))
                seen_tokens.append(_tokens(t))
                fresh.append((t, level))
            print(f"  {lang}/{level}: получено {len(topics)}, новых {len(fresh)}")
            collected.extend(fresh)

        if not collected:
            continue
        entries = [[t, lv, list(_tag_libs(t, lang)), stages] for t, lv in collected]
        if dry:
            print(f"\n=== {lang} ({len(entries)} тем) ===")
            for t, lv, libs, st in entries:
                print(f"  [{lv}|{st}] {t}" + (f"  ({', '.join(libs)})" if libs else ""))
        else:
            merged = existing_file.setdefault(lang, [])
            merged_norm = {_norm_topic(str(e[0])) for e in merged}
            added = 0
            for t, lv, libs, st in entries:
                if _norm_topic(t) in merged_norm:
                    continue
                merged.append([t, lv, libs, st])
                merged_norm.add(_norm_topic(t))
                added += 1
            _save(OUT_PATH, existing_file)
            total_new += added
            print(f"  💾 {lang}: записано {added} тем (файл сохранён)")

    if dry:
        print("\n(dry-run — файл не записан)")
        return
    if total_new:
        total = sum(len(v) for v in existing_file.values())
        print(f"\n✅ новых тем: {total_new}; всего в extra-файле: {total}")
    else:
        print("Нет новых тем — файл не изменён")


def main() -> None:
    parser = argparse.ArgumentParser(description="Генерация тем для topic_catalog")
    parser.add_argument(
        "--languages", help="Список языков через запятую (kotlin,swift)"
    )
    parser.add_argument("--all", action="store_true", help="Все поддерживаемые языки")
    parser.add_argument(
        "--levels", default="JMS", help="Уровни: J, M, S (по умолчанию все)"
    )
    parser.add_argument(
        "--stages",
        default="012",
        help="Теги стадий для сгенерированных тем: 0/1/2 (по умолчанию все). "
        "Значение '2' включает промпт-генератор инцидентов.",
    )
    parser.add_argument(
        "--per-level", type=int, default=60, help="Тем на уровень (по умолчанию 60)"
    )
    parser.add_argument(
        "--dry-run", action="store_true", help="Печатать темы, не записывать"
    )
    args = parser.parse_args()

    levels = [l.upper() for l in args.levels.split(",") if l.upper() in "JMS"]
    if not levels:
        print("Нет корректных уровней (используйте J, M, S)")
        sys.exit(1)
    stages = "".join(sorted(ch for ch in args.stages if ch in "012")) or "012"

    if args.all:
        languages = sorted(set(list(TOPIC_CATALOG.keys()) + list(_LIB_TAGS.keys())))
    elif args.languages:
        languages = [l.strip().lower() for l in args.languages.split(",") if l.strip()]
    else:
        print("Укажите --languages или --all")
        sys.exit(1)

    # ts — алиас js, генерировать отдельно смысла нет
    languages = ["js" if l == "ts" else l for l in languages]
    asyncio.run(run(languages, args.per_level, levels, stages, args.dry_run))


if __name__ == "__main__":
    main()
