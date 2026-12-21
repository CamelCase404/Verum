from __future__ import annotations

import logging
import time

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field, field_validator

from ..auth import UserDB, get_current_user
from ..interview_store import get
from ..prompts import SYSTEM_REPORT, SYSTEM_SKILL_REPORT
from ..schemas import ReportResponse, SkillComment, StageScore
from .auth import limiter
from .interview_agents import _ask_json, _get_history
from .interview_constants import (
    STAGE0_QUESTIONS,
    STAGE1_QUESTIONS,
    STAGE_NAMES,
)

logger = logging.getLogger(__name__)

router_analytics = APIRouter()

_REPORT_CACHE: dict[str, tuple[float, ReportResponse]] = {}
_REPORT_TTL_SECONDS = 6 * 3600

_REQUIRED_SKILLS = (
    "architecture",
    "code_understanding",
    "prompting",
    "adaptability",
    "soft_skills",
)

_REPORT_SCHEMA_HINT = (
    '{"summary":"...","stages":[{"stage":0,"stage_name":"AI-Driven Prompting",'
    '"score":0,"evidence":["..."],"gaps":["..."]},'
    '{"stage":1,"stage_name":"Ревью ИИ-кода","score":0,'
    '"evidence":["..."],"gaps":["..."]},'
    '{"stage":2,"stage_name":"Стресс-тест","score":0,'
    '"evidence":["..."],"gaps":["..."]}],'
    '"strengths":["..."],"gaps":["..."],'
    '"recommendation":"hire|no_hire|insufficient_evidence",'
    '"competency_architecture":0,"competency_code_understanding":0,'
    '"competency_prompting":0,"competency_adaptability":0,'
    '"competency_soft_skills":0,"total_score_100":0,'
    '"final_grade":"Junior|Middle|Senior|Reject"}'
)

_SKILL_SCHEMA_HINT = (
    '{"skill_comments":[{"skill":"architecture","score":0,'
    '"comment":"...","verdict":"strong|ok|weak"},'
    '{"skill":"code_understanding","score":0,"comment":"...","verdict":"ok"},'
    '{"skill":"prompting","score":0,"comment":"...","verdict":"ok"},'
    '{"skill":"adaptability","score":0,"comment":"...","verdict":"ok"},'
    '{"skill":"soft_skills","score":0,"comment":"...","verdict":"ok"}],'
    '"top_strengths":["...","..."],"top_gaps":["...","..."],'
    '"ai_resume":"..."}'
)


def _flatten_items(v):
    """LLM иногда отдаёт [{'topic':...,'recommendation':...}] вместо ['текст']."""
    if not isinstance(v, list):
        return v
    out = []
    for item in v:
        if isinstance(item, str):
            t = item.strip()
        elif isinstance(item, dict):
            head = next(
                (
                    str(item[k]).strip()
                    for k in ("topic", "title", "skill", "name", "gap", "strength")
                    if item.get(k)
                ),
                "",
            )
            tail = next(
                (
                    str(item[k]).strip()
                    for k in (
                        "recommendation",
                        "comment",
                        "description",
                        "detail",
                        "action",
                        "advice",
                        "why",
                    )
                    if item.get(k)
                ),
                "",
            )
            if head and tail:
                t = f"{head}: {tail}"
            else:
                t = (
                    head
                    or tail
                    or "; ".join(
                        str(x).strip()
                        for x in item.values()
                        if isinstance(x, (str, int, float)) and str(x).strip()
                    )
                )
        else:
            t = str(item).strip()
        if t:
            out.append(t)
    return out


class _Report(BaseModel):
    @field_validator("strengths", "gaps", mode="before")
    @classmethod
    def _norm_report_lists(cls, v):
        return _flatten_items(v)

    summary: str = ""
    stages: list[StageScore] = Field(default_factory=list)
    strengths: list[str] = Field(default_factory=list)
    gaps: list[str] = Field(default_factory=list)
    recommendation: str = ""
    competency_architecture: int | None = None
    competency_code_understanding: int | None = None
    competency_prompting: int | None = None
    competency_adaptability: int | None = None
    competency_soft_skills: int | None = None
    total_score_100: int | None = None
    final_grade: str | None = None


