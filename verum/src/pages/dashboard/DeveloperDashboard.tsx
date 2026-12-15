import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ScoreRow } from "@/components/ui/ScoreRow";
import {
  ShieldCheck, Github, Plus, Pencil, Trash2, Image as ImageIcon,
  Star, GitFork, GitCommit, AlertCircle, Banknote, Brain,
  CheckCircle2, RefreshCw, Layers, Code2, Monitor, Server,
  Smartphone, Cloud, Database, Atom, Hexagon, Braces, Palette,
  Terminal, Rabbit, Coffee, Hash, FileCode2, Briefcase,
  TrendingUp, Eye, Zap, Sparkles, Activity, Award, ExternalLink,
} from "lucide-react";
import { EditProfileModal } from "@/components/modals/EditProfileModal";
import { AddProjectModal } from "@/components/modals/AddProjectModal";
import { ViewProjectModal } from "@/components/modals/ViewProjectModal";
import { InterviewModal } from "@/components/modals/InterviewModal";
import { authApi } from "@/api";
import { toast } from "@/components/layout/ToastContainer";

const LANG_COLORS = [
  "bg-[#3178c6]", "bg-[#e34c26]", "bg-[#178600]",
  "bg-[#3572A5]", "bg-[#f1e05a]", "bg-[#89e051]",
];
const STACK_ICONS: Record<string, any> = {
  frontend: Monitor, backend: Server, fullstack: Layers,
  mobile: Smartphone, devops: Cloud, "data / ml": Database,
};
const LANG_ICONS: Record<string, any> = {
  html: FileCode2, css: Palette, js: Braces, ts: FileCode2,
  react: Atom, vue: Hexagon, python: Terminal, go: Rabbit,
  java: Coffee, csharp: Hash, kotlin: Code2, swift: Code2,
};

/* ── данные для паутины навыков ── */
const COMP_META = [
  { key: "architecture", label: "Архитектура", icon: Layers, pos: { x: 50, y: 8 },
    gap: "Слабое обоснование trade-offs и выбор паттернов",
    links: [
      { t: "System Design Primer", u: "https://github.com/donnemartin/system-design-primer" },
      { t: "Designing Data-Intensive Applications", u: "https://dataintensive.net/" },
    ] },
  { key: "code_understanding", label: "Ревью кода ИИ", icon: Code2, pos: { x: 90, y: 38 },
    gap: "Пропускаете гонки и скрытые дефекты в AI-коде",
    links: [
      { t: "Google: Code Review Practices", u: "https://google.github.io/eng-practices/review/" },
      { t: "Concurrency в JS", u: "https://javascript.info/worker" },
    ] },
  { key: "prompting", label: "Работа с ИИ", icon: Brain, pos: { x: 74, y: 84 },
    gap: "Промпты без ограничений и критериев приёмки",
    links: [
      { t: "OpenAI: Prompt Engineering", u: "https://platform.openai.com/docs/guides/prompt-engineering" },
      { t: "Anthropic: Prompt Library", u: "https://docs.anthropic.com/en/prompt-library" },
    ] },
  { key: "adaptability", label: "Адаптация", icon: Zap, pos: { x: 26, y: 84 },
    gap: "Медленная стабилизация при инцидентах",
    links: [
      { t: "Google SRE: Incident Response", u: "https://sre.google/workbook/incident-response/" },
      { t: "Postmortem-культура", u: "https://sre.google/sre-book/postmortem-culture/" },
    ] },
  { key: "soft_skills", label: "Soft Skills", icon: Activity, pos: { x: 10, y: 38 },
    gap: "Объяснения тонут в деталях, нет языка выгод",
    links: [
      { t: "Soft Skills (O'Reilly)", u: "https://www.oreilly.com/library/view/soft-skills/9781617294728/" },
      { t: "Как объяснять решения", u: "https://newsletter.pragmaticengineer.com/" },
    ] },
];

/* ── актуальность стека ── */
const STACK_DEMAND: Record<string, { pct: number; delta: number; weeks: number[] }> = {
  backend: { pct: 82, delta: 6, weeks: [64, 70, 75, 82] },
  frontend: { pct: 71, delta: -4, weeks: [78, 76, 74, 71] },
  fullstack: { pct: 88, delta: 9, weeks: [70, 76, 82, 88] },
  mobile: { pct: 64, delta: -2, weeks: [68, 66, 65, 64] },
  devops: { pct: 79, delta: 5, weeks: [70, 73, 76, 79] },
  "data / ml": { pct: 91, delta: 12, weeks: [74, 80, 86, 91] },
};

