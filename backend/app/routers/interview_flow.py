from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import UserDB, get_current_user, get_db, utcnow_naive
from ..interview_store import TurnData, create, get, save
from ..schemas import (
    AnswerRequest,
    AnswerResponse,
    StartInterviewRequest,
    StartInterviewResponse,
)
from .auth import limiter
from .interview_agents import _evaluate_answer, _generate_pure_question

router_flow = APIRouter()


async def _register_rejected_attempt(user_id: int, it):
    """Фиксирует отвергнутую попытку сразу, не дожидаясь /auth/skills."""
    from datetime import timedelta

    from sqlalchemy import select as _sel

    from ..auth import SessionLocal
    from ..auth import UserDB as _UD

    it.finished, it.rejected = True, True
    it.attempt_registered = True
    await save(it)

    async with SessionLocal() as db:
        _u_res = await db.execute(_sel(_UD).where(_UD.id == user_id))
        _u = _u_res.scalars().first()
        if not _u:
            return
        _u.attempts_used = (_u.attempts_used or 0) + 1
        _u.last_test_at = utcnow_naive()
        _u.test_status = "rejected"
        # Маркер, чтобы save_skills не инкрементировал попытку повторно
        _u.pending_skills_data = {"interview_id": it.id}
        _u.interview_video_url = None
        if _u.attempts_used >= 3:
            _u.blocked_until = utcnow_naive() + timedelta(days=180)
        await db.commit()
        print(
            f"  🚫 Отказ: attempts_used={_u.attempts_used}, "
            f"blocked={'да' if _u.attempts_used >= 3 else 'нет'}"
        )


async def _register_completed_attempt(user_id: int, interview_id: str):
    """Списывает попытку при успешном завершении интервью — на сервере,
    не дожидаясь клиентского вызова /auth/skills (его могли не вызвать:
    закрытие вкладки, 503 при генерации отчёта)."""
    from datetime import timedelta

    from sqlalchemy import select as _sel

    from ..auth import SessionLocal
    from ..auth import UserDB as _UD

    async with SessionLocal() as db:
        _u_res = await db.execute(_sel(_UD).where(_UD.id == user_id))
        _u = _u_res.scalars().first()
        if not _u:
            return
        _u.attempts_used = (_u.attempts_used or 0) + 1
        _u.last_test_at = utcnow_naive()
        # Маркер: save_skills не инкрементирует попытку повторно
        _u.pending_skills_data = {"interview_id": interview_id}
        if _u.attempts_used >= 3:
            _u.blocked_until = utcnow_naive() + timedelta(days=180)
        await db.commit()
        print(
            f"  ✅ Завершено: attempts_used={_u.attempts_used}, "
            f"blocked={'да' if _u.attempts_used >= 3 else 'нет'}"
        )


def _ensure_prompt_task(q_data: dict, stage: int) -> dict:
    """Этап 0: задание ВСЕГДА требует написать промпт для ИИ, а не код."""
    if stage == 0:
        q = (q_data.get("question") or "").strip()
        if "промпт" not in q.lower():
            q_data["question"] = (
                q
                + "\n\nНапишите промпт для ИИ-ассистента, который реализует описанный механизм."
            )
    return q_data


from .interview_constants import (
    STAGE0_QUESTIONS,
    STAGE1_QUESTIONS,
    STAGE2_QUESTIONS,
    STAGE_NAMES,
    TOTAL_QUESTIONS,
)


def _normalize_lang(lang: str) -> str:
    lang = lang.strip().lower()
    mapping = {
        "javascript": "js",
        "js": "js",
        "typescript": "ts",
        "ts": "ts",
        "html5": "html",
        "html": "html",
        "css3": "css",
        "css": "css",
        "reactjs": "react",
        "react": "react",
        "vuejs": "vue",
        "vue": "vue",
        "c#": "csharp",
        "cs": "csharp",
        "csharp": "csharp",
        "node.js": "node",
        "nodejs": "node",
        "node": "node",
        "next.js": "next",
        "nextjs": "next",
        "next": "next",
        "fastapi": "fastapi",
        "django": "django",
        "go": "go",
        "golang": "go",
        "python": "python",
        "java": "java",
        "sql": "sql",
    }
    return mapping.get(lang, lang)


