import json
import re

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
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
from ..config import settings
from ..gigachat_client import ask_chat  # Используем единый ask_chat вместо ask_text

router = APIRouter(prefix="/api/company", tags=["company"])

GRADE_TOKEN_COST = {"Junior": 100, "Middle": 200, "Senior": 350, "Reject": 0}


class ParseJobReq(BaseModel):
    description: str


class CreateVerificationReq(BaseModel):
    developer_id: int




# ═══ Нормализация языка и стека из ответа GigaChat ═══
# GigaChat может вернуть "TypeScript", "TS", "React TS", а нам нужен существующий language_id
_LANGS_BY_STACK = {
    "frontend": ["js", "ts"],
    "backend": ["python", "node", "go", "java", "csharp", "php"],
    "fullstack": ["js", "ts", "python", "node", "go", "java", "csharp", "php"],
    "mobile": ["swift", "kotlin", "js"],
    "gamedev": ["csharp", "cpp", "gdscript"],
    "data": ["python", "sql", "r"],
    "devops": ["docker", "k8s", "terraform", "ansible", "bash"],
}

_PROMPT_HINT = (
    "Допустимые стеки и языки. Выбери РОВНО ОДИН язык из списка своего стека:\n"
    "frontend: js, ts\n"
    "backend: python, node, go, java, csharp, php\n"
    "fullstack: js, ts, python, node, go, java, csharp, php\n"
    "mobile: swift, kotlin, js\n"
    "gamedev: csharp, cpp, gdscript\n"
    "data: python, sql, r\n"
    "devops: docker, k8s, terraform, ansible, bash\n"
    "analytics — это аналитик данных: SQL, метрики, дашборды, A/B-тесты, отчётность (НЕ обучение моделей).\n"
    "data — это Data/ML: обучение моделей и ML-пайплайны.\n"
)

_STACK_ALIASES = {
    "frontend": "frontend", "front-end": "frontend", "front": "frontend", "фронтенд": "frontend",
    "backend": "backend", "back-end": "backend", "back": "backend", "бэкенд": "backend",
    "fullstack": "fullstack", "full-stack": "fullstack", "full stack": "fullstack", "фуллстек": "fullstack",
    "mobile": "mobile", "ios": "mobile", "android": "mobile",
    "mobile (ios)": "mobile", "mobile (android)": "mobile",
    "gamedev": "gamedev", "game dev": "gamedev", "games": "gamedev", "игры": "gamedev",
    "devops": "devops", "sre": "devops", "devops / sre": "devops",
    "data": "data", "data / ml": "data", "data-science": "data", "datascience": "data",
    "data science": "data", "ml": "data", "ai": "data",
}

_LANGS_BY_STACK = {
    "frontend": ["js", "ts"],
    "backend": ["python", "node", "go", "java", "csharp", "php"],
    "fullstack": ["js", "ts", "python", "node", "go", "java", "csharp", "php"],
    "mobile": ["swift", "kotlin", "js"],
    "gamedev": ["csharp", "cpp", "gdscript"],
    "data": ["python", "sql", "r"],
    "analytics": ["sql", "python"],
    "devops": ["docker", "k8s", "terraform", "ansible", "bash"],
}

_PROMPT_HINT = (
    "Допустимые стеки и языки. Выбери РОВНО ОДИН язык из списка своего стека:\n"
    "frontend: js, ts\n"
    "backend: python, node, go, java, csharp, php\n"
    "fullstack: js, ts, python, node, go, java, csharp, php\n"
    "mobile: swift, kotlin, js\n"
    "gamedev: csharp, cpp, gdscript\n"
    "data: python, sql, r\n"
    "analytics: sql, python\n"
    "devops: docker, k8s, terraform, ansible, bash\n"
)

