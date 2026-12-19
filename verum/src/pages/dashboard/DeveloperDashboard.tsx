import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ShieldCheck, Github, Plus, Pencil, Trash2, Image as ImageIcon, Star, GitFork,
  GitCommit, AlertCircle, Brain, CheckCircle2, RefreshCw, Layers, Code2, Atom,
  Hexagon, Braces, Palette, Terminal, Rabbit, Coffee, Hash, FileCode2, Briefcase,
  Zap, Sparkles, Activity, Award, ExternalLink, XCircle, Newspaper, User,
  LogOut, AlertTriangle,
} from "lucide-react";
import { EditProfileModal } from "@/components/modals/EditProfileModal";
import { AddProjectModal } from "@/components/modals/AddProjectModal";
import { ViewProjectModal } from "@/components/modals/ViewProjectModal";
import { InterviewModal } from "@/components/modals/InterviewModal";
import { Modal } from "@/components/ui/Modal";
import { authApi } from "@/api";
import { feedApi } from "@/lib/feedApi";
import { logoutNow, deleteAccountNow } from "@/lib/logout";
import { toast } from "@/components/layout/ToastContainer";

const LANG_COLORS = ["bg-[#3178c6]", "bg-[#e34c26]", "bg-[#178600]", "bg-[#3572A5]", "bg-[#f1e05a]", "bg-[#89e051]"];
const LANG_ICONS: Record<string, any> = {
  html: FileCode2, css: Palette, js: Braces, ts: FileCode2, react: Atom, vue: Hexagon,
  python: Terminal, go: Rabbit, java: Coffee, csharp: Hash, kotlin: Code2, swift: Code2,
};

const COMP_META = [
  { key: "architecture", label: "Архитектура", icon: Layers, pos: { x: 50, y: 6 }, kw: ["архитектур", "проектиров", "согласован", "распредел", "паттерн"] },
  { key: "code_understanding", label: "Ревью кода ИИ", icon: Code2, pos: { x: 92, y: 38 }, kw: ["код", "ревью", "дефект", "гонк", "баг"] },
  { key: "prompting", label: "Работа с ИИ", icon: Brain, pos: { x: 76, y: 86 }, kw: ["промпт", "модел", "ии", "генераци"] },
  { key: "adaptability", label: "Адаптация", icon: Zap, pos: { x: 24, y: 86 }, kw: ["инцидент", "адапт", "стаб", "давлен"] },
  { key: "soft_skills", label: "Soft Skills", icon: Activity, pos: { x: 8, y: 38 }, kw: ["коммуник", "объясн", "мягк", "soft", "выгод"] },
];

function gapFor(key: string, gaps: string[]): string | null {
  const meta = COMP_META.find((c) => c.key === key);
  if (!meta || !gaps?.length) return null;
  return gaps.find((g) => meta.kw.some((k) => g.toLowerCase().includes(k))) || null;
}

type TabId = "profile" | "activity" | "test" | "projects";
const TABS: { id: TabId; label: string; icon: any }[] = [
  { id: "profile", label: "Профиль", icon: User },
  { id: "activity", label: "Активность", icon: Activity },
  { id: "test", label: "Тест", icon: Award },
  { id: "projects", label: "Проекты", icon: Github },
];

function Head({ title, right }: { title: string; right?: any }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
      <h3 className="font-heading text-[17px] font-bold tracking-tight text-ink">{title}</h3>
      {right}
    </div>
  );
}

function Label({ children, right }: { children: any; right?: any }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <span className="text-[13.5px] font-bold uppercase tracking-[0.12em] text-ink-4">{children}</span>
      {right}
    </div>
  );
}

