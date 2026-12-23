import os
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import (
    UsageLog,
    UserDB,
    VerificationRequest,
    get_current_user,
    get_db,
    utcnow_naive,
)
from ..interview_store import get as get_interview


def _delete_video_file(video_url: str | None):
    if not video_url:
        return
    try:
        # Защита от path traversal: удаляем только файлы внутри uploads/
        uploads_dir = os.path.realpath("uploads")
        filename = os.path.basename(video_url.lstrip("/").replace("uploads/", ""))
        filepath = os.path.realpath(os.path.join(uploads_dir, filename))
        if not filepath.startswith(uploads_dir + os.sep):
            print(f"  ⚠️ Подозрительный путь видео, пропуск: {video_url}")
            return
        if os.path.exists(filepath):
            os.remove(filepath)
            print(f"  🗑️ Видео удалено: {filepath}")
        else:
            print(f"  ℹ️ Видео не найдено: {filepath}")
    except Exception as e:
        print(f"  ⚠️ Не удалось удалить {video_url}: {e}")


router = APIRouter(prefix="/api/admin", tags=["admin"])


def require_admin(user: UserDB = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(403, "Только для администратора")
    return user


@router.get("/pending")
async def get_pending(
    admin: UserDB = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """On-Demand: показывает только активные verification_requests."""
    res = await db.execute(
        select(VerificationRequest)
        .where(VerificationRequest.status == "pending")
        .order_by(VerificationRequest.created_at.asc())
    )
    reqs = res.scalars().all()
    items = []
    for r in reqs:
        d_res = await db.execute(select(UserDB).where(UserDB.id == r.developer_id))
        dev = d_res.scalars().first()
        if not dev:
            continue
        c_res = await db.execute(select(UserDB).where(UserDB.id == r.company_id))
        comp = c_res.scalars().first()
        chat_history = []
        it_id = (
            (dev.pending_skills_data or {}).get("interview_id")
            if dev.pending_skills_data
            else None
        )
        if it_id:
            it = await get_interview(it_id)
            if it:
                chat_history = [
                    {"role": t.role, "content": t.content} for t in it.turns
                ]
        elif dev.pending_skills_data and dev.pending_skills_data.get("chat_history"):
            chat_history = dev.pending_skills_data["chat_history"]
        items.append(
            {
                "id": r.id,
                "developer_id": dev.id,
                "company_id": comp.id if comp else None,
                "company_name": comp.full_name if comp else "—",
                "full_name": dev.full_name,
                "email": dev.email,
                "video_url": dev.interview_video_url,
                "skills": dev.pending_skills_data or dev.skills_data,
                "chat_history": chat_history,
                "timecode_markers": None,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
        )
    return items


@router.post("/approve/{request_id}")
async def approve(
    request_id: int,
    admin: UserDB = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Approve VerificationRequest: списать 1 верификацию, открыть контакты."""
    # Блокировка строки запроса: параллельные approve/reject сериализуются,
    # второй увидит status != pending и не спишет кредит повторно.
    r_res = await db.execute(
        select(VerificationRequest)
        .where(VerificationRequest.id == request_id)
        .with_for_update()
    )
    req = r_res.scalars().first()
    if not req:
        raise HTTPException(404, "Запрос не найден")
    if req.status != "pending":
        raise HTTPException(400, f"Запрос уже в статусе {req.status}")

    d_res = await db.execute(select(UserDB).where(UserDB.id == req.developer_id))
    dev = d_res.scalars().first()
    c_res = await db.execute(select(UserDB).where(UserDB.id == req.company_id))
    comp = c_res.scalars().first()
    if not dev or not comp:
        raise HTTPException(404, "Пользователь не найден")
    from ..config import settings as _st

    needs_charge = (
        _st.ENFORCE_LIMITS
        and comp.role == "company"
        and comp.plan != "enterprise"
        and not req.reserved_credit
    )
    if needs_charge:
        # Блокировка компании под списанием — защита от конкурентных списаний
        comp_res = await db.execute(
            select(UserDB).where(UserDB.id == comp.id).with_for_update()
        )
        comp = comp_res.scalars().first()
        if (comp.verifications_left or 0) <= 0:
            raise HTTPException(402, "Недостаточно верификаций. Пополните план.")

    now = utcnow_naive()
    req.status = "approved"
    req.moderated_by = admin.id
    req.moderated_at = now

    if needs_charge:
        comp.verifications_left -= 1
    req.reserved_credit = False

    # Перенести pending_skills_data → skills_data (одобрено)
    if dev.pending_skills_data:
        interview_id = dev.pending_skills_data.get("interview_id")
        job_id = dev.pending_skills_data.get("job_id")

        # 1. Приоритет: company_id из pending_skills_data (сохранён в auth.py)
        company_id = dev.pending_skills_data.get("company_id")

        # 2. Если нет — ищем по вакансии
        if not company_id and job_id:
            _comp_res = await db.execute(
                select(UserDB).where(
                    UserDB.role == "company", UserDB.job_postings.isnot(None)
                )
            )
            for _c in _comp_res.scalars().all():
                if any(
                    str(_j.get("id")) == str(job_id) for _j in (_c.job_postings or [])
                ):
                    company_id = _c.id
                    break

        # 3. Fallback на компанию из VerificationRequest
        if not company_id:
            company_id = comp.id

        # Создаём/обновляем VacancyApplication
        if job_id:
            from ..auth import Conversation, VacancyApplication

            ex_app = await db.execute(
                select(VacancyApplication).where(
                    VacancyApplication.job_id == job_id,
                    VacancyApplication.developer_id == dev.id,
                )
            )
            existing_app = ex_app.scalars().first()
            if existing_app:
                existing_app.status = "approved"
            else:
                db.add(
                    VacancyApplication(
                        job_id=job_id,
                        company_id=company_id,
                        developer_id=dev.id,
                        interview_id=interview_id,
                        status="approved",
                    )
                )

            # Автоматически разблокируем чат (компания уже заплатила верификацию)
            ex_conv = await db.execute(
                select(Conversation).where(
                    Conversation.company_id == comp.id,
                    Conversation.developer_id == dev.id,
                )
            )
            existing_conv = ex_conv.scalars().first()
            if not existing_conv:
                db.add(
                    Conversation(
                        company_id=comp.id,
                        developer_id=dev.id,
                        tokens_spent=1,  # Маркер разблокировки (не реальный токен)
                    )
                )
            elif existing_conv.tokens_spent == 0:
                existing_conv.tokens_spent = 1

        dev.skills_data = dev.pending_skills_data
        dev.pending_skills_data = None
        dev.test_status = "approved"

        # Логируем использование (кредит списан/зарезервирован выше у comp)
        db.add(
            UsageLog(
                company_id=comp.id,
                action="unlock_contacts",
                candidate_id=dev.id,
                interview_id=interview_id,
                cost=1 if needs_charge else 0,
            )
        )

        dev.blocked_until = now + timedelta(days=180)
        dev.attempts_used = 0

    _delete_video_file(dev.interview_video_url)
    dev.interview_video_url = None
    await db.commit()
    return {"status": "ok", "verifications_left": comp.verifications_left}


@router.post("/reject/{request_id}")
async def reject(
    request_id: int,
    admin: UserDB = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Reject: кредит не списывается, кандидат банится."""
    r_res = await db.execute(
        select(VerificationRequest)
        .where(VerificationRequest.id == request_id)
        .with_for_update()
    )
    req = r_res.scalars().first()
    if not req:
        raise HTTPException(404, "Запрос не найден")
    if req.status != "pending":
        raise HTTPException(400, f"Запрос уже в статусе {req.status}")

    d_res = await db.execute(select(UserDB).where(UserDB.id == req.developer_id))
    dev = d_res.scalars().first()
    c_res = await db.execute(select(UserDB).where(UserDB.id == req.company_id))
    comp = c_res.scalars().first()
    from ..config import settings as _st

    now = utcnow_naive()
    req.status = "rejected"
    req.moderated_by = admin.id
    req.moderated_at = now
    req.rejection_reason = "Читерство / нарушение правил"
    if req.reserved_credit:
        if (
            _st.ENFORCE_LIMITS
            and comp
            and comp.role == "company"
            and comp.plan != "enterprise"
        ):
            comp_res = await db.execute(
                select(UserDB).where(UserDB.id == comp.id).with_for_update()
            )
            comp = comp_res.scalars().first()
            comp.verifications_left = (comp.verifications_left or 0) + 1
        req.reserved_credit = False
    if dev:
        dev.banned = True
        dev.test_status = "rejected"
        dev.pending_skills_data = None
        _delete_video_file(dev.interview_video_url)
        dev.interview_video_url = None
    await db.commit()
    return {"status": "ok"}