@router_flow.post("/start", response_model=StartInterviewResponse)
@limiter.limit("10/minute")
async def start(
    request: Request,
    req: StartInterviewRequest,
    user: UserDB = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StartInterviewResponse:

    # ── нормализация stack/language_ids/level под каталог ──
    try:
        import re as _re

        from .catalog import STACKS as _CAT_STACKS

        def _ck(v):
            return _re.sub(r"[^a-z0-9]", "", str(v or "").lower())

        _by_stack, _name2id, _all = {}, {}, set()
        for _st in _CAT_STACKS:
            _ids = []
            for _l in _st.languages:
                _lid = _ck(_l.id)
                _ids.append(_lid)
                _all.add(_lid)
                _name2id[_ck(_l.name)] = _lid
                _name2id[_lid] = _lid
            _by_stack[_ck(_st.id)] = _ids
        _alias = {
            "typescript": "ts",
            "tscript": "ts",
            "javascript": "js",
            "ecmascript": "js",
            "py": "python",
            "golang": "go",
            "c#": "csharp",
            "c_sharp": "csharp",
            "dotnet": "csharp",
            "aspnet": "csharp",
            "flutter": "dart",
            "ios": "swift",
            "rails": "ruby",
            "laravel": "php",
        }
        _sk = _ck(req.stack_id)
        if _sk not in _by_stack:
            for _k in _by_stack:
                if _sk and (_sk in _k or _k in _sk):
                    _sk = _k
                    break
        if _sk in _by_stack:
            req.stack_id = _sk
        _norm = []
        for _raw in req.language_ids or []:
            _k = _ck(_raw)
            _c = _alias.get(_k, _k)
            _lid = (
                _name2id.get(_c)
                or _name2id.get(_k)
                or (_c if _c in _all else None)
                or (_k if _k in _all else None)
            )
            if not _lid:
                for _nk, _v in _name2id.items():
                    if len(_k) >= 2 and (_k in _nk or _nk in _k):
                        _lid = _v
                        break
            if not _lid and _by_stack.get(_sk):
                _lid = _by_stack[_sk][0]
            if _lid and _lid not in _norm:
                _norm.append(_lid)
        if _norm:
            req.language_ids = _norm
        if isinstance(req.level, str):
            req.level = {
                "junior": "Junior",
                "middle": "Middle",
                "senior": "Senior",
            }.get(req.level.strip().lower(), req.level)
        print(
            f"🎯 start нормализовано: stack={req.stack_id} langs={req.language_ids} level={req.level}"
        )
    except Exception as _e:
        print("⚠️ start normalize:", _e)
    # ── Лимиты стека: языки и библиотеки ──
    try:
        from .catalog import STACKS as _STACKS

        _st = next((x for x in _STACKS if x.id == req.stack_id), None)
        if _st:
            _max_l = getattr(_st, "max_languages", 4) or 4
            if len(req.language_ids) > _max_l:
                req.language_ids = req.language_ids[:_max_l]
                print(f"✂️ языки обрезаны до {_max_l} (стек {req.stack_id})")
            _avail = {
                lib.id
                for lg in _st.languages
                if lg.id in req.language_ids
                for lib in (lg.libraries or [])
            }
            _max_lib = getattr(_st, "max_libraries", 3) or 3
            if _max_lib == 0:
                req.library_id = None
            elif req.library_id:
                _kept = [
                    x
                    for x in dict.fromkeys(x.strip() for x in req.library_id.split(","))
                    if x in _avail
                ]
                req.library_id = ",".join(_kept[:_max_lib]) or None
            elif req.library_id and req.library_id not in _avail:
                print(
                    f"⚠️ библиотека {req.library_id} не относится к выбранным языкам — сброшена"
                )
                req.library_id = None
    except Exception as _e:
        print("⚠️ stack limits:", _e)

    if user.role != "developer":
        raise HTTPException(403, "Собеседование доступно только для разработчиков")
    is_job_test = bool(req.job_id)

    if is_job_test:
        comp_res = await db.execute(
            select(UserDB).where(
                UserDB.role == "company", UserDB.job_postings.isnot(None)
            )
        )
        target_job = None
        for comp in comp_res.scalars().all():
            for job in comp.job_postings:
                if str(job.get("id")) == str(req.job_id):
                    target_job = job
                    break
            if target_job:
                break

        if target_job:
            job_stack_str = target_job.get("stack", "").lower()
            expected_stack = {
                "mobile (ios)": "mobile",
                "mobile (android)": "mobile",
                "frontend": "frontend",
                "backend": "backend",
                "fullstack": "fullstack",
                "analytics": "analytics",
                "data analyst": "analytics",
                "gamedev": "gamedev",
                "devops / sre": "devops",
                "data / ml": "data",
                "mobile": "mobile",
                "devops": "devops",
                "data": "data",
            }.get(job_stack_str, "backend")
            if req.stack_id != expected_stack:
                raise HTTPException(400, "Выбранный стек не соответствует вакансии.")

            job_langs_norm = [
                _normalize_lang(l)
                for l in str(target_job.get("languages", "")).split(",")
                if l.strip()
            ]
            for l in req.language_ids:
                if _normalize_lang(l) not in job_langs_norm:
                    raise HTTPException(400, f"Язык {l} не подходит.")

    if not is_job_test and user.test_status == "pending":
        raise HTTPException(409, "У вас уже есть собеседование на модерации.")

    now = utcnow_naive()
    if user.blocked_until and user.blocked_until.replace(tzinfo=None) > now:
        _left = max(1, (user.blocked_until.replace(tzinfo=None) - now).days)
        raise HTTPException(
            403,
            f"Повторное собеседование недоступно ещё {_left} дн. "
            f"Использовано попыток: {user.attempts_used or 0} из 3. "
            f"Вход в кабинет, профиль и чат остаются доступны.",
        )

    user.interview_video_url = None
    user.pending_skills_data = None
    await db.commit()

    it = await create(
        req.level,
        req.stack_id,
        ", ".join(req.language_ids),
        user_id=user.id,
        job_id=req.job_id,
        library_id=req.library_id,
    )
    q_data = _ensure_prompt_task(await _generate_pure_question(0, it), 0)

    content_str = q_data["question"]
    if q_data.get("code"):
        content_str += "\n\nКод:\n" + q_data["code"]

    it.turns.append(
        TurnData(
            role="assistant",
            content=content_str,
            seconds_spent=0,
            reference_data={
                "reference_answer": q_data.get("reference_answer", ""),
                "chosen_domain": q_data.get("topic", ""),  # было chosen_domain
            },
        )
    )
    await save(it)
    return StartInterviewResponse(
        interview_id=it.id,
        stage=0,
        stage_name=STAGE_NAMES[0],  # ИСПРАВЛЕНО
        question=q_data["question"],
        code_snippet=q_data.get("code"),
    )


@router_flow.post("/answer", response_model=AnswerResponse)
@limiter.limit("25/minute")
async def answer(
    request: Request, req: AnswerRequest, user: UserDB = Depends(get_current_user)
) -> AnswerResponse:
    it = await get(req.interview_id)
    if not it:
        raise HTTPException(404, "interview not found")
    if it.user_id is not None and it.user_id != user.id:
        raise HTTPException(403, "Запрещено.")
    # Идемпотентность: интервью уже завершено — повторные маркеры/ответы
    # НЕ списывают попытку повторно и не меняют состояние
    if it.finished:
        return AnswerResponse(
            stage=it.stage,
            stage_name=STAGE_NAMES.get(it.stage, "—"),
            finished=True,
            rejected=bool(it.rejected),
            reject_reason=it.reject_reason,
        )

    if req.answer in ("___TAB_SWITCH_FAIL___", "___ABORT___"):
        reason = (
            "Выход из окна."
            if req.answer == "___TAB_SWITCH_FAIL___"
            else "Кандидат прервал собеседование."
        )
        it.reject_reason = reason
        await _register_rejected_attempt(user.id, it)
        return AnswerResponse(
            stage=it.stage,
            stage_name=STAGE_NAMES.get(it.stage, "—"),
            finished=True,
            rejected=True,
            reject_reason=it.reject_reason,
        )

    is_skip = req.answer == "___SKIP___"
    if is_skip:
        req.answer = "Кандидат пропустил вопрос."

    # Идемпотентность: если последний turn — ответ кандидата, значит ответ уже
    # оценён и сохранён, но следующий вопрос не был сгенерирован (например, 503).
    # В этом случае НЕ переоцениваем ответ, а сразу генерируем следующий вопрос.
    already_saved = bool(it.turns) and it.turns[-1].role == "user"
    if not already_saved:
        past_questions = [t.content for t in it.turns if t.role == "assistant"]
        last_question = past_questions[-1] if past_questions else ""

        score = await _evaluate_answer(it.stage, it, last_question, req.answer, is_skip)
        print(
            f"📊 score={score} stage={it.stage} is_skip={is_skip} answer_len={len(req.answer)}"
        )
        it.turns.append(
            TurnData(
                role="user",
                content=req.answer,
                seconds_spent=req.seconds_spent,
                score=score,
            )
        )
        # Сохраняем ответ ДО генерации следующего вопроса: при 503 ответ
        # не теряется и не переоценивается при повторной отправке.
        await save(it)

        if not is_skip and score <= 15:
            it.reject_reason = "Ответ не по теме."
            await _register_rejected_attempt(user.id, it)
            return AnswerResponse(
                stage=it.stage,
                stage_name=STAGE_NAMES.get(it.stage, "—"),
                finished=True,
                rejected=True,
                reject_reason=it.reject_reason,
            )
    else:
        print("♻️ retry: ответ уже сохранён, генерирую следующий вопрос")

    answers_on_stage = sum(1 for t in it.turns if t.role == "user")

    # Переход стадии сохраняем в БД ДО генерации вопроса: если генерация
    # упадёт с 503, ответ и новая стадия уже зафиксированы.
    if it.stage == 0 and answers_on_stage >= STAGE0_QUESTIONS:
        it.stage = 1
        await save(it)
    elif it.stage == 1 and answers_on_stage >= STAGE0_QUESTIONS + STAGE1_QUESTIONS:
        it.stage = 2
        await save(it)
    elif it.stage == 2 and answers_on_stage >= TOTAL_QUESTIONS:
        it.finished = True
        it.attempt_registered = True
        await save(it)
        await _register_completed_attempt(user.id, it.id)
        return AnswerResponse(
            stage=it.stage, stage_name=STAGE_NAMES[it.stage], finished=True
        )

    q_data = _ensure_prompt_task(await _generate_pure_question(it.stage, it), it.stage)
    content_str = q_data["question"]
    if q_data.get("code"):
        content_str += "\n\nКод:\n" + q_data["code"]

    it.turns.append(
        TurnData(
            role="assistant",
            content=content_str,
            seconds_spent=0,
            reference_data={
                "reference_answer": q_data.get("reference_answer", ""),
                "chosen_domain": q_data.get("topic", ""),
            },
        )
    )
    await save(it)
    return AnswerResponse(
        stage=it.stage,
        stage_name=STAGE_NAMES.get(it.stage, "—"),
        question=q_data["question"],
        code_snippet=q_data.get("code"),
    )
