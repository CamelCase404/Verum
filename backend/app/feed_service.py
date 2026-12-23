"""Сбор реальных RSS/Atom, дедуп, свежесть, отбор. ИИ только ранжирует/пересказывает."""

import asyncio
import html
import re
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import urlparse
from xml.etree import ElementTree as ET

import httpx
from sqlalchemy import select

from . import ai_adapter
from .feed_sources import feeds_for, norm_stack, relevant
from .feed_store import SessionLocal, StackFeed, ensure_tables

TTL_HOURS = 72
MAX_AGE_DAYS = 14
UA = "VerumFeed/1.0 (+https://verumskills.ru)"


def _strip(t: str | None) -> str:
    if not t:
        return ""
    t = re.sub(r"<[^>]+>", " ", t)
    return html.unescape(re.sub(r"\s+", " ", t)).strip()


def _parse_date(v: str | None):
    if not v:
        return None
    try:
        return parsedate_to_datetime(v).astimezone(timezone.utc)
    except Exception:
        pass
    try:
        return datetime.fromisoformat(v.replace("Z", "+00:00")).astimezone(timezone.utc)
    except Exception:
        return None


def _parse_feed(xml_text: str, url: str) -> list[dict]:
    out = []
    try:
        root = ET.fromstring(xml_text)
    except Exception:
        return out
    tag = root.tag.lower()
    ns = {"a": "http://www.w3.org/2005/Atom"}
    if "feed" in tag:
        entries = root.findall("a:entry", ns) or root.findall("entry")
        for e in entries:

            def g(name):
                el = e.find(f"a:{name}", ns)
                if el is None:
                    el = e.find(name)
                return el

            link_el = g("link")
            link = ""
            if link_el is not None:
                link = link_el.get("href") or (link_el.text or "")
            title = _strip(g("title").text if g("title") is not None else "")
            summary = _strip(
                (g("summary").text if g("summary") is not None else "")
                or (g("content").text if g("content") is not None else "")
            )
            date_el = g("published") if g("published") is not None else g("updated")
            published = _parse_date(date_el.text if date_el is not None else None)
            if title and link:
                out.append(
                    {
                        "title": title,
                        "url": link.strip(),
                        "summary": summary[:400],
                        "published_at": published.isoformat() if published else None,
                        "source": urlparse(link).netloc or urlparse(url).netloc,
                    }
                )
    else:
        for it in root.iter("item"):
            title = _strip(it.findtext("title"))
            link = (it.findtext("link") or "").strip()
            summary = _strip(it.findtext("description"))
            published = _parse_date(
                it.findtext("pubDate")
                or it.findtext("{http://purl.org/dc/elements/1.1/}date")
            )
            if title and link:
                out.append(
                    {
                        "title": title,
                        "url": link,
                        "summary": summary[:400],
                        "published_at": published.isoformat() if published else None,
                        "source": urlparse(link).netloc or urlparse(url).netloc,
                    }
                )
    return out


async def _fetch(client: httpx.AsyncClient, url: str):
    try:
        r = await client.get(
            url, timeout=12, follow_redirects=True, headers={"User-Agent": UA}
        )
        if r.status_code != 200:
            print(f"[feed] {url} -> HTTP {r.status_code}")
            return url, []
        parsed = _parse_feed(r.text, url)
        if not parsed:
            print(f"[feed] {url} -> пустой фид (формат не распознан)")
        return url, parsed
    except Exception as e:
        print(f"[feed] {url} -> {type(e).__name__}: {e}")
        return url, []


async def collect(stack: str, limit: int = 5) -> tuple[list[dict], list[str]]:
    urls = feeds_for(stack)
    if not urls:
        return [], []
    dead: list[str] = []
    items: list[dict] = []
    async with httpx.AsyncClient() as client:
        for url, batch in await asyncio.gather(*[_fetch(client, u) for u in urls]):
            if not batch:
                dead.append(url)
            items.extend(batch)

    seen, uniq = set(), []
    cutoff = datetime.now(timezone.utc) - timedelta(days=MAX_AGE_DAYS)
    for it in items:
        key = it["url"].split("?")[0].rstrip("/")
        if key in seen:
            continue
        seen.add(key)
        if it["published_at"]:
            try:
                if datetime.fromisoformat(it["published_at"]) < cutoff:
                    continue
            except Exception:
                pass
        if not relevant(stack, it["title"], it.get("summary", "")):
            continue
        uniq.append(it)

    uniq.sort(key=lambda x: x["published_at"] or "", reverse=True)
    pool = uniq[:25]
    if not pool:
        return [], dead

    picked = await _ai_pick(stack, pool, limit)
    return (picked or pool[:limit]), dead


async def _ai_pick(stack: str, pool: list[dict], limit: int):
    listing = "\n".join(
        f'{i}. {it["title"]} — {it["source"]}' for i, it in enumerate(pool)
    )
    prompt = (
        f"Стек разработчика: {stack}. Ниже реальные заголовки свежих публикаций.\n"
        f"Выбери {limit} самых полезных именно для этого стека и для каждого напиши "
        f"одно короткое предложение по-русски: что нового и зачем читать.\n"
        f'Верни строго JSON: {{"items":[{{"i":<номер>,"summary":"..."}}]}}\n\n{listing}'
    )
    data = ai_adapter.extract_json(
        await ai_adapter.ask(
            prompt, system="Ты технический редактор. Отвечай только JSON."
        )
    )
    if not isinstance(data, dict) or not isinstance(data.get("items"), list):
        return None
    out = []
    for row in data["items"][:limit]:
        try:
            it = dict(pool[int(row["i"])])
        except Exception:
            continue
        s = row.get("summary")
        if isinstance(s, str) and s.strip():
            it["summary"] = s.strip()[:300]
        it["ai_curated"] = True
        out.append(it)
    return out or None


async def get_stack_feed(
    stack: str | None, limit: int = 5, force: bool = False
) -> dict:
    await ensure_tables()
    key = norm_stack(stack) or "general"
    async with SessionLocal() as db:
        row = (
            await db.execute(select(StackFeed).where(StackFeed.stack == key))
        ).scalar_one_or_none()
        fresh = row and (datetime.utcnow() - row.generated_at) < timedelta(
            hours=TTL_HOURS
        )
        if row and fresh and not force:
            return _payload(row, key)

    items, dead = await collect(key, limit)
    async with SessionLocal() as db:
        row = (
            await db.execute(select(StackFeed).where(StackFeed.stack == key))
        ).scalar_one_or_none()
        if row is None:
            row = StackFeed(stack=key)
            db.add(row)
        if items:
            row.items = items
            row.generated_at = datetime.utcnow()
        else:
            if row.items is None:
                row.items = []
            # ничего не собрали — ретрай через час, а не через 72ч
            row.generated_at = datetime.utcnow() - timedelta(hours=TTL_HOURS - 1)
            print(f"[feed] stack={key}: пусто, мёртвые источники: {dead}")
        row.dead_sources = dead
        await db.commit()
        await db.refresh(row)
        return _payload(row, key)


def _payload(row: StackFeed, key: str) -> dict:
    return {
        "stack": key,
        "items": row.items or [],
        "generated_at": row.generated_at.isoformat() if row.generated_at else None,
        "next_refresh_at": (
            (row.generated_at + timedelta(hours=TTL_HOURS)).isoformat()
            if row.generated_at
            else None
        ),
        "ai_curated": any(i.get("ai_curated") for i in (row.items or [])),
        "dead_sources": row.dead_sources or [],
    }
