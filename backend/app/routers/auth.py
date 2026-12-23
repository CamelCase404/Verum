import glob
import os
import re
import secrets
import shutil
import smtplib
import uuid
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from email.utils import make_msgid
from pathlib import Path
from typing import Optional

import magic
from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    HTTPException,
    Request,
    UploadFile,
)
from pydantic import BaseModel
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import (
    UserDB,
    VerificationRequest,
    create_access_token,
    get_current_user,
    get_current_user_optional,
    get_db,
    get_password_hash,
    utcnow_naive,
    verify_password,
)
from ..config import settings
from ..interview_store import get as get_interview
from ..interview_store import save as save_interview
from ..schemas import Token, UpdateProfileReq, UserProfile, UserRegister


def _client_key(request: Request) -> str:
    """Реальный IP клиента за nginx/docker: иначе все пользователи получают
    один IP шлюза и делят общий лимит запросов.

    Приоритет — X-Real-IP: nginx выставляет его из $remote_addr, клиент его
    не подделает. X-Forwarded-For может содержать подставленное клиентом
    значение (nginx лишь дописывает реальный IP в конец), поэтому используется
    только как запасной источник.
    """
    xri = request.headers.get("x-real-ip", "")
    if xri:
        return xri.strip()
    xff = request.headers.get("x-forwarded-for", "")
    if xff:
        return xff.split(",")[0].strip()
    return get_remote_address(request)


limiter = Limiter(key_func=_client_key)

# Dummy-хэш для выравнивания времени ответа, когда email не существует
# (защита от timing-based email-енумерации через /login)
_DUMMY_HASH = get_password_hash(secrets.token_urlsafe(24))

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginReq(BaseModel):
    email: str
    password: str


@router.post("/register", response_model=Token)
@limiter.limit("5/minute")
async def register(
    request: Request,
    background_tasks: BackgroundTasks,
    data: UserRegister,
    db: AsyncSession = Depends(get_db),
):
    if data.role.value == "admin":
        raise HTTPException(403, "Регистрация с ролью admin недоступна")

    result = await db.execute(select(UserDB).where(UserDB.email == data.email))
    existing = result.scalars().first()
    if existing:
        raise HTTPException(400, "Email already registered")

    user = UserDB(
        email=data.email,
        hashed_password=get_password_hash(data.password),
        role=data.role.value,
        full_name=data.full_name,
    )

    # Генерируем токен для почты
    token_verify = secrets.token_urlsafe(32)
    user.verification_token = token_verify
    user.token_expires_at = utcnow_naive() + timedelta(hours=24)

    db.add(user)
    await db.commit()
    await db.refresh(user)

    # Отправляем письмо в фоне
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token_verify}"
    body = f"Привет, {user.full_name}!\n\nПодтвердите вашу почту для завершения регистрации на платформе Verum.\nСсылка действительна 24 часа.\n\n{verify_url}\n\nЕсли вы не регистрировались, просто проигнорируйте это письмо."
    background_tasks.add_task(
        send_email, user.email, "Подтверждение почты на Verum", body
    )

    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}


@router.post("/login", response_model=Token)
@limiter.limit("5/minute")
async def login(request: Request, data: LoginReq, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(UserDB).where(UserDB.email == data.email))
    user = result.scalars().first()
    if not user:
        # Проверяем пароль против dummy-хэша — время ответа одинаково
        verify_password(data.password, _DUMMY_HASH)
        raise HTTPException(401, "Incorrect email or password")
    if not verify_password(data.password, user.hashed_password):
        raise HTTPException(401, "Incorrect email or password")
    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}


def _stack_rank(all_skills: list, my: dict) -> int | None:
    """Позиция среди разработчиков ТОГО ЖЕ стека: сколько верифицированных
    имеют балл строго выше + 1. Pending/Reject и другие стеки не участвуют.
    Одинаковый балл делит место (спортивная нумерация)."""
    my = my or {}
    my_score = my.get("total_score_100") or 0
    my_stack = str(my.get("stack_id") or "").strip().lower()
    if not my_score or not my_stack:
        return None
    if (my.get("final_grade") or "") in ("", "Reject"):
        return None
    better = 0
    for sd in all_skills:
        sd = sd or {}
        if (sd.get("final_grade") or "") in ("", "Reject"):
            continue
        if str(sd.get("stack_id") or "").strip().lower() != my_stack:
            continue
        if (sd.get("total_score_100") or 0) > my_score:
            better += 1
    return better + 1