_STACK_ALIASES = {
    "frontend": "frontend", "front-end": "frontend", "front": "frontend", "фронтенд": "frontend",
    "backend": "backend", "back-end": "backend", "back": "backend", "бэкенд": "backend",
    "fullstack": "fullstack", "full-stack": "fullstack", "full stack": "fullstack", "фуллстек": "fullstack",
    "mobile": "mobile", "ios": "mobile", "android": "mobile",
    "mobile (ios)": "mobile", "mobile (android)": "mobile",
    "gamedev": "gamedev", "game dev": "gamedev", "games": "gamedev", "игры": "gamedev",
    "devops": "devops", "sre": "devops", "devops / sre": "devops",
    "data": "data", "data / ml": "data", "data-science": "data", "datascience": "data",
    "data science": "data", "ml": "data", "ai": "data",
    "analytics": "analytics", "analyst": "analytics", "data analyst": "analytics",
    "data analytics": "analytics", "аналитик": "analytics", "аналитик данных": "analytics", "bi": "analytics",
}

_LANG_ALIASES = {
    "javascript": "js", "js": "js", "ecmascript": "js",
    "react": "js", "react native": "js", "reactnative": "js",
    "vue": "js", "vue.js": "js", "vuejs": "js", "angular": "js",
    "svelte": "js", "next": "js", "next.js": "js", "nextjs": "js",
    "typescript": "ts", "ts": "ts",
    "python": "python", "py": "python", "python3": "python",
    "django": "python", "fastapi": "python", "flask": "python",
    "pandas": "python", "numpy": "python",
    "node": "node", "nodejs": "node", "node.js": "node",
    "express": "node", "nestjs": "node",
    "go": "go", "golang": "go", "gin": "go", "fiber": "go",
    "java": "java", "spring": "java", "spring boot": "java", "springboot": "java",
    "c#": "csharp", "cs": "csharp", "csharp": "csharp", "c sharp": "csharp",
    ".net": "csharp", "dotnet": "csharp", "asp.net": "csharp", "aspnet": "csharp",
    "asp.net core": "csharp", "unity": "csharp",
    "c++": "cpp", "cpp": "cpp", "cplusplus": "cpp",
    "unreal": "cpp", "unreal engine": "cpp",
    "gdscript": "gdscript", "godot": "gdscript",
    "php": "php", "laravel": "php", "symfony": "php",
    "swift": "swift", "swiftui": "swift", "uikit": "swift", "objective-c": "swift",
    "kotlin": "kotlin", "jetpack compose": "kotlin", "compose": "kotlin",
    "sql": "sql", "postgresql": "sql", "postgres": "sql", "mysql": "sql", "clickhouse": "sql",
    "r": "r", "tidyverse": "r",
    "docker": "docker", "k8s": "k8s", "kubernetes": "k8s",
    "terraform": "terraform", "ansible": "ansible", "bash": "bash", "shell": "bash",
}

_CROSS_STACK_LANG = {
    ("frontend", "node"): "js",
    ("mobile", "node"): "js",
    ("mobile", "java"): "kotlin",
    ("gamedev", "java"): "csharp",
    ("data", "java"): "python",
    ("analytics", "java"): "python",
}


def _match_lang(raw: str):
    text = (raw or "").strip().lower()
    if not text:
        return None
    if text in _LANG_ALIASES:
        return _LANG_ALIASES[text]
    key = re.sub(r"[^a-z0-9+#.]", "", text)
    if key in _LANG_ALIASES:
        return _LANG_ALIASES[key]
    for alias in sorted(_LANG_ALIASES, key=len, reverse=True):
        if len(alias) < 2:
            continue
        if re.search(r"(?<![a-z0-9])" + re.escape(alias) + r"(?![a-z0-9])", text):
            return _LANG_ALIASES[alias]
    return None


_ANALYTICS_WORDS = (
    "аналитик данных", "data analyst", "дата-аналитик", "дата аналитик",
    "би-аналитик", "bi-аналитик", "business intelligence",
    "дашборд", "dashboard", "отчетност", "отчётност", "визуализаци",
    "метрик", "kpi", "ab-тест", "a/b-тест", "когорт", "воронк",
    "sql-запрос", "сводн", "срезы данных",
)
_ML_WORDS = (
    "машинное обучение", "machine learning", "ml-модел", "мл-модел",
    "нейросет", "нейронн", "deep learning", "обучение модели",
    "классификаци", "кластеризаци", "рекомендательн",
    "pytorch", "tensorflow", "catboost", "xgboost",
)