class _SkillReport(BaseModel):
    @field_validator("top_strengths", "top_gaps", mode="before")
    @classmethod
    def _norm_skill_lists(cls, v):
        return _flatten_items(v)

    skill_comments: list[SkillComment] = Field(default_factory=list)
    top_strengths: list[str] = Field(default_factory=list)
    top_gaps: list[str] = Field(default_factory=list)
    ai_resume: str = ""


def _turn_stage(turns: list, user_turn_index: int) -> int:
    stage = 0
    user_count = 0
    for i, t in enumerate(turns):
        if i == user_turn_index:
            return stage
        if t.role == "user":
            user_count += 1
        if user_count >= STAGE0_QUESTIONS:
            stage = 1
        if user_count >= STAGE0_QUESTIONS + STAGE1_QUESTIONS:
            stage = 2
    return stage


def _compute_metrics(it) -> dict:
    user_turns = [t for t in it.turns if t.role == "user"]
    total_answers = len(user_turns)
    skips = sum(1 for t in user_turns if t.content == "Кандидат пропустил вопрос.")
    all_scores = [getattr(t, "score", None) for t in user_turns]
    valid_scores = [sc for sc in all_scores if sc is not None]
    avg_score = (
        sum((sc if sc is not None else 0) for sc in all_scores) / len(all_scores)
        if valid_scores
        else 0
    )

    def stage_avg(stages: list[int]) -> int:
        ss = [
            (getattr(t, "score", None) or 0)
            for i, t in enumerate(it.turns)
            if t.role == "user" and _turn_stage(it.turns, i) in stages
        ]
        return int(sum(ss) / len(ss)) if ss else -1

    avg_s0 = stage_avg([0])
    avg_s1 = stage_avg([1])
    avg_s2 = stage_avg([2])
    total = int(round(avg_score))
    soft = total
    arch_values = [v for v in (avg_s0, avg_s2) if v != -1]
    arch = int(sum(arch_values) / len(arch_values)) if arch_values else 0
    code = avg_s1 if avg_s1 != -1 else 0
    prompting = avg_s0 if avg_s0 != -1 else 0
    adapt = avg_s2 if avg_s2 != -1 else 0

    initial_level = (it.level or "").lower()
    grade = (
        "Reject"
        if total < 15
        else "Junior" if total <= 50 else "Middle" if total <= 75 else "Senior"
    )
    if initial_level == "junior" and grade in ("Middle", "Senior"):
        grade = "Junior"
    elif initial_level == "middle" and grade == "Senior":
        grade = "Middle"

    return {
        "total_answers": total_answers,
        "skips": skips,
        "avg_s0": avg_s0,
        "avg_s1": avg_s1,
        "avg_s2": avg_s2,
        "stage_scores": {
            0: max(0, avg_s0),
            1: max(0, avg_s1),
            2: max(0, avg_s2),
        },
        "total": total,
        "soft": soft,
        "arch": arch,
        "code": code,
        "prompting": prompting,
        "adapt": adapt,
        "grade": grade,
    }


def _rejected_report(
    it,
    summary: str,
    reason: str,
    gaps: list[str] | None = None,
) -> ReportResponse:
    return ReportResponse(
        interview_id=it.id,
        job_id=it.job_id,
        level=it.level,
        stack_id=it.stack_id,
        language_id=it.language_id,
        library_id=it.library_id,
        summary=summary,
        stages=[],
        strengths=[],
        gaps=gaps or [reason],
        recommendation="no_hire",
        competency_architecture=0,
        competency_code_understanding=0,
        competency_prompting=0,
        competency_adaptability=0,
        competency_soft_skills=0,
        total_score_100=0,
        final_grade="Reject",
        rejected=True,
        reject_reason=reason,
        skill_comments=[],
        top_strengths=[],
        top_gaps=[],
        ai_resume=None,
    )


def _cache_get(interview_id: str) -> ReportResponse | None:
    entry = _REPORT_CACHE.get(interview_id)
    if not entry:
        return None
    ts, report = entry
    if time.time() - ts > _REPORT_TTL_SECONDS:
        _REPORT_CACHE.pop(interview_id, None)
        return None
    return report.model_copy(deep=True)