@router.get("/me", response_model=UserProfile)
async def me(
    user: UserDB = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    # Место в топе: внутри своего стека, среди верифицированных
    rank = None
    if user.skills_data and user.skills_data.get("total_score_100"):
        _res = await db.execute(
            select(UserDB.skills_data).where(UserDB.skills_data.isnot(None))
        )
        rank = _stack_rank([row[0] for row in _res.all()], user.skills_data)

    return UserProfile(
        id=user.id,
        email=user.email,
        role=user.role,
        full_name=user.full_name,
        skills=user.skills_data,
        company_name=user.company_name,
        website=user.website,
        github_username=user.github_username,
        github_stats=user.github_stats,
        bio=user.bio,
        avatar_url=user.avatar_url,
        projects=user.projects,
        job_postings=user.job_postings,
        last_test_at=user.last_test_at,
        test_status=user.test_status,
        interview_video_url=user.interview_video_url,
        attempts_used=user.attempts_used or 0,
        blocked_until=user.blocked_until,
        profile_views=user.profile_views or 0,
        top_rank=rank,
        project_rate=user.project_rate,
        expected_salary=user.expected_salary,
        experience_years=user.experience_years or 0,
        plan=user.plan,
        verifications_left=user.verifications_left,
        tokens=user.tokens,
        subscription_until=user.subscription_until,
        banned=bool(user.banned),
        is_verified=bool(user.is_verified),
    )


class SearchRequest(BaseModel):
    grade: Optional[str] = None
    stack: Optional[str] = None
    language: Optional[str] = None
    library: Optional[str] = None
    job_id: Optional[str] = None
    min_salary: Optional[int] = None


class CandidateProfile(BaseModel):
    id: int
    full_name: str
    email: str
    final_grade: str
    total_score: int
    stack: str
    language: str
    summary: str
    match_score: int = 0
    estimated_salary: int = 0
    github_stars: int = 0
    avatar_url: str | None = None
    project_rate: int | None = None
    expected_salary: int | None = None
    is_unlocked: bool = False


@router.post("/search", response_model=list[CandidateProfile])
async def search_candidates(
    req: SearchRequest,
    user: UserDB | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(UserDB).where(
            UserDB.role == "developer",
            UserDB.skills_data.isnot(None),
            UserDB.banned == False,
        )
    )
    users = result.scalars().all()

    unlocked_devs = set()
    if user and user.role == "company":
        from ..auth import Conversation

        # Берем ID всех, с кем есть чат (значит, токены уже списаны или это Enterprise)
        conv_res = await db.execute(
            select(Conversation.developer_id).where(Conversation.company_id == user.id)
        )
        unlocked_devs = {row[0] for row in conv_res.fetchall()}

    results = []
    for u in users:
        data = u.skills_data
        if not data:
            continue

        match = True
        # Уровень (грейд) должен совпадать точно (junior != middle)
        if req.grade and data.get("final_grade", "").lower() != req.grade.lower():
            match = False
        # Стек ищем по вхождению, разбивая фильтр на части (чтобы Data / ML находило data)
        if req.stack:
            req_stack_parts = [
                p.strip().lower()
                for p in req.stack.replace("/", " ").split()
                if p.strip()
            ]
            cand_stack = data.get("stack_id", "").lower()
            if not any(
                part in cand_stack or cand_stack in part for part in req_stack_parts
            ):
                match = False
        # Язык ищем в списке языков кандидата
        if req.language:
            cand_langs = [
                l.strip().lower() for l in data.get("language_id", "").split(",")
            ]
            if req.language.lower() not in cand_langs:
                match = False

        # Библиотека
        if req.library:
            cand_lib = data.get("library_id", "").lower()
            if req.library.lower() != cand_lib:
                match = False

        if match:
            score = data.get("total_score_100", 0)
            grade = data.get("final_grade", "Reject")
            cand_stack = data.get("stack_id", "").lower()

            base_salaries = {
                "Junior": 60000,
                "Middle": 150000,
                "Senior": 250000,
                "Reject": 0,
            }
            base_salary = base_salaries.get(grade, 0)
            score_modifier = 0.8 + (score / 100) * 0.5
            test_salary = base_salary * score_modifier
            gh_stats = u.github_stats or {}
            stars = gh_stats.get("total_stars", 0)
            github_bonus = min(stars * 1000, 30000)
            estimated_salary = int(test_salary + github_bonus)

            # Фильтр по минимальной зарплате (используем expected_salary, если он указан)
            if req.min_salary:
                effective_salary = u.expected_salary or estimated_salary
                if effective_salary < req.min_salary:
                    continue

            match_score = 0
            if user and user.role == "company" and user.job_postings:
                target_job = None
                if req.job_id:
                    target_job = next(
                        (
                            j
                            for j in user.job_postings
                            if str(j.get("id")) == str(req.job_id)
                        ),
                        None,
                    )
                if not target_job:
                    # Если вакансия не выбрана, берем последнюю внутреннюю
                    internal_jobs = [
                        j for j in user.job_postings if not j.get("is_external")
                    ]
                    if internal_jobs:
                        target_job = internal_jobs[-1]

                if target_job:
                    job_stack = target_job.get("stack", "").lower()
                    job_level = target_job.get("level", "").lower()
                    job_salary_str = target_job.get("salary", "")
                    cand_grade = grade.lower()

                    # 1. Балл за тест (макс 40)
                    match_score += int((score / 100) * 40)

                    # 2. Совпадение стека (макс 20)
                    if job_stack and cand_stack:
                        if job_stack == cand_stack:
                            match_score += 20
                        elif job_stack in cand_stack or cand_stack in job_stack:
                            match_score += 10

                    # 3. Совпадение уровня (макс 25)
                    levels = ["junior", "middle", "senior"]
                    if job_level in levels and cand_grade in levels:
                        diff = abs(levels.index(job_level) - levels.index(cand_grade))
                        if diff == 0:
                            match_score += 25
                        elif diff == 1:
                            match_score += 10

                    # 4. Совпадение языков (макс 15)
                    job_langs = [
                        l.strip().lower()
                        for l in str(target_job.get("languages", "")).split(",")
                        if l.strip()
                    ]
                    cand_langs = [
                        l.strip().lower()
                        for l in data.get("language_id", "").split(",")
                        if l.strip()
                    ]
                    if job_langs and cand_langs:
                        overlap = set(job_langs).intersection(set(cand_langs))
                        if overlap:
                            match_score += 15

                    # 4. Библиотека (макс 10)
                    job_lib = target_job.get("libraries", "").lower()
                    cand_lib = data.get("library_id", "").lower()
                    if job_lib and cand_lib and job_lib == cand_lib:
                        match_score += 10

                    # 5. Зарплата (макс 5)
                    if job_salary_str and u.expected_salary:
                        salary_nums = [
                            int(n)
                            for n in re.findall(r"\d+", job_salary_str.replace(" ", ""))
                        ]
                        if salary_nums:
                            max_job_salary = max(salary_nums)
                            if u.expected_salary <= max_job_salary:
                                match_score += 5
            else:
                match_score = int(score)

            results.append(
                CandidateProfile(
                    id=u.id,
                    full_name=u.full_name,
                    email=(u.email if (u.id in unlocked_devs) else ""),
                    final_grade=grade,
                    total_score=score,
                    stack=data.get("stack_id", ""),
                    language=data.get("language_id", ""),
                    summary=data.get("summary", ""),
                    match_score=min(100, match_score),
                    estimated_salary=estimated_salary,
                    github_stars=stars,
                    avatar_url=u.avatar_url,
                    project_rate=u.project_rate,
                    expected_salary=u.expected_salary,
                    is_unlocked=(u.id in unlocked_devs),
                )
            )
    results.sort(key=lambda x: (x.match_score, x.total_score), reverse=True)
    return results


class SkillsReport(BaseModel):
    chat_history: Optional[list[dict]] = None

    final_grade: Optional[str] = None
    total_score_100: Optional[int] = None
    stack_id: Optional[str] = None
    language_id: Optional[str] = None
    library_id: Optional[str] = None
    summary: Optional[str] = None
    stages: Optional[list[dict]] = None
    strengths: Optional[list[str]] = None
    gaps: Optional[list[str]] = None
    recommendation: Optional[str] = None
    competency_architecture: Optional[int] = None
    competency_code_understanding: Optional[int] = None
    competency_prompting: Optional[int] = None
    competency_adaptability: Optional[int] = None
    competency_soft_skills: Optional[int] = None
    interview_id: Optional[str] = None  # Добавили для поиска видео
    rejected: Optional[bool] = False
    job_id: Optional[str] = None
    skill_comments: Optional[list[dict]] = None
    top_strengths: Optional[list[str]] = None
    top_gaps: Optional[list[str]] = None
    ai_resume: Optional[str] = None


@router.post("/skills")
@limiter.limit("10/minute")
async def save_skills(
    request: Request,
    report: SkillsReport,
    user: UserDB = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if user.role != "developer":
        raise HTTPException(403, "Only developers")
    new_id = report.model_dump().get("interview_id")
    if not new_id:
        raise HTTPException(400, "interview_id обязателен")

    _it_sec = await get_interview(new_id)
    if not _it_sec or (_it_sec.user_id is not None and _it_sec.user_id != user.id):
        raise HTTPException(403, "Интервью не принадлежит вам")
    if not _it_sec.finished:
        raise HTTPException(409, "Интервью не завершено")

    # Учёт попытки — до генерации отчёта и отдельным коммитом: если
    # build_final_report упадёт (503 от GigaChat), попытка уже списана
    # и не будет списана повторно при ретрае (флаг attempt_registered).
    if not _it_sec.attempt_registered:
        user.attempts_used = (user.attempts_used or 0) + 1
        _it_sec.attempt_registered = True
        await save_interview(_it_sec)
    user.last_test_at = utcnow_naive()
    await db.commit()

    from .interview_analytics import build_final_report

    final_report = await build_final_report(_it_sec)
    profile = final_report.model_dump()
    profile["interview_id"] = _it_sec.id
    profile["job_id"] = _it_sec.job_id
    profile["library_id"] = _it_sec.library_id
    profile["stack_id"] = _it_sec.stack_id
    profile["language_id"] = _it_sec.language_id

    chat_history = [{"role": t.role, "content": t.content} for t in _it_sec.turns]

    if final_report.rejected:
        user.test_status = "rejected"
        user.pending_skills_data = None
        user.interview_video_url = None
        try:
            _it_sec.rejected = True
            _it_sec.finished = True
            await save_interview(_it_sec)
        except Exception as e:
            print(f"  ⚠️ Не удалось обновить interview rejected: {e}")
        files = glob.glob(f"uploads/{_it_sec.id}_*")
        for f in files:
            try:
                os.remove(f)
                print(f"  🗑️ Удалено видео для Reject-интервью: {f}")
            except Exception as e:
                print(f"  ⚠️ Не удалось удалить видео {f}: {e}")
        if (user.attempts_used or 0) >= 3:
            user.blocked_until = utcnow_naive() + timedelta(days=180)
    else:
        profile["chat_history"] = chat_history
        user.pending_skills_data = profile
        user.test_status = "pending"
        _job_id = profile.get("job_id")
        _company_id = user.id
        if _job_id:
            _comp_res = await db.execute(
                select(UserDB).where(
                    UserDB.role == "company", UserDB.job_postings.isnot(None)
                )
            )
            for _c in _comp_res.scalars().all():
                if any(
                    str(_j.get("id")) == str(_job_id) for _j in (_c.job_postings or [])
                ):
                    _company_id = _c.id
                    break
            profile["company_id"] = _company_id
            user.pending_skills_data = profile
            from ..auth import VacancyApplication

            _ex_app = await db.execute(
                select(VacancyApplication).where(
                    VacancyApplication.job_id == _job_id,
                    VacancyApplication.developer_id == user.id,
                )
            )
            if not _ex_app.scalars().first():
                db.add(
                    VacancyApplication(
                        job_id=_job_id,
                        company_id=_company_id,
                        developer_id=user.id,
                        interview_id=_it_sec.id,
                        status="pending",
                    )
                )
                print(f"  ✅ Создан VacancyApplication (pending) для job_id={_job_id}")
        _existing = await db.execute(
            select(VerificationRequest).where(
                VerificationRequest.developer_id == user.id,
                VerificationRequest.status == "pending",
            )
        )
        if not _existing.scalars().first():
            db.add(
                VerificationRequest(
                    company_id=_company_id,
                    developer_id=user.id,
                    status="pending",
                    reserved_credit=False,
                )
            )
            print(
                f"  ✅ Создан VerificationRequest для user_id={user.id} (company_id={_company_id})"
            )
        files = glob.glob(f"uploads/{_it_sec.id}_*")
        if files:
            user.interview_video_url = f"/{files[0].replace(os.sep, '/')}"
    await db.commit()
    return {"status": "ok"}


@router.delete("/me")
async def delete_account(
    user: UserDB = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    """Полное удаление аккаунта и всех связанных данных."""
    from sqlalchemy import delete, or_

    from ..auth import (
        Conversation,
        Message,
        UsageLog,
        VacancyApplication,
        VerificationRequest,
    )
    from ..interview_store import DBInterview, DBTurn
    from ..interview_store import SessionLocal as InterviewSession

    # 1. Сначала удаляем сообщения (чтобы не нарушать внешние ключи)
    await db.execute(delete(Message).where(Message.sender_id == user.id))

    # Находим все чаты пользователя и удаляем их
    user_conv_res = await db.execute(
        select(Conversation.id).where(
            or_(
                Conversation.company_id == user.id, Conversation.developer_id == user.id
            )
        )
    )
    conv_ids = [r[0] for r in user_conv_res.fetchall()]
    if conv_ids:
        await db.execute(delete(Message).where(Message.conversation_id.in_(conv_ids)))
        await db.execute(delete(Conversation).where(Conversation.id.in_(conv_ids)))

    # 2. Удаляем отклики на вакансии, запросы на проверку и логи
    await db.execute(
        delete(VacancyApplication).where(
            or_(
                VacancyApplication.company_id == user.id,
                VacancyApplication.developer_id == user.id,
            )
        )
    )
    await db.execute(
        delete(VerificationRequest).where(
            or_(
                VerificationRequest.company_id == user.id,
                VerificationRequest.developer_id == user.id,
            )
        )
    )
    await db.execute(delete(UsageLog).where(UsageLog.company_id == user.id))

    # 3. Удаляем интервью и ответы (они в другой БД-сессии)
    async with InterviewSession() as idb:
        res = await idb.execute(
            select(DBInterview.id).where(DBInterview.user_id == user.id)
        )
        it_ids = [r[0] for r in res.fetchall()]
        if it_ids:
            await idb.execute(delete(DBTurn).where(DBTurn.interview_id.in_(it_ids)))
            await idb.execute(delete(DBInterview).where(DBInterview.id.in_(it_ids)))
        await idb.commit()

    # 3.5. Удаляем загруженные файлы: видео интервью и аватар
    def _delete_upload(path_url: str | None):
        if not path_url:
            return
        try:
            uploads_dir = os.path.realpath("uploads")
            name = os.path.basename(path_url.lstrip("/").replace("uploads/", ""))
            fp = os.path.realpath(os.path.join(uploads_dir, name))
            if fp.startswith(uploads_dir + os.sep) and os.path.exists(fp):
                os.remove(fp)
        except Exception as e:
            print(f"  ⚠️ Не удалось удалить файл {path_url}: {e}")

    for _iid in it_ids:
        for _f in glob.glob(f"uploads/{_iid}_*"):
            try:
                os.remove(_f)
            except Exception as e:
                print(f"  ⚠️ Не удалось удалить видео {_f}: {e}")
    _delete_upload(user.avatar_url)

    # 4. Удаляем самого пользователя
    await db.delete(user)
    await db.commit()

    return {"status": "ok"}


@router.put("/profile")
async def update_profile(
    data: UpdateProfileReq,
    user: UserDB = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.full_name is not None:
        user.full_name = data.full_name
    if data.bio is not None:
        user.bio = data.bio
    if data.avatar_url is not None:
        user.avatar_url = data.avatar_url
    if data.projects is not None:
        user.projects = data.projects
    if data.project_rate is not None:
        user.project_rate = data.project_rate
    if data.expected_salary is not None:
        user.expected_salary = data.expected_salary
    if data.website is not None:
        user.website = data.website
    if data.experience_years is not None:
        user.experience_years = data.experience_years
    await db.commit()
    return {"status": "ok"}


@router.post("/upload-avatar")
@limiter.limit("10/minute")
async def upload_avatar(
    request: Request,
    file: UploadFile = File(...),
    user: UserDB = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _safe_name = Path(file.filename).name if file.filename else ""
    ext = _safe_name.split(".")[-1].lower() if "." in _safe_name else ""
    if ext not in {"jpg", "jpeg", "png", "webp", "gif"}:
        raise HTTPException(400, "Только изображения (jpg, png, webp, gif)")
    file_head = await file.read(2048)
    await file.seek(0)
    if not magic.from_buffer(file_head, mime=True).startswith("image/"):
        raise HTTPException(400, "Файл не является изображением")
    os.makedirs("uploads/avatars", exist_ok=True)
    filename = f"{uuid.uuid4()}.{ext}"
    filepath = f"uploads/avatars/{filename}"
    with open(filepath, "wb") as buffer:
        _total = 0
        while True:
            _chunk = file.file.read(1024 * 1024)
            if not _chunk:
                break
            _total += len(_chunk)
            if _total > 10 * 1024 * 1024:
                buffer.close()
                try:
                    os.remove(filepath)
                except Exception:
                    pass
                raise HTTPException(413, "Изображение больше 10 МБ")
            buffer.write(_chunk)
    user.avatar_url = f"{settings.BACKEND_URL}/uploads/avatars/{filename}"
    await db.commit()
    return {"url": user.avatar_url}


@router.post("/upload-image")
@limiter.limit("10/minute")
async def upload_image(
    request: Request,
    file: UploadFile = File(...),
    user: UserDB = Depends(get_current_user),
):
    _safe_name = Path(file.filename).name if file.filename else ""
    ext = _safe_name.split(".")[-1].lower() if "." in _safe_name else ""
    if ext not in {"jpg", "jpeg", "png", "webp", "gif"}:
        raise HTTPException(400, "Только изображения")

    file_head = await file.read(2048)
    await file.seek(0)
    if not magic.from_buffer(file_head, mime=True).startswith("image/"):
        raise HTTPException(400, "Файл не является изображением")

    os.makedirs("uploads/images", exist_ok=True)
    filename = f"{uuid.uuid4()}.{ext}"
    filepath = f"uploads/images/{filename}"
    with open(filepath, "wb") as buffer:
        _total = 0
        while True:
            _chunk = file.file.read(1024 * 1024)
            if not _chunk:
                break
            _total += len(_chunk)
            if _total > 10 * 1024 * 1024:
                buffer.close()
                try:
                    os.remove(filepath)
                except Exception:
                    pass
                raise HTTPException(413, "Изображение больше 10 МБ")
            buffer.write(_chunk)
    return {"url": f"{settings.BACKEND_URL}/uploads/images/{filename}"}


class UpdateJobsReq(BaseModel):
    job_postings: list[dict]


@router.put("/jobs")
async def update_jobs(
    data: UpdateJobsReq,
    user: UserDB = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if user.role != "company":
        raise HTTPException(403, "Только для компаний")
    user.job_postings = data.job_postings
    await db.commit()
    return {"status": "ok"}


class SearchJobReq(BaseModel):
    stack: Optional[str] = None
    level: Optional[str] = None
    format: Optional[str] = None
    min_salary: Optional[int] = None


@router.post("/search-jobs")
async def search_jobs(
    req: SearchJobReq,
    user: UserDB | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(UserDB).where(UserDB.role == "company", UserDB.job_postings.isnot(None))
    )
    companies = result.scalars().all()

    matched_jobs = []
    for comp in companies:
        for job in comp.job_postings:
            match = True
            # Умный поиск по стеку (вхождение)
            if req.stack and req.stack.lower() not in job.get("stack", "").lower():
                match = False
            # Строгий поиск по уровню (Junior ищет Junior)
            if req.level and req.level.lower() != job.get("level", "").lower():
                match = False
            # Поиск по формату
            if req.format and req.format.lower() != job.get("format", "").lower():
                match = False

            # Умный поиск по зарплате (берём нижнюю границу диапазона)
            if req.min_salary:
                salary_str = str(job.get("salary", "0"))
                numbers = re.findall(
                    r"\d+", salary_str.replace(" ", "").replace("\xa0", "")
                )
                if numbers:
                    job_salary = int(numbers[0])
                    if job_salary < req.min_salary:
                        match = False
                else:
                    match = False  # Если зарплата не указана, а фильтр стоит - не показываем

            if match:
                matched_jobs.append(
                    {
                        **job,
                        "company_name": comp.full_name,
                        "company_id": comp.id,
                        "company_avatar": comp.avatar_url,
                    }
                )

    # ─── Фильтр: только вакансии, созданные за последние 24 часа ───
    from datetime import datetime as _dt
    from datetime import timedelta as _td
    from datetime import timezone as _tz

    _cutoff = _dt.now(_tz.utc) - _td(hours=24)

    def _is_fresh(j: dict) -> bool:
        ca = j.get("created_at")
        if not ca:
            return False
        try:
            s = (
                ca.replace("Z", "+00:00")
                if isinstance(ca, str) and ca.endswith("Z")
                else ca
            )
            dt = _dt.fromisoformat(s)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=_tz.utc)
            return dt >= _cutoff
        except Exception:
            return False

    matched_jobs = [j for j in matched_jobs if _is_fresh(j)]

    # Сортировка: свежие сверху
    matched_jobs.sort(key=lambda j: j.get("created_at") or "", reverse=True)

    # Не больше 50 штук за раз
    return matched_jobs[:50]


# Дедуп просмотров: считаем не больше 1 просмотра в день на пару (viewer_id, target_id)
_profile_views_cache: dict[tuple[int, int], str] = {}


def _today_str() -> str:
    from datetime import date

    return date.today().isoformat()


@router.get("/user/{user_id}", response_model=UserProfile)
async def get_public_profile(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: UserDB | None = Depends(get_current_user_optional),
):
    result = await db.execute(select(UserDB).where(UserDB.id == user_id))
    user = result.scalars().first()
    if not user:
        raise HTTPException(404, "User not found")
    if user.banned:
        raise HTTPException(404, "Профиль недоступен")

    # Считаем просмотр не больше 1 раза в день от одной компании
    if current_user and current_user.id != user.id and current_user.role == "company":
        today = _today_str()
        key = (current_user.id, user.id)
        if _profile_views_cache.get(key) != today:
            user.profile_views = (user.profile_views or 0) + 1
            _profile_views_cache[key] = today
            # Простая очистка старых записей, чтобы dict не рос бесконечно
            if len(_profile_views_cache) > 50000:
                for k in list(_profile_views_cache.keys()):
                    if _profile_views_cache[k] != today:
                        del _profile_views_cache[k]
            await db.commit()
            await db.refresh(user)

    # Место в топе стека (сколько разработчиков того же стека имеют балл выше + 1)
    rank = None
    if user.skills_data and user.skills_data.get("total_score_100"):
        _res = await db.execute(
            select(UserDB.skills_data).where(UserDB.skills_data.isnot(None))
        )
        rank = _stack_rank([row[0] for row in _res.all()], user.skills_data)

    is_unlocked = False
    if current_user and current_user.id != user.id and current_user.role == "company":
        from ..auth import Conversation

        conv_res = await db.execute(
            select(Conversation).where(
                Conversation.company_id == current_user.id,
                Conversation.developer_id == user.id,
            )
        )
        conv = conv_res.scalars().first()
        if conv and (conv.tokens_spent > 0 or current_user.plan == "enterprise"):
            is_unlocked = True

    is_owner = current_user is not None and current_user.id == user.id
    is_admin = current_user is not None and current_user.role == "admin"
    # Внутренние SaaS/античит-поля видны только владельцу и админу —
    # анонимам и чужим компаниям они не нужны (и не должны утекать).
    show_internal = is_owner or is_admin
    safe_skills = user.skills_data
    # История чата видна: владельцу, админу, открывшей компании, после approve
    can_see_chat = is_owner or is_admin or is_unlocked
    if not can_see_chat and current_user and current_user.role == "company":
        _vr = await db.execute(
            select(VerificationRequest).where(
                VerificationRequest.company_id == current_user.id,
                VerificationRequest.developer_id == user.id,
                VerificationRequest.status == "approved",
            )
        )
        can_see_chat = _vr.scalars().first() is not None
    if safe_skills and not can_see_chat:
        safe_skills = {k: v for k, v in safe_skills.items() if k != "chat_history"}

    return UserProfile(
        id=user.id,
        email=user.email if is_owner else "",
        role=user.role,
        full_name=user.full_name,
        skills=safe_skills,
        company_name=user.company_name,
        website=user.website,
        github_username=user.github_username,
        github_stats=user.github_stats,
        bio=user.bio,
        avatar_url=user.avatar_url,
        projects=user.projects,
        job_postings=user.job_postings,
        last_test_at=user.last_test_at,
        test_status=user.test_status,
        interview_video_url=(
            user.interview_video_url if (is_owner or is_admin) else None
        ),
        attempts_used=(user.attempts_used or 0) if show_internal else 0,
        blocked_until=user.blocked_until if show_internal else None,
        profile_views=user.profile_views or 0,
        top_rank=rank,
        project_rate=user.project_rate,
        expected_salary=user.expected_salary,
        experience_years=user.experience_years or 0,
        plan=user.plan if show_internal else None,
        verifications_left=user.verifications_left if show_internal else None,
        tokens=user.tokens if show_internal else None,
        subscription_until=user.subscription_until if show_internal else None,
        banned=bool(user.banned) if show_internal else False,
        is_verified=bool(user.is_verified),
        is_unlocked=is_unlocked,
    )


class VerifyEmailReq(BaseModel):
    token: str


def send_email(to_email: str, subject: str, text_body: str, html_body: str = None):
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        print("❌ SMTP не настроен в .env")
        return False
    try:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = settings.SMTP_USER
        msg["To"] = to_email
        msg["Reply-To"] = settings.SMTP_USER
        msg["Message-ID"] = make_msgid(domain="verumskills.ru")

        # Текстовая версия
        msg.set_content(text_body)

        # HTML-версия (помогает обходить спам-фильтры)
        if html_body:
            msg.add_alternative(html_body, subtype="html")

        # Поддержка как 465 (SSL), так и 587 (STARTTLS) портов
        if settings.SMTP_PORT == 465:
            with smtplib.SMTP_SSL(
                settings.SMTP_HOST,
                settings.SMTP_PORT,
                timeout=10,
                local_hostname="mail.verumskills.ru",
            ) as server:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
        else:
            with smtplib.SMTP(
                settings.SMTP_HOST,
                settings.SMTP_PORT,
                timeout=10,
                local_hostname="mail.verumskills.ru",
            ) as server:
                server.starttls()  # Обязательно для 587 порта
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)

        print(f"📧 Письмо успешно отправлено на {to_email}")
        return True
    except Exception as e:
        print(f"❌ Ошибка отправки письма на {to_email}: {e}")
        return False


@router.post("/send-verify-email")
async def send_verify_email(
    user: UserDB = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    if user.is_verified:
        return {"status": "ok", "message": "Почта уже подтверждена"}

    # ── Антифлуд: не чаще 1 письма в 60 секунд ──
    now = utcnow_naive()
    if user.last_verify_sent_at:
        elapsed = (now - user.last_verify_sent_at).total_seconds()
        if elapsed < 60:
            retry_after = int(60 - elapsed)
            raise HTTPException(
                status_code=429,
                detail={
                    "message": f"Подождите {retry_after}с перед повторной отправкой",
                    "retry_after": retry_after,
                },
            )
    token = secrets.token_urlsafe(32)
    user.verification_token = token
    user.token_expires_at = utcnow_naive() + timedelta(hours=24)
    user.last_verify_sent_at = now
    await db.commit()

    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    body = f"""Привет, {user.full_name}!

Пожалуйста, подтвердите вашу почту для завершения регистрации на платформе Verum.
Ссылка действительна 24 часа.

{verify_url}

Если вы не регистрировались, просто проигнорируйте это письмо.
"""
    html_body = f"""
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; background-color: #f4f2ee; border-radius: 12px;">
        <div style="background-color: #ffffff; padding: 30px; border-radius: 12px; border: 1px solid #e4e1db; text-align: center;">
            <h2 style="color: #1e4d3a; margin-top: 0;">Добро пожаловать в Верум!</h2>
            <p style="color: #56575d; font-size: 15px; line-height: 1.5;">Привет, <b>{user.full_name}</b>!</p>
            <p style="color: #56575d; font-size: 15px; line-height: 1.5;">Пожалуйста, подтвердите вашу почту, чтобы получить доступ к личному кабинету и платформе.</p>
            <div style="margin: 30px 0;">
                <a href="{verify_url}" style="background-color: #1e4d3a; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; display: inline-block;">Подтвердить почту</a>
            </div>
            <p style="color: #8e8f95; font-size: 13px; margin-bottom: 0;">Ссылка действительна 24 часа. Если вы не регистрировались, просто проигнорируйте это письмо.</p>
        </div>
    </div>
    """

    if not send_email(
        user.email, "Подтверждение почты на платформе Верум", body, html_body
    ):
        raise HTTPException(500, "Не удалось отправить письмо. Проверьте логи сервера.")
    return {"status": "ok"}


@router.post("/verify-email")
async def verify_email(req: VerifyEmailReq, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(UserDB).where(UserDB.verification_token == req.token)
    )
    user = result.scalars().first()

    if not user:
        raise HTTPException(400, "Неверный токен подтверждения")
    if user.token_expires_at and user.token_expires_at < utcnow_naive():
        raise HTTPException(400, "Срок действия токена истек. Запросите новое письмо.")

    user.is_verified = True
    user.verification_token = None
    user.token_expires_at = None
    await db.commit()
    return {"status": "ok", "message": "Почта успешно подтверждена"}
