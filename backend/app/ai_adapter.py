"""Обёртка над GigaChat. Сигнатура: ask_text(system_prompt, user_prompt)."""
import json
import re
from .gigachat_client import ask_text


async def ask(prompt: str, system: str | None = None) -> str | None:
    try:
        return await ask_text(system or "Ты помощник. Отвечай только JSON.", prompt)
    except Exception as e:
        print(f"[feed] GigaChat недоступен: {e}")
        return None


def extract_json(text: str | None):
    if not text:
        return None
    m = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    raw = m.group(1) if m else text
    m2 = re.search(r"\{[\s\S]*\}|\[[\s\S]*\]", raw)
    if not m2:
        return None
    try:
        return json.loads(m2.group(0))
    except Exception:
        return None
