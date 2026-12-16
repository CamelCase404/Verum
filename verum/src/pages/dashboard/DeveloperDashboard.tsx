import { useNavigate } from "react-router-dom";
import {
  useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ShieldCheck, Github, Plus, Pencil, Trash2, Image as ImageIcon, Star, GitFork, GitCommit, AlertCircle, Banknote, Brain, CheckCircle2, RefreshCw, Layers, Code2, Monitor, Server, Smartphone, Cloud, Database, Atom, Hexagon, Braces, Palette, Terminal, Rabbit, Coffee, Hash, FileCode2, Briefcase, TrendingUp, Eye, Zap, Sparkles, Activity, Award, ExternalLink, XCircle, Newspaper, User, LogOut, AlertTriangle,
} from "lucide-react";
import { EditProfileModal } from "@/components/modals/EditProfileModal";
import { AddProjectModal } from "@/components/modals/AddProjectModal";
import { ViewProjectModal } from "@/components/modals/ViewProjectModal";
import { InterviewModal } from "@/components/modals/InterviewModal";
import { authApi } from "@/api";
import { feedApi } from "@/lib/feedApi";
import { useAppStore } from "@/store/useAppStore";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/components/layout/ToastContainer";

const LANG_COLORS = ["bg-[#3178c6]", "bg-[#e34c26]", "bg-[#178600]", "bg-[#3572A5]", "bg-[#f1e05a]", "bg-[#89e051]"];
const STACK_ICONS: Record<string, any> = { frontend: Monitor, backend: Server, fullstack: Layers, mobile: Smartphone, devops: Cloud, "data / ml": Database };
const LANG_ICONS: Record<string, any> = { html: FileCode2, css: Palette, js: Braces, ts: FileCode2, react: Atom, vue: Hexagon, python: Terminal, go: Rabbit, java: Coffee, csharp: Hash, kotlin: Code2, swift: Code2 };

/* Оси радара. Персональные гайды/материалы/новости приходят с бэкенда (ИИ-подбор). */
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

function SectionHead({ icon: Icon, title, right }: { icon?: any; title: string; right?: any }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line pb-3 mb-6">
      <h3 className="flex items-center gap-2.5 font-heading text-[15px] font-bold uppercase tracking-[0.14em] text-ink-2">
        {Icon && <Icon size={17} className="text-accent" />}{title}
      </h3>
      {right}
    </div>
  );
}

