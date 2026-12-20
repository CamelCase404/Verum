from __future__ import annotations

import logging

logger = logging.getLogger(__name__)
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field, field_validator

from ..auth import UserDB, get_current_user
from ..gigachat_client import ask_chat
from ..interview_store import get
from ..prompts import SYSTEM_REPORT, SYSTEM_SKILL_REPORT
from ..schemas import ReportResponse, SkillComment, StageScore
from .auth import limiter
from .interview_agents import _get_history, _parse_json
from .interview_constants import STAGE0_QUESTIONS, STAGE1_QUESTIONS

router_analytics = APIRouter()

_GAP_HINTS = {
    "Архитектурное мышление": "Архитектура: разберите границы компонентов и trade-offs на 2-3 реальных кейсах (очереди vs синхронные вызовы, границы транзакций); потренируйтесь объяснять выбор письменно.",
    "Понимание кода": "Понимание кода: возьмите 3-5 сниппетов AI-кода с скрытыми дефектами контрактов библиотек, найдите баг и объясните нарушенный инвариант; сверяйтесь с документацией API.",
    "Работа с ИИ": "Prompting: тренируйте ТЗ для ИИ-копилота по схеме вход/выход/ограничения/проверка результата; сравнивайте генерации по чек-листу edge cases.",
    "Адаптивность": "Диагностика аварий: разберите реальные stacktrace и логи пулов/таймаутов, учитесь выводить первопричину из логов и критиковать советы ИИ.",
    "Soft Skills": "Коммуникация: структурируйте ответы по схеме «проблема → причина → решение → проверка», избегайте обрывочных формулировок.",
}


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


_SKILL_TEXT = {
    "architecture": {
        "strong": "Уверенно выделяет границы компонентов и обосновывает выбор через trade-offs; аргументация опирается на ограничения по данным и нагрузке.",
        "ok": "Структуру решения видит, но обоснование выбора поверхностное: не хватает учёта границ транзакций и поведения под нагрузкой.",
        "weak": "Описывает реализацию вместо архитектурного решения: границы ответственности компонентов и альтернативы не разбирает.",
    },
    "code_understanding": {
        "strong": "Точно локализует дефект в чужом коде, называет нарушенный контракт библиотеки и предлагает корректный патч.",
        "ok": "Направление проблемы находит, но причину формулирует общими словами; контракт API проверяет не всегда.",
        "weak": "Дефект не локализует: рассуждает о симптомах, не сверяясь с контрактами и порядком вызовов библиотеки.",
    },
    "prompting": {
        "strong": "Пишет ТЗ для ИИ-копилота с явными входами/выходами, ограничениями и способом проверки результата.",
        "ok": "Требования формулирует, но edge cases и критерии приёмки проработаны частично — генерация останется неоднозначной.",
        "weak": "Промпт сводится к пересказу задачи: нет ограничений, форматов данных и проверки корректности результата.",
    },
    "adaptability": {
        "strong": "Выводит первопричину из логов, отсекает вредный совет ИИ и предлагает системное решение с проверяемым эффектом.",
        "ok": "Диагноз ставит верно, но системное решение подменяет точечной заплаткой; совет ИИ критикует без разбора причины.",
        "weak": "По логам первопричину не выводит; принимает рекомендацию ИИ без проверки её влияния на инцидент.",
    },
    "soft_skills": {
        "strong": "Излагает по схеме проблема → причина → решение → проверка; сложные вещи объясняет ясно и без потери деталей.",
        "ok": "Мысль прослеживается, но структура ответа рыхлая: часть выводов приходится домысливать ревьюеру.",
        "weak": "Ответы обрывочные и несвязные: позицию защитить сложно, терминология используется неточно.",
    },
}


class _Report(BaseModel):
    @field_validator("strengths", "gaps", mode="before")
    @classmethod
    def _norm_report_lists(cls, v):
        return _flatten_items(v)

    summary: str = "Резюме отсутствует."
    stages: list[StageScore] = Field(default_factory=list)
    strengths: list[str] = Field(default_factory=list)
    gaps: list[str] = Field(default_factory=list)
    recommendation: str = "insufficient_evidence"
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
    ai_resume: str | None = None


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