/* ── новости по стекам (обновление раз в 3 дня) ── */
const STACK_NEWS: Record<string, { title: string; source: string; url: string }[]> = {
  backend: [
    { title: "Postgres 17: логическое реплицирование стало заметно быстрее", source: "postgresql.org", url: "https://www.postgresql.org/about/news/" },
    { title: "Connection pooling: как срезать p99 на 40% под нагрузкой", source: "highscalability.com", url: "https://highscalability.com/" },
    { title: "Идемпотентные вебхуки: паттерны, которые спасают деньги", source: "martinfowler.com", url: "https://martinfowler.com/articles/patterns-of-distributed-systems/" },
  ],
  frontend: [
    { title: "React 19: компилятор и Server Actions в проде", source: "react.dev", url: "https://react.dev/blog" },
    { title: "View Transitions API — плавные переходы без библиотек", source: "web.dev", url: "https://web.dev/view-transitions/" },
    { title: "Vite 6: environment API и кэш сборки", source: "vitejs.dev", url: "https://vitejs.dev/blog/" },
  ],
  fullstack: [
    { title: "Next.js 15: async params и Partial Prerendering", source: "nextjs.org", url: "https://nextjs.org/blog" },
    { title: "Edge-рендеринг: когда это действительно оправдано", source: "vercel.com", url: "https://vercel.com/blog" },
    { title: "tRPC 11: типобезопасность без кодогенерации", source: "trpc.io", url: "https://trpc.io/blog" },
  ],
  mobile: [
    { title: "Swift 6: strict concurrency по умолчанию", source: "swift.org", url: "https://www.swift.org/blog/" },
    { title: "Compose Multiplatform: один код на iOS и Android", source: "developer.android.com", url: "https://developer.android.com/jetpack/compose/kotlin-multiplatform" },
    { title: "React Native 0.76: новая архитектура по умолчанию", source: "reactnative.dev", url: "https://reactnative.dev/blog" },
  ],
  devops: [
    { title: "Kubernetes 1.31: вложенные persistent volumes", source: "kubernetes.io", url: "https://kubernetes.io/blog/" },
    { title: "OpenTelemetry стал стандартом трейсинга", source: "opentelemetry.io", url: "https://opentelemetry.io/blog/" },
    { title: "GitOps на Flux v2: практический разбор", source: "fluxcd.io", url: "https://fluxcd.io/blog/" },
  ],
  "data / ml": [
    { title: "vLLM: 2x throughput для LLM-инференса", source: "github.com", url: "https://github.com/vllm-project/vllm" },
    { title: "ClickHouse для аналитики в реальном времени", source: "clickhouse.com", url: "https://clickhouse.com/blog" },
    { title: "LangGraph: stateful-агенты вместо цепочек", source: "langchain.dev", url: "https://langchain-ai.github.io/langgraph/" },
  ],
};

const NEWS_REFRESH_MS = 3 * 24 * 60 * 60 * 1000; // 3 дня

type TabId = "activity" | "assessment" | "projects";
const TABS: { id: TabId; label: string; icon: any }[] = [
  { id: "activity", label: "Активность", icon: Activity },
  { id: "assessment", label: "Оценка теста", icon: Award },
  { id: "projects", label: "Проекты", icon: Github },
];

