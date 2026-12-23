from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from pwdlib import PasswordHash  # <-- НОВЫЙ ИМПОРТ
from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    select,
)
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import declarative_base

from .config import settings
from .schemas import UserRole

SECRET_KEY = settings.SECRET_KEY
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 дней

# Инициализируем современный хэшер (по умолчанию использует Argon2)
password_hash = PasswordHash.recommended()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
from typing import Optional

oauth2_scheme_optional = OAuth2PasswordBearer(
    tokenUrl="/api/auth/login", auto_error=False
)

import os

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


class UserDB(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(String)  # developer / company
    full_name = Column(String)
    skills_data = Column(JSON, nullable=True)  # Сюда сохраняем отчет от ИИ
    company_name = Column(String, nullable=True)
    website = Column(String, nullable=True)
    github_username = Column(String, nullable=True)
    github_stats = Column(JSON, nullable=True)
    bio = Column(String, nullable=True)
    avatar_url = Column(String, nullable=True)
    projects = Column(JSON, nullable=True)
    job_postings = Column(JSON, nullable=True)
    last_test_at = Column(DateTime, nullable=True)
    attempts_used = Column(Integer, default=0, nullable=False)
    blocked_until = Column(DateTime, nullable=True)
    test_status = Column(String, default="none")
    pending_skills_data = Column(JSON, nullable=True)
    interview_video_url = Column(String, nullable=True)
    profile_views = Column(Integer, default=0)
    project_rate = Column(Integer, nullable=True)
    expected_salary = Column(Integer, nullable=True)
    experience_years = Column(Integer, nullable=True)
    # ── SaaS-модель (Блок 2.0) ──
    plan = Column(String(20), nullable=True)  # 'start' / 'pro' / 'enterprise' / NULL
    verifications_left = Column(Integer, default=0, nullable=True)
    tokens = Column(Integer, default=0, nullable=True)  # единый пул (Q2=C)
    subscription_until = Column(DateTime, nullable=True)
    banned = Column(Boolean, default=False, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    verification_token = Column(String(255), nullable=True)
    token_expires_at = Column(DateTime, nullable=True)
    last_verify_sent_at = Column(
        DateTime, nullable=True
    )  # антифлуд: повтор письма не чаще 60с


class Conversation(Base):
    __tablename__ = "conversations"
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("users.id"))
    developer_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)
    tokens_spent = Column(Integer, default=0)
    refund_deadline = Column(DateTime, nullable=True)


class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id"))
    sender_id = Column(Integer, ForeignKey("users.id"))
    text = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_read = Column(Boolean, default=False)


# ── SaaS-модель (Блок 2.0) ──


class Subscription(Base):
    __tablename__ = "subscriptions"
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    plan = Column(String(20), nullable=False)  # 'start' / 'pro' / 'enterprise'
    started_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    expires_at = Column(DateTime, nullable=True)
    status = Column(
        String(20), default="active", nullable=False
    )  # 'active' / 'cancelled' / 'expired'
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class Invoice(Base):
    __tablename__ = "invoices"
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    amount = Column(Integer, nullable=False)  # в рублях
    description = Column(String(255), nullable=True)
    status = Column(
        String(20), default="pending", nullable=False
    )  # 'pending' / 'paid' / 'cancelled' / 'failed'
    payment_id = Column(String(255), nullable=True)  # id от ЮKassa/CloudPayments
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    paid_at = Column(DateTime, nullable=True)


class UsageLog(Base):
    __tablename__ = "usage_logs"
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    action = Column(
        String(50), nullable=False
    )  # 'interview_start' / 'unlock_contacts' / 'overage_test' / 'overage_unlock'
    candidate_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    interview_id = Column(
        String(36), nullable=True
    )  # UUID интервью (без FK — другая таблица)
    cost = Column(
        Integer, default=0, nullable=False
    )  # 0 = из пула; 1500/5000 = overage
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class VacancyApplication(Base):
    __tablename__ = "vacancy_applications"
    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(String(50), nullable=False)
    company_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    developer_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    interview_id = Column(String(36), nullable=False)
    status = Column(String(20), default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)


class VerificationRequest(Base):
    __tablename__ = "verification_requests"
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    developer_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    status = Column(
        String(20), default="pending", nullable=False
    )  # 'pending' / 'approved' / 'rejected' / 'expired' / 'cancelled'
    reserved_credit = Column(
        Boolean, default=False, nullable=False
    )  # true = кредит зарезервирован, но не списан
    moderated_by = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    moderated_at = Column(DateTime, nullable=True)
    rejection_reason = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


async def get_db():
    async with SessionLocal() as db:
        yield db


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return password_hash.verify(plain, hashed)
    except Exception:
        return False


def get_password_hash(password: str) -> str:
    # pwdlib автоматически генерирует соль и делает хэш
    return password_hash.hash(password)


def utcnow_naive() -> datetime:
    """Naive UTC now — совместимо с колонками TIMESTAMP WITHOUT TIME ZONE."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


async def get_current_user_optional(
    token: Optional[str] = Depends(oauth2_scheme_optional),
    db: AsyncSession = Depends(get_db),
):
    if not token:
        return None
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            return None
    except JWTError:
        return None

    result = await db.execute(select(UserDB).where(UserDB.email == email))
    user = result.scalars().first()
    if user and user.banned:
        # Забаненный пользователь не считается авторизованным даже в
        # optional-эндпоинтах (search/search-jobs/публичный профиль)
        return None
    return user


async def get_current_user(
    token: str = Depends(oauth2_scheme), db: AsyncSession = Depends(get_db)
):
    from sqlalchemy import select

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    result = await db.execute(select(UserDB).where(UserDB.email == email))
    user = result.scalars().first()
    if user is None:
        raise credentials_exception
    if user.banned:
        raise HTTPException(403, "Аккаунт заблокирован")
    return user
