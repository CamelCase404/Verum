import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { ScoreRow } from "@/components/ui/ScoreRow";
import {
  ShieldCheck, Github, Plus, Pencil, Trash2, Image as ImageIcon,
  Star, GitFork, GitCommit, AlertCircle, Banknote, Brain,
  CheckCircle2, RefreshCw, Layers, Code2, Monitor, Server,
  Smartphone, Cloud, Database, Atom, Hexagon, Braces, Palette,
  Terminal, Rabbit, Coffee, Hash, FileCode2, Briefcase,
  TrendingUp, Eye, Zap, Sparkles, Activity, Award, ExternalLink,
  XCircle, Newspaper, BookOpen, User,
} from "lucide-react";
import { EditProfileModal } from "@/components/modals/EditProfileModal";
import { AddProjectModal } from "@/components/modals/AddProjectModal";
import { ViewProjectModal } from "@/components/modals/ViewProjectModal";
import { InterviewModal } from "@/components/modals/InterviewModal";
import { authApi } from "@/api";
import { toast } from "@/components/layout/ToastContainer";

const LANG_COLORS = ["bg-[#3178c6]", "bg-[#e34c26]", "bg-[#178600]", "bg-[#3572A5]", "bg-[#f1e05a]", "bg-[#89e051]"];
const STACK_ICONS: Record<string, any> = { frontend: Monitor, backend: Server, fullstack: Layers, mobile: Smartphone, devops: Cloud, "data / ml": Database };
const LANG_ICONS: Record<string, any> = { html: FileCode2, css: Palette, js: Braces, ts: FileCode2, react: Atom, vue: Hexagon, python: Terminal, go: Rabbit, java: Coffee, csharp: Hash, kotlin: Code2, swift: Code2 };

const COMP_META = [
  { key: "architecture", label: "Архитектура", icon: Layers, pos: { x: 50, y: 6 },
    gap: "Слабое обоснование trade-offs и выбор паттернов",
    guide: "Разберите 3 эталонных дизайна (system-design-primer): границы согласованности, шардирование, кэш. На каждом своём проекте явно пишите trade-off выбранного подхода.",
    links: [{ t: "System Design Primer", u: "https://github.com/donnemartin/system-design-primer" }, { t: "Designing Data-Intensive Applications", u: "https://dataintensive.net/" }] },
  { key: "code_understanding", label: "Ревью кода ИИ", icon: Code2, pos: { x: 92, y: 38 },
    gap: "Пропускаете гонки и скрытые дефекты в AI-коде",
    guide: "Тренируйтесь на парном ревью с ИИ: сначала сами найдите дефект, затем сравните с разбором. Фокус — гонки, транзакции, обработка ошибок.",
    links: [{ t: "Google: Code Review Practices", u: "https://google.github.io/eng-practices/review/" }, { t: "Concurrency в JS", u: "https://javascript.info/worker" }] },
  { key: "prompting", label: "Работа с ИИ", icon: Brain, pos: { x: 76, y: 86 },
    gap: "Промпты без ограничений и критериев приёмки",
    guide: "Каждый промпт оформляйте шаблоном: роль → контекст → ограничения → критерии приёмки → формат. Добавьте привычку просить у модели план до кода.",
    links: [{ t: "OpenAI: Prompt Engineering", u: "https://platform.openai.com/docs/guides/prompt-engineering" }, { t: "Anthropic: Prompt Library", u: "https://docs.anthropic.com/en/prompt-library" }] },
  { key: "adaptability", label: "Адаптация", icon: Zap, pos: { x: 24, y: 86 },
    gap: "Медленная стабилизация при инцидентах",
    guide: "Прогоните 2 учебных инцидента по схеме: стоп-кран → метрики → гипотеза → фикс → постмортем. Тайм-лимит на стабилизацию — 5 минут.",
    links: [{ t: "Google SRE: Incident Response", u: "https://sre.google/workbook/incident-response/" }, { t: "Postmortem-культура", u: "https://sre.google/sre-book/postmortem-culture/" }] },
  { key: "soft_skills", label: "Soft Skills", icon: Activity, pos: { x: 8, y: 38 },
    gap: "Объяснения тонут в деталях, нет языка выгод",
    guide: "Отвечайте структурой: вывод → 2 аргумента → риск → рекомендация. Репетируйте вслух до 60 секунд на любую техническую тему.",
    links: [{ t: "Soft Skills (O'Reilly)", u: "https://www.oreilly.com/library/view/soft-skills/9781617294728/" }, { t: "Pragmatic Engineer", u: "https://newsletter.pragmaticengineer.com/" }] },
];

