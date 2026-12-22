import type { ReactNode } from "react";
import { CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { SkillRadar, SKILL_LABELS, type SkillData } from "./SkillRadar";

// Иллюстративный профиль: статичный пример того, как будет выглядеть
// результат после интервью.
const EXAMPLE_SKILLS: SkillData[] = [
    { skill: "prompting", score: 78, verdict: "strong" },
    { skill: "code_understanding", score: 71, verdict: "ok" },
    { skill: "architecture", score: 64, verdict: "ok" },
    { skill: "adaptability", score: 58, verdict: "weak" },
    { skill: "soft_skills", score: 74, verdict: "strong" },
];

const EXAMPLE_COMMENTS: Record<string, string> = {
    prompting:
        "Стаит задачу письменно: роль, контекст, критерии приёмки. Но граничные случаи — пустые данные, большой объём — проверяет не всегда.",
    code_understanding:
        "В ревью находит гонки данных и неверные вызовы API, умеет воспроизвести баг. Мелочи вроде мёртвого кода пропускает.",
    architecture:
        "Решения предлагает с обоснованием, однако план миграции пишет поверхностно: про обратную совместимость и откат забывает.",
    adaptability:
        "В аварийной ситуации сначала устраняет симптомы, причину ищет позже. Гипотезы предлагает без опор на метрики.",
    soft_skills:
        "Объясняет сложное простыми словами и держит структуру ответа, но в спорных темах уходит в лишние детали.",
};

const EXAMPLE_STRENGTHS = [
    "Пишет понятные промпты с критериями приёмки",
    "В ревью ловит гонки и ошибки в работе с API",
    "Объясняет технические решения простыми словами",
];

const EXAMPLE_GAPS = [
    "В инцидентах редко проверяет гипотезы метриками",
    "План миграции описывает поверхностно, забывает про откат",
];

function Label({ children }: { children: ReactNode }) {
    return (
        <div className="mb-3 text-center text-[13px] font-bold uppercase tracking-[0.12em] text-muted">
            {children}
        </div>
    );
}

export default function ProfileExample() {
    return (
        <div>
            <div className="mx-auto mb-6 flex max-w-[560px] items-start gap-3 border-l-2 border-accent pl-4">
                <div className="min-w-0">
                    <div className="text-[15px] font-semibold">
                        Пример профиля кандидата
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-muted sm:text-base">
                        Так будет выглядеть ваш результат после интервью. Данные
                        иллюстративные.
                    </p>
                </div>
            </div>

            <div className="flex flex-col items-center gap-6 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-center sm:gap-12">
                <div className="min-w-0 text-center sm:text-left">
                    <Label>Итоговый уровень</Label>
                    <div className="text-[38px] font-extrabold leading-none text-accent sm:text-[46px]">
                        Middle
                    </div>
                </div>
                <div className="w-full max-w-[260px]">
                    <Label>Общий балл</Label>
                    <div className="text-center text-[26px] font-extrabold leading-none tabular-nums sm:text-left sm:text-[28px]">
                        70
                        <span className="text-[17px] font-normal text-muted">
                            /100
                        </span>
                    </div>
                    <div className="mx-auto mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-2 sm:mx-0">
                        <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: "70%" }}
                        />
                    </div>
                </div>
            </div>

            <section className="mt-7 sm:mt-8">
                <Label>Профиль навыков</Label>
                <div className="mx-auto flex w-full max-w-[520px] justify-center">
                    <SkillRadar
                        skills={EXAMPLE_SKILLS}
                        labelMode="icon"
                        maxWidth={500}
                    />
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
                <div className="min-w-0 text-center sm:text-left">
                    <div className="mb-3 flex items-center justify-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-accent sm:justify-start">
                        <CheckCircle2 size={15} className="shrink-0" /> Что
                        знаете хорошо
                    </div>
                    <ul className="list-inside space-y-2 text-[15px] text-ink-2 sm:list-disc sm:pl-5">
                        {EXAMPLE_STRENGTHS.map((s, i) => (
                            <li key={i} className="break-words">
                                {s}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="min-w-0 text-center sm:text-left">
                    <div className="mb-3 flex items-center justify-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-warn sm:justify-start">
                        <AlertTriangle size={15} className="shrink-0" /> Что
                        подтянуть
                    </div>
                    <ul className="list-inside space-y-2 text-[15px] text-ink-2 sm:list-disc sm:pl-5">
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