/* Радар: полигон тянется к осям по баллам, без балла в центре; справа разбор по наведению */
function SkillRadar({ scores, gaps, materials }: { scores: Record<string, number>; gaps: string[]; materials: Record<string, any[]> }) {
  const [sel, setSel] = useState<number | null>(null);
  const pts = COMP_META.map((c) => `${50 + (c.pos.x - 50) * ((scores[c.key] || 0) / 100)},${50 + (c.pos.y - 50) * ((scores[c.key] || 0) / 100)}`).join(" ");
  const outer = COMP_META.map((c) => `${c.pos.x},${c.pos.y}`).join(" ");
  const cur = sel === null ? null : COMP_META[sel];
  const curScore = cur ? scores[cur.key] || 0 : 0;
  const curGap = cur ? gapFor(cur.key, gaps) : null;
  const curMats = cur ? materials[cur.key] || [] : [];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] gap-8 lg:gap-14 items-center">
      <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}
        className="relative mx-auto w-full max-w-[460px] aspect-square">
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
              <span className={`text-[13px] font-semibold whitespace-nowrap ${on ? "text-ink" : "text-ink-3"}`}>{c.label}</span>
              <span className={`text-[13.5px] font-bold tabular-nums ${v >= 75 ? "text-accent" : "text-ink-4"}`}>{v}</span>
            </button>
          );
        })}
      </motion.div>
      <div className="min-h-[230px] flex items-center">
        <AnimatePresence mode="wait" initial={false}>
          {cur ? (
            <motion.div key={cur.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }} className="w-full">
              <div className="flex items-center gap-3.5 mb-3">
                <span className={`flex h-12 w-12 items-center justify-center rounded-[12px] border border-line bg-surface-2 ${curScore >= 75 ? "text-accent" : "text-ink-3"}`}>
                  <cur.icon size={21} />
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="font-heading text-[20px] font-bold leading-tight">{cur.label}</h4>
                  <div className="text-[13px] text-ink-4">{curScore >= 75 ? "выше порога 75" : "ниже порога 75 — зона роста"}</div>
                </div>
                <motion.span key={`s-${cur.key}-${curScore}`} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className={`font-heading text-[38px] font-extrabold tabular-nums ${curScore >= 75 ? "text-accent" : "text-ink-2"}`}>
                  {curScore}
                </motion.span>
              </div>
              {curScore < 75 ? (
                <p className="text-[15px] leading-relaxed text-ink-2 mb-4">
                  <span className="font-semibold text-ink">Что не так: </span>
                  {curGap || "Ось ниже порога 75. Персональный разбор придёт с ИИ-гайдом после подключения бэкенда."}
                </p>
              ) : (
                <p className="text-[15px] leading-relaxed text-ink-2 mb-4">
                  <span className="font-semibold text-accent">Сильная сторона: </span>
                  {curGap || "Результат выше порога 75 — поддерживайте практику на реальных задачах."}
                </p>
              )}
              <div className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-2">Материалы</div>
              {curMats.length > 0 ? (
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  {curMats.map((l: any) => (
                    <a key={l.u} href={l.u} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-3 hover:text-accent transition-colors">
                      <ExternalLink size={13} />{l.t}
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-[14px] text-ink-3">Материалы по этой оси пока не подобраны — обновите страницу после пересдачи теста.</p>
              )}
            </motion.div>
          ) : (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full">
              <p className="text-[15.5px] text-ink-3 leading-relaxed">
                Наведите на ось радара — справа появится балл с анимацией, разбор «что не так» и персональные материалы.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-surface-2 px-3 py-1.5 text-[13px] font-semibold text-ink-3">
                  <span className="h-2 w-2 rounded-full bg-accent" /> 75+ — норма
                </span>
                <span className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-surface-2 px-3 py-1.5 text-[13px] font-semibold text-ink-3">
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
    const navigate = useNavigate();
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

    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const doLogout = () => {
        const st: any = useAppStore.getState();
        if (typeof st.logout === "function") st.logout();
        else if (typeof st.signOut === "function") st.signOut();
        else if (typeof st.clearUser === "function") st.clearUser();
        else if (typeof st.setUser === "function") st.setUser(null);
        try {
            localStorage.removeItem("token");
            localStorage.removeItem("access_token");
            localStorage.removeItem("verum_token");
        } catch { /* noop */ }
    };

    const handleLogout = () => {
        doLogout();
        toast("Вы вышли из аккаунта", "success");
        navigate("/");
    };

    const confirmDeleteAccount = async () => {
        setIsDeleting(true);
        try {
            const api: any = authApi as any;
            const fn = api.deleteAccount || api.deleteMe || api.deleteProfile;
            if (typeof fn === "function") await fn.call(api);
            doLogout();
            toast("Аккаунт удалён", "success");
            navigate("/");
        } catch (e: any) {
            toast(e?.message || "Не удалось удалить аккаунт");
        } finally {
            setIsDeleting(false);
            setIsDeleteOpen(false);
        }
    };
  const [stackNews, setStackNews] = useState<any[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [guides, setGuides] = useState<Record<string, any[]>>({});

  const initials = backendUser?.full_name?.substring(0, 2).toUpperCase() || "??";
  const skills = backendUser?.skills;
  const isPending = backendUser?.test_status === "pending";
  const isRejected = backendUser?.test_status === "rejected";
  const isTested = !!skills && skills.final_grade && skills.final_grade !== "Reject";
  const githubData = backendUser?.github_stats;
  const projects = backendUser?.projects || [];

  useEffect(() => {
    const handleOpen = (e: any) => { setPendingJobId(e.detail?.id || e.detail?.job_id || null); setIsInterviewOpen(true); };
    window.addEventListener("verum-open-interview", handleOpen);
    return () => window.removeEventListener("verum-open-interview", handleOpen);
  }, []);

  useEffect(() => {
    if (!backendUser?.id || !skills?.stack_id) return;
    const cacheKey = `verum_recs_${backendUser.id}`;
    const getToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const checkAndRefresh = (force = false) => {
      const today = getToday();
      let cached: { date: string; items: any[] } | null = null;
      try { const c = localStorage.getItem(cacheKey); if (c) cached = JSON.parse(c); } catch { /* noop */ }
      if (!force && cached && cached.date === today) { setRecommendedJobs(cached.items); return; }
      authApi.searchJobs({ stack: skills.stack_id, level: skills.final_grade })
        .then((res) => { const items = res.data || []; setRecommendedJobs(items); localStorage.setItem(cacheKey, JSON.stringify({ date: today, items })); })
        .catch(console.error);
    };
    checkAndRefresh();
    const onVis = () => { if (document.visibilityState === "visible") checkAndRefresh(); };
    document.addEventListener("visibilitychange", onVis);
    const iv = setInterval(() => checkAndRefresh(), 5 * 60 * 1000);
    return () => { document.removeEventListener("visibilitychange", onVis); clearInterval(iv); };
  }, [backendUser?.id, skills?.stack_id, skills?.final_grade]);

  useEffect(() => {
    const stack = skills?.stack_id;
    if (!stack) return;
    let alive = true;
    setNewsLoading(true);
    feedApi.stack(stack)
      .then((d) => { if (alive) setStackNews(d?.items || []); })
      .catch(() => { if (alive) setStackNews([]); })
      .finally(() => { if (alive) setNewsLoading(false); });
    return () => { alive = false; };
  }, [skills?.stack_id]);

  useEffect(() => {
    if (!isTested) return;
    let alive = true;
    feedApi.guides()
      .then((d) => { if (alive) setGuides(d?.materials || {}); })
      .catch(() => {});
    return () => { alive = false; };
  }, [isTested, skills?.total_score_100]);

  const attemptsLeft = Math.max(0, 3 - (backendUser?.attempts_used || 0));
  const lastTestDate = backendUser?.last_test_at ? new Date(backendUser.last_test_at) : null;
  let blockedUntilDate: Date | null = null;
  if (backendUser?.blocked_until) blockedUntilDate = new Date(backendUser.blocked_until);
  else if (isTested && lastTestDate) blockedUntilDate = new Date(lastTestDate.getTime() + 180 * 24 * 60 * 60 * 1000);
  const isBlocked = !!blockedUntilDate && blockedUntilDate.getTime() > Date.now();
  const canRetake = !isBlocked;
  const nextRetakeDate = blockedUntilDate ? blockedUntilDate.toLocaleDateString("ru-RU") : null;

  const handleRetakeClick = () => {
    if (!canRetake) { toast(`Грейд подтвержден. Перепройти тест можно будет с ${nextRetakeDate}.`); return; }
    setIsInterviewOpen(true);
  };

  const getLangColor = (langName: string) => {
    if (!githubData?.languages) return "bg-accent/60";
    const idx = githubData.languages.findIndex((l: any) => l.name === langName);
    return idx !== -1 ? LANG_COLORS[idx % LANG_COLORS.length] : "bg-accent/60";
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!confirm("Вы уверены, что хотите удалить проект?")) return;
    try { await authApi.updateProfile({ projects: projects.filter((p: any) => p.id !== projectId) }); onRefresh(); }
    catch (e) { console.error("Ошибка удаления", e); }
  };

  const calculateSalary = () => {
    if (!skills || skills.final_grade === "Reject") return 0;
    const base: Record<string, number> = { Junior: 60000, Middle: 150000, Senior: 250000 };
    const testSalary = (base[skills.final_grade] || 0) * (0.8 + ((skills.total_score_100 || 0) / 100) * 0.5);
    return Math.round(testSalary + Math.min((githubData?.total_stars || 0) * 1000, 30000));
  };
  const estimatedSalary = calculateSalary();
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

  return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-6 md:py-10">
        <div className="mb-8 border-b border-line pb-5">
          <h1 className="font-heading text-[26px] md:text-[32px] font-bold tracking-tight">Личный кабинет</h1>
          <p className="text-[14.5px] text-ink-3 mt-1">Добро пожаловать, <span className="text-ink font-semibold">{backendUser?.full_name || "Разработчик"}</span></p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-8 lg:gap-14">
          {/* ЛЕВОЕ МЕНЮ */}
          <aside className="lg:sticky lg:top-8 self-start">
            <div className="mb-6 px-1">
              <div className="font-heading text-[17px] font-bold truncate">{backendUser?.full_name || "Разработчик"}</div>
              <div className="text-[13.5px] text-ink-4 truncate">{backendUser?.github_username ? `@${backendUser.github_username}` : "@username"}</div>
            </div>
            <nav className="space-y-1">
              {TABS.map((t) => {
                const on = tab === t.id;
                return (
                  <button key={t.id} onClick={() => setTab(t.id)}
                    className={`relative w-full flex items-center gap-3 px-4 py-3 text-[15.5px] font-semibold transition-colors ${on ? "text-ink" : "text-ink-3 hover:text-ink"}`}>
                    {on && (
                      <>
                        <motion.span layoutId="tab-bg" className="absolute inset-0 rounded-[10px] bg-surface/70" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                        <motion.span layoutId="tab-bar" className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-accent" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                      </>
                    )}
                    <t.icon size={17} className={`relative ${on ? "text-accent" : "text-ink-4"}`} />
                    <span className="relative">{t.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* КОНТЕНТ */}
          <div className="min-w-0">
            <AnimatePresence mode="wait">
              <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18, ease: "easeOut" }}>

                {tab === "profile" && (
                  <div>
                    <SectionHead title="Об аккаунте" right={
                      <button onClick={() => setIsEditOpen(true)} className="h-9 px-4 rounded-[10px] border border-line bg-surface text-[13.5px] font-semibold inline-flex items-center gap-2 hover:text-accent hover:border-accent/50 transition-colors">
                        <Pencil size={13} /> Редактировать
                      </button>
                    } />
                    <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-10 lg:gap-14 items-start">
                      <div>
                        <div className="w-[96px] h-[96px] rounded-full overflow-hidden bg-accent flex items-center justify-center font-bold text-white text-[28px]">
                          {backendUser?.avatar_url ? <img src={backendUser.avatar_url} alt="" className="w-full h-full object-cover" /> : initials}
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5 mt-4">
                          <h2 className="font-heading text-[22px] font-bold">{backendUser?.full_name || "Разработчик"}</h2>
                          {isTested && <span className="px-2.5 py-1 rounded-[8px] bg-accent/15 text-accent text-[12px] font-bold">{skills.final_grade}</span>}
                        </div>
                        <div className="text-[13.5px] text-ink-4 mt-1">{backendUser?.github_username ? `@${backendUser.github_username}` : "@username"}</div>
                        <div className="mt-6 space-y-3">
                          {[
                            { l: "Уровень", v: isTested ? skills.final_grade : "не подтверждён", accent: isTested },
                            { l: "Опыт", v: `${backendUser?.experience_years || 0} лет` },
                            { l: "Зарплата (найм)", v: `~${(backendUser?.expected_salary || estimatedSalary).toLocaleString("ru-RU")} ₽`, sub: `системная ~${estimatedSalary.toLocaleString("ru-RU")} ₽` },
                            { l: "Стоимость кейса", v: `~${(backendUser?.project_rate || caseRate).toLocaleString("ru-RU")} ₽`, sub: `системная ~${caseRate.toLocaleString("ru-RU")} ₽` },
                            { l: "Стек", v: skills?.stack_id || "—", cap: true },
                          ].map((r) => (
                            <div key={r.l} className="flex items-baseline justify-between gap-4 border-b border-line pb-2.5">
                              <span className="text-[13px] text-ink-4">{r.l}</span>
                              <span className="text-right">
                                <span className={`text-[15px] font-semibold ${r.accent ? "text-accent" : "text-ink"} ${r.cap ? "capitalize" : ""}`}>{r.v}</span>
                                {r.sub && <span className="block text-[11.5px] text-ink-4">{r.sub}</span>}
                              </span>
                            </div>
                          ))}
                          {skills?.language_id && (
                            <div>
                              <div className="text-[13px] text-ink-4 mb-1.5">Языки</div>
                              <div className="flex flex-wrap gap-1.5">
                                {skills.language_id.split(",").map((l: string) => {
                                  const LI = LANG_ICONS[l.trim().toLowerCase()] || Code2;
                                  return <span key={l} className="inline-flex items-center gap-1.5 rounded-[8px] px-2 py-1 bg-surface-2 border border-line text-[11.5px] font-semibold uppercase text-ink-2"><LI size={11} />{l.trim()}</span>;
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="text-[12px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-3">О себе</div>
                        <p className="text-[16px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
                          {backendUser?.bio || "Добавьте описание своего опыта в настройках профиля."}
                        </p>
                      </div>
                    </div>
                  
                    <div className="mt-12">
                      <SectionHead icon={ShieldCheck} title="Аккаунт" />
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <button onClick={handleLogout}
                          className="h-10 px-5 rounded-[10px] border border-line bg-surface text-[13.5px] font-semibold text-ink-2 hover:text-ink hover:border-accent/50 transition-colors inline-flex items-center gap-2">
                          <LogOut size={14} /> Выйти из аккаунта
                        </button>
                        <button onClick={() => setIsDeleteOpen(true)}
                          className="h-10 px-5 rounded-[10px] border border-line bg-surface text-[13.5px] font-semibold text-ink-3 hover:text-warn hover:border-warn/50 transition-colors inline-flex items-center gap-2">
                          <Trash2 size={14} /> Удалить аккаунт
                        </button>
                      </div>
                      <p className="mt-3 text-[13px] leading-relaxed text-ink-4">
                        Выход завершит сессию на этом устройстве. Удаление аккаунта необратимо: профиль, результаты собеседования, проекты и вакансии будут стёрты.
                      </p>

                      {isDeleteOpen && (
                        <Modal onClose={() => setIsDeleteOpen(false)} size="sm">
                          <div className="p-6 sm:p-7">
                            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-surface-2 text-warn">
                              <AlertTriangle size={26} />
                            </div>
                            <h3 className="font-heading text-[19px] font-bold text-center mb-2">Удалить аккаунт?</h3>
                            <p className="text-[14px] text-ink-2 text-center leading-relaxed mb-6">
                              Действие необратимо. Все данные профиля будут удалены без возможности восстановления.
                            </p>
                            <div className="flex gap-3">
                              <button onClick={() => setIsDeleteOpen(false)}
                                className="flex-1 py-2.5 rounded-[10px] border border-line font-semibold hover:bg-surface-2 transition-colors">
                                Отмена
                              </button>
                              <button onClick={confirmDeleteAccount} disabled={isDeleting}
                                className="flex-1 py-2.5 rounded-[10px] bg-ink text-bg font-semibold hover:opacity-90 transition-opacity disabled:opacity-50">
                                {isDeleting ? "Удаляем…" : "Да, удалить"}
                              </button>
                            </div>
                          </div>
                        </Modal>
                      )}
                    </div>
</div>
                )}

                {tab === "activity" && (
                  <div>
                    <SectionHead title="Активность на платформе" />
                    <div className="grid grid-cols-2 gap-12">
                      <div>
                        <div className="text-[13.5px] text-ink-4 mb-1">Просмотры профиля</div>
                        <div className="font-heading text-[38px] font-extrabold leading-none">{backendUser?.profile_views || 0}</div>
                      </div>
                      <div>
                        <div className="text-[13.5px] text-ink-4 mb-1">Место в топе</div>
                        <div className="font-heading text-[38px] font-extrabold leading-none">#{backendUser?.top_rank || "—"}</div>
                      </div>
                    </div>
                    <div className="mt-12">
                      <SectionHead title="Вакансии и кейсы под ваш стек" right={<span className="text-[13px] text-ink-4">за последние 24 часа</span>} />
                      {recommendedJobs.length > 0 ? (
                        <>
                          <div className="divide-y divide-line">
                            {(showAllRecs ? recommendedJobs : recommendedJobs.slice(0, 4)).map((job: any) => (
                              <div key={job.id} className="flex items-center justify-between gap-4 py-4">
                                <div className="flex items-center gap-4 min-w-0">
                                  <div className="w-11 h-11 rounded-[10px] bg-surface-2 border border-line overflow-hidden shrink-0 flex items-center justify-center">
                                    {job.company_avatar ? <img src={job.company_avatar} alt="" className="w-full h-full object-cover" /> : <Briefcase size={16} className="text-ink-4" />}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-[12.5px] font-semibold uppercase tracking-wide text-ink-4 truncate">{job.company_name}</div>
                                    <div className="font-semibold text-[15.5px] truncate">{job.title}</div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className={`text-[11px] px-2 py-1 rounded-[8px] font-bold ${job.type === "case" ? "bg-violet-soft text-violet" : "bg-accent-soft text-accent"}`}>{job.type === "case" ? "Кейс" : "Вакансия"}</span>
                                  <span className="font-bold text-[14.5px] text-accent whitespace-nowrap">{job.salary}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                          {recommendedJobs.length > 4 && (
                            <button onClick={() => setShowAllRecs(!showAllRecs)} className="mt-3 text-[14px] font-semibold text-ink-3 hover:text-accent transition-colors">
                              {showAllRecs ? "Скрыть" : `Показать все (${recommendedJobs.length})`}
                            </button>
                          )}
                        </>
                      ) : (
                        <p className="text-[14.5px] text-ink-3">{isTested ? "Пока нет новых задач под ваш стек." : "Пройдите тест, чтобы получать рекомендации."}</p>
                      )}
                    </div>
                    <div className="mt-12">
                      <SectionHead title="Новости по стеку" right={<span className="text-[13px] text-ink-4">обновление раз в 2–3 дня</span>} />
                      {newsLoading ? (
                    <p className="text-[14.5px] text-ink-3">Собираем свежие публикации по вашему стеку…</p>
                  ) : stackNews.length > 0 ? (
                        <div className="divide-y divide-line">
                          {stackNews.map((n: any) => (
                            <a key={n.title} href={n.url} target="_blank" rel="noreferrer" className="flex items-start gap-3.5 py-4 group">
                              <Newspaper size={16} className="text-ink-4 mt-0.5 shrink-0" />
                              <span className="min-w-0 flex-1">
                                <span className="block text-[15.5px] font-semibold leading-snug group-hover:text-accent transition-colors">{n.title}</span>
                                {n.summary && <span className="block text-[13.5px] text-ink-3 mt-1 leading-relaxed">{n.summary}</span>}
                            <span className="block text-[12.5px] text-ink-4 mt-1">
                              {n.source}{n.published_at ? ` · ${new Date(n.published_at).toLocaleDateString("ru-RU")}` : ""}
                            </span>
                              </span>
                              <ExternalLink size={14} className="text-ink-4 shrink-0 mt-1" />
                            </a>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[14.5px] text-ink-3 leading-relaxed">
                          Свежих публикаций по стеку «{skills?.stack_id || "—"}» пока нет — лента обновляется автоматически каждые 72 часа.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {tab === "test" && (
                  <div>
                    {!isTested ? (
                      <div className="border-y border-line py-14 text-center">
                        {isBlocked ? (<><AlertCircle size={34} className="mx-auto mb-3 text-warn opacity-80" /><div className="font-heading text-[18px] font-bold">Доступ заблокирован</div><p className="text-[14.5px] text-ink-3 mt-1">Следующая попытка: {nextRetakeDate}</p></>)
                          : isPending ? (<><ShieldCheck size={34} className="mx-auto mb-3 text-accent opacity-80" /><div className="font-heading text-[18px] font-bold">Собеседование на проверке</div><p className="text-[14.5px] text-ink-3 mt-1">Модератор проверяет ваше видео. Результаты появятся позже.</p></>)
                          : isRejected ? (<><AlertCircle size={34} className="mx-auto mb-3 text-warn opacity-80" /><div className="font-heading text-[18px] font-bold">Собеседование отклонено</div><p className="text-[14.5px] text-ink-3 mt-1">Осталось попыток: {attemptsLeft} / 3</p><button onClick={() => setIsInterviewOpen(true)} className="mt-4 px-5 py-2.5 bg-accent text-white rounded-[10px] text-[14px] font-semibold hover:bg-accent-2 transition-colors">Пройти заново</button></>)
                          : (<><ShieldCheck size={34} className="mx-auto mb-3 text-ink-4 opacity-40" /><div className="font-heading text-[18px] font-bold">Навыки не проверены</div><p className="text-[14.5px] text-ink-3 mt-1">Осталось попыток: {attemptsLeft} / 3</p><button onClick={() => setIsInterviewOpen(true)} className="mt-4 px-5 py-2.5 bg-accent text-white rounded-[10px] text-[14px] font-semibold hover:bg-accent-2 transition-colors">Начать собеседование</button></>)}
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6">
                          <div className="flex items-end gap-10">
                            <div>
                              <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-ink-4 mb-1">Суммарный балл</div>
                              <div className="font-heading text-[46px] font-extrabold leading-none">{skills.total_score_100 || 0}<span className="text-ink-4 text-[22px]">/100</span></div>
                            </div>
                            <div>
                              <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-ink-4 mb-1">Грейд</div>
                              <div className="font-heading text-[28px] font-extrabold leading-none text-accent">{skills.final_grade}</div>
                            </div>
                          </div>
                          {!canRetake ? (
                            <div className="flex items-center gap-2.5 text-[14px] text-ink-3">
                              <RefreshCw size={14} className="text-ink-4" /> Откат 6 месяцев · пересдача с <span className="font-bold text-accent">{nextRetakeDate}</span>
                            </div>
                          ) : (
                            <button onClick={handleRetakeClick} className="h-10 px-4 rounded-[10px] border border-line bg-surface text-[13.5px] font-semibold text-ink-2 hover:text-ink hover:border-accent/50 transition-colors inline-flex items-center gap-2">
                              <RefreshCw size={14} /> Пересдать
                            </button>
                          )}
                        </div>
                        <div className="mt-10">
                          <SkillRadar scores={scores} gaps={gaps} materials={materials} />
                        </div>
                        {skills.summary && (
                          <div className="mt-12">
                            <SectionHead icon={Brain} title="Вердикт ИИ" />
                            <p className="text-[15.5px] leading-relaxed text-ink-2">{skills.summary}</p>
                            {skills.ai_resume && (
                              <blockquote className="mt-5 border-l-2 border-accent pl-4">
                                <div className="flex items-center gap-1.5 text-[12.5px] font-bold uppercase tracking-[0.16em] text-accent mb-1.5"><Sparkles size={13} />ИИ-резюме для профиля</div>
                                <p className="text-[14.5px] leading-relaxed text-ink-2">{skills.ai_resume}</p>
                              </blockquote>
                            )}
                          </div>
                        )}
                        {(skills.strengths?.length > 0 || gaps.length > 0) && (
                          <div className="mt-12">
                            <SectionHead icon={CheckCircle2} title="Сильные стороны и зоны роста" />
                            <div className="grid sm:grid-cols-2 gap-10">
                              <div>
                                <div className="flex items-center gap-2 text-[13.5px] font-bold uppercase tracking-[0.14em] text-accent mb-3"><CheckCircle2 size={15} />Сильные стороны</div>
                                <ul className="space-y-2 text-[15px] text-ink-2 list-disc pl-5">{skills.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                              </div>
                              <div>
                                <div className="flex items-center gap-2 text-[13.5px] font-bold uppercase tracking-[0.14em] text-warn mb-3"><XCircle size={15} />Зоны роста</div>
                                <ul className="space-y-2 text-[15px] text-ink-2 list-disc pl-5">{gaps.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                              </div>
                            </div>
                          </div>
                        )}
                        {skills.chat_history?.length > 0 && (
                          <details className="mt-12">
                            <summary className="cursor-pointer text-[15px] font-semibold flex items-center justify-between border-b border-line pb-3">
                              <span className="flex items-center gap-2"><Brain size={15} className="text-accent" />История собеседования <span className="text-[13px] font-normal text-ink-4">({skills.chat_history.length} сообщ.)</span></span>
                              <span className="text-[13.5px] text-accent">Развернуть ▼</span>
                            </summary>
                            <div className="mt-4 space-y-2.5 max-h-[420px] overflow-y-auto pr-2">
                              {skills.chat_history.map((m: any, i: number) => {
                                const isUser = m.role === "user";
                                const codeMatch = String(m.content).match(/\n\nКод:\n([\s\S]*)$/);
                                const textPart = codeMatch ? m.content.slice(0, codeMatch.index) : m.content;
                                const codePart = codeMatch ? codeMatch[1] : "";
                                return (
                                  <div key={i} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                                    <div className={`max-w-[85%] rounded-[12px] px-3.5 py-2.5 text-[13.5px] leading-relaxed ${isUser ? "bg-accent text-white" : "bg-surface-2 border border-line text-ink-2"}`}>
                                      <div className="whitespace-pre-wrap break-words">{textPart}</div>
                                      {codePart && <pre className="mt-2 bg-[#1e1e1e] text-[#d4d4d4] p-2.5 rounded-[10px] overflow-x-auto text-[11px] font-mono whitespace-pre"><code>{codePart}</code></pre>}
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
                    <SectionHead icon={ImageIcon} title="Мои проекты" right={
                      <button onClick={() => { setEditingProject(null); setIsProjectModalOpen(true); }} className="h-9 px-4 rounded-[10px] border border-line bg-surface text-[13.5px] font-semibold inline-flex items-center gap-2 hover:text-accent hover:border-accent/50 transition-colors">
                        <Plus size={13} /> Добавить
                      </button>
                    } />
                    {projects.length > 0 ? (
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {projects.map((project: any) => (
                          <div key={project.id} onClick={() => setViewingProject(project)}
                            className="group border border-line rounded-[12px] overflow-hidden bg-surface cursor-pointer hover:border-accent/40 transition-colors">
                            <div className="aspect-video bg-surface-2 relative overflow-hidden">
                              {project.cover || project.image
                                ? <img src={project.cover || project.image} alt={project.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                                : <div className="w-full h-full flex items-center justify-center text-ink-4"><ImageIcon size={22} /></div>}
                              <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditingProject(project); setIsProjectModalOpen(true); }} aria-label="Редактировать"
                                  className="w-8 h-8 rounded-[8px] bg-surface/95 border border-line text-ink-2 hover:text-accent hover:border-accent/50 flex items-center justify-center"><Pencil size={13} /></button>
                                <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDeleteProject(project.id); }} aria-label="Удалить"
                                  className="w-8 h-8 rounded-[8px] bg-surface/95 border border-line text-ink-2 hover:text-red-400 hover:border-red-400/50 flex items-center justify-center"><Trash2 size={13} /></button>
                              </div>
                            </div>
                            <div className="p-3.5">
                              <h4 className="font-semibold text-[14.5px] group-hover:text-accent transition-colors truncate">{project.title}</h4>
                              <p className="text-[12.5px] text-ink-3 line-clamp-2 mt-1">{project.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[14.5px] text-ink-3">Пока нет проектов. <button onClick={() => { setEditingProject(null); setIsProjectModalOpen(true); }} className="text-accent font-semibold hover:underline">Создать первый</button></p>
                    )}
                    <div className="mt-12">
                      <SectionHead icon={Github} title="GitHub" right={githubData ? <span className="text-[13.5px] text-ink-4">@{githubData.username}</span> : undefined} />
                      {githubData ? (
                        <>
                          <div className="grid grid-cols-3 gap-10 mb-8">
                            {[{ v: githubData.public_repos, l: "репозиториев" }, { v: githubData.total_stars, l: "звёзд" }, { v: githubData.followers, l: "подписчиков" }].map((x) => (
                              <div key={x.l}>
                                <div className="font-heading text-[28px] font-extrabold leading-none">{x.v}</div>
                                <div className="text-[13px] text-ink-4 mt-1">{x.l}</div>
                              </div>
                            ))}
                          </div>
                          <div className="text-[13px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-2">Языки</div>
                          <div className="flex w-full h-2.5 rounded-full overflow-hidden mb-3 bg-surface-2">
                            {githubData.languages?.map((lang: any) => (
                              <div key={lang.name} className={getLangColor(lang.name)} style={{ flexGrow: lang.percent, flexBasis: 0 }} title={`${lang.name}: ${lang.percent}%`} />
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-x-5 gap-y-2 mb-10">
                            {githubData.languages?.map((lang: any) => (
                              <span key={lang.name} className="inline-flex items-center gap-2 text-[13.5px] text-ink-3">
                                <span className={`w-2.5 h-2.5 rounded-full ${getLangColor(lang.name)}`} />
                                <span className="font-semibold text-ink-2">{lang.name}</span>{lang.percent}%
                              </span>
                            ))}
                          </div>
                          <div className="text-[13px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-2">Репозитории</div>
                          <div className="divide-y divide-line">
                            {githubData.projects?.slice(0, showAllRepos ? undefined : 3).map((p: any) => (
                              <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-4 py-3.5 group">
                                <span className="min-w-0">
                                  <span className="block text-[15px] font-semibold text-accent truncate group-hover:underline">{p.name}</span>
                                  <span className="block text-[13px] text-ink-4 truncate">{p.description || "Без описания"}</span>
                                </span>
                                <span className="flex items-center gap-4 text-[13px] text-ink-4 shrink-0">
                                  <span className="flex items-center gap-1.5"><Star size={13} />{p.stars}</span>
                                  <span className="flex items-center gap-1.5"><GitFork size={13} />{p.forks}</span>
                                  <span className="flex items-center gap-1.5"><GitCommit size={13} />{p.commits || 0}</span>
                                </span>
                              </a>
                            ))}
                          </div>
                          {githubData.projects?.length > 3 && (
                            <button onClick={() => setShowAllRepos(!showAllRepos)} className="mt-3 text-[14px] font-semibold text-ink-3 hover:text-accent transition-colors">
                              {showAllRepos ? "Скрыть" : `Показать все (${githubData.projects.length})`}
                            </button>
                          )}
                        </>
                      ) : (
                        <p className="text-[14.5px] text-ink-3">GitHub не подключён. <a href={`${import.meta.env.VITE_API_URL}/api/auth/github`} className="text-accent font-semibold hover:underline">Подключить</a></p>
                      )}
                    </div>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isEditOpen && <EditProfileModal key="edit" onClose={() => setIsEditOpen(false)} backendUser={backendUser} onRefresh={onRefresh} />}
        {isProjectModalOpen && <AddProjectModal key="pr" onClose={() => setIsProjectModalOpen(false)} backendUser={backendUser} onRefresh={onRefresh} projectToEdit={editingProject} />}
        {isInterviewOpen && <InterviewModal key="iv" onClose={() => { setIsInterviewOpen(false); setPendingJobId(null); }} jobId={pendingJobId} />}
        {viewingProject && <ViewProjectModal key="vw" project={viewingProject} onClose={() => setViewingProject(null)} />}
      </AnimatePresence>
    </div>
  );
}
