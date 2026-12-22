import { useEffect, useRef, useState } from "react";
import {
    Loader2,
    AlertTriangle,
    XCircle,
    CheckCircle2,
    ExternalLink,
    VideoOff,
} from "lucide-react";
import { api, ApiError } from "../api";
import type { ReportResponse } from "../types";

interface Props {
    interviewId: string;
    onReady: (report: ReportResponse) => void;
}

type Phase = "pending" | "failed" | "not_found";
type VideoStatus = "ok" | "failed" | "none";

export default function Processing({ interviewId, onReady }: Props) {
    const [phase, setPhase] = useState<Phase>("pending");
    const [elapsed, setElapsed] = useState(0);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [attemptKey, setAttemptKey] = useState(0);
    const videoStatusRef = useRef<VideoStatus | null>(null);
    if (videoStatusRef.current === null) {
        const v = localStorage.getItem("verum_video_status");
        videoStatusRef.current =
            v === "ok" ? "ok" : v === "failed" ? "failed" : "none";
    }
    const videoStatus = videoStatusRef.current;
    const [saveError, setSaveError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const readyReportRef = useRef<ReportResponse | null>(null);
    // onReady держим в ref: перерисовка родителя не должна перезапускать поллинг.
    const onReadyRef = useRef(onReady);
    onReadyRef.current = onReady;

    useEffect(() => {
        localStorage.removeItem("verum_video_status");
    }, []);

    useEffect(() => {
        let cancelled = false;
        let timer: number | undefined;
        const tick = async (attempt: number) => {
            if (cancelled) return;
            try {
                const report = await api.report(interviewId);
                if (cancelled) return;
                const token = localStorage.getItem("verum_token");
                if (token) {
                    // Авто-ретраи: попытка списывается на сервере при
                    // завершении интервью, но профиль кандидата сохраняется
                    // только через saveSkills — не теряем его при сбое.
                    let saved = false;
                    let lastErr: unknown = null;
                    for (let attempt = 0; attempt < 3; attempt++) {
                        try {
                            await api.saveSkills(
                                report.interview_id || interviewId,
                            );
                            saved = true;
                            break;
                        } catch (e) {
                            lastErr = e;
                            if (attempt < 2)
                                await new Promise((r) =>
                                    window.setTimeout(r, 2000 * (attempt + 1)),
                                );
                        }
                    }
                    if (cancelled) return;
                    if (saved) {
                        localStorage.removeItem("verum_skills_failed");
                        onReadyRef.current(report);
                        return;
                    }
                    console.warn("Не удалось сохранить навыки:", lastErr);
                    // Не уходим на Report сразу — показываем предупреждение
                    // с кнопкой повтора прямо здесь.
                    localStorage.setItem("verum_skills_failed", "1");
                    readyReportRef.current = report;
                    setSaveError(
                        lastErr instanceof ApiError
                            ? lastErr.message
                            : String(lastErr),
                    );
                    return;
                }
                onReadyRef.current(report);
            } catch (e) {
                if (cancelled) return;
                if (e instanceof ApiError && e.status === 404) {
                    setPhase("not_found");
                    return;
                }
                if (
                    e instanceof ApiError &&
                    (e.status === 409 || e.status === 0 || e.status >= 500)
                ) {
                    if (attempt >= 6) {
                        setPhase("failed");
                        setErrorMsg(e.message);
                        return;
                    }
                    timer = window.setTimeout(
                        () => tick(attempt + 1),
                        Math.min(5000, 1200 + attempt * 400),
                    );
                    return;
                }
                setPhase("failed");
                setErrorMsg(e instanceof ApiError ? e.message : String(e));
            }
        };
        void tick(0);
        const started = Date.now();
        const el = window.setInterval(
            () => setElapsed(Math.round((Date.now() - started) / 1000)),
            500,
        );
        return () => {
            cancelled = true;
            if (timer) window.clearTimeout(timer);
            window.clearInterval(el);
        };
    }, [interviewId, attemptKey]);

    const retrySave = async () => {
        const report = readyReportRef.current;
        if (!report || saving) return;
        setSaving(true);
        try {
            await api.saveSkills(report.interview_id || interviewId);
            localStorage.removeItem("verum_skills_failed");
            setSaveError(null);
            onReadyRef.current(report);
        } catch (e) {
            setSaveError(e instanceof ApiError ? e.message : String(e));
        } finally {
            setSaving(false);
        }
    };

    const continueWithoutSave = () => {
        const report = readyReportRef.current;
        if (report) onReadyRef.current(report);
    };

    const goHome = () => {
        window.location.href = "https://verumskills.ru";
    };

    return (
        <div className="min-h-screen bg-page text-ink">
            <div className="mx-auto w-full max-w-[700px] px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-12">
                {phase === "pending" && (
                    <>
                        <div className="mb-6 border-b border-line pb-5 sm:mb-8">
                            <h1 className="text-[23px] font-bold leading-tight tracking-tight sm:text-[26px] md:text-[30px]">
                                Анализируем ответы
                            </h1>
                            <p className="mt-1.5 text-[15px] leading-relaxed text-muted sm:text-[15px]">
                                ИИ оценивает архитектурное мышление и работу с
                                кодом — обычно до 40 секунд.
                            </p>
                        </div>
                        <div className="flex items-center gap-3 sm:gap-4">
                            <Loader2
                                size={24}
                                className="shrink-0 animate-spin text-accent"
                            />
                            <div className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2">
                                <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
                            </div>
                            <span className="shrink-0 text-[15px] font-semibold tabular-nums sm:text-[15px]">
                                {elapsed} с
                            </span>
                        </div>
                        {saveError ? (
                            <div className="mt-6 rounded-[12px] border border-warn/40 bg-surface p-4 sm:mt-8 sm:p-5">
                                <div className="flex items-start gap-3">
                                    <AlertTriangle
                                        size={20}
                                        className="mt-0.5 shrink-0 text-warn"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-[15px] font-semibold">
                                            Отчёт готов, но навыки не
                                            сохранились
                                        </p>
                                        <p className="mt-1 break-words text-[13px] text-muted sm:text-[14px]">
                                            {saveError}
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-4 flex flex-wrap items-center gap-3">
                                    <button
                                        onClick={retrySave}
                                        disabled={saving}
                                        className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-accent px-5 text-[14px] font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60 sm:text-[15px]"
                                    >
                                        {saving ? (
                                            <Loader2
                                                size={15}
                                                className="animate-spin"
                                            />
                                        ) : null}
                                        Повторить сохранение
                                    </button>
                                    <button
                                        onClick={continueWithoutSave}
                                        className="text-[13px] text-muted transition-colors hover:text-accent sm:text-[14px]"
                                    >
                                        Показать отчёт без сохранения
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-6 divide-y divide-line border-y border-line sm:mt-8">
                                <div className="flex items-center gap-3 py-3.5">
                                    {videoStatus === "ok" ? (
                                        <>
                                            <CheckCircle2
                                                size={18}
                                                className="shrink-0 text-accent"
                                            />
                                            <span className="min-w-0 text-[15px] font-medium">
                                                Видео загружено
                                            </span>
                                        </>
                                    ) : videoStatus === "failed" ? (
                                        <>
                                            <AlertTriangle
                                                size={18}
                                                className="shrink-0 text-warn"
                                            />
                                            <span className="min-w-0 text-[15px] font-medium text-warn">
                                                Видео не загрузилось — ответы
                                                засчитаны
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <VideoOff
                                                size={18}
                                                className="shrink-0 text-muted"
                                            />
                                            <span className="min-w-0 text-[15px] font-medium text-muted">
                                                Видео не отправлялось — ответы
                                                засчитаны
                                            </span>
                                        </>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 py-3.5">
                                    <Loader2
                                        size={18}
                                        className="shrink-0 animate-spin text-accent"
                                    />
                                    <span className="min-w-0 text-[15px] font-medium sm:text-[15px]">
                                        ИИ формирует вердикт…
                                    </span>
                                </div>
                                <div className="flex items-center gap-3 py-3.5 opacity-45">
                                    <span className="h-[18px] w-[18px] shrink-0 rounded-full border-2 border-muted" />
                                    <span className="min-w-0 text-[15px] text-muted sm:text-[15px]">
                                        Готовый отчёт
                                    </span>
                                </div>
                            </div>
                        )}
                        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 sm:mt-8">
                            <span className="min-w-0 truncate text-[13px] text-muted sm:text-[14px]">
                                ID: {interviewId.slice(0, 8)}
                            </span>
                            <button
                                onClick={goHome}
                                className="inline-flex shrink-0 items-center gap-1.5 text-[14px] text-muted transition-colors hover:text-accent sm:text-[15px]"
                            >
                                <ExternalLink size={14} /> Вернуться в профиль
                            </button>
                        </div>
                    </>
                )}

                {phase === "not_found" && (
                    <div className="border-y border-line py-14 text-center sm:py-16">
                        <XCircle size={32} className="mx-auto mb-3 text-warn" />
                        <h1 className="text-[19px] font-bold sm:text-[20px]">
                            Интервью не найдено
                        </h1>
                        <p className="mt-1 text-[15px] leading-relaxed text-muted sm:text-[15px]">
                            Возможно, сессия удалена или истекла. Начните
                            заново.
                        </p>
                        <button
                            onClick={goHome}
                            className="mt-5 inline-flex h-11 items-center gap-2 rounded-[10px] bg-accent px-6 text-[15px] font-semibold text-white transition-colors hover:bg-accent-hover"
                        >
                            <ExternalLink size={16} /> Вернуться в профиль
                        </button>
                    </div>
                )}

                {phase === "failed" && (
                    <div className="border-y border-line py-14 text-center sm:py-16">
                        <AlertTriangle
                            size={32}
                            className="mx-auto mb-3 text-warn"
                        />
                        <h1 className="text-[19px] font-bold sm:text-[20px]">
                            Не удалось получить отчёт
                        </h1>
                        <p className="mt-1 break-words text-[15px] text-warn sm:text-[15px]">
                            {errorMsg}
                        </p>
                        <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
                            <button
                                onClick={() => {
                                    setPhase("pending");
                                    setErrorMsg(null);
                                    setAttemptKey((k) => k + 1);
                                }}
                                className="h-11 rounded-[10px] bg-accent px-6 text-[15px] font-semibold text-white transition-colors hover:bg-accent-hover"
                            >
                                Повторить
                            </button>
                            <button
                                onClick={goHome}
                                className="h-11 rounded-[10px] border border-line bg-surface px-6 text-[15px] font-semibold transition-colors hover:border-accent"
                            >
                                Вернуться в профиль
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
