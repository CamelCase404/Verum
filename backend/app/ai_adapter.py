"""Обёртка над GigaChat: ask_text(system_prompt, user_prompt)."""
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
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    raw = fence.group(1) if fence else text
    body = re.search(r"\{[\s\S]*\}|\[[\s\S]*\]", raw)
    if not body:
        return None
    try:
        return json.loads(body.group(0))
    except Exception:
        return None
