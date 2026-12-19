import { CheckCircle2, XCircle, AlertTriangle, ExternalLink, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import type { ReportResponse } from "../types";
import { SkillRadar } from "../components/SkillRadar";

function Label({ children }: { children: any }) {
  return <div className="mb-3 text-[13px] font-bold uppercase tracking-[0.12em] text-muted sm:text-[13.5px]">{children}</div>;
}

export default function Report({ report }: { report: ReportResponse; onRestart?: () => void }) {
  const goHome = () => { window.location.href = "https://verumskills.ru"; };
  const strengths = report.top_strengths?.length ? report.top_strengths : report.strengths || [];
  const gaps = report.top_gaps?.length ? report.top_gaps : report.gaps || [];

  return (
    <div className="min-h-screen bg-page text-ink">
      <div className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-12">
        <div className="mb-6 border-b border-line pb-5 sm:mb-8">
          <h1 className="text-[24px] font-bold leading-tight tracking-tight sm:text-[28px] md:text-[32px]">Результат интервью</h1>
          <p className="mt-1.5 break-words text-[14.5px] text-muted sm:text-[15px]">
            {report.level} · {report.stack_id} · {report.language_id}{report.library_id ? ` · ${report.library_id}` : ""}
          </p>
        </div>

        {report.rejected ? (
          <div className="flex items-start gap-3 border-l-2 border-warn pl-4">
            <XCircle className="mt-0.5 shrink-0 text-warn" size={22} />
            <div className="min-w-0">
              <div className="text-[15.5px] font-bold text-warn sm:text-[16px]">Интервью прервано</div>
              <div className="mt-1 break-words text-[14.5px] leading-relaxed text-ink-2 sm:text-[15px]">{report.reject_reason}</div>
            </div>
          </div>
        ) : (
          <>
            {report.final_grade && (
              <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6 sm:gap-8">
                <div className="min-w-0">
                  <Label>Итоговый уровень</Label>
                  <div className="text-[38px] font-extrabold leading-none text-accent sm:text-[46px]">{report.final_grade}</div>
                </div>
                {report.total_score_100 != null && (
                  <div className="min-w-[200px] flex-1">
                    <Label>Общий балл</Label>
                    <div className="text-[26px] font-extrabold leading-none tabular-nums sm:text-[28px]">
                      {report.total_score_100}<span className="text-[17px] font-normal text-muted sm:text-[18px]">/100</span>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${report.total_score_100}%` }} transition={{ duration: 0.9, ease: "easeOut" }}
                        className="h-full rounded-full bg-accent" />
                    </div>
                  </div>
                )}
              </div>
            )}

            <section className="mt-7 sm:mt-8">
              <Label>Паутина навыков</Label>
              <div className="mx-auto flex w-full max-w-[360px] justify-center sm:max-w-[420px]">
                <SkillRadar skills={report.skill_comments || []} />
              </div>
              {(report.skill_comments || []).length > 0 && (
                <div className="mt-6 divide-y divide-line border-y border-line">
                  {(report.skill_comments || []).map((sc, idx) => (
                    <motion.div key={sc.skill} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + idx * 0.06 }}
                      className="py-3.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2 text-[14.5px] font-semibold capitalize sm:text-[15px]">
                          {sc.verdict === "strong" ? <CheckCircle2 size={15} className="shrink-0 text-accent" />
                            : sc.verdict === "weak" ? <XCircle size={15} className="shrink-0 text-warn" />
                            : <AlertTriangle size={15} className="shrink-0 text-muted" />}
                          <span className="min-w-0 break-words">{sc.skill.replace(/_/g, " ")}</span>
                        </span>
                        <span className={`shrink-0 text-[14.5px] font-bold tabular-nums sm:text-[15px] ${sc.verdict === "strong" ? "text-accent" : "text-ink-2"}`}>{sc.score}/100</span>
                      </div>
                      <p className="mt-1 break-words text-[14px] leading-relaxed text-ink-2 sm:text-[14.5px]">{sc.comment}</p>
                    </motion.div>
                  ))}
                </div>
              )}
            </section>

            {report.ai_resume && (
              <section className="mt-7 border-t border-line pt-6 sm:mt-8">
                <Label>ИИ-резюме</Label>
                <blockquote className="border-l-2 border-accent pl-4">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.12em] text-accent sm:text-[13.5px]">
                    <Sparkles size={13} /> Для профиля
                  </div>
                  <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-ink-2 sm:text-[15.5px]">{report.ai_resume}</p>
                </blockquote>
              </section>
            )}

            <section className="mt-7 grid gap-8 border-t border-line pt-6 sm:mt-8 sm:grid-cols-2 sm:gap-10">
              <div className="min-w-0">
                <div className="mb-3 flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-accent sm:text-[13.5px]">
                  <CheckCircle2 size={15} className="shrink-0" /> Что знаете хорошо
                </div>
                <ul className="list-disc space-y-2 pl-5 text-[14.5px] text-ink-2 sm:text-[15px]">
                  {strengths.length ? strengths.map((s, i) => <li key={i} className="break-words">{s}</li>) : <li>Не выявлены</li>}
                </ul>
              </div>
              <div className="min-w-0">
                <div className="mb-3 flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-warn sm:text-[13.5px]">
                  <AlertTriangle size={15} className="shrink-0" /> Что подтянуть
                </div>
                <ul className="list-disc space-y-2 pl-5 text-[14.5px] text-ink-2 sm:text-[15px]">
                  {gaps.length ? gaps.map((s, i) => <li key={i} className="break-words">{s}</li>) : <li>Не выявлены</li>}
                </ul>
              </div>
            </section>
          </>
        )}

        <div className="mt-8 border-t border-line pt-6 sm:mt-10">
          <button onClick={goHome}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-accent px-6 text-[16px] font-semibold text-white transition-colors hover:brightness-110 sm:w-auto sm:px-10">
            <ExternalLink size={18} /> Вернуться в профиль
          </button>
        </div>
      </div>
    </div>
  );
}
