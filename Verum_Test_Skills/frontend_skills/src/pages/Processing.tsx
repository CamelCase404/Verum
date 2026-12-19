import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, XCircle, CheckCircle2, ExternalLink } from "lucide-react";
import { api, ApiError } from "../api";
import type { LevelId, ReportResponse } from "../types";

interface Props {
  interviewId: string;
  level: LevelId;
  onReady: (report: ReportResponse) => void;
  onAbort: () => void;
}
type Phase = "pending" | "failed" | "not_found";

export default function Processing({ interviewId, onReady }: Props) {
  const [phase, setPhase] = useState<Phase>("pending");
  const [elapsed, setElapsed] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attemptKey, setAttemptKey] = useState(0);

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
          try {
            await api.saveSkills({ ...report, interview_id: report.interview_id || interviewId, rejected: report.rejected ?? false });
          } catch (e) { console.warn("Не удалось сохранить навыки:", e); }
        }
        onReady(report);
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 404) { setPhase("not_found"); return; }
        if (e instanceof ApiError && (e.status === 409 || e.status === 0 || e.status >= 500)) {
          if (attempt >= 6) { setPhase("failed"); setErrorMsg(e.message); return; }
          timer = window.setTimeout(() => tick(attempt + 1), Math.min(5000, 1200 + attempt * 400));
          return;
        }
        setPhase("failed");
        setErrorMsg(e instanceof ApiError ? e.message : String(e));
      }
    };
    void tick(0);
    const started = Date.now();
    const el = window.setInterval(() => setElapsed(Math.round((Date.now() - started) / 1000)), 500);
    return () => { cancelled = true; if (timer) window.clearTimeout(timer); window.clearInterval(el); };
  }, [interviewId, onReady, attemptKey]);

  const goHome = () => { window.location.href = "https://verumskills.ru"; };

  return (
    <div className="min-h-screen bg-page text-ink">
      <div className="mx-auto w-full max-w-[700px] px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-12">
        {phase === "pending" && (
          <>
            <div className="mb-6 border-b border-line pb-5 sm:mb-8">
              <h1 className="text-[23px] font-bold leading-tight tracking-tight sm:text-[26px] md:text-[30px]">Анализируем ответы</h1>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted sm:text-[15px]">
                ИИ оценивает архитектурное мышление и работу с кодом — обычно до 40 секунд.
              </p>
            </div>
            <div className="flex items-center gap-3 sm:gap-4">
              <Loader2 size={24} className="shrink-0 animate-spin text-accent" />
              <div className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
              </div>
              <span className="shrink-0 text-[14.5px] font-semibold tabular-nums sm:text-[15px]">{elapsed} с</span>
            </div>
            <div className="mt-6 divide-y divide-line border-y border-line sm:mt-8">
              <div className="flex items-center gap-3 py-3.5">
                <CheckCircle2 size={18} className="shrink-0 text-accent" />
                <span className="min-w-0 text-[14.5px] font-medium sm:text-[15px]">Видео загружено</span>
              </div>
              <div className="flex items-center gap-3 py-3.5">
                <Loader2 size={18} className="shrink-0 animate-spin text-accent" />
                <span className="min-w-0 text-[14.5px] font-medium sm:text-[15px]">ИИ формирует вердикт…</span>
              </div>
              <div className="flex items-center gap-3 py-3.5 opacity-45">
                <span className="h-[18px] w-[18px] shrink-0 rounded-full border-2 border-muted" />
                <span className="min-w-0 text-[14.5px] text-muted sm:text-[15px]">Готовый отчёт</span>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 sm:mt-8">
              <span className="min-w-0 truncate text-[13px] text-muted sm:text-[13.5px]">ID: {interviewId.slice(0, 8)}</span>
              <button onClick={goHome} className="inline-flex shrink-0 items-center gap-1.5 text-[14px] text-muted transition-colors hover:text-accent sm:text-[14.5px]">
                <ExternalLink size={14} /> Вернуться в профиль
              </button>
            </div>
          </>
        )}

        {phase === "not_found" && (
          <div className="border-y border-line py-14 text-center sm:py-16">
            <XCircle size={32} className="mx-auto mb-3 text-warn" />
            <h1 className="text-[19px] font-bold sm:text-[20px]">Интервью не найдено</h1>
            <p className="mt-1 text-[14.5px] leading-relaxed text-muted sm:text-[15px]">Возможно, сессия удалена или истекла. Начните заново.</p>
            <button onClick={goHome} className="mt-5 inline-flex h-11 items-center gap-2 rounded-[10px] bg-accent px-6 text-[15px] font-semibold text-white transition-colors hover:brightness-110">
              <ExternalLink size={16} /> Вернуться в профиль
            </button>
          </div>
        )}

        {phase === "failed" && (
          <div className="border-y border-line py-14 text-center sm:py-16">
            <AlertTriangle size={32} className="mx-auto mb-3 text-warn" />
            <h1 className="text-[19px] font-bold sm:text-[20px]">Не удалось получить отчёт</h1>
            <p className="mt-1 break-words text-[14.5px] text-warn sm:text-[15px]">{errorMsg}</p>
            <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
              <button onClick={() => { setPhase("pending"); setErrorMsg(null); setAttemptKey((k) => k + 1); }}
                className="h-11 rounded-[10px] bg-accent px-6 text-[15px] font-semibold text-white transition-colors hover:brightness-110">Повторить</button>
              <button onClick={goHome}
                className="h-11 rounded-[10px] border border-line bg-surface px-6 text-[15px] font-semibold transition-colors hover:border-accent">Вернуться в профиль</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
