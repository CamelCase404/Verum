"""Кэш ленты и гайдов. Таблицы создаются лениво, без alembic."""
from datetime import datetime
from sqlalchemy import Column, String, JSON, DateTime, Integer
from . import auth as _auth

Base = _auth.Base
SessionLocal = _auth.SessionLocal
engine = getattr(_auth, "engine", None) or getattr(_auth, "async_engine", None)


class StackFeed(Base):
    __tablename__ = "stack_feed"
    stack = Column(String, primary_key=True)
    items = Column(JSON, nullable=False, default=list)
    generated_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    dead_sources = Column(JSON, nullable=True, default=list)


class SkillGuides(Base):
    __tablename__ = "skill_guides"
    user_id = Column(String, primary_key=True)
    axes = Column(JSON, nullable=False, default=dict)
    gaps_hash = Column(String, nullable=True)
    generated_at = Column(DateTime, nullable=False, default=datetime.utcnow)


_tables_ready = False


async def ensure_tables():
    global _tables_ready
    if _tables_ready:
        return
    if engine is None:
        raise RuntimeError("Не найден async engine в app.auth — сообщи имя переменной")
    async with engine.begin() as conn:
        await conn.run_sync(
            Base.metadata.create_all,
            tables=[StackFeed.__table__, SkillGuides.__table__],
        )
    _tables_ready = True