type TabId = "profile" | "activity" | "test" | "projects";
const TABS: { id: TabId; label: string; icon: any }[] = [
  { id: "profile", label: "Профиль", icon: User },
  { id: "activity", label: "Активность", icon: Activity },
  { id: "test", label: "Тест", icon: Award },
  { id: "projects", label: "Проекты", icon: Github },
];

function Divider() { return <div className="my-7 border-t border-line" />; }

function SectionHead({ icon: Icon, title, right }: { icon: any; title: string; right?: any }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line pb-3 mb-5">
      <h3 className="flex items-center gap-2 font-heading text-[12.5px] font-bold uppercase tracking-[0.16em] text-ink-2">
        <Icon size={14} className="text-accent" />{title}
      </h3>
      {right}
    </div>
  );
}

function useRadarProgress(run: boolean) {
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const pr = Math.min(1, (t - t0) / 900);
      setP(1 - Math.pow(1 - pr, 3));
      if (pr < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run]);
  return p;
}

/* Радар без балла в центре: полигон тянется к осям по реальным скорам */
function SkillRadar({ scores }: { scores: Record<string, number> }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const p = useRadarProgress(inView);
  const pts = COMP_META.map((c) => {
    const v = ((scores[c.key] || 0) / 100) * p;
    return `${50 + (c.pos.x - 50) * v},${50 + (c.pos.y - 50) * v}`;
  }).join(" ");
  const outer = COMP_META.map((c) => `${c.pos.x},${c.pos.y}`).join(" ");
  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[430px] aspect-square">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        {COMP_META.map((c, i) => (
          <line key={i} x1={50} y1={50} x2={c.pos.x} y2={c.pos.y} stroke="currentColor" className="text-line-2" strokeWidth={0.4} opacity={0.6} vectorEffect="non-scaling-stroke" />
        ))}
        <polygon points={outer} fill="none" stroke="currentColor" className="text-line-2" strokeWidth={0.4} strokeDasharray="2 3" opacity={0.5} />
        <polygon points={pts} fill="currentColor" fillOpacity={0.14} stroke="currentColor" className="text-accent" strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
      </svg>
      {COMP_META.map((c, i) => (
        <div key={c.key} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1" style={{ left: `${c.pos.x}%`, top: `${c.pos.y}%` }}>
          <span className={`flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface ${(scores[c.key] || 0) >= 75 ? "text-accent" : "text-ink-4"}`}>
            <c.icon size={15} />
          </span>
          <span className="text-[10.5px] font-semibold whitespace-nowrap text-ink-3">{c.label}</span>
          <span className={`text-[10.5px] font-bold tabular-nums ${(scores[c.key] || 0) >= 75 ? "text-accent" : "text-ink-4"}`}>{scores[c.key] || 0}</span>
        </div>
      ))}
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
  // TODO(backend): authApi.getStackFeed({ stack }) -> { news[], libraries[] }
  const [stackNews] = useState<any[]>([]);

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

  let profileScore = 0;
  if (backendUser?.bio) profileScore += 25;
  if (backendUser?.github_username) profileScore += 25;
  if (projects.length > 0) profileScore += 25;
  if (isTested) profileScore += 25;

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
  const StackIcon = STACK_ICONS[skills?.stack_id?.toLowerCase()] || Layers;

  const scores: Record<string, number> = {
    architecture: skills?.competency_architecture || 0,
    code_understanding: skills?.competency_code_understanding || 0,
    prompting: skills?.competency_prompting || 0,
    adaptability: skills?.competency_adaptability || 0,
    soft_skills: skills?.competency_soft_skills || 0,
  };
  const weak = COMP_META.filter((c) => scores[c.key] < 75);

  return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="max-w-[1400px] mx-auto px-3 md:px-6 py-5 md:py-8">
        <div className="mb-6 flex items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            <h1 className="font-heading text-[24px] md:text-[30px] font-bold tracking-tight">Личный кабинет</h1>
            <p className="text-[13px] text-ink-3 mt-0.5">Добро пожаловать, <span className="text-ink font-semibold">{backendUser?.full_name || "Разработчик"}</span></p>
          </div>
          {isTested && (
            <div className="hidden sm:flex items-center gap-2 text-[12px] text-ink-3">
              <ShieldCheck size={14} className="text-accent" /> Уровень {skills.final_grade} подтверждён
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-8 lg:gap-12">
          {/* ЛЕВОЕ МЕНЮ */}
          <aside className="lg:sticky lg:top-6 self-start">
            <div className="flex items-center gap-3 border-b border-line pb-4 mb-4">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-accent flex items-center justify-center font-bold text-white text-[13px] shrink-0">
                {backendUser?.avatar_url ? <img src={backendUser.avatar_url} alt="" className="w-full h-full object-cover" /> : initials}
              </div>
              <div className="min-w-0">
                <div className="font-heading text-[13px] font-bold truncate">{backendUser?.full_name || "Разработчик"}</div>
                <div className="text-[11px] text-ink-4 truncate">{backendUser?.github_username ? `@${backendUser.github_username}` : "@username"}</div>
              </div>
            </div>
            <nav className="space-y-0.5">
              {TABS.map((t) => {
                const on = tab === t.id;
                return (
                  <button key={t.id} onClick={() => setTab(t.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-[13.5px] font-semibold border-l-2 transition-colors ${on ? "border-accent text-ink bg-surface/60" : "border-transparent text-ink-3 hover:text-ink hover:bg-surface/40"}`}>
                    <t.icon size={15} className={on ? "text-accent" : "text-ink-4"} />{t.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* КОНТЕНТ */}
          <div className="min-w-0">
            <AnimatePresence mode="wait">
              <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>

                {tab === "profile" && (
                  <div>
                    <SectionHead icon={User} title="Об аккаунте" right={
                      <button onClick={() => setIsEditOpen(true)} aria-label="Редактировать профиль"
                        className="h-8 w-8 flex items-center justify-center rounded-[10px] border border-line bg-surface text-ink-3 hover:text-accent hover:border-accent/50 transition-colors">
                        <Pencil size={13} />
                      </button>
                    } />
                    <div className="flex items-start gap-5">
                      <div className="w-[72px] h-[72px] rounded-full overflow-hidden bg-accent flex items-center justify-center font-bold text-white text-[22px] shrink-0">
                        {backendUser?.avatar_url ? <img src={backendUser.avatar_url} alt="" className="w-full h-full object-cover" /> : initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="font-heading text-[20px] font-bold">{backendUser?.full_name || "Разработчик"}</h2>
                          {isTested && <span className="px-2.5 py-0.5 rounded-[8px] bg-accent/15 text-accent text-[11px] font-bold">{skills.final_grade}</span>}
                        </div>
                        <div className="text-[12.5px] text-ink-3 mt-0.5">{backendUser?.github_username ? `@${backendUser.github_username}` : "@username"}</div>
                        <p className="text-[13.5px] leading-relaxed text-ink-2 mt-3 [overflow-wrap:anywhere]">
                          {backendUser?.bio || "Добавьте описание своего опыта в настройках профиля."}
                        </p>
                      </div>
                    </div>
                    <Divider />
                    <SectionHead icon={Banknote} title="Данные" />
                    <div className="border-y border-line">
                      {[
                        { icon: ShieldCheck, l: "Уровень", v: isTested ? skills.final_grade : "не подтверждён", accent: isTested },
                        { icon: Briefcase, l: "Опыт", v: `${backendUser?.experience_years || 0} лет` },
                        { icon: Banknote, l: "Зарплата (найм)", v: `~${(backendUser?.expected_salary || estimatedSalary).toLocaleString("ru-RU")} ₽`, sub: `системная ~${estimatedSalary.toLocaleString("ru-RU")} ₽` },
                        { icon: Zap, l: "Стоимость кейса", v: `~${(backendUser?.project_rate || caseRate).toLocaleString("ru-RU")} ₽`, sub: `системная ~${caseRate.toLocaleString("ru-RU")} ₽` },
                        { icon: StackIcon, l: "Стек", v: skills?.stack_id || "—", cap: true },
                      ].map((r, i) => (
                        <div key={r.l} className={`flex items-center justify-between gap-4 py-3 ${i ? "border-t border-line" : ""}`}>
                          <span className="flex items-center gap-2 text-[13px] text-ink-3"><r.icon size={14} className="text-ink-4" />{r.l}</span>
                          <span className="text-right">
                            <span className={`text-[13.5px] font-semibold ${r.accent ? "text-accent" : "text-ink"} ${r.cap ? "capitalize" : ""}`}>{r.v}</span>
                            {r.sub && <span className="block text-[11px] text-ink-4">{r.sub}</span>}
                          </span>
                        </div>
                      ))}
                      {skills?.language_id && (
                        <div className="flex items-start justify-between gap-4 py-3 border-t border-line">
                          <span className="flex items-center gap-2 text-[13px] text-ink-3"><Code2 size={14} className="text-ink-4" />Языки</span>
                          <span className="flex flex-wrap justify-end gap-1.5">
                            {skills.language_id.split(",").map((l: string) => {
                              const LI = LANG_ICONS[l.trim().toLowerCase()] || Code2;
                              return <span key={l} className="inline-flex items-center gap-1 rounded-[8px] px-2 py-0.5 bg-surface-2 border border-line text-[10.5px] font-semibold uppercase text-ink-2"><LI size={10} className="text-ink-4" />{l.trim()}</span>;
                            })}
                          </span>
                        </div>
                      )}
                    </div>
                    <Divider />
                    <SectionHead icon={Activity} title="Заполненность профиля" right={<span className={`text-[12px] font-bold ${profileScore === 100 ? "text-accent" : "text-warn"}`}>{profileScore}%</span>} />
                    <div className="h-1.5 w-full bg-surface-2 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-1000 ${profileScore === 100 ? "bg-accent" : "bg-warn"}`} style={{ width: `${profileScore}%` }} />
                    </div>
                    {profileScore < 100 && <p className="text-[12px] text-ink-4 mt-2.5">Заполните профиль на 100%, чтобы получать в 2 раза больше приглашений от компаний.</p>}
                  </div>
                )}

                {tab === "activity" && (
                  <div>
                    <SectionHead icon={Activity} title="Активность на платформе" />
                    <div className="grid grid-cols-2 divide-x divide-line border-y border-line">
                      <div className="py-5 pr-6">
                        <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-wide text-ink-4 mb-1"><Eye size={13} />Просмотры профиля</div>
                        <div className="font-heading text-[30px] font-extrabold leading-none">{backendUser?.profile_views || 0}</div>
                      </div>
                      <div className="py-5 pl-6">
                        <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-wide text-ink-4 mb-1"><TrendingUp size={13} />Место в топе</div>
                        <div className="font-heading text-[30px] font-extrabold leading-none">#{backendUser?.top_rank || "—"}</div>
                      </div>
                    </div>
                    <Divider />
                    <SectionHead icon={Newspaper} title="Новости по стеку" right={<span className="text-[11px] text-ink-4">обновление раз в 2–3 дня</span>} />
                    {stackNews.length > 0 ? (
                      <div className="border-y border-line divide-y divide-line">
                        {stackNews.map((n: any) => (
                          <a key={n.title} href={n.url} target="_blank" rel="noreferrer" className="flex items-start gap-3 py-3.5 group">
                            <Newspaper size={14} className="text-ink-4 mt-0.5 shrink-0" />
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13.5px] font-semibold leading-snug group-hover:text-accent transition-colors">{n.title}</span>
                              <span className="block text-[11px] text-ink-4 mt-0.5">{n.source}</span>
                            </span>
                            <ExternalLink size={13} className="text-ink-4 shrink-0 mt-0.5" />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[13px] text-ink-3">Новости и библиотеки по вашему стеку ({skills?.stack_id || "stack"}) появятся здесь после подключения бэкенд-ленты.</p>
                    )}
                    <Divider />
                    <SectionHead icon={Briefcase} title="Вакансии и кейсы под ваш стек" right={<span className="text-[11px] text-ink-4">за последние 24 часа</span>} />
                    {recommendedJobs.length > 0 ? (
                      <>
                        <div className="border-y border-line divide-y divide-line">
                          {(showAllRecs ? recommendedJobs : recommendedJobs.slice(0, 4)).map((job: any) => (
                            <div key={job.id} className="flex items-center justify-between gap-4 py-3.5">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-[10px] bg-surface-2 border border-line overflow-hidden shrink-0 flex items-center justify-center">
                                  {job.company_avatar ? <img src={job.company_avatar} alt="" className="w-full h-full object-cover" /> : <Briefcase size={14} className="text-ink-4" />}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[10.5px] font-semibold uppercase tracking-wide text-ink-4 truncate">{job.company_name}</div>
                                  <div className="font-semibold text-[13.5px] truncate">{job.title}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className={`text-[10px] px-2 py-0.5 rounded-[8px] font-bold ${job.type === "case" ? "bg-violet-soft text-violet" : "bg-accent-soft text-accent"}`}>{job.type === "case" ? "Кейс" : "Вакансия"}</span>
                                <span className="font-bold text-[12.5px] text-accent whitespace-nowrap">{job.salary}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                        {recommendedJobs.length > 4 && (
                          <button onClick={() => setShowAllRecs(!showAllRecs)} className="mt-3 text-[12.5px] font-semibold text-ink-3 hover:text-accent transition-colors">
                            {showAllRecs ? "Скрыть" : `Показать все (${recommendedJobs.length})`}
                          </button>
                        )}
                      </>
                    ) : (
                      <p className="text-[13px] text-ink-3">{isTested ? "Пока нет новых задач под ваш стек." : "Пройдите тест, чтобы получать рекомендации."}</p>
                    )}
                  </div>
                )}

                {tab === "test" && (
                  <div>
                    {!isTested ? (
                      <div className="border-y border-line py-12 text-center">
                        {isBlocked ? (<><AlertCircle size={32} className="mx-auto mb-3 text-warn opacity-80" /><div className="font-heading text-[17px] font-bold">Доступ заблокирован</div><p className="text-[13px] text-ink-3 mt-1">Следующая попытка: {nextRetakeDate}</p></>)
                          : isPending ? (<><ShieldCheck size={32} className="mx-auto mb-3 text-accent opacity-80" /><div className="font-heading text-[17px] font-bold">Собеседование на проверке</div><p className="text-[13px] text-ink-3 mt-1">Модератор проверяет ваше видео. Результаты появятся позже.</p></>)
                          : isRejected ? (<><AlertCircle size={32} className="mx-auto mb-3 text-warn opacity-80" /><div className="font-heading text-[17px] font-bold">Собеседование отклонено</div><p className="text-[13px] text-ink-3 mt-1">Осталось попыток: {attemptsLeft} / 3</p><button onClick={() => setIsInterviewOpen(true)} className="mt-4 px-5 py-2 bg-accent text-white rounded-[10px] text-[13px] font-semibold hover:bg-accent-2 transition-colors">Пройти заново</button></>)
                          : (<><ShieldCheck size={32} className="mx-auto mb-3 text-ink-4 opacity-40" /><div className="font-heading text-[17px] font-bold">Навыки не проверены</div><p className="text-[13px] text-ink-3 mt-1">Осталось попыток: {attemptsLeft} / 3</p><button onClick={() => setIsInterviewOpen(true)} className="mt-4 px-5 py-2 bg-accent text-white rounded-[10px] text-[13px] font-semibold hover:bg-accent-2 transition-colors">Начать собеседование</button></>)}
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-5 mb-7">
                          <div className="flex items-end gap-8">
                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-4 mb-1">Суммарный балл</div>
                              <div className="font-heading text-[42px] font-extrabold leading-none">{skills.total_score_100 || 0}<span className="text-ink-4 text-[20px]">/100</span></div>
                            </div>
                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-4 mb-1">Грейд</div>
                              <div className="font-heading text-[26px] font-extrabold leading-none text-accent">{skills.final_grade}</div>
                            </div>
                          </div>
                          {!canRetake ? (
                            <div className="flex items-center gap-2 text-[12px] text-ink-3">
                              <RefreshCw size={13} className="text-ink-4" /> Откат 6 месяцев · пересдача с <span className="font-bold text-accent">{nextRetakeDate}</span>
                            </div>
                          ) : (
                            <button onClick={handleRetakeClick} className="h-9 px-4 rounded-[10px] border border-line bg-surface text-[12.5px] font-semibold text-ink-2 hover:text-ink hover:border-accent/50 transition-colors inline-flex items-center gap-2">
                              <RefreshCw size={13} /> Пересдать
                            </button>
                          )}
                        </div>

                        <SkillRadar scores={scores} />

                        <Divider />
                        <SectionHead icon={Brain} title="Вердикт ИИ" />
                        {skills.summary && <p className="text-[14px] leading-relaxed text-ink-2">{skills.summary}</p>}
                        {skills.ai_resume && (
                          <blockquote className="mt-4 border-l-2 border-accent pl-4 text-[13px] leading-relaxed text-ink-2">
                            <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent mb-1.5"><Sparkles size={12} />ИИ-резюме для профиля</div>
                            {skills.ai_resume}
                          </blockquote>
                        )}
                        <Divider />
                        <div className="grid sm:grid-cols-2 gap-8">
                          <div>
                            <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-accent mb-3"><CheckCircle2 size={14} />Сильные стороны</div>
                            <ul className="space-y-2 text-[13px] text-ink-2 list-disc pl-4">{skills.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                          </div>
                          <div>
                            <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-warn mb-3"><XCircle size={14} />Минусы</div>
                            <ul className="space-y-2 text-[13px] text-ink-2 list-disc pl-4">{skills.gaps?.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                          </div>
                        </div>
                        <Divider />
                        <SectionHead icon={BookOpen} title="Гайд от ИИ: что подтянуть" />
                        {weak.length > 0 ? (
                          <div className="border-y border-line divide-y divide-line">
                            {weak.map((c) => (
                              <div key={c.key} className="py-4">
                                <div className="flex items-center justify-between gap-3 mb-1.5">
                                  <span className="flex items-center gap-2 text-[13.5px] font-semibold"><c.icon size={14} className="text-ink-4" />{c.label}</span>
                                  <span className="text-[12px] font-bold tabular-nums text-ink-4">{scores[c.key]}/100</span>
                                </div>
                                <p className="text-[12.5px] text-ink-3 mb-1">{c.gap}</p>
                                <p className="text-[13px] leading-relaxed text-ink-2 mb-2.5">{c.guide}</p>
                                <div className="flex flex-wrap gap-2">
                                  {c.links.map((l) => (
                                    <a key={l.u} href={l.u} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-3 hover:text-accent transition-colors">
                                      <ExternalLink size={11} />{l.t}
                                    </a>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[13px] text-ink-3">Слабых осей нет — держите темп и возвращайтесь на пересдачу после окончания отката.</p>
                        )}
                        <Divider />
                        <SectionHead icon={Layers} title="Разбивка по осям" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-2">
                          <ScoreRow label="Архитектурное мышление" value={scores.architecture} delay={0} />
                          <ScoreRow label="Ревью кода ИИ" value={scores.code_understanding} delay={1} />
                          <ScoreRow label="Работа с ИИ" value={scores.prompting} delay={2} />
                          <ScoreRow label="Адаптация" value={scores.adaptability} warn={scores.adaptability < 80} delay={3} />
                          <ScoreRow label="Soft Skills" value={scores.soft_skills} delay={4} />
                        </div>
                        {skills.chat_history?.length > 0 && (
                          <>
                            <Divider />
                            <details>
                              <summary className="cursor-pointer text-[13px] font-semibold flex items-center justify-between border-b border-line pb-3">
                                <span className="flex items-center gap-2"><Brain size={13} className="text-accent" />История собеседования <span className="text-[11px] font-normal text-ink-4">({skills.chat_history.length} сообщ.)</span></span>
                                <span className="text-[12px] text-accent">Развернуть ▼</span>
                              </summary>
                              <div className="mt-4 space-y-2 max-h-[400px] overflow-y-auto pr-2">
                                {skills.chat_history.map((m: any, i: number) => {
                                  const isUser = m.role === "user";
                                  const codeMatch = String(m.content).match(/\n\nКод:\n([\s\S]*)$/);
                                  const textPart = codeMatch ? m.content.slice(0, codeMatch.index) : m.content;
                                  const codePart = codeMatch ? codeMatch[1] : "";
                                  return (
                                    <div key={i} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                                      <div className={`max-w-[85%] rounded-[12px] px-3 py-2 text-[12px] leading-relaxed ${isUser ? "bg-accent text-white" : "bg-surface-2 border border-line text-ink-2"}`}>
                                        <div className="whitespace-pre-wrap break-words">{textPart}</div>
                                        {codePart && <pre className="mt-2 bg-[#1e1e1e] text-[#d4d4d4] p-2.5 rounded-[10px] overflow-x-auto text-[10px] font-mono whitespace-pre"><code>{codePart}</code></pre>}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </details>
                          </>
                        )}
                      </>
                    )}
                  </div>
                )}

                {tab === "projects" && (
                  <div>
                    <SectionHead icon={ImageIcon} title="Мои проекты" right={
                      <button onClick={() => { setEditingProject(null); setIsProjectModalOpen(true); }} className="h-8 px-3 rounded-[10px] border border-line bg-surface text-[12px] font-semibold inline-flex items-center gap-1.5 hover:text-accent hover:border-accent/50 transition-colors">
                        <Plus size={12} /> Добавить
                      </button>
                    } />
                    {projects.length > 0 ? (
                      <div className="border-y border-line divide-y divide-line">
                        {projects.map((project: any) => (
                          <div key={project.id} className="group flex items-center gap-4 py-4 cursor-pointer" onClick={() => setViewingProject(project)}>
                            <div className="w-[92px] h-[56px] rounded-[10px] bg-surface-2 border border-line overflow-hidden shrink-0">
                              {project.cover || project.image ? <img src={project.cover || project.image} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-ink-4"><ImageIcon size={16} /></div>}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-[13.5px] group-hover:text-accent transition-colors">{project.title}</div>
                              <p className="text-[12px] text-ink-4 line-clamp-1">{project.description}</p>
                            </div>
                            <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                              <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditingProject(project); setIsProjectModalOpen(true); }} aria-label="Редактировать" className="w-7 h-7 rounded-[8px] border border-line bg-surface text-ink-3 hover:text-accent flex items-center justify-center"><Pencil size={11} /></button>
                              <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDeleteProject(project.id); }} aria-label="Удалить" className="w-7 h-7 rounded-[8px] border border-line bg-surface text-ink-3 hover:text-warn flex items-center justify-center"><Trash2 size={11} /></button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[13px] text-ink-3">Пока нет проектов. <button onClick={() => { setEditingProject(null); setIsProjectModalOpen(true); }} className="text-accent font-semibold hover:underline">Создать первый</button></p>
                    )}
                    <Divider />
                    <SectionHead icon={Github} title="GitHub" right={githubData ? <span className="text-[12px] text-ink-4">@{githubData.username}</span> : undefined} />
                    {githubData ? (
                      <>
                        <div className="grid grid-cols-3 divide-x divide-line border-y border-line mb-6">
                          {[{ v: githubData.public_repos, l: "репозиториев" }, { v: githubData.total_stars, l: "звёзд" }, { v: githubData.followers, l: "подписчиков" }].map((x) => (
                            <div key={x.l} className="py-4 px-4 text-center">
                              <div className="font-heading text-[20px] font-extrabold">{x.v}</div>
                              <div className="text-[10.5px] text-ink-4">{x.l}</div>
                            </div>
                          ))}
                        </div>
                        <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-2">Языки</div>
                        <div className="flex w-full h-2 rounded-full overflow-hidden mb-3 bg-surface-2">
                          {githubData.languages?.map((lang: any) => (
                            <div key={lang.name} className={getLangColor(lang.name)} style={{ flexGrow: lang.percent, flexBasis: 0 }} title={`${lang.name}: ${lang.percent}%`} />
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 mb-7">
                          {githubData.languages?.map((lang: any) => (
                            <span key={lang.name} className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-3">
                              <span className={`w-2 h-2 rounded-full ${getLangColor(lang.name)}`} />
                              <span className="font-semibold text-ink-2">{lang.name}</span>{lang.percent}%
                            </span>
                          ))}
                        </div>
                        <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-2">Репозитории</div>
                        <div className="border-y border-line divide-y divide-line">
                          {githubData.projects?.slice(0, showAllRepos ? undefined : 3).map((p: any) => (
                            <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-4 py-3 group">
                              <span className="min-w-0">
                                <span className="block text-[13px] font-semibold text-accent truncate group-hover:underline">{p.name}</span>
                                <span className="block text-[11.5px] text-ink-4 truncate">{p.description || "Без описания"}</span>
                              </span>
                              <span className="flex items-center gap-3 text-[11px] text-ink-4 shrink-0">
                                <span className="flex items-center gap-1"><Star size={11} />{p.stars}</span>
                                <span className="flex items-center gap-1"><GitFork size={11} />{p.forks}</span>
                                <span className="flex items-center gap-1"><GitCommit size={11} />{p.commits || 0}</span>
                              </span>
                            </a>
                          ))}
                        </div>
                        {githubData.projects?.length > 3 && (
                          <button onClick={() => setShowAllRepos(!showAllRepos)} className="mt-3 text-[12.5px] font-semibold text-ink-3 hover:text-accent transition-colors">
                            {showAllRepos ? "Скрыть" : `Показать все (${githubData.projects.length})`}
                          </button>
                        )}
                      </>
                    ) : (
                      <p className="text-[13px] text-ink-3">GitHub не подключён. <a href={`${import.meta.env.VITE_API_URL}/api/auth/github`} className="text-accent font-semibold hover:underline">Подключить</a></p>
                    )}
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
