import { useEffect, useState, type ReactNode } from "react";
import {
    CheckCircle2,
    XCircle,
    AlertTriangle,
    ExternalLink,
    Sparkles,
    RotateCcw,
} from "lucide-react";
import { motion } from "framer-motion";
import { api } from "../api";
import type { ReportResponse } from "../types";
import { SkillRadar, SKILL_LABELS } from "../components/SkillRadar";

function Label({ children }: { children: ReactNode }) {
    return (
        <div className="mb-3 text-[13px] font-bold uppercase tracking-[0.12em] text-muted">
            {children}
        </div>
    );
}

interface Props {
    report: ReportResponse;
    onRestart?: () => void;
}

export default function Report({ report, onRestart }: Props) {
    const goHome = () => {
        window.location.href = "https://verumskills.ru";
    };
    const strengths = report.top_strengths?.length
        ? report.top_strengths
        : report.strengths || [];
    const gaps = report.top_gaps?.length ? report.top_gaps : report.gaps || [];

    // Человекочитаемые названия стека/языка/библиотек вместо сырых ID.
    const [names, setNames] = useState<{
        stack?: string;
        languages: Record<string, string>;
        libraries: Record<string, string>;
    }>({ languages: {}, libraries: {} });

    useEffect(() => {
        const controller = new AbortController();
        api.catalog()
            .then((catalog) => {
                if (controller.signal.aborted) return;
                const stack = catalog.stacks.find(
                    (s) => s.id === report.stack_id,
                );
                const languages: Record<string, string> = {};
                const libraries: Record<string, string> = {};
                for (const lang of stack?.languages || []) {
                    languages[lang.id] = lang.name;
                    for (const lib of lang.libraries || [])
                        libraries[lib.id] = lib.name;
                }
                setNames({ stack: stack?.name, languages, libraries });
            })
            .catch(() => {
                /* названия останутся сырыми ID — не критично */
            });
        return () => controller.abort();
    }, [report.stack_id]);

    // Баннер, если Processing не смог сохранить профиль (есть повтор).
    const [skillsFailed, setSkillsFailed] = useState(
        () => localStorage.getItem("verum_skills_failed") === "1",
    );
    const [retrying, setRetrying] = useState(false);

    const retrySave = async () => {
        setRetrying(true);
        try {
            await api.saveSkills(report.interview_id);
            localStorage.removeItem("verum_skills_failed");
            setSkillsFailed(false);
        } catch {
            /* флаг остаётся — можно попробовать ещё раз */
        } finally {
            setRetrying(false);
        }
    };

    const langNames = report.language_id
        ? report.language_id
              .split(",")
              .map((id) => names.languages[id.trim()] || id.trim())
              .filter(Boolean)
              .join(", ")
        : "";
    const libNames = report.library_id
        ? report.library_id
              .split(",")
              .map((id) => names.libraries[id.trim()] || id.trim())
              .filter(Boolean)
              .join(", ")
        : "";

    return (
        <div className="min-h-screen bg-page text-ink">
            <div className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-12">
                <div className="mb-6 border-b border-line pb-5 sm:mb-8">
                    <h1 className="text-[24px] font-bold leading-tight tracking-tight sm:text-[28px] md:text-[32px]">
                        Результат интервью
                    </h1>
                    <p className="mt-1.5 break-words text-[15px] text-muted">
                        {report.level} · {names.stack || report.stack_id}
                        {langNames ? ` · ${langNames}` : ""}
                        {libNames ? ` · ${libNames}` : ""}
                    </p>
                </div>

                {skillsFailed && (
                    <div className="mb-6 flex flex-col gap-3 border-l-2 border-warn pl-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-start gap-2 text-[14px] text-warn sm:text-[15px]">
                            <AlertTriangle
                                size={15}
                                className="mt-0.5 shrink-0"
                            />
                            <span className="min-w-0 break-words">
                                Результат не сохранился в профиль — интервью мог
                                не засчитаться.
                            </span>
                        </div>
                        <button
                            onClick={retrySave}
                            disabled={retrying}
                            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[14px] font-semibold transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
                        >
                            <RotateCcw
                                size={14}
                                className={retrying ? "animate-spin" : ""}
                            />
                            Повторить сохранение
                        </button>
                    </div>
                )}

                {report.rejected ? (
                    <div className="flex items-start gap-3 border-l-2 border-warn pl-4">
                        <XCircle
                            className="mt-0.5 shrink-0 text-warn"
                            size={22}
                        />
                        <div className="min-w-0">
                            <div className="text-[15px] font-bold text-warn">
                                Интервью прервано
                            </div>
                            <div className="mt-1 break-words text-[15px] leading-relaxed text-ink-2">
                                {report.reject_reason || "Причина не указана"}
                            </div>
                        </div>
                    </div>
                ) : (
                    <>
                        {report.final_grade && (
                            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6 sm:gap-8">
                                <div className="min-w-0">
                                    <Label>Итоговый уровень</Label>
                                    <div className="text-[38px] font-extrabold leading-none text-accent sm:text-[46px]">
                                        {report.final_grade}
                                    </div>
                                </div>
                                {report.total_score_100 != null && (
                                    <div className="min-w-[200px] flex-1">
                                        <Label>Общий балл</Label>
                                        <div className="text-[26px] font-extrabold leading-none tabular-nums sm:text-[28px]">
                                            {report.total_score_100}
                                            <span className="text-[17px] font-normal text-muted">
                                                /100
                                            </span>
                                        </div>
                                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{
                                                    width: `${report.total_score_100}%`,
                                                }}
                                                transition={{
                                                    duration: 0.9,
                                                    ease: "easeOut",
                                                }}
                                                className="h-full rounded-full bg-accent"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        <section className="mt-7 sm:mt-8">
                            <Label>Профиль навыков</Label>
                            <div className="mx-auto flex w-full max-w-[420px] justify-center">
                                <SkillRadar
                                    skills={report.skill_comments || []}
                                />
                            </div>
                            {(report.skill_comments || []).length > 0 && (
                                <div className="mt-6 divide-y divide-line border-y border-line">
                                    {(report.skill_comments || []).map(
                                        (sc, idx) => (
                                            <motion.div
                                                key={sc.skill}
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{
                                                    delay: 0.15 + idx * 0.06,
                                                }}
                                                className="py-3.5"
                                            >
                                                <div className="flex items-baseline justify-between gap-3">
                                                    <span className="flex min-w-0 items-center gap-2 text-[15px] font-semibold">
                                                        {sc.verdict ===
                                                        "strong" ? (
                                                            <CheckCircle2
                                                                size={15}
                                                                className="shrink-0 text-accent"
                                                            />
                                                        ) : sc.verdict ===
                                                          "weak" ? (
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
                                                            {SKILL_LABELS[
                                                                sc.skill
                                                            ] ||
                                                                sc.skill.replace(
                                                                    /_/g,
                                                                    " ",
                                                                )}
                                                        </span>
                                                    </span>
                                                    <span
                                                        className={`shrink-0 text-[15px] font-bold tabular-nums ${sc.verdict === "strong" ? "text-accent" : "text-ink-2"}`}
                                                    >
                                                        {sc.score}/100
                                                    </span>
                                                </div>
                                                <p className="mt-1 break-words text-[15px] leading-relaxed text-ink-2">
                                                    {sc.comment}
                                                </p>
                                            </motion.div>
                                        ),
                                    )}
                                </div>
                            )}
                        </section>

                        {report.ai_resume && (
                            <section className="mt-7 border-t border-line pt-6 sm:mt-8">
                                <Label>ИИ-резюме</Label>
                                <blockquote className="border-l-2 border-accent pl-4">
                                    <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.12em] text-accent">
                                        <Sparkles size={13} /> Для профиля
                                    </div>
                                    <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-ink-2">
                                        {report.ai_resume}
                                    </p>
                                </blockquote>
                            </section>
                        )}

                        <section className="mt-7 grid gap-8 border-t border-line pt-6 sm:mt-8 sm:grid-cols-2 sm:gap-10">
                            <div className="min-w-0">
                                <div className="mb-3 flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-accent">
                                    <CheckCircle2
                                        size={15}
                                        className="shrink-0"
                                    />{" "}
                                    Что знаете хорошо
                                </div>
                                <ul className="list-disc space-y-2 pl-5 text-[15px] text-ink-2">
                                    {strengths.length ? (
                                        strengths.map((s, i) => (
                                            <li key={i} className="break-words">
                                                {s}
                                            </li>
                                        ))
                                    ) : (
                                        <li>Не выявлены</li>
                                    )}
                                </ul>
                            </div>
                            <div className="min-w-0">
                                <div className="mb-3 flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-warn">
                                    <AlertTriangle
                                        size={15}
                                        className="shrink-0"
                                    />{" "}
                                    Что подтянуть
                                </div>
                                <ul className="list-disc space-y-2 pl-5 text-[15px] text-ink-2">
                                    {gaps.length ? (
                                        gaps.map((s, i) => (
                                            <li key={i} className="break-words">
                                                {s}
                                            </li>
                                        ))
                                    ) : (
                                        <li>Не выявлены</li>
                                    )}
                                </ul>
                            </div>
                        </section>
                    </>
                )}

                <div className="mt-8 flex flex-col gap-3 border-t border-line pt-6 sm:mt-10 sm:flex-row">
                    <button
                        onClick={goHome}
                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-accent px-6 text-[16px] font-semibold text-white transition-colors hover:bg-accent-hover sm:w-auto sm:px-10"
                    >
                        <ExternalLink size={18} /> Вернуться в профиль
                    </button>
                    {onRestart && (
                        <button
                            onClick={onRestart}
                            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-line bg-surface px-6 text-[16px] font-semibold text-ink-2 transition-colors hover:border-accent hover:text-accent sm:w-auto"
                        >
                            <RotateCcw size={16} /> Пройти заново
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