@router_analytics.get("/{interview_id}/report", response_model=ReportResponse)
@limiter.limit("10/minute")
async def report(
    interview_id: str, request: Request, user: UserDB = Depends(get_current_user)
) -> ReportResponse:
    it = await get(interview_id)
    if not it or (it.user_id is not None and it.user_id != user.id):
        raise HTTPException(404, "interview not found")
    if not it.finished:
        raise HTTPException(409, "interview is not finished")

    if it.rejected:
        return ReportResponse(
            interview_id=it.id,
            job_id=it.job_id,
            level=it.level,
            stack_id=it.stack_id,
            language_id=it.language_id,
            summary="Интервью было прервано или кандидат дисквалифицирован.",
            stages=[],
            strengths=[],
            gaps=[it.reject_reason or "Нарушение правил платформы"],
            recommendation="no_hire",
            competency_architecture=0,
            competency_code_understanding=0,
            competency_prompting=0,
            competency_adaptability=0,
            competency_soft_skills=0,
            total_score_100=0,
            final_grade="Reject",
            rejected=True,
            reject_reason=it.reject_reason,
        )

    user_turns = [t for t in it.turns if t.role == "user"]
    total_answers = len(user_turns)
    skips = sum(1 for t in user_turns if t.content == "Кандидат пропустил вопрос.")
    all_scores = [getattr(t, "score", None) for t in user_turns]
    valid_scores = [sc for sc in all_scores if sc is not None]
    avg_score = (
        (sum([sc if sc is not None else 0 for sc in all_scores]) / len(all_scores))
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
    arch_c = [v for _, v in [(0, avg_s0), (2, avg_s2)] if v != -1]
    arch = int(sum(arch_c) / len(arch_c)) if arch_c else 0
    code = avg_s1 if avg_s1 != -1 else 0
    prompt_c = [v for _, v in [(0, avg_s0)] if v != -1]
    prompting = int(sum(prompt_c) / len(prompt_c)) if prompt_c else 0
    adapt = avg_s2 if avg_s2 != -1 else 0

    if total_answers > 0 and (skips == total_answers or (skips / total_answers) >= 0.5):
        reason = (
            "Все вопросы пропущены."
            if skips == total_answers
            else f"Пропущено {skips} из {total_answers} вопросов."
        )
        return ReportResponse(
            interview_id=it.id,
            job_id=it.job_id,
            level=it.level,
            stack_id=it.stack_id,
            language_id=it.language_id,
            summary=reason,
            stages=[],
            strengths=[],
            gaps=["Кандидат пропустил критическую часть вопросов."],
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
        )
    fallback_stages = [
        StageScore(
            stage=0,
            stage_name="AI-Driven Prompting",
            score=max(0, avg_s0),
            evidence=["Ответы зафиксированы."],
            gaps=[],
        ),
        StageScore(
            stage=1,
            stage_name="Ревью ИИ-кода",
            score=max(0, avg_s1),
            evidence=["Ответы зафиксированы."],
            gaps=[],
        ),
        StageScore(
            stage=2,
            stage_name="Стресс-тест",
            score=max(0, avg_s2),
            evidence=["Ответы зафиксированы."],
            gaps=[],
        ),
    ]
    history = _get_history(it)
    ai_user = f"Уровень: {it.level}. Стек: {it.stack_id}. Языки: {it.language_id}.\nСформируй отчёт строго по схеме JSON."
    parsed = None
    try:
        raw = await ask_chat(
            SYSTEM_REPORT.replace("{level}", str(it.level)), history, ai_user
        )
        parsed = _Report.model_validate(_parse_json(raw))
        parsed.stages = fallback_stages
    except Exception as e:
        print(f"⚠️ SYSTEM_REPORT упал: {e}")
    if parsed is None:
        _strengths, _gaps = [], []
        for name, v in [
            ("Архитектурное мышление", arch),
            ("Понимание кода", code),
            ("Работа с ИИ", prompting),
            ("Адаптивность", adapt),
            ("Soft Skills", soft),
        ]:
            if v >= 70:
                _strengths.append(name)
            elif v < 40:
                _gaps.append(_GAP_HINTS.get(name, name))
        if len(_gaps) < 2:
            _lowest = sorted(
                [
                    ("Архитектурное мышление", arch),
                    ("Понимание кода", code),
                    ("Работа с ИИ", prompting),
                    ("Адаптивность", adapt),
                    ("Soft Skills", soft),
                ],
                key=lambda kv: kv[1],
            )[:2]
            for _nm, _vv in _lowest:
                _h = _GAP_HINTS.get(_nm, _nm)
                if _h not in _gaps:
                    _gaps.append(_h)
        parsed = _Report(
            summary=f"Кандидат показал общий балл {total}/100. Сильные стороны: {', '.join(_strengths) if _strengths else 'не выявлены'}. Зоны роста: {', '.join(_gaps) if _gaps else 'не выявлены'}.",
            stages=fallback_stages,
            strengths=_strengths or ["Ответы зафиксированы в системе."],
            gaps=_gaps or [_GAP_HINTS["Понимание кода"], _GAP_HINTS["Работа с ИИ"]],
            recommendation="insufficient_evidence",
        )
    initial_level = it.level.lower()
    grade = (
        "Reject"
        if total < 15
        else "Junior" if total <= 50 else "Middle" if total <= 75 else "Senior"
    )
    if initial_level == "junior" and grade in ("Middle", "Senior"):
        grade = "Junior"
    elif initial_level == "middle" and grade == "Senior":
        grade = "Middle"
    skill_parsed = None
    try:
        skill_user = (
            f"Уровень: {it.level}. Итоговый балл: {total}/100. Грейд: {grade}.\n"
            f"Покомпонентные оценки: architecture={arch}, code_understanding={code}, "
            f"prompting={prompting}, adaptability={adapt}, soft_skills={soft}.\n"
            f"Сформируй skill_comments строго по JSON-схеме."
        )
        raw_skill = await ask_chat(SYSTEM_SKILL_REPORT, history, skill_user)
        skill_parsed = _SkillReport.model_validate(_parse_json(raw_skill))
    except Exception:
        pass
    if skill_parsed is None:

        def _mk(sk, v):
            vd = "strong" if v >= 75 else "ok" if v >= 40 else "weak"
            txt = _SKILL_TEXT.get(sk, {}).get(
                vd, "Оценка сформирована по ответам кандидата."
            )
            return SkillComment(skill=sk, score=v, comment=txt, verdict=vd)

        skill_parsed = _SkillReport(
            skill_comments=[
                _mk("architecture", arch),
                _mk("code_understanding", code),
                _mk("prompting", prompting),
                _mk("adaptability", adapt),
                _mk("soft_skills", soft),
            ],
            top_strengths=parsed.strengths[:2],
            top_gaps=parsed.gaps[:2],
            ai_resume=(
                f"Специалист уровня {grade}, общий балл {total}/100. "
                f"Сильнее всего: {', '.join(parsed.strengths[:2]) or 'базовые навыки'}. "
                f"Зона роста: {', '.join(parsed.gaps[:2]) or 'больше практики'}. "
                f"На рынке закрывает задачи своего грейда; сложные архитектурные решения пока требуют ревью."
            ),
        )
    if not parsed.strengths:
        parsed.strengths = [
            sc.skill.replace("_", " ").title()
            for sc in skill_parsed.skill_comments
            if sc.verdict == "strong"
        ] or ["Базовое понимание кода"]
    if not parsed.gaps:
        parsed.gaps = [
            sc.comment for sc in skill_parsed.skill_comments if sc.verdict == "weak"
        ][:3] or [_GAP_HINTS["Понимание кода"], _GAP_HINTS["Работа с ИИ"]]
    if not skill_parsed.top_strengths:
        skill_parsed.top_strengths = parsed.strengths[:2]
    if not skill_parsed.top_gaps:
        skill_parsed.top_gaps = parsed.gaps[:2]
    if len(skill_parsed.top_gaps) < 2:
        for _h in [
            _GAP_HINTS["Понимание кода"],
            _GAP_HINTS["Работа с ИИ"],
            _GAP_HINTS["Архитектурное мышление"],
        ]:
            if _h not in skill_parsed.top_gaps:
                skill_parsed.top_gaps.append(_h)
            if len(skill_parsed.top_gaps) >= 2:
                break
    if not skill_parsed.ai_resume:
        skill_parsed.ai_resume = parsed.summary
    return ReportResponse(
        interview_id=it.id,
        job_id=it.job_id,
        level=it.level,
        stack_id=it.stack_id,
        language_id=it.language_id,
        library_id=it.library_id,
        summary=parsed.summary,
        stages=parsed.stages,
        strengths=parsed.strengths,
        gaps=parsed.gaps,
        recommendation=(
            parsed.recommendation
            if parsed.recommendation in ("hire", "no_hire", "insufficient_evidence")
            else "insufficient_evidence"
        ),
        competency_architecture=arch,
        competency_code_understanding=code,
        competency_adaptability=adapt,
        competency_prompting=prompting,
        competency_soft_skills=soft,
        total_score_100=total,
        final_grade=grade,
        rejected=False,
        reject_reason=None,
        skill_comments=skill_parsed.skill_comments,
        top_strengths=skill_parsed.top_strengths,
        top_gaps=skill_parsed.top_gaps,
        ai_resume=skill_parsed.ai_resume,
    )