def _stack_override(description: str, title: str, current: str) -> str:
    """Решает data vs analytics по title+description, устойчиво к опечаткам."""
    text = f"{title} {description}".lower()
    a = sum(1 for w in _ANALYTICS_WORDS if w in text)
    m = sum(1 for w in _ML_WORDS if w in text)
    has_analit = ("аналит" in text) or ("analyst" in text) or ("analytic" in text)

    if has_analit:
        # явный аналитик; уступаем ML только если ML-сигналов ощутимо больше
        if not (m >= 3 and m > a + 1):
            print(f"🔍 override: 'аналит/analyst' в тексте → analytics (a={a}, m={m})")
            return "analytics"
    if m >= 2 and m > a:
        print(f"🔍 override: ML-сигналы сильнее → data (a={a}, m={m})")
        return "data"
    if a >= 1 and a > m and current in ("data", "ml", "analytics"):
        print(f"🔍 override: есть слова аналитики → analytics (a={a}, m={m})")
        return "analytics"
    return current



def _stack_override(description: str, current: str) -> str:
    """Если описание явно про аналитика данных — ставим analytics вместо data."""
    if current not in ("data", "ml", "backend"):
        return current
    text = (description or "").lower()
    score = sum(1 for kw in _ANALYTICS_KEYWORDS if kw in text)
    if score >= 2:
        return "analytics"
    return current


def _normalize_parse_result(data: dict, description: str = "") -> dict:
    raw_stack = (data.get("stack") or "").strip().lower()
    stack = _STACK_ALIASES.get(raw_stack)
    if not stack:
        stack = _STACK_ALIASES.get(re.sub(r"[^a-z0-9]", "", raw_stack))
    if not stack:
        for alias in sorted(_STACK_ALIASES, key=len, reverse=True):
            if len(alias) >= 3 and alias in raw_stack:
                stack = _STACK_ALIASES[alias]
                break
    stack = _stack_override(description, data.get("title", ""), stack)
    stack = stack or "backend"
    data["stack"] = stack
    data["stack"] = _stack_override(description, data.get("title", ""), stack)

    allowed = _LANGS_BY_STACK.get(stack, ["python"])
    raw_lang = (data.get("language") or "").strip()
    lang = _match_lang(raw_lang)
    if lang and lang not in allowed:
        lang = _CROSS_STACK_LANG.get((stack, lang))
    if not lang or lang not in allowed:
        lang = allowed[0]
    data["language"] = lang

    print(f"🔍 parse-job нормализовано: stack={stack!r} language={lang!r} (исходно: {raw_stack!r}/{raw_lang!r})")
    return data