function SkillRadar({ scores, gaps, materials }: { scores: Record<string, number>; gaps: string[]; materials: Record<string, any[]> }) {
  const [sel, setSel] = useState<number | null>(null);
  const pts = COMP_META.map((c) => `${50 + (c.pos.x - 50) * ((scores[c.key] || 0) / 100)},${50 + (c.pos.y - 50) * ((scores[c.key] || 0) / 100)}`).join(" ");
  const outer = COMP_META.map((c) => `${c.pos.x},${c.pos.y}`).join(" ");
  const cur = sel === null ? null : COMP_META[sel];
  const curScore = cur ? scores[cur.key] || 0 : 0;
  const curGap = cur ? gapFor(cur.key, gaps) : null;
  const curMats = cur ? materials[cur.key] || [] : [];

  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:gap-12">
      <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}
        className="relative mx-auto aspect-square w-full max-w-[440px]">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          {COMP_META.map((c, i) => (
            <line key={i} x1={50} y1={50} x2={c.pos.x} y2={c.pos.y} stroke="currentColor" className="text-line-2" strokeWidth={0.4} opacity={0.6} vectorEffect="non-scaling-stroke" />
          ))}
          <polygon points={outer} fill="none" stroke="currentColor" className="text-line-2" strokeWidth={0.4} strokeDasharray="2 3" opacity={0.5} />
          <polygon points={pts} fill="currentColor" fillOpacity={0.14} stroke="currentColor" className="text-accent" strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
        </svg>
        {COMP_META.map((c, i) => {
          const v = scores[c.key] || 0;
          const on = sel === i;
          return (
            <button key={c.key} type="button" aria-label={c.label}
              onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => setSel(on ? null : i)}
              className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5"
              style={{ left: `${c.pos.x}%`, top: `${c.pos.y}%` }}>
              <span className={`flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-300 group-hover:scale-110 ${on ? "border-accent bg-accent text-white" : "border-line bg-surface text-accent"}`}>
                <c.icon size={19} />
              </span>
              <span className={`whitespace-nowrap text-[14px] font-semibold ${on ? "text-ink" : "text-ink-3"}`}>{c.label}</span>
              <span className={`text-[14px] font-bold tabular-nums ${v >= 75 ? "text-accent" : "text-ink-4"}`}>{v}</span>
            </button>
          );
        })}
      </motion.div>

      <div className="flex min-h-[240px] items-center">
        <AnimatePresence mode="wait" initial={false}>
          {cur ? (
            <motion.div key={cur.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }} className="w-full">
              <div className="mb-3 flex items-center gap-3.5">
                <span className={`flex h-12 w-12 items-center justify-center rounded-[12px] border border-line bg-surface-2 ${curScore >= 75 ? "text-accent" : "text-ink-3"}`}>
                  <cur.icon size={21} />
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="font-heading text-[20px] font-bold leading-tight">{cur.label}</h4>
                  <div className="text-[14px] text-ink-4">{curScore >= 75 ? "выше порога 75" : "ниже порога 75 — зона роста"}</div>
                </div>
                <motion.span key={`s-${cur.key}-${curScore}`} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className={`font-heading text-[38px] font-extrabold tabular-nums ${curScore >= 75 ? "text-accent" : "text-ink-2"}`}>
                  {curScore}
                </motion.span>
              </div>
              <p className="mb-4 text-[15px] leading-relaxed text-ink-2">
                <span className={`font-semibold ${curScore >= 75 ? "text-accent" : "text-ink"}`}>{curScore >= 75 ? "Сильная сторона: " : "Что не так: "}</span>
                {curGap || (curScore >= 75 ? "Результат выше порога — поддерживайте практику на реальных задачах." : "Ось ниже порога 75. Разбор появится после пересдачи теста.")}
              </p>
              <Label>Материалы</Label>
              {curMats.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {curMats.map((l: any) => (
                    <div key={l.u}>
                      <a href={l.u} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ink-3 transition-colors hover:text-accent">
                        <ExternalLink size={14} />{l.t}
                        {l.kind && <span className="text-[13px] font-normal text-ink-4">· {l.kind}{l.provider ? ` · ${l.provider}` : ""}</span>}
                      </a>
                      {l.why && <p className="mt-0.5 text-[14px] leading-relaxed text-ink-4">{l.why}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[15px] text-ink-3">Материалы по этой оси ещё не собраны — появятся после пересдачи теста.</p>
              )}
            </motion.div>
          ) : (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full">
              <p className="text-[15.5px] leading-relaxed text-ink-3">
                Наведите на ось радара — справа появится балл, разбор «что не так» и персональные материалы.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-surface-2 px-3 py-1.5 text-[14px] font-semibold text-ink-3">
                  <span className="h-2 w-2 rounded-full bg-accent" /> 75+ — норма
                </span>
                <span className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-surface-2 px-3 py-1.5 text-[14px] font-semibold text-ink-3">
                  <span className="h-2 w-2 rounded-full bg-ink-4" /> ниже 75 — зона роста
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function DeveloperDashboard({ backendUser, onRefresh }: { backendUser: any; onRefresh: () => void }) {
  const [tab, setTab] = useState<TabId>("profile");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isInterviewOpen, setIsInterviewOpen] = useState(false);
  const [pendingJobId, setPendingJobId] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<any>(null);
  const [viewingProject, setViewingProject] = useState<any>(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [showAllRepos, setShowAllRepos] = useState(false);
  const [showAllRecs, setShowAllRecs] = useState(false);
  const [recommendedJobs, setRecommendedJobs] = useState<any[]>([]);
  const [stackNews, setStackNews] = useState<any[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [guides, setGuides] = useState<Record<string, any[]>>({});
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const initials = backendUser?.full_name?.substring(0, 2).toUpperCase() || "??";
  const skills = backendUser?.skills;
  const isPending = backendUser?.test_status === "pending";
  const isRejected = backendUser?.test_status === "rejected";
  const isTested = !!skills && skills.final_grade && skills.final_grade !== "Reject";
  const githubData = backendUser?.github_stats;
  const projects = backendUser?.projects || [];
  const feedStack = isTested ? (skills?.stack_id || "") : "";

  useEffect(() => {
    const open = (e: any) => { setPendingJobId(e.detail?.id || e.detail?.job_id || null); setIsInterviewOpen(true); };
    window.addEventListener("verum-open-interview", open);
    return () => window.removeEventListener("verum-open-interview", open);
  }, []);

  useEffect(() => {
    if (!backendUser?.id || !skills?.stack_id) return;
    const key = `verum_recs_${backendUser.id}`;
    const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const refresh = (force = false) => {
      const day = today();
      let cached: { date: string; items: any[] } | null = null;
      try { const c = localStorage.getItem(key); if (c) cached = JSON.parse(c); } catch { /* noop */ }
      const snap = cached;
      if (!force && snap && snap.date === day) { setRecommendedJobs(snap.items); return; }
      authApi.searchJobs({ stack: skills.stack_id ?? "", level: skills.final_grade ?? "" })
        .then((res) => { const items = res.data || []; setRecommendedJobs(items); localStorage.setItem(key, JSON.stringify({ date: day, items })); })
        .catch(() => {});
    };
    refresh();
    const onVis = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", onVis);
    const iv = window.setInterval(() => refresh(), 5 * 60 * 1000);
    return () => { document.removeEventListener("visibilitychange", onVis); window.clearInterval(iv); };
  }, [backendUser?.id, skills?.stack_id, skills?.final_grade]);

  useEffect(() => {
    if (!isTested || !feedStack) { setStackNews([]); setNewsLoading(false); return; }
    let alive = true;
    setNewsLoading(true);
    feedApi.stack(feedStack)
      .then((d) => { if (alive) setStackNews(d?.items || []); })
      .catch(() => { if (alive) setStackNews([]); })
      .finally(() => { if (alive) setNewsLoading(false); });
    return () => { alive = false; };
  }, [isTested, feedStack]);

  useEffect(() => {
    if (!isTested) return;
    let alive = true;
    feedApi.guides().then((d) => { if (alive) setGuides(d?.materials || {}); }).catch(() => {});
    return () => { alive = false; };
  }, [isTested, skills?.total_score_100]);

  const attemptsLeft = Math.max(0, 3 - (backendUser?.attempts_used || 0));
  const lastTestDate = backendUser?.last_test_at ? new Date(backendUser.last_test_at) : null;
  let blockedUntilDate: Date | null = null;
  if (backendUser?.blocked_until) blockedUntilDate = new Date(backendUser.blocked_until);
  else if (isTested && lastTestDate) blockedUntilDate = new Date(lastTestDate.getTime() + 180 * 24 * 60 * 60 * 1000);
  const isBlocked = !!blockedUntilDate && blockedUntilDate.getTime() > Date.now();
  const nextRetakeDate = blockedUntilDate ? blockedUntilDate.toLocaleDateString("ru-RU") : null;

  const handleRetakeClick = () => {
    if (isBlocked) { toast(`Грейд подтверждён. Пересдача доступна с ${nextRetakeDate}.`); return; }
    setIsInterviewOpen(true);
  };

  const getLangColor = (name: string) => {
    if (!githubData?.languages) return "bg-accent/60";
    const i = githubData.languages.findIndex((l: any) => l.name === name);
    return i !== -1 ? LANG_COLORS[i % LANG_COLORS.length] : "bg-accent/60";
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!confirm("Удалить проект?")) return;
    try { await authApi.updateProfile({ projects: projects.filter((p: any) => p.id !== projectId) }); onRefresh(); }
    catch { toast("Ошибка удаления"); }
  };

  const estimatedSalary = (() => {
    if (!isTested) return 0;
    const base: Record<string, number> = { Junior: 60000, Middle: 150000, Senior: 250000 };
    const t = (base[skills.final_grade] || 0) * (0.8 + ((skills.total_score_100 || 0) / 100) * 0.5);
    return Math.round(t + Math.min((githubData?.total_stars || 0) * 1000, 30000));
  })();
  const caseRate = Math.round((skills?.total_score_100 || 50) * 500 + 10000);

  const scores: Record<string, number> = {
    architecture: skills?.competency_architecture || 0,
    code_understanding: skills?.competency_code_understanding || 0,
    prompting: skills?.competency_prompting || 0,
    adaptability: skills?.competency_adaptability || 0,
    soft_skills: skills?.competency_soft_skills || 0,
  };
  const gaps: string[] = skills?.gaps || [];
  const materials: Record<string, any[]> = { ...(skills?.materials || {}), ...guides };

  const rows = [
    { l: "Уровень", v: isTested ? skills.final_grade : "не подтверждён", accent: isTested },
    { l: "Опыт", v: `${backendUser?.experience_years || 0} лет` },
    ...(isTested ? [
      { l: "Зарплата (найм)", v: `~${(backendUser?.expected_salary || estimatedSalary).toLocaleString("ru-RU")} ₽`, sub: `системная ~${estimatedSalary.toLocaleString("ru-RU")} ₽` },
      { l: "Стоимость кейса", v: `~${(backendUser?.project_rate || caseRate).toLocaleString("ru-RU")} ₽`, sub: `системная ~${caseRate.toLocaleString("ru-RU")} ₽` },
    ] : []),
    { l: "Стек", v: skills?.stack_id || "—", cap: true },
  ];

  return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="mx-auto max-w-[1400px] px-4 py-6 md:px-8 md:py-10">
        <div className="mb-8 border-b border-line pb-5">
          <h1 className="font-heading text-[26px] font-bold tracking-tight md:text-[32px]">Личный кабинет</h1>
          <p className="mt-1 text-[15px] text-ink-3">Добро пожаловать, <span className="font-semibold text-ink">{backendUser?.full_name || "Разработчик"}</span></p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
          <aside className="self-start lg:sticky lg:top-24">
            <div className="mb-5 px-1">
              <div className="truncate font-heading text-[17px] font-bold">{backendUser?.full_name || "Разработчик"}</div>
              <div className="truncate text-[14px] text-ink-4">{backendUser?.github_username ? `@${backendUser.github_username}` : "@username"}</div>
            </div>
            <nav className="space-y-1">
              {TABS.map((t) => {
                const on = tab === t.id;
                return (
                  <button key={t.id} onClick={() => setTab(t.id)}
                    className={`relative flex w-full items-center gap-3 px-4 py-3 text-[15.5px] font-semibold transition-colors ${on ? "text-ink" : "text-ink-3 hover:text-ink"}`}>
                    {on && (
                      <>
                        <motion.span layoutId="tab-bg" className="absolute inset-0 rounded-[10px] bg-surface" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                        <motion.span layoutId="tab-bar" className="absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-full bg-accent" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                      </>
                    )}
                    <t.icon size={18} className={`relative ${on ? "text-accent" : "text-ink-4"}`} />
                    <span className="relative">{t.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <div className="min-w-0">
            <AnimatePresence mode="wait">
              <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18, ease: "easeOut" }}>

                {tab === "profile" && (
                  <div>
                    <Head title="Профиль" right={
                      <button onClick={() => setIsEditOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[14px] font-semibold transition-colors hover:border-accent/50 hover:text-accent">
                        <Pencil size={14} /> Редактировать
                      </button>
                    } />
                    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
                      <div>
                        <div className="flex h-[92px] w-[92px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-[28px] font-bold text-white">
                          {backendUser?.avatar_url ? <img src={backendUser.avatar_url} alt="" className="h-full w-full object-cover" /> : initials}
                        </div>
                        <h2 className="mt-4 font-heading text-[22px] font-bold">{backendUser?.full_name || "Разработчик"}</h2>
                        <div className="mt-1 text-[14px] text-ink-4">{backendUser?.github_username ? `@${backendUser.github_username}` : "@username"}</div>
                        <div className="mt-5 space-y-3">
                          {rows.map((r: any) => (
                            <div key={r.l} className="flex items-baseline justify-between gap-4 border-b border-line pb-2.5">
                              <span className="text-[14px] text-ink-4">{r.l}</span>
                              <span className="text-right">
                                <span className={`text-[15px] font-semibold ${r.accent ? "text-accent" : "text-ink"} ${r.cap ? "capitalize" : ""}`}>{r.v}</span>
                                {r.sub && <span className="block text-[13.5px] text-ink-4">{r.sub}</span>}
                              </span>
                            </div>
                          ))}
                          {skills?.language_id && (
                            <div>
                              <div className="mb-1.5 text-[14px] text-ink-4">Языки</div>
                              <div className="flex flex-wrap gap-1.5">
                                {skills.language_id.split(",").map((l: string) => {
                                  const LI = LANG_ICONS[l.trim().toLowerCase()] || Code2;
                                  return (
                                    <span key={l} className="inline-flex items-center gap-1.5 rounded-[8px] border border-line bg-surface-2 px-2 py-1 text-[13px] font-semibold uppercase text-ink-2">
                                      <LI size={12} />{l.trim()}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      <div>
                        <Label>О себе</Label>
                        <p className="text-[16px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
                          {backendUser?.bio || "Добавьте описание своего опыта в настройках профиля."}
                        </p>
                        {!isTested && (
                          <p className="mt-4 border-l-2 border-line pl-4 text-[14.5px] leading-relaxed text-ink-4">
                            Ставки и вилка появятся после подтверждения грейда на собеседовании.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-8 border-t border-line pt-6">
                      <div className="flex flex-wrap items-center gap-3">
                        <button onClick={logoutNow} className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-line bg-surface px-5 text-[14.5px] font-semibold text-ink-2 transition-colors hover:border-accent/50 hover:text-ink">
                          <LogOut size={15} /> Выйти из аккаунта
                        </button>
                        <button onClick={() => setIsDeleteOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-line bg-surface px-5 text-[14.5px] font-semibold text-ink-3 transition-colors hover:border-warn/50 hover:text-warn">
                          <Trash2 size={15} /> Удалить аккаунт
                        </button>
                      </div>
                      <p className="mt-3 text-[14px] leading-relaxed text-ink-4">Удаление необратимо: профиль, результаты теста и проекты будут стёрты.</p>
                    </div>
                  </div>
                )}

                {tab === "activity" && (
                  <div>
                    <Head title="Активность" />
                    <div className="grid grid-cols-2 gap-10">
                      <div>
                        <div className="mb-1 text-[14px] text-ink-4">Просмотры профиля</div>
                        <div className="font-heading text-[36px] font-extrabold leading-none">{backendUser?.profile_views || 0}</div>
                      </div>
                      <div>
                        <div className="mb-1 text-[14px] text-ink-4">Место в топе стека</div>
                        <div className="font-heading text-[36px] font-extrabold leading-none">
                          #{backendUser?.top_rank || "—"}
                          {isTested && skills?.stack_id && (
                            <span className="ml-2 text-[15px] font-semibold text-ink-4">среди {skills.stack_id}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 border-t border-line pt-6">
                      <Label right={<span className="text-[13.5px] text-ink-4">за последние 24 часа</span>}>Вакансии и кейсы под ваш стек</Label>
                      {recommendedJobs.length > 0 ? (
                        <>
                          <div className="divide-y divide-line">
                            {(showAllRecs ? recommendedJobs : recommendedJobs.slice(0, 4)).map((job: any) => (
                              <div key={job.id} className="flex items-center justify-between gap-4 py-4">
                                <div className="flex min-w-0 items-center gap-4">
                                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-line bg-surface-2">
                                    {job.company_avatar ? <img src={job.company_avatar} alt="" className="h-full w-full object-cover" /> : <Briefcase size={16} className="text-ink-4" />}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="truncate text-[13.5px] font-semibold uppercase tracking-wide text-ink-4">{job.company_name}</div>
                                    <div className="truncate text-[15.5px] font-semibold">{job.title}</div>
                                  </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-3">
                                  <span className="rounded-[8px] bg-accent-soft px-2 py-1 text-[13px] font-bold text-accent">{job.type === "case" ? "Кейс" : "Вакансия"}</span>
                                  <span className="whitespace-nowrap text-[15px] font-bold text-accent">{job.salary}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                          {recommendedJobs.length > 4 && (
                            <button onClick={() => setShowAllRecs(!showAllRecs)} className="mt-3 text-[14.5px] font-semibold text-ink-3 transition-colors hover:text-accent">
                              {showAllRecs ? "Скрыть" : `Показать все (${recommendedJobs.length})`}
                            </button>
                          )}
                        </>
                      ) : (
                        <p className="text-[15px] text-ink-3">{isTested ? "Пока нет новых задач под ваш стек." : "Пройдите тест, чтобы получать рекомендации."}</p>
                      )}
                    </div>

                    <div className="mt-8 border-t border-line pt-6">
                      <Label right={isTested ? <span className="text-[13.5px] text-ink-4">обновление раз в 2–3 дня</span> : undefined}>Новости по стеку</Label>
                      {!isTested ? (
                        <p className="text-[15px] leading-relaxed text-ink-3">Пройдите собеседование — лента соберётся строго под ваш подтверждённый стек.</p>
                      ) : newsLoading ? (
                        <p className="text-[15px] text-ink-3">Собираем свежие публикации по стеку «{feedStack}»…</p>
                      ) : stackNews.length > 0 ? (
                        <div className="divide-y divide-line">
                          {stackNews.map((n: any) => (
                            <a key={n.url} href={n.url} target="_blank" rel="noreferrer" className="group flex items-start gap-3.5 py-4">
                              <Newspaper size={17} className="mt-0.5 shrink-0 text-ink-4" />
                              <span className="min-w-0 flex-1">
                                <span className="block text-[16px] font-semibold leading-snug transition-colors group-hover:text-accent">{n.title}</span>
                                {n.summary && <span className="mt-1 block text-[14.5px] leading-relaxed text-ink-3">{n.summary}</span>}
                                <span className="mt-1 block text-[13.5px] text-ink-4">
                                  {n.source}{n.published_at ? ` · ${new Date(n.published_at).toLocaleDateString("ru-RU")}` : ""}{n.ai_curated ? " · подобрано ИИ" : ""}
                                </span>
                              </span>
                              <ExternalLink size={15} className="mt-1 shrink-0 text-ink-4" />
                            </a>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[15px] leading-relaxed text-ink-3">Свежих публикаций по стеку «{feedStack}» пока нет — лента обновляется автоматически.</p>
                      )}
                    </div>
                  </div>
                )}

                {tab === "test" && (
                  <div>
                    {!isTested ? (
                      <div className="border-y border-line py-14 text-center">
                        {isBlocked ? (
                          <>
                            <AlertCircle size={34} className="mx-auto mb-3 text-warn opacity-80" />
                            <div className="font-heading text-[18px] font-bold">Доступ заблокирован</div>
                            <p className="mt-1 text-[15px] text-ink-3">Следующая попытка: {nextRetakeDate}</p>
                          </>
                        ) : isPending ? (
                          <>
                            <ShieldCheck size={34} className="mx-auto mb-3 text-accent opacity-80" />
                            <div className="font-heading text-[18px] font-bold">Собеседование на проверке</div>
                            <p className="mt-1 text-[15px] text-ink-3">Модератор проверяет ваше видео. Результаты появятся позже.</p>
                          </>
                        ) : isRejected ? (
                          <>
                            <AlertCircle size={34} className="mx-auto mb-3 text-warn opacity-80" />
                            <div className="font-heading text-[18px] font-bold">Собеседование отклонено</div>
                            <p className="mt-1 text-[15px] text-ink-3">Осталось попыток: {attemptsLeft} / 3</p>
                            <button onClick={() => setIsInterviewOpen(true)} className="mt-4 rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-semibold text-white transition-colors hover:bg-accent-2">Пройти заново</button>
                          </>
                        ) : (
                          <>
                            <ShieldCheck size={34} className="mx-auto mb-3 text-ink-4 opacity-40" />
                            <div className="font-heading text-[18px] font-bold">Навыки не проверены</div>
                            <p className="mt-1 text-[15px] text-ink-3">Осталось попыток: {attemptsLeft} / 3</p>
                            <button onClick={() => setIsInterviewOpen(true)} className="mt-4 rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-semibold text-white transition-colors hover:bg-accent-2">Начать собеседование</button>
                          </>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6">
                          <div className="flex items-end gap-10">
                            <div>
                              <Label>Суммарный балл</Label>
                              <div className="font-heading text-[46px] font-extrabold leading-none">{skills.total_score_100 || 0}<span className="text-[22px] text-ink-4">/100</span></div>
                            </div>
                            <div>
                              <Label>Грейд</Label>
                              <div className="font-heading text-[28px] font-extrabold leading-none text-accent">{skills.final_grade}</div>
                            </div>
                          </div>
                          {isBlocked ? (
                            <div className="flex items-center gap-2.5 text-[14px] text-ink-3">
                              <RefreshCw size={14} className="text-ink-4" /> Пересдача с <span className="font-bold text-accent">{nextRetakeDate}</span>
                            </div>
                          ) : (
                            <button onClick={handleRetakeClick} className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[14px] font-semibold text-ink-2 transition-colors hover:border-accent/50 hover:text-ink">
                              <RefreshCw size={14} /> Пересдать
                            </button>
                          )}
                        </div>

                        <div className="mt-8"><SkillRadar scores={scores} gaps={gaps} materials={materials} /></div>

                        {skills.summary && (
                          <div className="mt-8 border-t border-line pt-6">
                            <Label>Вердикт ИИ</Label>
                            <p className="text-[15.5px] leading-relaxed text-ink-2">{skills.summary}</p>
                            {skills.ai_resume && (
                              <blockquote className="mt-5 border-l-2 border-accent pl-4">
                                <div className="mb-1.5 flex items-center gap-1.5 text-[13.5px] font-bold uppercase tracking-[0.14em] text-accent"><Sparkles size={13} />ИИ-резюме для профиля</div>
                                <p className="text-[15px] leading-relaxed text-ink-2">{skills.ai_resume}</p>
                              </blockquote>
                            )}
                          </div>
                        )}

                        {(skills.strengths?.length > 0 || gaps.length > 0) && (
                          <div className="mt-8 grid gap-10 border-t border-line pt-6 sm:grid-cols-2">
                            <div>
                              <div className="mb-3 flex items-center gap-2 text-[13.5px] font-bold uppercase tracking-[0.12em] text-accent"><CheckCircle2 size={15} />Сильные стороны</div>
                              <ul className="list-disc space-y-2 pl-5 text-[15px] text-ink-2">{skills.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                            </div>
                            <div>
                              <div className="mb-3 flex items-center gap-2 text-[13.5px] font-bold uppercase tracking-[0.12em] text-warn"><XCircle size={15} />Зоны роста</div>
                              <ul className="list-disc space-y-2 pl-5 text-[15px] text-ink-2">{gaps.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                            </div>
                          </div>
                        )}

                        {skills.chat_history?.length > 0 && (
                          <details className="mt-8 border-t border-line pt-6">
                            <summary className="flex cursor-pointer items-center justify-between text-[15px] font-semibold">
                              <span className="flex items-center gap-2"><Brain size={15} className="text-accent" />История собеседования <span className="text-[14px] font-normal text-ink-4">({skills.chat_history.length} сообщ.)</span></span>
                              <span className="text-[14px] text-accent">Развернуть ▼</span>
                            </summary>
                            <div className="mt-4 max-h-[420px] space-y-2.5 overflow-y-auto pr-2">
                              {skills.chat_history.map((m: any, i: number) => {
                                const isUser = m.role === "user";
                                const cm = String(m.content).match(/\n\nКод:\n([\s\S]*)$/);
                                const textPart = cm ? m.content.slice(0, cm.index) : m.content;
                                const codePart = cm ? cm[1] : "";
                                return (
                                  <div key={i} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                                    <div className={`max-w-[85%] rounded-[12px] px-3.5 py-2.5 text-[14px] leading-relaxed ${isUser ? "bg-accent text-white" : "border border-line bg-surface-2 text-ink-2"}`}>
                                      <div className="whitespace-pre-wrap break-words">{textPart}</div>
                                      {codePart && <pre className="mt-2 overflow-x-auto rounded-[10px] bg-[#1e1e1e] p-2.5 font-mono text-[13px] whitespace-pre text-[#d4d4d4]"><code>{codePart}</code></pre>}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </details>
                        )}
                      </>
                    )}
                  </div>
                )}

                {tab === "projects" && (
                  <div>
                    <Head title="Проекты" right={
                      <button onClick={() => { setEditingProject(null); setIsProjectModalOpen(true); }} className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[14px] font-semibold transition-colors hover:border-accent/50 hover:text-accent">
                        <Plus size={14} /> Добавить
                      </button>
                    } />
                    {projects.length > 0 ? (
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {projects.map((project: any) => (
                          <div key={project.id} onClick={() => setViewingProject(project)}
                            className="group cursor-pointer overflow-hidden rounded-[12px] border border-line bg-surface transition-colors hover:border-accent/40">
                            <div className="relative aspect-video overflow-hidden bg-surface-2">
                              {project.cover || project.image
                                ? <img src={project.cover || project.image} alt={project.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                                : <div className="flex h-full w-full items-center justify-center text-ink-4"><ImageIcon size={22} /></div>}
                              <div className="absolute right-2 top-2 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                                <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditingProject(project); setIsProjectModalOpen(true); }} aria-label="Редактировать"
                                  className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-line bg-surface/95 text-ink-2 hover:border-accent/50 hover:text-accent"><Pencil size={14} /></button>
                                <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDeleteProject(project.id); }} aria-label="Удалить"
                                  className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-line bg-surface/95 text-ink-2 hover:border-warn/50 hover:text-warn"><Trash2 size={14} /></button>
                              </div>
                            </div>
                            <div className="p-3.5">
                              <h4 className="truncate text-[15px] font-semibold transition-colors group-hover:text-accent">{project.title}</h4>
                              <p className="mt-1 line-clamp-2 text-[14px] text-ink-3">{project.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[15px] text-ink-3">Пока нет проектов. <button onClick={() => { setEditingProject(null); setIsProjectModalOpen(true); }} className="font-semibold text-accent hover:underline">Создать первый</button></p>
                    )}

                    <div className="mt-8 border-t border-line pt-6">
                      <Label right={githubData ? <span className="text-[13.5px] text-ink-4">@{githubData.username}</span> : undefined}>GitHub</Label>
                      {githubData ? (
                        <>
                          <div className="mb-8 grid grid-cols-3 gap-10">
                            {[{ v: githubData.public_repos, l: "репозиториев" }, { v: githubData.total_stars, l: "звёзд" }, { v: githubData.followers, l: "подписчиков" }].map((x) => (
                              <div key={x.l}>
                                <div className="font-heading text-[28px] font-extrabold leading-none">{x.v}</div>
                                <div className="mt-1 text-[14px] text-ink-4">{x.l}</div>
                              </div>
                            ))}
                          </div>
                          <div className="mb-2 text-[13.5px] font-bold uppercase tracking-[0.12em] text-ink-4">Языки</div>
                          <div className="mb-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
                            {githubData.languages?.map((lang: any) => (
                              <div key={lang.name} className={getLangColor(lang.name)} style={{ flexGrow: lang.percent, flexBasis: 0 }} title={`${lang.name}: ${lang.percent}%`} />
                            ))}
                          </div>
                          <div className="mb-8 flex flex-wrap gap-x-5 gap-y-2">
                            {githubData.languages?.map((lang: any) => (
                              <span key={lang.name} className="inline-flex items-center gap-2 text-[14px] text-ink-3">
                                <span className={`h-2.5 w-2.5 rounded-full ${getLangColor(lang.name)}`} />
                                <span className="font-semibold text-ink-2">{lang.name}</span>{lang.percent}%
                              </span>
                            ))}
                          </div>
                          <div className="mb-2 text-[13.5px] font-bold uppercase tracking-[0.12em] text-ink-4">Репозитории</div>
                          <div className="divide-y divide-line border-y border-line">
                            {githubData.projects?.slice(0, showAllRepos ? undefined : 3).map((p: any) => (
                              <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className="group flex items-center justify-between gap-4 py-3.5">
                                <span className="min-w-0">
                                  <span className="block truncate text-[15px] font-semibold text-accent group-hover:underline">{p.name}</span>
                                  <span className="block truncate text-[14px] text-ink-4">{p.description || "Без описания"}</span>
                                </span>
                                <span className="flex shrink-0 items-center gap-4 text-[14px] text-ink-4">
                                  <span className="flex items-center gap-1.5"><Star size={13} />{p.stars}</span>
                                  <span className="flex items-center gap-1.5"><GitFork size={13} />{p.forks}</span>
                                  <span className="flex items-center gap-1.5"><GitCommit size={13} />{p.commits || 0}</span>
                                </span>
                              </a>
                            ))}
                          </div>
                          {githubData.projects?.length > 3 && (
                            <button onClick={() => setShowAllRepos(!showAllRepos)} className="mt-3 text-[14.5px] font-semibold text-ink-3 transition-colors hover:text-accent">
                              {showAllRepos ? "Скрыть" : `Показать все (${githubData.projects.length})`}
                            </button>
                          )}
                        </>
                      ) : (
                        <p className="text-[15px] text-ink-3">GitHub не подключён. <a href={`${import.meta.env.VITE_API_URL}/api/auth/github`} className="font-semibold text-accent hover:underline">Подключить</a></p>
                      )}
                    </div>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {isDeleteOpen && (
        <Modal onClose={() => setIsDeleteOpen(false)} size="sm">
          <div className="p-6 sm:p-7">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-surface-2 text-warn"><AlertTriangle size={26} /></div>
            <h3 className="mb-2 text-center font-heading text-[19px] font-bold">Удалить аккаунт?</h3>
            <p className="mb-6 text-center text-[15px] leading-relaxed text-ink-2">Действие необратимо. Профиль, результаты собеседования и проекты будут удалены.</p>
            <div className="flex gap-3">
              <button onClick={() => setIsDeleteOpen(false)} className="flex-1 rounded-[10px] border border-line py-2.5 font-semibold transition-colors hover:bg-surface-2">Отмена</button>
              <button onClick={async () => { setIsDeleting(true); try { await deleteAccountNow(); } catch { toast("Не удалось удалить аккаунт"); setIsDeleting(false); setIsDeleteOpen(false); } }}
                disabled={isDeleting} className="flex-1 rounded-[10px] bg-ink py-2.5 font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-50">
                {isDeleting ? "Удаляем…" : "Да, удалить"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      <AnimatePresence>
        {isEditOpen && <EditProfileModal key="edit" onClose={() => setIsEditOpen(false)} backendUser={backendUser} onRefresh={onRefresh} />}
        {isProjectModalOpen && <AddProjectModal key="pr" onClose={() => setIsProjectModalOpen(false)} backendUser={backendUser} onRefresh={onRefresh} projectToEdit={editingProject} />}
        {isInterviewOpen && <InterviewModal key="iv" onClose={() => { setIsInterviewOpen(false); setPendingJobId(null); }} jobId={pendingJobId} />}
        {viewingProject && <ViewProjectModal key="vw" project={viewingProject} onClose={() => setViewingProject(null)} />}
      </AnimatePresence>
    </div>
  );
}
