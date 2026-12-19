import { CheckCircle2, XCircle, AlertTriangle, ExternalLink, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import type { ReportResponse } from "../types";
import { SkillRadar } from "../components/SkillRadar";

function Label({ children }: { children: any }) {
  return <div className="mb-3 text-[13.5px] font-bold uppercase tracking-[0.12em] text-muted">{children}</div>;
}

export default function Report({ report }: { report: ReportResponse; onRestart?: () => void }) {
  const goHome = () => { window.location.href = "https://verumskills.ru"; };
  const strengths = report.top_strengths?.length ? report.top_strengths : report.strengths || [];
  const gaps = report.top_gaps?.length ? report.top_gaps : report.gaps || [];

  return (
    <div className="min-h-screen bg-page text-ink">
      <div className="mx-auto max-w-[900px] px-4 py-8 md:px-8 md:py-12">
        <div className="mb-8 border-b border-line pb-5">
          <h1 className="text-[26px] font-bold tracking-tight md:text-[32px]">Результат интервью</h1>
          <p className="mt-1 text-[15px] text-muted">
            {report.level} · {report.stack_id} · {report.language_id}
            {report.library_id ? ` · ${report.library_id}` : ""}
          </p>
        </div>

        {report.rejected ? (
          <div className="flex items-start gap-3 border-l-2 border-warn pl-4">
            <XCircle className="mt-0.5 shrink-0 text-warn" size={22} />
            <div>
              <div className="text-[16px] font-bold text-warn">Интервью прервано</div>
              <div className="mt-1 text-[15px] leading-relaxed text-ink-2">{report.reject_reason}</div>
            </div>
          </div>
        ) : (
          <>
            {report.final_grade && (
              <div className="flex flex-wrap items-end justify-between gap-8 border-b border-line pb-6">
                <div>
                  <Label>Итоговый уровень</Label>
                  <div className="text-[46px] font-extrabold leading-none text-accent">{report.final_grade}</div>
                </div>
                {report.total_score_100 != null && (
                  <div className="min-w-[220px] flex-1">
                    <Label>Общий балл</Label>
                    <div className="text-[28px] font-extrabold leading-none tabular-nums">
                      {report.total_score_100}<span className="text-[18px] font-normal text-muted">/100</span>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${report.total_score_100}%` }} transition={{ duration: 0.9, ease: "easeOut" }}
                        className="h-full rounded-full bg-accent" />
                    </div>
                  </div>
                )}
              </div>
            )}

            <section className="mt-8">
              <Label>Паутина навыков</Label>
              <div className="flex justify-center"><SkillRadar skills={report.skill_comments || []} /></div>
              {(report.skill_comments || []).length > 0 && (
                <div className="mt-6 divide-y divide-line border-y border-line">
                  {(report.skill_comments || []).map((sc, idx) => (
                    <motion.div key={sc.skill} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + idx * 0.06 }}
                      className="py-3.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="flex items-center gap-2 text-[15px] font-semibold capitalize">
                          {sc.verdict === "strong" ? <CheckCircle2 size={15} className="text-accent" />
                            : sc.verdict === "weak" ? <XCircle size={15} className="text-warn" />
                            : <AlertTriangle size={15} className="text-muted" />}
                          {sc.skill.replace(/_/g, " ")}
                        </span>
                        <span className={`text-[15px] font-bold tabular-nums ${sc.verdict === "strong" ? "text-accent" : "text-ink-2"}`}>{sc.score}/100</span>
                      </div>
                      <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">{sc.comment}</p>
                    </motion.div>
                  ))}
                </div>
              )}
            </section>

            {report.ai_resume && (
              <section className="mt-8 border-t border-line pt-6">
                <Label>ИИ-резюме</Label>
                <blockquote className="border-l-2 border-accent pl-4">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[13.5px] font-bold uppercase tracking-[0.12em] text-accent">
                    <Sparkles size={13} /> Для профиля
                  </div>
                  <p className="whitespace-pre-line text-[15.5px] leading-relaxed text-ink-2">{report.ai_resume}</p>
                </blockquote>
              </section>
            )}

            <section className="mt-8 grid gap-10 border-t border-line pt-6 sm:grid-cols-2">
              <div>
                <div className="mb-3 flex items-center gap-2 text-[13.5px] font-bold uppercase tracking-[0.12em] text-accent">
                  <CheckCircle2 size={15} /> Что знаете хорошо
                </div>
                <ul className="list-disc space-y-2 pl-5 text-[15px] text-ink-2">
                  {strengths.length ? strengths.map((s, i) => <li key={i}>{s}</li>) : <li>Не выявлены</li>}
                </ul>
              </div>
              <div>
                <div className="mb-3 flex items-center gap-2 text-[13.5px] font-bold uppercase tracking-[0.12em] text-warn">
                  <AlertTriangle size={15} /> Что подтянуть
                </div>
                <ul className="list-disc space-y-2 pl-5 text-[15px] text-ink-2">
                  {gaps.length ? gaps.map((s, i) => <li key={i}>{s}</li>) : <li>Не выявлены</li>}
                </ul>
              </div>
            </section>
          </>
        )}

        <div className="mt-10 border-t border-line pt-6">
          <button onClick={goHome}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-accent text-[16px] font-semibold text-white transition-colors hover:brightness-110 sm:w-auto sm:px-10">
            <ExternalLink size={18} /> Вернуться в профиль
          </button>
        </div>
      </div>
    </div>
  );
}
