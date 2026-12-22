import type { ReactNode } from "react";
import { CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { SkillRadar, SKILL_LABELS, type SkillData } from "./SkillRadar";

// Иллюстративный профиль: статичный пример того, как будет выглядеть
// результат после интервью. Строгий стиль отчёта — без неона и анимаций.
const EXAMPLE_SKILLS: SkillData[] = [
    { skill: "prompting", score: 78, verdict: "strong" },
    { skill: "code_understanding", score: 71, verdict: "ok" },
    { skill: "architecture", score: 64, verdict: "ok" },
    { skill: "adaptability", score: 58, verdict: "weak" },
    { skill: "soft_skills", score: 74, verdict: "strong" },
];

const EXAMPLE_COMMENTS: Record<string, string> = {
    prompting:
        "ТЗ для ИИ ставит чётко: фиксирует роль, контекст и критерии приёмки, но забывает про ограничения по нагрузке.",
    code_understanding:
        "Находит гонки и галлюцинации API в ИИ-коде, объясняет сценарий воспроизведения; косметические дефекты пропускает.",
    architecture:
        "Предлагает разумные решения с trade-offs, но план миграции описывает поверхностно.",
    adaptability:
        "Сначала стабилизирует, потом ищет причину; метрики для гипотез подключает неохотно.",
    soft_skills:
        "Объясняет просто и на языке выгод; в стрессовых вопросах теряет структуру ответа.",
};

const EXAMPLE_STRENGTHS = [
    "Формулирует точные промпты с критериями приёмки",
    "Ловит скрытые дефекты в ИИ-коде и обосновывает фиксы",
    "Объясняет технические решения понятным языком",
];

const EXAMPLE_GAPS = [
    "Не всегда проверяет гипотезы метриками при инцидентах",
    "План миграции и обратная совместимость описываются поверхностно",
];

function Label({ children }: { children: ReactNode }) {
    return (
        <div className="mb-3 text-[13px] font-bold uppercase tracking-[0.12em] text-muted">
            {children}
        </div>
    );
}

export default function ProfileExample() {
    return (
        <div>
            <div className="mb-6 flex items-start gap-3 border-l-2 border-accent pl-4">
                <div className="min-w-0">
                    <div className="text-[15px] font-semibold">
                        Пример профиля кандидата
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-muted sm:text-base">
                        Так будет выглядеть ваш результат после интервью.
                        Данные иллюстративные.
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6 sm:gap-8">
                <div className="min-w-0">
                    <Label>Итоговый уровень</Label>
                    <div className="text-[38px] font-extrabold leading-none text-accent sm:text-[46px]">
                        Middle
                    </div>
                </div>
                <div className="min-w-[200px] flex-1">
                    <Label>Общий балл</Label>
                    <div className="text-[26px] font-extrabold leading-none tabular-nums sm:text-[28px]">
                        70
                        <span className="text-[17px] font-normal text-muted">
                            /100
                        </span>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
                        <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: "70%" }}
                        />
                    </div>
                </div>
            </div>

            <section className="mt-7 sm:mt-8">
                <Label>Профиль навыков</Label>
                <div className="mx-auto flex w-full max-w-[420px] justify-center">
                    <SkillRadar skills={EXAMPLE_SKILLS} />
                </div>
                <div className="mt-6 divide-y divide-line border-y border-line">
                    {EXAMPLE_SKILLS.map((sc) => (
                        <div key={sc.skill} className="py-3.5">
                            <div className="flex items-baseline justify-between gap-3">
                                <span className="flex min-w-0 items-center gap-2 text-[15px] font-semibold">
                                    {sc.verdict === "strong" ? (
                                        <CheckCircle2
                                            size={15}
                                            className="shrink-0 text-accent"
                                        />
                                    ) : sc.verdict === "weak" ? (
                                        <XCircle
                                            size={15}
                                            className="shrink-0 text-warn"
                                        />
                                    ) : (
                                        <AlertTriangle
                                            size={15}
                                            className="shrink-0 text-muted"
                                        />
                                    )}
                                    <span className="min-w-0 break-words">
                                        {SKILL_LABELS[sc.skill] || sc.skill}
                                    </span>
                                </span>
                                <span
                                    className={`shrink-0 text-[15px] font-bold tabular-nums ${sc.verdict === "strong" ? "text-accent" : "text-ink-2"}`}
                                >
                                    {sc.score}/100
                                </span>
                            </div>
                            <p className="mt-1 break-words text-[15px] leading-relaxed text-ink-2">
                                {EXAMPLE_COMMENTS[sc.skill]}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="mt-7 grid gap-8 border-t border-line pt-6 sm:mt-8 sm:grid-cols-2 sm:gap-10">
                <div className="min-w-0">
                    <div className="mb-3 flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-accent">
                        <CheckCircle2 size={15} className="shrink-0" /> Что
                        знаете хорошо
                    </div>
                    <ul className="list-disc space-y-2 pl-5 text-[15px] text-ink-2">
                        {EXAMPLE_STRENGTHS.map((s, i) => (
                            <li key={i} className="break-words">
                                {s}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="min-w-0">
                    <div className="mb-3 flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-warn">
                        <AlertTriangle size={15} className="shrink-0" /> Что
                        подтянуть
                    </div>
                    <ul className="list-disc space-y-2 pl-5 text-[15px] text-ink-2">
                        {EXAMPLE_GAPS.map((s, i) => (
                            <li key={i} className="break-words">
                                {s}
                            </li>
                        ))}
                    </ul>
                </div>
            </section>
        </div>
    );
}
