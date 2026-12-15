import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ScoreRow } from "@/components/ui/ScoreRow";
import {
  ShieldCheck, Github, Plus, Pencil, Trash2, Image as ImageIcon,
  Star, GitFork, GitCommit, AlertCircle, Banknote, Brain,
  CheckCircle2, RefreshCw, Layers, Code2, Monitor, Server,
  Smartphone, Cloud, Database, Atom, Hexagon, Braces, Palette,
  Terminal, Rabbit, Coffee, Hash, FileCode2, Briefcase,
  TrendingUp, Eye, Zap, Sparkles, Activity, Award,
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

type TabId = "activity" | "assessment" | "github";
const TABS: { id: TabId; label: string; icon: any }[] = [
  { id: "activity", label: "Активность", icon: Activity },
  { id: "assessment", label: "Оценка теста", icon: Award },
  { id: "github", label: "GitHub", icon: Github },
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
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="font-heading text-[24px] md:text-[30px] font-bold tracking-tight">Личный кабинет</h1>
            <p className="text-[13px] text-ink-3 mt-0.5">Добро пожаловать, <span className="text-ink font-semibold">{backendUser?.full_name || "Разработчик"}</span></p>
          </div>
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, delay: 0.1 }} className={`inline-flex items-center gap-2.5 rounded-[12px] px-3.5 py-2 border ${isTested ? "border-accent/40 bg-accent/5" : "border-line"}`}>
            {isTested ? <ShieldCheck size={16} className="text-accent" /> : <AlertCircle size={16} className="text-warn" />}
            <div className="leading-tight">
              <div className="text-[12px] font-bold">{isTested ? "Профиль проверен" : "Профиль не проверен"}</div>
              <div className="text-[10.5px] text-ink-3">{isTested ? `Уровень ${skills.final_grade} подтверждён` : "Пройдите собеседование"}</div>
            </div>
          </motion.div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-5">
          <div className="min-w-0 order-2 lg:order-1">
            <AnimatePresence mode="wait">
              <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
                {tab === "activity" && <ActivityTab backendUser={backendUser} profileScore={profileScore} recommendedJobs={recommendedJobs} showAllRecs={showAllRecs} setShowAllRecs={setShowAllRecs} isTested={isTested} />}
                {tab === "assessment" && <AssessmentTab skills={skills} isTested={isTested} isPending={isPending} isRejected={isRejected} isBlocked={isBlocked} canRetake={canRetake} attemptsLeft={attemptsLeft} nextRetakeDate={nextRetakeDate} onRetake={handleRetakeClick} onInterview={() => setIsInterviewOpen(true)} />}
                {tab === "github" && <GithubTab githubData={githubData} projects={projects} showAllRepos={showAllRepos} setShowAllRepos={setShowAllRepos} getLangColor={getLangColor} onAdd={() => { setEditingProject(null); setIsProjectModalOpen(true); }} onEdit={(pr: any) => { setEditingProject(pr); setIsProjectModalOpen(true); }} onDelete={handleDeleteProject} onView={(pr: any) => setViewingProject(pr)} />}
              </motion.div>
            </AnimatePresence>
          </div>

          <aside className="order-1 lg:order-2 lg:sticky lg:top-6 self-start space-y-4">
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 0.1 }} className="rounded-[12px] bg-surface border border-line p-5">
              <div className="flex items-center gap-3.5 mb-4">
                <div className="w-14 h-14 rounded-full overflow-hidden bg-accent flex items-center justify-center font-bold text-white text-lg shrink-0">
                  {backendUser?.avatar_url ? <img src={backendUser.avatar_url} alt="" className="w-full h-full object-cover" /> : initials}
                </div>
                <div className="min-w-0">
                  <div className="font-heading font-bold text-[16px] truncate">{backendUser?.full_name || "Разработчик"}</div>
                  <div className="text-[12px] text-ink-3 truncate">{backendUser?.github_username ? `@${backendUser.github_username}` : "@username"}</div>
                </div>
                <button onClick={() => setIsEditOpen(true)} aria-label="Редактировать" className="ml-auto w-8 h-8 shrink-0 rounded-full bg-surface-2 border border-line flex items-center justify-center text-ink-3 hover:text-accent hover:border-accent/50 transition-colors">
                  <Pencil size={13} />
                </button>
              </div>
              {backendUser?.bio && <p className="text-[12.5px] leading-relaxed text-ink-2 line-clamp-4 mb-4">{backendUser.bio}</p>}
              {isTested && (
                <div className="space-y-2 text-[12.5px]">
                  <div className="flex justify-between py-1.5 border-b border-line">
                    <span className="text-ink-3 flex items-center gap-1.5"><ShieldCheck size={13} className="text-accent" />Уровень</span>
                    <span className="font-bold text-accent">{skills.final_grade}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-line">
                    <span className="text-ink-3 flex items-center gap-1.5"><Briefcase size={13} />Опыт</span>
                    <span className="font-semibold">{backendUser?.experience_years || 0} лет</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-line">
                    <span className="text-ink-3 flex items-center gap-1.5"><Banknote size={13} className="text-accent" />Зарплата</span>
                    <span className="font-semibold">~{((backendUser?.expected_salary || estimatedSalary)).toLocaleString("ru-RU")} ₽</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-line">
                    <span className="text-ink-3 flex items-center gap-1.5"><Zap size={13} />Кейс</span>
                    <span className="font-semibold">~{((backendUser?.project_rate || caseRate)).toLocaleString("ru-RU")} ₽</span>
                  </div>
                  {skills.stack_id && (
                    <div className="flex justify-between py-1.5 border-b border-line">
                      <span className="text-ink-3 flex items-center gap-1.5"><StackIcon size={13} className="text-accent" />Стек</span>
                      <span className="font-semibold capitalize">{skills.stack_id}</span>
                    </div>
                  )}
                  {skills.language_id && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {skills.language_id.split(",").map((l: string) => {
                        const LI = LANG_ICONS[l.trim().toLowerCase()] || Code2;
                        return <span key={l} className="inline-flex items-center gap-1 rounded-[8px] px-2 py-0.5 bg-surface-2 border border-line text-[10.5px] font-semibold uppercase text-ink-2"><LI size={10} />{l.trim()}</span>;
                      })}
                    </div>
                  )}
                </div>
              )}
              <div className="mt-4">
                <div className="flex justify-between text-[11px] font-semibold mb-1.5">
                  <span className="text-ink-3">Заполненность</span>
                  <span className={profileScore === 100 ? "text-accent" : "text-warn"}>{profileScore}%</span>
                </div>
                <div className="h-1.5 w-full bg-surface-2 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-1000 ${profileScore === 100 ? "bg-accent" : "bg-warn"}`} style={{ width: `${profileScore}%` }} />
                </div>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 0.15 }} className="rounded-[12px] bg-surface border border-line p-3">
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-4 px-1 mb-2">Разделы</div>
              <nav className="space-y-1.5">
                {TABS.map((t) => {
                  const on = tab === t.id;
                  return (
                    <button key={t.id} onClick={() => setTab(t.id)} className={`w-full rounded-[10px] px-3.5 py-2.5 flex items-center gap-2.5 text-[13px] font-semibold transition-colors ${on ? "bg-accent text-white" : "bg-surface-2 text-ink-2 hover:text-ink"}`}>
                      <t.icon size={15} />{t.label}
                    </button>
                  );
                })}
              </nav>
            </motion.div>

            {isTested && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 0.2 }} className="rounded-[12px] bg-surface border border-line p-4">
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-4 mb-2.5">Статистика</div>
                <div className="space-y-2 text-[12.5px]">
                  <div className="flex justify-between"><span className="text-ink-3 flex items-center gap-1.5"><Eye size={12} />Просмотры</span><span className="font-bold">{backendUser?.profile_views || 0}</span></div>
                  <div className="flex justify-between"><span className="text-ink-3 flex items-center gap-1.5"><TrendingUp size={12} />Место в топе</span><span className="font-bold">#{backendUser?.top_rank || "—"}</span></div>
                  <div className="flex justify-between"><span className="text-ink-3 flex items-center gap-1.5"><Star size={12} />Балл</span><span className="font-bold">{skills.total_score_100 || 0}/100</span></div>
                </div>
              </motion.div>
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