def _cache_put(interview_id: str, report: ReportResponse):
    now = time.time()
    if len(_REPORT_CACHE) > 500:
        expired = [
            key
            for key, (ts, _) in _REPORT_CACHE.items()
            if now - ts > _REPORT_TTL_SECONDS
        ]
        for key in expired:
            _REPORT_CACHE.pop(key, None)
    _REPORT_CACHE[interview_id] = (now, report.model_copy(deep=True))


def _validate_report_payload(data: dict) -> str | None:
    try:
        rep = _Report.model_validate(data)
    except Exception as e:
        return f"отчёт не соответствует схеме: {e}"
    if len((rep.summary or "").strip()) < 40:
        return "summary слишком короткий; нужен содержательный итог"
    if len(rep.strengths) < 2:
        return "strengths: нужно минимум 2 конкретных пункта"
    if len(rep.gaps) < 2:
        return "gaps: нужно минимум 2 конкретных пункта"
    if rep.recommendation not in ("hire", "no_hire", "insufficient_evidence"):
        return "recommendation должна быть hire/no_hire/insufficient_evidence"
    if len(rep.stages) < 3:
        return "stages: нужны все 3 стадии"
    by_stage = {s.stage: s for s in rep.stages}
    for stage in (0, 1, 2):
        s = by_stage.get(stage)
        if s is None:
            return f"stages: отсутствует stage {stage}"
        if not s.evidence:
            return f"stage {stage}: пустые evidence"
    return None


def _validate_skill_payload(data: dict) -> str | None:
    try:
        sk = _SkillReport.model_validate(data)
    except Exception as e:
        return f"профиль навыков не соответствует схеме: {e}"
    by_skill = {c.skill: c for c in sk.skill_comments}
    missing = [s for s in _REQUIRED_SKILLS if s not in by_skill]
    if missing:
        return f"skill_comments: отсутствуют навыки {', '.join(missing)}"
    for skill in _REQUIRED_SKILLS:
        comment = (by_skill[skill].comment or "").strip()
        if len(comment) < 30:
            return f"skill_comments[{skill}]: комментарий слишком короткий"
    if len(sk.top_strengths) < 2:
        return "top_strengths: нужно минимум 2 пункта"
    if len(sk.top_gaps) < 2:
        return "top_gaps: нужно минимум 2 пункта"
    if len((sk.ai_resume or "").strip()) < 60:
        return "ai_resume слишком короткий; нужен развёрнутый профиль"
    return None