@router.post("/parse-job")
async def parse_job(req: ParseJobReq, user: UserDB = Depends(get_current_user)):
    if user.role != "company":
        raise HTTPException(status_code=403, detail="Только для компаний")

    sys_prompt = """Ты — опытный HR-аналитик. Твоя задача — извлечь параметры вакансии из текста.
Выбери домен вакансии (stack), уровень сложности (level), формат работы и примерную зарплату на основе текста."""

    sys_prompt = sys_prompt + _PROMPT_HINT
    prompt = (
        f"Текст вакансии:\n{req.description}\n\n"
        f"Верни ответ СТРОГО в формате JSON без markdown-оберток:\n"
        f"{{\n"
        f'  "title": "название",\n'
        f'  "stack": "frontend / backend / fullstack / mobile / gamedev / devops / data",\n  "language": "id языка из списка ниже",\n'
        f'  "level": "Junior / Middle / Senior",\n'
        f'  "suggested_salary": 200000,\n'
        f'  "format": "Удалённо / Гибрид / Офис"\n'
        f"}}"
    )

    try:
        # Корректно используем асинхронный ask_chat с пустой историей
        print(f"🔍 parse-job: отправляем запрос, длина описания={len(req.description)}")
        raw = await ask_chat(sys_prompt, [], prompt, temperature=0.1)
        print(f"🔍 parse-job: ответ получен, длина={len(raw)}")
        print(f"🔍 parse-job: raw[:500]={raw[:500]!r}")
        raw = raw.replace("```json", "").replace("```", "").strip()
        start = raw.find("{")
        end = raw.rfind("}")
        if start != -1 and end != -1:
            raw = raw[start : end + 1]
        print(f"🔍 parse-job: после очистки raw[:500]={raw[:500]!r}")

        data = json.loads(raw)
        print(f"🔍 parse-job: распарсен JSON: {data}")
        data = _normalize_parse_result(data, req.description)
        return {
            "title": data.get("title", "Разработчик"),
            "stack": data.get("stack", "frontend"),
            "language": data.get("language", "ts"),
            "level": data.get("level", "Middle"),
            "suggested_salary": data.get("suggested_salary", ""),
            "format": data.get("format", "Удалённо"),
        }
    except Exception as e:
        print(f"❌ parse-job: ошибка {e}")
        import traceback
        traceback.print_exc()
        return {
            "title": "Разработчик",
            "stack": "Frontend",
            "level": "Middle",
            "suggested_salary": "",
            "format": "Удалённо",
        }


# ─── On-Demand модерация (Добавлен POST-эндпоинт списания верификаций по подписке) ───


