"""Тонкая обёртка над существующим GigaChat-клиентом.
Если вызвать не удалось — возвращаем None, и сервис работает без ИИ (без выдуманных данных)."""
import asyncio
import inspect
import importlib

_CANDIDATE_MODULES = ("app.gigachat_client", "app.gigachat", "app.ai")
_HINTS = ("chat", "ask", "complete", "generate", "send", "request", "message")


def _find_callable():
    for name in _CANDIDATE_MODULES:
        try:
            mod = importlib.import_module(name)
        except Exception:
            continue
        for attr in dir(mod):
            if attr.startswith("_"):
                continue
            fn = getattr(mod, attr)
            if inspect.isfunction(fn) and any(h in attr.lower() for h in _HINTS):
                return fn
            if inspect.isclass(fn) and any(h in attr.lower() for h in _HINTS):
                for m in ("chat", "ask", "complete", "generate", "send"):
                    inst_m = getattr(fn, m, None)
                    if callable(inst_m):
                        try:
                            return getattr(fn(), m)
                        except Exception:
                            continue
    return None


async def ask(prompt: str, system: str | None = None) -> str | None:
    fn = _find_callable()
    if fn is None:
        return None
    messages = ([{"role": "system", "content": system}] if system else []) + [
        {"role": "user", "content": prompt}
    ]
    for payload in (prompt, messages):
        try:
            res = fn(payload)
            if inspect.isawaitable(res):
                res = await asyncio.wait_for(res, timeout=45)
            if isinstance(res, str) and res.strip():
                return res
            if isinstance(res, dict):
                for k in ("content", "text", "answer", "result"):
                    if isinstance(res.get(k), str):
                        return res[k]
        except Exception:
            continue
    return None


def extract_json(text: str | None):
    if not text:
        return None
    import json, re
    m = re.search(r"\{[\s\S]*\}|\[[\s\S]*\]", text)
    if not m:
        return None
    try:
        return json.loads(m.group(0))
    except Exception:
        return None
