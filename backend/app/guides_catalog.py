"""Курируемые реальные ресурсы по осям. ИИ выбирает и объясняет, но не придумывает URL."""

import hashlib
import json
from datetime import datetime, timedelta

from sqlalchemy import select

from . import ai_adapter
from .feed_store import SessionLocal, SkillGuides, ensure_tables

WEAK_THRESHOLD = 75
TTL_DAYS = 30

CATALOG: dict[str, list[dict]] = {
    "architecture": [
        {
            "t": "System Design Primer",
            "u": "https://github.com/donnemartin/system-design-primer",
            "kind": "course",
            "provider": "GitHub",
        },
        {
            "t": "Designing Data-Intensive Applications",
            "u": "https://dataintensive.net/",
            "kind": "book",
            "provider": "Martin Kleppmann",
        },
        {
            "t": "Microservices: плюсы и компромиссы",
            "u": "https://martinfowler.com/articles/microservices.html",
            "kind": "article",
            "provider": "martinfowler.com",
        },
        {
            "t": "AWS Builders' Library",
            "u": "https://aws.amazon.com/builders-library/",
            "kind": "article",
            "provider": "AWS",
        },
    ],
    "code_understanding": [
        {
            "t": "Google: Code Review Practices",
            "u": "https://google.github.io/eng-practices/review/",
            "kind": "course",
            "provider": "Google",
        },
        {
            "t": "OWASP Cheat Sheet Series",
            "u": "https://cheatsheetseries.owasp.org/",
            "kind": "article",
            "provider": "OWASP",
        },
        {
            "t": "Refactoring Guru: запахи кода",
            "u": "https://refactoring.guru/ru/refactoring/smells",
            "kind": "article",
            "provider": "refactoring.guru",
        },
    ],
    "prompting": [
        {
            "t": "OpenAI: Prompt Engineering",
            "u": "https://platform.openai.com/docs/guides/prompt-engineering",
            "kind": "course",
            "provider": "OpenAI",
        },
        {
            "t": "Anthropic: Prompt Engineering",
            "u": "https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview",
            "kind": "course",
            "provider": "Anthropic",
        },
        {
            "t": "Prompting Guide",
            "u": "https://www.promptingguide.ai/ru",
            "kind": "article",
            "provider": "promptingguide.ai",
        },
    ],
    "adaptability": [
        {
            "t": "Google SRE: Incident Response",
            "u": "https://sre.google/workbook/incident-response/",
            "kind": "book",
            "provider": "Google SRE",
        },
        {
            "t": "Postmortem-культура",
            "u": "https://sre.google/sre-book/postmortem-culture/",
            "kind": "book",
            "provider": "Google SRE",
        },
        {
            "t": "Atlassian: Incident Management",
            "u": "https://www.atlassian.com/incident-management",
            "kind": "article",
            "provider": "Atlassian",
        },
    ],
    "soft_skills": [
        {
            "t": "Google: Technical Writing",
            "u": "https://developers.google.com/tech-writing",
            "kind": "course",
            "provider": "Google",
        },
        {
            "t": "The Pragmatic Engineer",
            "u": "https://newsletter.pragmaticengineer.com/",
            "kind": "article",
            "provider": "Gergely Orosz",
        },
    ],
}

AXIS_LABEL = {
    "architecture": "Архитектура",
    "code_understanding": "Ревью кода ИИ",
    "prompting": "Работа с ИИ",
    "adaptability": "Адаптация",
    "soft_skills": "Soft Skills",
}


def _hash(scores: dict, gaps: list) -> str:
    return hashlib.sha256(
        json.dumps(
            {"s": scores, "g": gaps}, sort_keys=True, ensure_ascii=False
        ).encode()
    ).hexdigest()[:32]


async def get_guides(user, force: bool = False) -> dict:
    await ensure_tables()
    skills = getattr(user, "skills_data", None) or {}
    if isinstance(skills, str):
        try:
            skills = json.loads(skills)
        except Exception:
            skills = {}
    scores = {k: int(skills.get(f"competency_{k}") or 0) for k in CATALOG}
    gaps = skills.get("gaps") or []
    weak = [k for k, v in scores.items() if v < WEAK_THRESHOLD]
    h = _hash(scores, gaps)
    uid = str(getattr(user, "id", ""))

    async with SessionLocal() as db:
        row = (
            await db.execute(select(SkillGuides).where(SkillGuides.user_id == uid))
        ).scalar_one_or_none()
        fresh = (
            row
            and row.gaps_hash == h
            and (datetime.utcnow() - row.generated_at) < timedelta(days=TTL_DAYS)
        )
        if row and fresh and not force:
            return {
                "materials": row.axes or {},
                "weak_axes": weak,
                "generated_at": row.generated_at.isoformat(),
            }

    materials = {k: [dict(x) for x in CATALOG[k]] for k in weak}
    await _personalize(materials, gaps, scores)

    async with SessionLocal() as db:
        row = (
            await db.execute(select(SkillGuides).where(SkillGuides.user_id == uid))
        ).scalar_one_or_none()
        if row is None:
            row = SkillGuides(user_id=uid)
            db.add(row)
        row.axes = materials
        row.gaps_hash = h
        row.generated_at = datetime.utcnow()
        await db.commit()
        return {
            "materials": materials,
            "weak_axes": weak,
            "generated_at": row.generated_at.isoformat(),
        }


async def _personalize(materials: dict, gaps: list, scores: dict):
    if not materials or not gaps:
        return
    catalog_lines = []
    for axis, items in materials.items():
        for i, it in enumerate(items):
            catalog_lines.append(f'{axis}#{i}: {it["t"]} ({it["provider"]})')
    prompt = (
        "Пробелы кандидата по verdict ИИ:\n- " + "\n- ".join(gaps) + "\n\n"
        "Доступные материалы (используй только эти id):\n"
        + "\n".join(catalog_lines)
        + "\n\n"
        "Для каждого материала напиши одно предложение по-русски, почему он закрывает конкретный пробел. "
        'Верни строго JSON: {"why":{"axis#i":"..."}}'
    )
    data = ai_adapter.extract_json(
        await ai_adapter.ask(
            prompt, system="Ты наставник инженеров. Отвечай только JSON."
        )
    )
    why = (data or {}).get("why") if isinstance(data, dict) else None
    if not isinstance(why, dict):
        return
    for axis, items in materials.items():
        for i, it in enumerate(items):
            v = why.get(f"{axis}#{i}")
            if isinstance(v, str) and v.strip():
                it["why"] = v.strip()[:240]