function ActivityTab({ backendUser, profileScore, recommendedJobs, showAllRecs, setShowAllRecs, isTested }: any) {
  return (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { icon: Eye, label: "Просмотры профиля", value: backendUser?.profile_views || 0, ic: TrendingUp },
          { icon: TrendingUp, label: "Место в топе", value: `#${backendUser?.top_rank || "—"}`, ic: Briefcase },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.05 }} className="rounded-[12px] bg-surface border border-line p-5 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-ink-3 mb-1"><s.icon size={13} /><span className="text-[11.5px] font-semibold uppercase tracking-wide">{s.label}</span></div>
              <div className="font-heading text-[28px] font-extrabold leading-none">{s.value}</div>
            </div>
            <s.ic size={26} className="text-accent opacity-30" />
          </motion.div>
        ))}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.1 }} className="rounded-[12px] bg-surface border border-line p-5">
        <div className="flex justify-between text-[13px] font-medium mb-2">
          <span className="text-ink-2">Заполненность профиля</span>
          <span className={profileScore === 100 ? "text-accent" : "text-warn"}>{profileScore}%</span>
        </div>
        <div className="h-2 w-full bg-surface-2 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-1000 ${profileScore === 100 ? "bg-accent" : "bg-warn"}`} style={{ width: `${profileScore}%` }} />
        </div>
        {profileScore < 100 && <p className="text-[12px] text-ink-3 mt-2.5">Заполните профиль на 100%, чтобы получать в 2 раза больше приглашений от компаний.</p>}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.15 }} className="rounded-[12px] bg-surface border border-line p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4">
          <h3 className="font-heading text-[13px] font-bold uppercase tracking-[0.14em] text-ink-3 flex items-center gap-2"><Briefcase size={14} />Вакансии и кейсы под ваш стек</h3>
          <span className="text-[11px] text-ink-4">Только за последние 24 часа</span>
        </div>
        {recommendedJobs.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(showAllRecs ? recommendedJobs : recommendedJobs.slice(0, 4)).map((job: any, i: number) => (
                <motion.div key={job.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: i * 0.05 }} className="rounded-[12px] bg-surface-2 border border-line p-4 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[10px] bg-surface border border-line overflow-hidden shrink-0 flex items-center justify-center">
                        {job.company_avatar ? <img src={job.company_avatar} alt="" className="w-full h-full object-cover" /> : <Briefcase size={14} className="text-ink-3" />}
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
              <button onClick={() => setShowAllRecs(!showAllRecs)} className="mt-3 w-full py-2 bg-surface-2 border border-line rounded-[12px] text-[12.5px] font-semibold text-ink-2 hover:text-ink transition-colors">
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

function AssessmentTab({ skills, isTested, isPending, isRejected, isBlocked, canRetake, attemptsLeft, nextRetakeDate, onRetake, onInterview }: any) {
  if (!isTested) {
    const state = isBlocked
      ? { icon: AlertCircle, tone: "text-warn", title: "Доступ заблокирован", sub: "Вы исчерпали все попытки или уже прошли собеседование.", extra: <p className="text-[12.5px] text-accent font-semibold mt-1">Следующая попытка: {nextRetakeDate}</p> }
      : isPending
        ? { icon: ShieldCheck, tone: "text-accent", title: "Собеседование на проверке", sub: "Модератор проверяет ваше видео. Результаты появятся позже.", extra: null }
        : isRejected
          ? { icon: AlertCircle, tone: "text-warn", title: "Собеседование отклонено", sub: `Осталось попыток: ${attemptsLeft} / 3`, extra: <button onClick={onInterview} className="mt-4 px-5 py-2 bg-accent text-white rounded-[12px] text-[13px] font-semibold hover:bg-accent-2 transition-colors">Пройти заново</button> }
          : { icon: ShieldCheck, tone: "text-ink-4", title: "Навыки не проверены", sub: `Пройдите собеседование, чтобы подтвердить уровень. Осталось попыток: ${attemptsLeft} / 3`, extra: <button onClick={onInterview} className="mt-4 px-5 py-2 bg-accent text-white rounded-[12px] text-[13px] font-semibold hover:bg-accent-2 transition-colors">Начать собеседование</button> };
    const Icon = state.icon;
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[12px] bg-surface border border-line p-10 text-center">
        <Icon size={36} className={`mx-auto mb-3 ${state.tone} opacity-80`} />
        <div className="font-heading text-[17px] font-bold">{state.title}</div>
        <p className="text-[13px] text-ink-3 mt-1">{state.sub}</p>
        {state.extra}
      </motion.div>
    );
  }

  return (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[12px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading text-[15px] font-bold flex items-center gap-2"><ShieldCheck size={15} className="text-accent" />Навыки и ИИ-анализ</h3>
          <span className="px-2.5 py-1 rounded-[10px] bg-accent/15 text-accent text-[12px] font-bold">{skills.final_grade}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2">
          <ScoreRow label="Архитектурное мышление" value={skills.competency_architecture || 0} delay={0} />
          <ScoreRow label="Ревью кода ИИ" value={skills.competency_code_understanding || 0} delay={1} />
          <ScoreRow label="Работа с ИИ" value={skills.competency_prompting || 0} delay={2} />
          <ScoreRow label="Адаптация" value={skills.competency_adaptability || 0} warn={(skills.competency_adaptability || 0) < 80} delay={3} />
          <ScoreRow label="Soft Skills" value={skills.competency_soft_skills || 0} delay={4} />
        </div>
      </motion.div>

      {skills.summary && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-[12px] bg-surface border border-line p-5 space-y-4">
          {skills.ai_resume && (
            <div className="rounded-[12px] bg-accent-soft border border-line p-4">
              <h4 className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-accent mb-1.5 flex items-center gap-2"><Sparkles size={13} />ИИ-резюме для профиля</h4>
              <p className="text-[13px] leading-relaxed text-ink-2">{skills.ai_resume}</p>
            </div>
          )}
          <div>
            <h4 className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-ink-3 mb-1.5 flex items-center gap-2"><Brain size={13} />Вердикт ИИ</h4>
            <p className="text-[13.5px] leading-relaxed text-ink-2">{skills.summary}</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-line">
            <div>
              <h4 className="text-[11.5px] font-bold text-accent mb-1.5 flex items-center gap-1"><CheckCircle2 size={13} />Сильные стороны</h4>
              <ul className="list-disc pl-4 text-[12.5px] text-ink-2 space-y-1">{skills.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
            </div>
            <div>
              <h4 className="text-[11.5px] font-bold text-warn mb-1.5 flex items-center gap-1"><AlertCircle size={13} />Зоны роста</h4>
              <ul className="list-disc pl-4 text-[12.5px] text-ink-2 space-y-1">{skills.gaps?.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
            </div>
          </div>
        </motion.div>
      )}

      {skills.chat_history?.length > 0 && (
        <motion.details initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="rounded-[12px] bg-surface border border-line p-4">
          <summary className="cursor-pointer text-[13px] font-semibold flex items-center justify-between">
            <span className="flex items-center gap-2"><Brain size={13} className="text-accent" />История собеседования<span className="text-[11px] font-normal text-ink-3">({skills.chat_history.length} сообщ.)</span></span>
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
        </motion.details>
      )}

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        {!canRetake ? (
          <div className="text-center bg-surface border border-line rounded-[12px] p-4">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-1">Грейд подтверждён</div>
            <div className="text-[12.5px] text-ink-2">Пересдача доступна с <span className="font-bold text-accent">{nextRetakeDate}</span></div>
          </div>
        ) : (
          <button onClick={onRetake} className="w-full py-2.5 bg-surface border border-line hover:border-accent hover:text-accent rounded-[12px] text-[13px] font-semibold transition-colors flex items-center justify-center gap-2">
            <RefreshCw size={14} />Перепройти собеседование
          </button>
        )}
      </motion.div>
    </div>
  );
}

function GithubTab({ githubData, projects, showAllRepos, setShowAllRepos, getLangColor, onAdd, onEdit, onDelete, onView }: any) {
  return (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[12px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading text-[15px] font-bold flex items-center gap-2"><ImageIcon size={15} className="text-accent" />Мои проекты</h3>
          <button onClick={onAdd} className="h-8 px-3 rounded-[12px] bg-surface-2 border border-line text-[12px] font-semibold flex items-center gap-1.5 hover:text-accent hover:border-accent/50 transition-colors">
            <Plus size={12} />Добавить
          </button>
        </div>
        {projects.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {projects.map((project: any, i: number) => (
              <motion.div key={project.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: i * 0.05 }} onClick={() => onView(project)} className="group border border-line rounded-[12px] overflow-hidden bg-surface flex flex-col cursor-pointer hover:border-accent/40 transition-colors">
                <div className="aspect-video bg-surface-2 relative overflow-hidden">
                  {project.cover || project.image ? <img src={project.cover || project.image} alt={project.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-ink-4"><ImageIcon size={22} /></div>}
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

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-[12px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading text-[15px] font-bold flex items-center gap-2"><Github size={15} className="text-accent" />GitHub</h3>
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
                        <span className="flex items-center gap-1"><Star size={11} />{p.stars}</span>
                        <span className="flex items-center gap-1"><GitFork size={11} />{p.forks}</span>
                        <span className="flex items-center gap-1"><GitCommit size={11} />{p.commits || 0}</span>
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