export function DeveloperDashboard({
  backendUser, onRefresh,
}: { backendUser: any; onRefresh: () => void }) {
  const [tab, setTab] = useState<TabId>("activity");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isInterviewOpen, setIsInterviewOpen] = useState(false);
  const [pendingJobId, setPendingJobId] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<any>(null);
  const [viewingProject, setViewingProject] = useState<any>(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [showAllRepos, setShowAllRepos] = useState(false);
  const [showAllRecs, setShowAllRecs] = useState(false);
  const [recommendedJobs, setRecommendedJobs] = useState<any[]>([]);

  const initials = backendUser?.full_name?.substring(0, 2).toUpperCase() || "??";
  const skills = backendUser?.skills;
  const isPending = backendUser?.test_status === "pending";
  const isRejected = backendUser?.test_status === "rejected";
  const isTested = !!skills && skills.final_grade && skills.final_grade !== "Reject";
  const githubData = backendUser?.github_stats;
  const projects = backendUser?.projects || [];

  useEffect(() => {
    const handleOpen = (e: any) => {
      setPendingJobId(e.detail?.id || e.detail?.job_id || null);
      setIsInterviewOpen(true);
    };
    window.addEventListener("verum-open-interview", handleOpen);
    return () => window.removeEventListener("verum-open-interview", handleOpen);
  }, []);

  useEffect(() => {
    if (!backendUser?.id || !skills?.stack_id) return;
    const cacheKey = `verum_recs_${backendUser.id}`;
    const getToday = () => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const checkAndRefresh = (force = false) => {
      const today = getToday();
      let cached: { date: string; items: any[] } | null = null;
      try { const c = localStorage.getItem(cacheKey); if (c) cached = JSON.parse(c); } catch { /* noop */ }
      if (!force && cached && cached.date === today) { setRecommendedJobs(cached.items); return; }
      authApi.searchJobs({ stack: skills.stack_id, level: skills.final_grade })
        .then((res) => {
          const items = res.data || [];
          setRecommendedJobs(items);
          localStorage.setItem(cacheKey, JSON.stringify({ date: today, items }));
        })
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

  const attemptsUsed = backendUser?.attempts_used || 0;
  const attemptsLeft = Math.max(0, 3 - attemptsUsed);
  const lastTestDate = backendUser?.last_test_at ? new Date(backendUser.last_test_at) : null;
  let blockedUntilDate: Date | null = null;
  if (backendUser?.blocked_until) blockedUntilDate = new Date(backendUser.blocked_until);
  else if (isTested && lastTestDate) blockedUntilDate = new Date(lastTestDate.getTime() + 180 * 24 * 60 * 60 * 1000);
  const isBlocked = blockedUntilDate && blockedUntilDate.getTime() > Date.now();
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
    try {
      await authApi.updateProfile({ projects: projects.filter((p: any) => p.id !== projectId) });
      onRefresh();
    } catch (e) { console.error("Ошибка удаления", e); }
  };

  const calculateSalary = () => {
    if (!skills || skills.final_grade === "Reject") return 0;
    const score = skills.total_score_100 || 0;
    const base: Record<string, number> = { Junior: 60000, Middle: 150000, Senior: 250000 };
    const testSalary = (base[skills.final_grade] || 0) * (0.8 + (score / 100) * 0.5);
    return Math.round(testSalary + Math.min((githubData?.total_stars || 0) * 1000, 30000));
  };
  const estimatedSalary = calculateSalary();
  const caseRate = Math.round((skills?.total_score_100 || 50) * 500 + 10000);
  const StackIcon = STACK_ICONS[skills?.stack_id?.toLowerCase()] || Layers;

  return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="max-w-[1400px] mx-auto px-3 md:px-6 py-5 md:py-8">
        {/* шапка без бейджа */}
        <div className="mb-6">
          <h1 className="font-heading text-[24px] md:text-[30px] font-bold tracking-tight">Личный кабинет</h1>
          <p className="text-[13px] text-ink-3 mt-0.5">Добро пожаловать, <span className="text-ink font-semibold">{backendUser?.full_name || "Разработчик"}</span></p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5">
          {/* Контент */}
          <div className="min-w-0 order-2 lg:order-1">
            <AnimatePresence mode="wait">
              <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
                {tab === "activity" && <ActivityTab backendUser={backendUser} skills={skills} recommendedJobs={recommendedJobs} showAllRecs={showAllRecs} setShowAllRecs={setShowAllRecs} isTested={isTested} />}
                {tab === "assessment" && <AssessmentTab skills={skills} isTested={isTested} isPending={isPending} isRejected={isRejected} isBlocked={isBlocked} canRetake={canRetake} attemptsLeft={attemptsLeft} nextRetakeDate={nextRetakeDate} onRetake={handleRetakeClick} onInterview={() => setIsInterviewOpen(true)} />}
                {tab === "projects" && <ProjectsTab githubData={githubData} projects={projects} showAllRepos={showAllRepos} setShowAllRepos={setShowAllRepos} getLangColor={getLangColor}
                  onAdd={() => { setEditingProject(null); setIsProjectModalOpen(true); }}
                  onEdit={(pr: any) => { setEditingProject(pr); setIsProjectModalOpen(true); }}
                  onDelete={handleDeleteProject} onView={(pr: any) => setViewingProject(pr)} />}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Правое меню */}
          <aside className="order-1 lg:order-2 lg:sticky lg:top-6 self-start space-y-4">
            {/* профиль: вид слева, данные справа */}
            <div className="relative rounded-[12px] bg-surface border border-line p-4">
              <button onClick={() => setIsEditOpen(true)} aria-label="Редактировать"
                className="absolute top-3 right-3 w-7 h-7 rounded-full bg-surface-2 border border-line flex items-center justify-center text-white hover:border-accent/60 transition-colors">
                <Pencil size={12} />
              </button>
              <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-4">
                <div className="min-w-0">
                  <div className="w-14 h-14 rounded-full overflow-hidden bg-accent flex items-center justify-center font-bold text-white text-base mb-2">
                    {backendUser?.avatar_url ? <img src={backendUser.avatar_url} alt="" className="w-full h-full object-cover" /> : initials}
                  </div>
                  <div className="font-heading font-bold text-[14px] leading-tight break-words">{backendUser?.full_name || "Разработчик"}</div>
                  <div className="text-[11px] text-ink-3 truncate">{backendUser?.github_username ? `@${backendUser.github_username}` : "@username"}</div>
                  {backendUser?.bio && <p className="mt-2 text-[11px] leading-snug text-ink-3 line-clamp-4">{backendUser.bio}</p>}
                </div>
                <div className="min-w-0">
                  {isTested ? (
                    <div className="space-y-1.5 text-[12px]">
                      <div className="flex justify-between gap-2 py-1 border-b border-line">
                        <span className="text-ink-3 flex items-center gap-1.5"><ShieldCheck size={12} className="text-white" />Уровень</span>
                        <span className="font-bold text-accent">{skills.final_grade}</span>
                      </div>
                      <div className="flex justify-between gap-2 py-1 border-b border-line">
                        <span className="text-ink-3 flex items-center gap-1.5"><Briefcase size={12} className="text-white" />Опыт</span>
                        <span className="font-semibold">{backendUser?.experience_years || 0} лет</span>
                      </div>
                      <div className="flex justify-between gap-2 py-1 border-b border-line">
                        <span className="text-ink-3 flex items-center gap-1.5"><Banknote size={12} className="text-white" />Зарплата</span>
                        <span className="font-semibold whitespace-nowrap">~{(backendUser?.expected_salary || estimatedSalary).toLocaleString("ru-RU")} ₽</span>
                      </div>
                      <div className="flex justify-between gap-2 py-1 border-b border-line">
                        <span className="text-ink-3 flex items-center gap-1.5"><Zap size={12} className="text-white" />Кейс</span>
                        <span className="font-semibold whitespace-nowrap">~{(backendUser?.project_rate || caseRate).toLocaleString("ru-RU")} ₽</span>
                      </div>
                      {skills.stack_id && (
                        <div className="flex justify-between gap-2 py-1 border-b border-line">
                          <span className="text-ink-3 flex items-center gap-1.5"><StackIcon size={12} className="text-white" />Стек</span>
                          <span className="font-semibold capitalize">{skills.stack_id}</span>
                        </div>
                      )}
                      {skills.language_id && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {skills.language_id.split(",").map((l: string) => {
                            const LI = LANG_ICONS[l.trim().toLowerCase()] || Code2;
                            return <span key={l} className="inline-flex items-center gap-1 rounded-[8px] px-1.5 py-0.5 bg-surface-2 border border-line text-[10px] font-semibold uppercase text-ink-2"><LI size={9} className="text-white" />{l.trim()}</span>;
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="h-full flex flex-col justify-center text-center gap-2 py-2">
                      <ShieldCheck size={22} className="mx-auto text-white opacity-50" />
                      <p className="text-[11.5px] text-ink-3">Пройдите собеседование, чтобы открыть уровень и рекомендации</p>
                    </div>
                  )}
                  <div className="mt-3">
                    <div className="flex justify-between text-[10px] font-semibold mb-1">
                      <span className="text-ink-3">Заполненность</span>
                      <span className={profileScore === 100 ? "text-accent" : "text-warn"}>{profileScore}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-surface-2 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-1000 ${profileScore === 100 ? "bg-accent" : "bg-warn"}`} style={{ width: `${profileScore}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* вкладки */}
            <div className="rounded-[12px] bg-surface border border-line p-3">
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-4 px-1 mb-2">Разделы</div>
              <nav className="space-y-1.5">
                {TABS.map((t) => {
                  const on = tab === t.id;
                  return (
                    <button key={t.id} onClick={() => setTab(t.id)}
                      className={`w-full rounded-[10px] px-3.5 py-2.5 flex items-center gap-2.5 text-[13px] font-semibold transition-colors ${on ? "bg-accent text-white" : "bg-surface-2 text-ink-2 hover:text-ink"}`}>
                      <t.icon size={15} className={on ? "text-white" : "text-white"} />{t.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            {isTested && (
              <div className="rounded-[12px] bg-surface border border-line p-4">
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-4 mb-2.5">Статистика</div>
                <div className="space-y-2 text-[12.5px]">
                  <div className="flex justify-between"><span className="text-ink-3 flex items-center gap-1.5"><Eye size={12} className="text-white" />Просмотры</span><span className="font-bold">{backendUser?.profile_views || 0}</span></div>
                  <div className="flex justify-between"><span className="text-ink-3 flex items-center gap-1.5"><TrendingUp size={12} className="text-white" />Место в топе</span><span className="font-bold">#{backendUser?.top_rank || "—"}</span></div>
                  <div className="flex justify-between"><span className="text-ink-3 flex items-center gap-1.5"><Star size={12} className="text-white" />Балл</span><span className="font-bold">{skills.total_score_100 || 0}/100</span></div>
                </div>
              </div>
            )}
          </aside>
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

/* ═══ ВКЛАДКА: АКТИВНОСТЬ ═══ */
function ActivityTab({ backendUser, skills, recommendedJobs, showAllRecs, setShowAllRecs, isTested }: any) {
  const stackKey = (skills?.stack_id || "").toLowerCase();
  const demand = STACK_DEMAND[stackKey] || { pct: 65, delta: 0, weeks: [55, 60, 62, 65] };
  const newsKey = `verum_news_${stackKey || "default"}`;
  const [news, setNews] = useState<any[]>([]);
  const [newsStamp, setNewsStamp] = useState<number>(0);

  useEffect(() => {
    let ts = 0; let items: any[] | null = null;
    try {
      const raw = localStorage.getItem(newsKey);
      if (raw) { const c = JSON.parse(raw); ts = c.ts || 0; items = c.items; }
    } catch { /* noop */ }
    const fresh = items && Date.now() - ts < NEWS_REFRESH_MS;
    if (fresh && items) { setNews(items); setNewsStamp(ts); return; }
    const next = STACK_NEWS[stackKey] || STACK_NEWS.backend;
    const stamp = Date.now();
    setNews(next); setNewsStamp(stamp);
    try { localStorage.setItem(newsKey, JSON.stringify({ ts: stamp, items: next })); } catch { /* noop */ }
  }, [newsKey, stackKey]);

  const daysAgo = newsStamp ? Math.max(0, Math.floor((Date.now() - newsStamp) / 86400000)) : 0;
  const maxWeek = Math.max(...demand.weeks);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { icon: Eye, label: "Просмотры профиля", value: backendUser?.profile_views || 0, ic: TrendingUp },
          { icon: TrendingUp, label: "Место в топе", value: `#${backendUser?.top_rank || "—"}`, ic: Briefcase },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.05 }}
            className="rounded-[12px] bg-surface border border-line p-5 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-ink-3 mb-1"><s.icon size={13} className="text-white" /><span className="text-[11.5px] font-semibold uppercase tracking-wide">{s.label}</span></div>
              <div className="font-heading text-[28px] font-extrabold leading-none">{s.value}</div>
            </div>
            <s.ic size={26} className="text-white opacity-25" />
          </motion.div>
        ))}
      </div>

      {/* Актуальность стека */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.08 }}
        className="rounded-[12px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-heading text-[13px] font-bold uppercase tracking-[0.14em] text-ink-3 flex items-center gap-2"><FlameIcon /> Актуальность стека</h3>
          <span className={`text-[11px] font-bold ${demand.delta >= 0 ? "text-accent" : "text-warn"}`}>
            {demand.delta >= 0 ? "+" : ""}{demand.delta}% за месяц
          </span>
        </div>
        <div className="flex items-center gap-5">
          <div>
            <div className="font-heading text-[34px] font-extrabold leading-none">{demand.pct}<span className="text-accent">%</span></div>
            <div className="text-[11px] text-ink-3 mt-1">спрос на {skills?.stack_id || "ваш стек"}</div>
          </div>
          <div className="flex-1 flex items-end gap-1.5 h-16">
            {demand.weeks.map((w, i) => (
              <motion.div key={i} initial={{ height: 0 }} animate={{ height: `${(w / maxWeek) * 100}%` }} transition={{ duration: 0.5, delay: 0.2 + i * 0.08 }}
                className="flex-1 rounded-t-[6px]" style={{ background: i === 3 ? "var(--accent)" : "rgba(255,255,255,0.14)" }} />
            ))}
          </div>
        </div>
      </motion.div>

      {/* Новости по стеку */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.12 }}
        className="rounded-[12px] bg-surface border border-line p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4">
          <h3 className="font-heading text-[13px] font-bold uppercase tracking-[0.14em] text-ink-3 flex items-center gap-2"><Zap size={14} className="text-white" /> Новости по стеку</h3>
          <span className="text-[11px] text-ink-4">обновляется раз в 3 дня · обновлено {daysAgo === 0 ? "сегодня" : `${daysAgo} дн. назад`}</span>
        </div>
        <div className="space-y-2.5">
          {news.map((n: any, i: number) => (
            <motion.a key={n.title} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: i * 0.06 }}
              href={n.url} target="_blank" rel="noreferrer"
              className="group flex items-start gap-3 rounded-[10px] border border-line bg-surface-2 p-3.5 hover:border-accent/50 transition-colors">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-surface border border-line text-white">
                <FileCode2 size={13} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold leading-snug">{n.title}</span>
                <span className="block text-[11px] text-ink-4 mt-0.5">{n.source}</span>
              </span>
              <ExternalLink size={13} className="text-white opacity-40 shrink-0 mt-0.5 group-hover:opacity-100 transition-opacity" />
            </motion.a>
          ))}
        </div>
      </motion.div>

      {/* Рекомендации */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.16 }}
        className="rounded-[12px] bg-surface border border-line p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4">
          <h3 className="font-heading text-[13px] font-bold uppercase tracking-[0.14em] text-ink-3 flex items-center gap-2"><Briefcase size={14} className="text-white" /> Вакансии и кейсы под ваш стек</h3>
          <span className="text-[11px] text-ink-4">Только за последние 24 часа</span>
        </div>
        {recommendedJobs.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(showAllRecs ? recommendedJobs : recommendedJobs.slice(0, 4)).map((job: any, i: number) => (
                <motion.div key={job.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: i * 0.05 }}
                  className="rounded-[12px] bg-surface-2 border border-line p-4 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[10px] bg-surface border border-line overflow-hidden shrink-0 flex items-center justify-center">
                        {job.company_avatar ? <img src={job.company_avatar} alt="" className="w-full h-full object-cover" /> : <Briefcase size={14} className="text-white" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wide text-ink-3 truncate">{job.company_name}</div>
                        <div className="font-semibold text-[13.5px] truncate">{job.title}</div>
                      </div>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-[8px] font-bold shrink-0 ${job.type === "case" ? "bg-violet-soft text-violet" : "bg-accent-soft text-accent"}`}>
                      {job.type === "case" ? "Кейс" : "Вакансия"}
                    </span>
                  </div>
                  <div className="flex items-end justify-between pt-3 border-t border-line">
                    <div className="flex flex-wrap gap-1.5 text-[10.5px] text-ink-2">
                      <span className="px-1.5 py-0.5 bg-surface rounded-[6px] border border-line">{job.stack}</span>
                      {job.format && <span className="px-1.5 py-0.5 bg-surface rounded-[6px] border border-line">{job.format}</span>}
                    </div>
                    <div className="font-bold text-[12.5px] text-accent whitespace-nowrap">{job.salary}</div>
                  </div>
                </motion.div>
              ))}
            </div>
            {recommendedJobs.length > 4 && (
              <button onClick={() => setShowAllRecs(!showAllRecs)}
                className="mt-3 w-full py-2 bg-surface-2 border border-line rounded-[12px] text-[12.5px] font-semibold text-ink-2 hover:text-ink transition-colors">
                {showAllRecs ? "Скрыть" : `Показать все (${recommendedJobs.length})`}
              </button>
            )}
          </>
        ) : (
          <div className="text-[12.5px] text-ink-3 p-4 bg-surface-2 rounded-[12px] text-center border border-dashed border-line-2">
            {isTested ? "Пока нет новых задач под ваш стек" : "Пройдите тест, чтобы получать рекомендации"}
          </div>
        )}
      </motion.div>
    </div>
  );
}

function FlameIcon() {
  return <Zap size={14} className="text-white" />;
}

/* ═══ ВКЛАДКА: ОЦЕНКА ТЕСТА ═══ */
function AssessmentTab({ skills, isTested, isPending, isRejected, isBlocked, canRetake, attemptsLeft, nextRetakeDate, onRetake, onInterview }: any) {
  const [sel, setSel] = useState<number | null>(null);

  if (!isTested) {
    const state = isBlocked
      ? { icon: AlertCircle, tone: "text-warn", title: "Доступ заблокирован", sub: "Вы исчерпали все попытки или уже прошли собеседование.", extra: <p className="text-[12.5px] text-accent font-semibold mt-1">Следующая попытка: {nextRetakeDate}</p> }
      : isPending
        ? { icon: ShieldCheck, tone: "text-white", title: "Собеседование на проверке", sub: "Модератор проверяет ваше видео. Результаты появятся позже.", extra: null }
        : isRejected
          ? { icon: AlertCircle, tone: "text-warn", title: "Собеседование отклонено", sub: `Осталось попыток: ${attemptsLeft} / 3`, extra: <button onClick={onInterview} className="mt-4 px-5 py-2 bg-accent text-white rounded-[12px] text-[13px] font-semibold hover:bg-accent-2 transition-colors">Пройти заново</button> }
          : { icon: ShieldCheck, tone: "text-white", title: "Навыки не проверены", sub: `Пройдите собеседование, чтобы подтвердить уровень. Осталось попыток: ${attemptsLeft} / 3`, extra: <button onClick={onInterview} className="mt-4 px-5 py-2 bg-accent text-white rounded-[12px] text-[13px] font-semibold hover:bg-accent-2 transition-colors">Начать собеседование</button> };
    const Icon = state.icon;
    return (
      <div className="rounded-[12px] bg-surface border border-line p-10 text-center">
        <Icon size={36} className={`mx-auto mb-3 ${state.tone} opacity-80`} />
        <div className="font-heading text-[17px] font-bold">{state.title}</div>
        <p className="text-[13px] text-ink-3 mt-1">{state.sub}</p>
        {state.extra}
      </div>
    );
  }

  const total = skills.total_score_100 || 0;
  const scores: Record<string, number> = {
    architecture: skills.competency_architecture || 0,
    code_understanding: skills.competency_code_understanding || 0,
    prompting: skills.competency_prompting || 0,
    adaptability: skills.competency_adaptability || 0,
    soft_skills: skills.competency_soft_skills || 0,
  };
  const weak = COMP_META.filter((c) => scores[c.key] < 75);
  const cur = sel === null ? null : COMP_META[sel];
  const n = COMP_META.length;

  return (
    <div className="space-y-4">
      {/* суммарный балл */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[12px] bg-surface border border-line p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3 mb-1">Суммарный балл</div>
            <div className="font-heading text-[40px] font-extrabold leading-none">{total}<span className="text-ink-3 text-[20px]">/100</span></div>
          </div>
          <div className="h-12 w-px bg-line" />
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3 mb-1">Грейд</div>
            <div className="font-heading text-[24px] font-extrabold leading-none text-accent">{skills.final_grade}</div>
          </div>
        </div>
        <button onClick={onInterview} className="shrink-0 h-9 px-4 rounded-[10px] bg-surface-2 border border-line text-[12.5px] font-semibold text-ink-2 hover:text-ink hover:border-accent/50 transition-colors inline-flex items-center gap-2">
          <RefreshCw size={13} className="text-white" /> Пересдать
        </button>
      </motion.div>

      {/* паутина навыков */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="rounded-[12px] bg-surface border border-line p-5 grid grid-cols-1 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] gap-6 items-center">
        <div className="relative mx-auto aspect-square w-full max-w-[320px]">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
            {COMP_META.map((c, i) => {
              const q = COMP_META[(i + 1) % n];
              return (
                <line key={i} x1={c.pos.x} y1={c.pos.y} x2={q.pos.x} y2={q.pos.y} stroke="currentColor" className="text-white" strokeWidth={0.5}
                  opacity={sel === i || sel === (i + 1) % n ? 0.8 : 0.25} vectorEffect="non-scaling-stroke" />
              );
            })}
            <circle cx="50" cy="50" r="32" fill="none" stroke="currentColor" className="text-white" strokeWidth="0.3" strokeDasharray="2 3" opacity="0.3" />
          </svg>
          <div className="absolute left-1/2 top-1/2 flex h-[84px] w-[84px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-line bg-surface-2">
            <span className="font-heading text-[22px] font-extrabold leading-none">{total}</span>
            <span className="text-[8.5px] uppercase tracking-[0.18em] text-ink-4">баллов</span>
          </div>
          {COMP_META.map((c, i) => {
            const v = scores[c.key];
            const isWeak = v < 75;
            return (
              <button key={c.key} type="button" aria-label={c.label}
                onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => setSel(sel === i ? null : i)}
                className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5"
                style={{ left: `${c.pos.x}%`, top: `${c.pos.y}%` }}>
                <span className={`flex h-[44px] w-[44px] items-center justify-center rounded-full border transition-all duration-300 group-hover:scale-110 ${isWeak ? "border-red-500/70 bg-red-500/10" : "border-white/50 bg-surface"}`}>
                  <c.icon size={17} className="text-white" />
                </span>
                <span className="text-[10px] font-semibold text-ink-3 whitespace-nowrap">{c.label}</span>
                <span className={`text-[10px] font-bold tabular-nums ${isWeak ? "text-red-400" : "text-accent"}`}>{v}</span>
              </button>
            );
          })}
        </div>

        <div className="min-h-[180px]">
          <AnimatePresence mode="wait" initial={false}>
            {cur ? (
              <motion.div key={cur.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
                <div className="flex items-center gap-2.5 mb-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-surface-2 border border-line"><cur.icon size={16} className="text-white" /></span>
                  <div>
                    <h4 className="font-heading text-[15px] font-bold">{cur.label}</h4>
                    <div className={`text-[11px] font-bold ${scores[cur.key] < 75 ? "text-red-400" : "text-accent"}`}>{scores[cur.key]}/100</div>
                  </div>
                </div>
                {scores[cur.key] < 75 ? (
                  <p className="text-[13px] leading-relaxed text-ink-2 mb-3"><span className="text-red-400 font-semibold">Что не так: </span>{cur.gap}</p>
                ) : (
                  <p className="text-[13px] leading-relaxed text-ink-2 mb-3"><span className="text-accent font-semibold">Сильная сторона: </span>результат выше порога 75 — поддерживайте практику на реальных задачах.</p>
                )}
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-1.5">Материалы</div>
                <ul className="space-y-1.5">
                  {cur.links.map((l) => (
                    <li key={l.u}>
                      <a href={l.u} target="_blank" rel="noreferrer" className="group flex items-center gap-2 text-[12.5px] text-ink-2 hover:text-accent transition-colors">
                        <ExternalLink size={12} className="text-white shrink-0" />
                        <span className="underline decoration-line underline-offset-4 group-hover:decoration-accent">{l.t}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ) : (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-full flex-col justify-center">
                <p className="text-[13px] text-ink-3 mb-3">Наведите на узел — покажем, что не так, и подберём материалы.</p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-red-500/50 bg-red-500/10 px-2 py-1 text-[10.5px] font-semibold text-red-400"><span className="h-2 w-2 rounded-full bg-red-500/60" /> ниже 75 — зона роста</span>
                  <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/40 bg-surface px-2 py-1 text-[10.5px] font-semibold text-ink-2"><span className="h-2 w-2 rounded-full bg-white/60" /> 75+ — норма</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* детальные строки */}
      <div className="rounded-[12px] bg-surface border border-line p-5">
        <h3 className="font-heading text-[15px] font-bold flex items-center gap-2 mb-4"><ShieldCheck size={15} className="text-white" /> Навыки и ИИ-анализ</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2">
          <ScoreRow label="Архитектурное мышление" value={scores.architecture} delay={0} />
          <ScoreRow label="Ревью кода ИИ" value={scores.code_understanding} delay={1} />
          <ScoreRow label="Работа с ИИ" value={scores.prompting} delay={2} />
          <ScoreRow label="Адаптация" value={scores.adaptability} warn={scores.adaptability < 80} delay={3} />
          <ScoreRow label="Soft Skills" value={scores.soft_skills} delay={4} />
        </div>
      </div>

      {/* вердикт ИИ */}
      {skills.summary && (
        <div className="rounded-[12px] bg-surface border border-line p-5 space-y-4">
          {skills.ai_resume && (
            <div className="rounded-[12px] bg-accent-soft border border-line p-4">
              <h4 className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-accent mb-1.5 flex items-center gap-2"><Sparkles size={13} /> ИИ-резюме для профиля</h4>
              <p className="text-[13px] leading-relaxed text-ink-2">{skills.ai_resume}</p>
            </div>
          )}
          <div>
            <h4 className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-ink-3 mb-1.5 flex items-center gap-2"><Brain size={13} className="text-white" /> Вердикт ИИ</h4>
            <p className="text-[13.5px] leading-relaxed text-ink-2">{skills.summary}</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-line">
            <div>
              <h4 className="text-[11.5px] font-bold text-accent mb-1.5 flex items-center gap-1"><CheckCircle2 size={13} /> Сильные стороны</h4>
              <ul className="list-disc pl-4 text-[12.5px] text-ink-2 space-y-1">{skills.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
            </div>
            <div>
              <h4 className="text-[11.5px] font-bold text-warn mb-1.5 flex items-center gap-1"><AlertCircle size={13} /> Зоны роста</h4>
              <ul className="list-disc pl-4 text-[12.5px] text-ink-2 space-y-1">{skills.gaps?.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
            </div>
          </div>
        </div>
      )}

      {/* план прокачки */}
      {weak.length > 0 && (
        <div className="rounded-[12px] bg-surface border border-line p-5">
          <h3 className="font-heading text-[13px] font-bold uppercase tracking-[0.14em] text-ink-3 flex items-center gap-2 mb-3"><Zap size={14} className="text-white" /> План прокачки</h3>
          <div className="space-y-2">
            {weak.map((c) => (
              <div key={c.key} className="flex items-start gap-3 rounded-[10px] border border-line bg-surface-2 p-3.5">
                <c.icon size={14} className="text-white mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold">{c.label}</span>
                    <span className="text-[11px] font-bold text-red-400 tabular-nums">{scores[c.key]}/100</span>
                  </div>
                  <p className="text-[12px] text-ink-3 mt-0.5">{c.gap}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {c.links.map((l) => (
                      <a key={l.u} href={l.u} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-[8px] border border-line bg-surface px-2.5 py-1 text-[11.5px] font-semibold text-ink-2 hover:text-accent hover:border-accent/50 transition-colors">
                        <ExternalLink size={11} className="text-white" /> {l.t}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* история */}
      {skills.chat_history?.length > 0 && (
        <details className="rounded-[12px] bg-surface border border-line p-4">
          <summary className="cursor-pointer text-[13px] font-semibold flex items-center justify-between">
            <span className="flex items-center gap-2"><Brain size={13} className="text-white" /> История собеседования <span className="text-[11px] font-normal text-ink-3">({skills.chat_history.length} сообщ.)</span></span>
            <span className="text-[12px] text-accent">Развернуть ▼</span>
          </summary>
          <div className="mt-3 space-y-2 max-h-[400px] overflow-y-auto pr-2">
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
      )}

      {!canRetake ? (
        <div className="text-center bg-surface border border-line rounded-[12px] p-4">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-1">Грейд подтверждён</div>
          <div className="text-[12.5px] text-ink-2">Пересдача доступна с <span className="font-bold text-accent">{nextRetakeDate}</span></div>
        </div>
      ) : (
        <button onClick={onRetake} className="w-full py-2.5 bg-surface border border-line hover:border-accent hover:text-accent rounded-[12px] text-[13px] font-semibold transition-colors flex items-center justify-center gap-2">
          <RefreshCw size={14} className="text-white" /> Перепройти собеседование
        </button>
      )}
    </div>
  );
}

/* ═══ ВКЛАДКА: ПРОЕКТЫ ═══ */
function ProjectsTab({ githubData, projects, showAllRepos, setShowAllRepos, getLangColor, onAdd, onEdit, onDelete, onView }: any) {
  return (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[12px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading text-[15px] font-bold flex items-center gap-2"><ImageIcon size={15} className="text-white" /> Мои проекты</h3>
          <button onClick={onAdd} className="h-8 px-3 rounded-[12px] bg-surface-2 border border-line text-[12px] font-semibold flex items-center gap-1.5 hover:text-accent hover:border-accent/50 transition-colors">
            <Plus size={12} className="text-white" /> Добавить
          </button>
        </div>
        {projects.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {projects.map((project: any, i: number) => (
              <motion.div key={project.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: i * 0.05 }} onClick={() => onView(project)}
                className="group border border-line rounded-[12px] overflow-hidden bg-surface flex flex-col cursor-pointer hover:border-accent/40 transition-colors">
                <div className="aspect-video bg-surface-2 relative overflow-hidden">
                  {project.cover || project.image
                    ? <img src={project.cover || project.image} alt={project.title} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-ink-4"><ImageIcon size={22} className="text-white opacity-40" /></div>}
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onEdit(project); }} className="w-7 h-7 rounded-full bg-white/90 text-ink-2 hover:text-accent flex items-center justify-center"><Pencil size={11} /></button>
                    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(project.id); }} className="w-7 h-7 rounded-full bg-white/90 text-red-600 hover:text-red-700 flex items-center justify-center"><Trash2 size={11} /></button>
                  </div>
                </div>
                <div className="p-3 flex-1 flex flex-col">
                  <h4 className="font-semibold text-[13px] mb-0.5">{project.title}</h4>
                  <p className="text-[11px] text-ink-3 line-clamp-2">{project.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-7 border border-dashed border-line-2 rounded-[12px] bg-surface-2">
            <div className="text-[13px] font-semibold mb-1">Пока нет проектов</div>
            <button onClick={onAdd} className="text-[12px] text-accent font-semibold hover:underline">Создать первый проект</button>
          </div>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="rounded-[12px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading text-[15px] font-bold flex items-center gap-2"><Github size={15} className="text-white" /> GitHub</h3>
          {githubData && <span className="text-[12px] text-ink-3">@{githubData.username}</span>}
        </div>
        {githubData ? (
          <>
            <div className="grid grid-cols-3 gap-3 mb-5">
              {[{ v: githubData.public_repos, l: "репозиториев" }, { v: githubData.total_stars, l: "звёзд" }, { v: githubData.followers, l: "подписчиков" }].map((x, i) => (
                <motion.div key={x.l} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-[12px] bg-surface-2 border border-line p-3 text-center">
                  <div className="font-heading text-[20px] font-extrabold">{x.v}</div>
                  <div className="text-[10.5px] text-ink-3">{x.l}</div>
                </motion.div>
              ))}
            </div>
            <div className="mb-5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink-3 mb-2">Языки</div>
              <div className="flex w-full h-2.5 rounded-full overflow-hidden mb-3 bg-surface-2">
                {githubData.languages?.map((lang: any) => (
                  <div key={lang.name} className={getLangColor(lang.name)} style={{ flexGrow: lang.percent, flexBasis: 0 }} title={`${lang.name}: ${lang.percent}%`} />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                {githubData.languages?.map((lang: any) => (
                  <span key={lang.name} className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-2">
                    <span className={`w-2 h-2 rounded-full ${getLangColor(lang.name)}`} />
                    <span className="font-semibold">{lang.name}</span><span className="text-ink-4">{lang.percent}%</span>
                  </span>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink-3 mb-2">Репозитории</div>
              <div className="space-y-2">
                {githubData.projects?.slice(0, showAllRepos ? undefined : 3).map((p: any, i: number) => (
                  <motion.a key={p.name} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} href={p.url} target="_blank" rel="noreferrer" className="block p-3 border border-line rounded-[12px] hover:bg-surface-2 transition-colors">
                    <div className="flex items-center justify-between mb-1 gap-2">
                      <div className="font-semibold text-[13px] text-accent truncate">{p.name}</div>
                      <div className="flex items-center gap-3 text-[11px] text-ink-3 shrink-0">
                        <span className="flex items-center gap-1"><Star size={11} className="text-white" /> {p.stars}</span>
                        <span className="flex items-center gap-1"><GitFork size={11} className="text-white" /> {p.forks}</span>
                        <span className="flex items-center gap-1"><GitCommit size={11} className="text-white" /> {p.commits || 0}</span>
                      </div>
                    </div>
                    <div className="text-[11px] text-ink-3 truncate">{p.description || "Без описания"}</div>
                  </motion.a>
                ))}
                {githubData.projects?.length > 3 && (
                  <button onClick={() => setShowAllRepos(!showAllRepos)} className="mt-3 w-full py-2 bg-surface-2 border border-line rounded-[12px] text-[12.5px] font-semibold text-ink-2 hover:text-ink transition-colors">
                    {showAllRepos ? "Скрыть" : `Показать все (${githubData.projects.length})`}
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-6">
            <div className="text-[13.5px] font-semibold mb-1">GitHub не подключён</div>
            <a href={`${import.meta.env.VITE_API_URL}/api/auth/github`} className="mt-3 inline-block px-5 py-2 bg-surface-2 border border-line rounded-[12px] text-[13px] font-semibold hover:text-accent hover:border-accent/50 transition-colors">Подключить</a>
          </div>
        )}
      </motion.div>
    </div>
  );
}
