from __future__ import annotations

import os
import uuid
from dataclasses import dataclass, field
from typing import Optional

from sqlalchemy import JSON, Boolean, Column, ForeignKey, Integer, String, Text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import declarative_base, relationship

from .schemas import Level

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://verum_user:verum_password_secure_change_me@db:5432/verum_db",
)
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)
engine = create_async_engine(DATABASE_URL, echo=False)
SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


class DBInterview(Base):
    __tablename__ = "interviews"
    id = Column(String, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=True)
    level = Column(String)
    stack_id = Column(String)
    language_id = Column(String)
    stage = Column(Integer, default=0)
    finished = Column(Boolean, default=False)
    rejected = Column(Boolean, default=False)
    reject_reason = Column(String, nullable=True)
    attempt_registered = Column(Boolean, default=False, nullable=False)
    timecode_markers = Column(JSON, nullable=True)
    job_id = Column(String(50), nullable=True)
    library_id = Column(String(100), nullable=True)
    turns = relationship(
        "DBTurn",
        back_populates="interview",
        cascade="all, delete-orphan",
        order_by="DBTurn.id",
    )


class DBTurn(Base):
    __tablename__ = "turns"
    id = Column(Integer, primary_key=True, autoincrement=True)
    interview_id = Column(String, ForeignKey("interviews.id"))
    role = Column(String)
    content = Column(Text)
    seconds_spent = Column(Integer, default=0)
    score = Column(Integer, nullable=True)
    reference_data = Column(JSON, nullable=True)
    interview = relationship("DBInterview", back_populates="turns")


@dataclass
class TurnData:
    role: str
    content: str
    seconds_spent: int = 0
    score: Optional[int] = None
    reference_data: Optional[dict] = None


@dataclass
class Interview:
    id: str
    level: Level
    stack_id: str
    language_id: str
    user_id: int | None = None
    job_id: str | None = None
    library_id: str | None = None
    stage: int = 0
    finished: bool = False
    rejected: bool = False
    reject_reason: Optional[str] = None
    attempt_registered: bool = False
    turns: list[TurnData] = field(default_factory=list)


async def create(
    level: Level,
    stack_id: str,
    language_id: str,
    user_id: int | None = None,
    job_id: str | None = None,
    library_id: str | None = None,
) -> Interview:
    async with SessionLocal() as db:
        new_it = DBInterview(
            id=str(uuid.uuid4()),
            user_id=user_id,
            level=level,
            stack_id=stack_id,
            language_id=language_id,
            job_id=job_id,
            library_id=library_id,
        )
        db.add(new_it)
        await db.commit()
        await db.refresh(new_it)
        interview_id = new_it.id
    return await get(interview_id)


async def get(interview_id: str) -> Optional[Interview]:
    from sqlalchemy import select

    async with SessionLocal() as db:
        result = await db.execute(
            select(DBInterview).where(DBInterview.id == interview_id)
        )
        db_it = result.scalars().first()
        if not db_it:
            return None

        turns_result = await db.execute(
            select(DBTurn)
            .where(DBTurn.interview_id == interview_id)
            .order_by(DBTurn.id)
        )
        turns_db = turns_result.scalars().all()

        turns = [
            TurnData(
                role=t.role,
                content=t.content,
                seconds_spent=t.seconds_spent,
                score=getattr(t, "score", None),
                reference_data=getattr(t, "reference_data", None),
            )
            for t in turns_db
        ]
        return Interview(
            id=db_it.id,
            user_id=getattr(db_it, "user_id", None),
            job_id=getattr(db_it, "job_id", None),
            library_id=getattr(db_it, "library_id", None),
            level=db_it.level,
            stack_id=db_it.stack_id,
            language_id=db_it.language_id,
            stage=db_it.stage,
            finished=db_it.finished,
            rejected=db_it.rejected,
            reject_reason=db_it.reject_reason,
            attempt_registered=bool(getattr(db_it, "attempt_registered", False)),
            turns=turns,
        )


async def save(interview: Interview):
    from sqlalchemy import select

    async with SessionLocal() as db:
        result = await db.execute(
            select(DBInterview).where(DBInterview.id == interview.id)
        )
        db_it = result.scalars().first()
        if db_it:
            db_it.stage = interview.stage
            db_it.finished = interview.finished
            db_it.rejected = interview.rejected
            db_it.reject_reason = interview.reject_reason
            db_it.attempt_registered = interview.attempt_registered
            db_it.job_id = interview.job_id
            db_it.library_id = interview.library_id

            # Инкрементальное Append-Only сохранение, защищающее историю
            existing_result = await db.execute(
                select(DBTurn)
                .where(DBTurn.interview_id == interview.id)
                .order_by(DBTurn.id)
            )
            existing_turns = existing_result.scalars().all()
            existing_count = len(existing_turns)

            for i, t in enumerate(interview.turns):
                if i >= existing_count:
                    db.add(
                        DBTurn(
                            interview_id=interview.id,
                            role=t.role,
                            content=t.content,
                            seconds_spent=t.seconds_spent,
                            score=getattr(t, "score", None),
                            reference_data=getattr(t, "reference_data", None),
                        )
                    )
            await db.commit()