@router.post("/request-verification")
async def create_verification_request(
    req: CreateVerificationReq,
    user: UserDB = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if user.role != "company":
        raise HTTPException(403, "Только для компаний")

    # Блокируем запись компании для защиты от race condition при списании лимитов
    comp_res = await db.execute(
        select(UserDB).where(UserDB.id == user.id).with_for_update()
    )
    comp = comp_res.scalars().first()

    dev_res = await db.execute(
        select(UserDB).where(UserDB.id == req.developer_id, UserDB.role == "developer")
    )
    dev = dev_res.scalars().first()

    if not dev:
        raise HTTPException(404, "Разработчик не найден")

    # Проверяем, нет ли уже активного запроса на этого кандидата
    existing = await db.execute(
        select(VerificationRequest).where(
            VerificationRequest.company_id == user.id,
            VerificationRequest.developer_id == req.developer_id,
            VerificationRequest.status == "pending",
        )
    )
    if existing.scalars().first():
        raise HTTPException(
            409, "Запрос на верификацию этого кандидата уже находится на модерации"
        )

    # Контроль SaaS-лимитов (Пропускаем Enterprise, проверяем Start/Pro)
    if comp.plan != "enterprise" and settings.ENFORCE_LIMITS:
        left = comp.verifications_left or 0
        if left <= 0:
            raise HTTPException(
                402,
                "У вас закончились доступные верификации по текущему тарифному плану.",
            )
        comp.verifications_left -= 1

    new_req = VerificationRequest(
        company_id=user.id,
        developer_id=req.developer_id,
        status="pending",
        created_at=utcnow_naive(),
    )
    db.add(new_req)

    db.add(
        UsageLog(
            company_id=user.id,
            action="request_verification",
            cost=1,
            candidate_id=dev.id,
        )
    )

    await db.commit()
    return {"status": "ok", "verifications_left": comp.verifications_left}


@router.post("/hire/{developer_id}")
async def hire_developer(
    developer_id: int,
    user: UserDB = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if user.role != "company":
        raise HTTPException(403, "Только для компаний")
    if developer_id == user.id:
        raise HTTPException(400, "Нельзя нанять себя")

    dev_res = await db.execute(
        select(UserDB)
        .where(UserDB.id == developer_id, UserDB.role == "developer")
        .with_for_update()
    )
    dev = dev_res.scalars().first()

    comp_res = await db.execute(
        select(UserDB).where(UserDB.id == user.id).with_for_update()
    )
    comp = comp_res.scalars().first()
    if not dev:
        raise HTTPException(404, "Кандидат не найден")
    if dev.banned:
        raise HTTPException(403, "Кандидат заблокирован")
    if dev.test_status != "approved" or not dev.skills_data:
        raise HTTPException(403, "Кандидат не прошёл верификацию.")

    dev_grade = (dev.skills_data or {}).get("final_grade", "Junior")
    cost = GRADE_TOKEN_COST.get(dev_grade, 100)

    is_enterprise = comp.plan == "enterprise"
    if not is_enterprise:
        current_tokens = comp.tokens or 0
        if current_tokens < cost:
            raise HTTPException(
                402, f"Недостаточно токенов. Нужно {cost}, у вас {current_tokens}."
            )

    from ..auth import Conversation

    conv_res = await db.execute(
        select(Conversation).where(
            Conversation.company_id == user.id,
            Conversation.developer_id == developer_id,
        )
    )
    conv = conv_res.scalars().first()

    if not conv:
        conv = Conversation(company_id=user.id, developer_id=developer_id)
        db.add(conv)
        await db.flush()

    needs_payment = not conv.tokens_spent

    if needs_payment and not is_enterprise:
        comp.tokens -= cost
        conv.tokens_spent = cost
        from datetime import timedelta

        conv.refund_deadline = utcnow_naive() + timedelta(days=3)

        db.add(
            UsageLog(
                company_id=user.id, action="hire_chat", cost=cost, candidate_id=dev.id
            )
        )

    await db.commit()
    await db.refresh(conv)

    return {
        "status": "ok",
        "conversation_id": conv.id,
        "tokens_left": comp.tokens,
        "cost": cost if not is_enterprise else 0,
    }


@router.get("/verification-requests")
async def list_verification_requests(
    user: UserDB = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if user.role != "company":
        raise HTTPException(403, "Только для компаний")

    res = await db.execute(
        select(VerificationRequest)
        .where(VerificationRequest.company_id == user.id)
        .order_by(VerificationRequest.created_at.desc())
    )
    reqs = res.scalars().all()

    items = []
    for r in reqs:
        d_res = await db.execute(select(UserDB).where(UserDB.id == r.developer_id))
        d = d_res.scalars().first()
        items.append(
            {
                "id": r.id,
                "company_id": r.company_id,
                "developer_id": r.developer_id,
                "developer_name": d.full_name if d else None,
                "developer_grade": (
                    (d.skills_data or {}).get("final_grade")
                    if d and d.skills_data
                    else None
                ),
                "developer_avatar": d.avatar_url if d else None,
                "status": r.status,
                "created_at": r.created_at.isoformat() if r.created_at else None,
                "moderated_at": r.moderated_at.isoformat() if r.moderated_at else None,
                "rejection_reason": r.rejection_reason,
            }
        )
    return {"items": items}


@router.get("/vacancy/{job_id}/top")
async def get_vacancy_top(
    job_id: str,
    user: UserDB = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if user.role != "company":
        raise HTTPException(403, "Только для компаний")

    from ..auth import VacancyApplication

    res = await db.execute(
        select(VacancyApplication).where(
            VacancyApplication.job_id == job_id,
            VacancyApplication.company_id == user.id,
            VacancyApplication.status.in_(["pending", "approved"]),
        )
    )
    apps = res.scalars().all()

    if not apps:
        return {"items": []}

    dev_ids = [a.developer_id for a in apps]
    dev_res = await db.execute(select(UserDB).where(UserDB.id.in_(dev_ids)))
    devs = dev_res.scalars().all()

    items = []
    for d in devs:
        if d.skills_data:
            items.append(
                {
                    "id": d.id,
                    "full_name": d.full_name,
                    "final_grade": d.skills_data.get("final_grade", "—"),
                    "total_score": d.skills_data.get("total_score_100", 0),
                    "summary": d.skills_data.get("summary", ""),
                    "avatar_url": d.avatar_url,
                    "status": next(
                        (a.status for a in apps if a.developer_id == d.id), "pending"
                    ),
                }
            )

    items.sort(key=lambda x: x["total_score"], reverse=True)
    return {"items": items}