async def build_final_report(it) -> ReportResponse:
    """Единая генерация серверного отчёта/профиля строго из ответов интервью."""
    cached = _cache_get(it.id)
    if cached:
        return cached

    if it.rejected:
        report = _rejected_report(
            it,
            summary="Интервью было прервано или кандидат дисквалифицирован.",
            reason=it.reject_reason or "Нарушение правил платформы",
        )
        _cache_put(it.id, report)
        return report

    m = _compute_metrics(it)
    if m["total_answers"] > 0 and (
        m["skips"] == m["total_answers"] or (m["skips"] / m["total_answers"]) >= 0.5
    ):
        reason = (
            "Все вопросы пропущены."
            if m["skips"] == m["total_answers"]
            else f"Пропущено {m['skips']} из {m['total_answers']} вопросов."
        )
        report = _rejected_report(
            it,
            summary=reason,
            reason=reason,
            gaps=["Кандидат пропустил критическую часть вопросов."],
        )
        _cache_put(it.id, report)
        return report

    history = _get_history(it)
    report_user = (
        f"Уровень: {it.level}. Стек: {it.stack_id}. Языки: {it.language_id}. "
        f"Библиотеки: {it.library_id or 'стандартная библиотека'}.\n"
        f"Вычисленный итоговый балл: {m['total']}/100. Грейд: {m['grade']}.\n"
        f"Оценки по стадиям: stage0={m['stage_scores'][0]}, "
        f"stage1={m['stage_scores'][1]}, stage2={m['stage_scores'][2]}.\n"
        f"Компетенции: architecture={m['arch']}, code_understanding={m['code']}, "
        f"prompting={m['prompting']}, adaptability={m['adapt']}, "
        f"soft_skills={m['soft']}.\n"
        "Сформируй подробный отчёт строго по JSON-схеме. "
        "Evidence и gaps по каждой стадии должны опираться на реальные ответы кандидата. "
        "Никаких общих фраз-заглушек."
    )
    report_data = await _ask_json(
        SYSTEM_REPORT.replace("{level}", str(it.level)),
        history,
        report_user,
        _REPORT_SCHEMA_HINT,
        "итоговый отчёт",
        temperature=0.3,
        attempts=4,
        required_keys=("summary", "stages", "strengths", "gaps", "recommendation"),
        validate=_validate_report_payload,
    )
    rep = _Report.model_validate(report_data)
    llm_stages = {s.stage: s for s in rep.stages}
    stages = [
        StageScore(
            stage=i,
            stage_name=STAGE_NAMES[i],
            score=int(m["stage_scores"][i]),
            evidence=llm_stages[i].evidence,
            gaps=llm_stages[i].gaps,
        )
        for i in (0, 1, 2)
    ]

    recommendation = rep.recommendation
    if m["grade"] == "Reject":
        recommendation = "no_hire"

    skill_user = (
        f"Уровень: {it.level}. Стек: {it.stack_id}. Языки: {it.language_id}. "
        f"Библиотеки: {it.library_id or 'стандартная библиотека'}.\n"
        f"Итоговый балл: {m['total']}/100. Грейд: {m['grade']}.\n"
        f"Покомпонентные оценки: architecture={m['arch']}, "
        f"code_understanding={m['code']}, prompting={m['prompting']}, "
        f"adaptability={m['adapt']}, soft_skills={m['soft']}.\n"
        f"Резюме интервью: {rep.summary}\n"
        f"Сильные стороны: {'; '.join(rep.strengths)}\n"
        f"Зоны роста: {'; '.join(rep.gaps)}\n"
        "Сформируй максимально конкретный профиль разработчика: "
        "skill_comments по всем 5 навыкам с опорой на ответы, "
        "top_strengths, top_gaps и развёрнутый ai_resume. "
        "Строго по JSON-схеме, без общих заглушек."
    )
    skill_data = await _ask_json(
        SYSTEM_SKILL_REPORT,
        history,
        skill_user,
        _SKILL_SCHEMA_HINT,
        "профиль навыков",
        temperature=0.3,
        attempts=4,
        required_keys=(
            "skill_comments",
            "top_strengths",
            "top_gaps",
            "ai_resume",
        ),
        validate=_validate_skill_payload,
    )
    sk = _SkillReport.model_validate(skill_data)
    by_skill = {c.skill: c for c in sk.skill_comments}
    score_map = {
        "architecture": m["arch"],
        "code_understanding": m["code"],
        "prompting": m["prompting"],
        "adaptability": m["adapt"],
        "soft_skills": m["soft"],
    }
    comments = []
    for skill in _REQUIRED_SKILLS:
        score = max(0, min(100, int(score_map[skill])))
        verdict = "strong" if score >= 75 else "ok" if score >= 40 else "weak"
        comments.append(
            SkillComment(
                skill=skill,
                score=score,
                comment=by_skill[skill].comment.strip(),
                verdict=verdict,
            )
        )

    report = ReportResponse(
        interview_id=it.id,
        job_id=it.job_id,
        level=it.level,
        stack_id=it.stack_id,
        language_id=it.language_id,
        library_id=it.library_id,
        summary=rep.summary.strip(),
        stages=stages,
        strengths=rep.strengths,
        gaps=rep.gaps,
        recommendation=recommendation,
        competency_architecture=m["arch"],
        competency_code_understanding=m["code"],
        competency_adaptability=m["adapt"],
        competency_prompting=m["prompting"],
        competency_soft_skills=m["soft"],
        total_score_100=m["total"],
        final_grade=m["grade"],
        rejected=False,
        reject_reason=None,
        skill_comments=comments,
        top_strengths=sk.top_strengths,
        top_gaps=sk.top_gaps,
        ai_resume=sk.ai_resume.strip(),
    )
    _cache_put(it.id, report)
    return report


@router_analytics.get("/{interview_id}/report", response_model=ReportResponse)
@limiter.limit("10/minute")
async def report(
    interview_id: str,
    request: Request,
    user: UserDB = Depends(get_current_user),
) -> ReportResponse:
    it = await get(interview_id)
    if not it or (it.user_id is not None and it.user_id != user.id):
        raise HTTPException(404, "interview not found")
    if not it.finished:
        raise HTTPException(409, "interview is not finished")
    return await build_final_report(it)
