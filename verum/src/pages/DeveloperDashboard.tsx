import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ScoreRow } from "@/components/ui/ScoreRow";
import {
  ShieldCheck, Github, Plus, Pencil, Trash2, Image as ImageIcon,
  Star, GitFork, GitCommit, AlertCircle, Banknote, Brain,
  CheckCircle2, RefreshCw, Layers, Code2, Monitor, Server,
  Smartphone, Cloud, Database, Atom, Hexagon, Braces, Palette,
  Terminal, Rabbit, Coffee, Hash, AlignLeft, FileCode2, Briefcase,
  TrendingUp, Eye, Zap, Sparkles, User, Mail, MapPin, Calendar,
  Activity, Award, Target, Code, MessageSquare, Target as TargetIcon,
} from "lucide-react";
import { EditProfileModal } from "@/components/modals/EditProfileModal";
import { AddProjectModal } from "@/components/modals/AddProjectModal";
import { ViewProjectModal } from "@/components/modals/ViewProjectModal";
import { InterviewModal } from "@/components/modals/InterviewModal";
import { authApi } from "@/api";
import { toast } from "@/components/layout/ToastContainer";

const R = "rounded-[14px]";

const LANG_COLORS = [
  "bg-[#3178c6]", "bg-[#e34c26]", "bg-[#178600]",
  "bg-[#3572A5]", "bg-[#f1e05a]", "bg-[#89e051]",
];

type TabId = "activity" | "assessment" | "github";

const TABS: { id: TabId; label: string; icon: any }[] = [
  { id: "activity", label: "Активность", icon: Activity },
  { id: "assessment", label: "Оценка теста", icon: Award },
  { id: "github", label: "GitHub", icon: Github },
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

export function DeveloperDashboard({
  backendUser, onRefresh,
}: { backendUser: any; onRefresh: () => void; }) {
  const [tab, setTab] = useState<TabId>("activity");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isInterviewOpen, setIsInterviewOpen] = useState(false);
  const [pendingJobId, setPendingJobId] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<any>(null);
  const [viewingProject, setViewingProject] = useState<any>(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [showAllRepos, setShowAllRepos] = useState(false);
  const [recommendedJobs, setRecommendedJobs] = useState<any[]>([]);
  const [showAllRecs, setShowAllRecs] = useState(false);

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
    return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-10">
        {/* ═══ HEADER: профиль на всю ширину ═══ */}
        <div className="rounded-[14px] bg-surface border border-line p-5 md:p-7 mb-6">
          <div className="flex flex-col md:flex-row md:items-center gap-5">
            <div className="relative shrink-0">
              <div className="w-20 h-20 md:w-24 md:h-24 rounded-full flex items-center justify-center font-bold text-2xl md:text-3xl text-white shadow-lg overflow-hidden bg-accent">
                {backendUser?.avatar_url
                  ? <img src={backendUser.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                  : initials}
              </div>
              <span className={`absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-surface ${isTested ? "bg-accent" : "bg-warn"}`}>
                {isTested ? <ShieldCheck size={11} className="text-white" /> : <AlertCircle size={11} className="text-white" />}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-xl md:text-2xl font-bold text-ink truncate">
                  {backendUser?.full_name || "Разработчик"}
                </h1>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                  isTested ? "bg-accent/15 text-accent" : "bg-warn/15 text-warn"
                }`}>
                  {isTested ? `Уровень ${skills.final_grade}` : isPending ? "На проверке" : isRejected ? "Отклонено" : "Не проверен"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-3">
                {backendUser?.github_username && (
                  <span className="flex items-center gap-1.5">
                    <Github size={13} /> @{backendUser.github_username}
                  </span>
                )}
                {backendUser?.email && (
                  <span className="flex items-center gap-1.5">
                    <Mail size={13} /> {backendUser.email}
                  </span>
                )}
                {skills?.stack_id && (
                  <span className="flex items-center gap-1.5">
                    <Layers size={13} className="text-accent" /> {skills.stack_id}
                  </span>
                )}
              </div>
              {backendUser?.bio && (
                <p className="mt-2 text-[13.5px] text-ink-2 leading-relaxed line-clamp-2">{backendUser.bio}</p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-2 md:gap-3 md:min-w-[180px]">
              {isTested && (
                <div className="bg-surface-2 border border-line rounded-[14px] px-4 py-3">
                  <div className="text-[11px] uppercase tracking-wider text-ink-3 font-semibold">Зарплата</div>
                  <div className="text-lg font-bold text-ink">
                    ~{(backendUser?.expected_salary || estimatedSalary).toLocaleString("ru-RU")} ₽
                  </div>
                  <div className="text-[11px] text-ink-4">Системная: ~{estimatedSalary.toLocaleString("ru-RU")} ₽</div>
                </div>
              )}
              <button
                onClick={() => setIsEditOpen(true)}
                className="rounded-[14px] bg-accent text-white font-semibold text-[13px] px-4 py-2.5 flex items-center justify-center gap-2 hover:bg-accent-2 transition-colors"
              >
                <Pencil size={14} /> Редактировать
              </button>
            </div>
          </div>
        </div>

        {/* ═══ MAIN: контент + правое меню ═══ */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
          {/* Контент вкладки */}
          <div className="min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                {tab === "activity" && (
                  <ActivityTab
                    backendUser={backendUser}
                    profileScore={profileScore}
                    recommendedJobs={recommendedJobs}
                    showAllRecs={showAllRecs}
                    setShowAllRecs={setShowAllRecs}
                    isTested={isTested}
                    onOpenInterview={() => setIsInterviewOpen(true)}
                  />
                )}
                {tab === "assessment" && (
                  <AssessmentTab
                    skills={skills}
                    isTested={isTested}
                    isPending={isPending}
                    isRejected={isRejected}
                    isBlocked={isBlocked}
                    canRetake={canRetake}
                    attemptsLeft={attemptsLeft}
                    nextRetakeDate={nextRetakeDate}
                    onRetake={handleRetakeClick}
                    onOpenInterview={() => setIsInterviewOpen(true)}
                  />
                )}
                {tab === "github" && (
                  <GithubTab
                    githubData={githubData}
                    projects={projects}
                    showAllRepos={showAllRepos}
                    setShowAllRepos={setShowAllRepos}
                    getLangColor={getLangColor}
                    onAddProject={() => { setEditingProject(null); setIsProjectModalOpen(true); }}
                    onEditProject={(p: any) => { setEditingProject(p); setIsProjectModalOpen(true); }}
                    onDeleteProject={handleDeleteProject}
                    onViewProject={(p: any) => setViewingProject(p)}
                    isTested={isTested}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Правое меню */}
          <aside className="lg:sticky lg:top-6 self-start">
            <div className="rounded-[14px] bg-surface border border-line p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-4 mb-3">Навигация</div>
              <nav className="space-y-1.5">
                {[
                  { id: "activity" as const, label: "Активность", icon: Activity },
                  { id: "assessment" as const, label: "Оценка теста", icon: Award },
                  { id: "github" as const, label: "GitHub", icon: Github },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setTab(t.id)}
                      className={`w-full rounded-[14px] px-3.5 py-2.5 flex items-center gap-3 text-[13.5px] font-medium transition-all duration-200 ${
                        active
                          ? "bg-accent text-white"
                          : "bg-surface-2 text-ink-2 hover:bg-surface-3 hover:text-ink"
                      }`}
                    >
                      <Icon size={16} />
                      {t.label}
                    </button>
                  );
                })}
              </nav>

              {isTested && (
                <div className="mt-5 pt-5 border-t border-line">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-ink-4 mb-3">Быстрая статистика</div>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-ink-3 flex items-center gap-2"><Eye size={13} /> Просмотры</span>
                      <span className="font-bold text-ink">{backendUser?.profile_views || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-ink-3 flex items-center gap-2"><TrendingUp size={13} /> Место в топе</span>
                      <span className="font-bold text-ink">#{backendUser?.top_rank || "—"}</span>
                    </div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-ink-3 flex items-center gap-2"><Briefcase size={13} /> Уровень</span>
                      <span className="font-bold text-accent">{skills.final_grade}</span>
                    </div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-ink-3 flex items-center gap-2"><Star size={13} /> Балл</span>
                      <span className="font-bold text-ink">{skills.total_score_100 || 0}/100</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>


/* ═══════════════ ВКЛАДКА: АКТИВНОСТЬ ═══════════════ */
function ActivityTab({
  backendUser, profileScore, recommendedJobs, showAllRecs, setShowAllRecs, isTested, onOpenInterview,
}: any) {
  return (
    <div className="space-y-5">
      {/* Просмотры и место в топе */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-[14px] bg-surface border border-line p-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-ink-3 mb-1.5">
              <Eye size={14} /> <span className="text-[12px] font-medium">Просмотры профиля</span>
            </div>
            <div className="text-3xl font-bold text-ink">{backendUser?.profile_views || 0}</div>
          </div>
          <TrendingUp size={28} className="text-accent opacity-40" />
        </div>
        <div className="rounded-[14px] bg-surface border border-line p-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-ink-3 mb-1.5">
              <TrendingUp size={14} /> <span className="text-[12px] font-medium">Место в топе</span>
            </div>
            <div className="text-3xl font-bold text-ink">#{backendUser?.top_rank || "—"}</div>
          </div>
          <Briefcase size={28} className="text-accent opacity-40" />
        </div>
      </div>

      {/* Заполненность профиля */}
      <div className="rounded-[14px] bg-surface border border-line p-5">
        <div className="flex justify-between text-[13px] font-medium mb-2">
          <span className="text-ink-2">Заполненность профиля</span>
          <span className={profileScore === 100 ? "text-accent" : "text-warn"}>{profileScore}%</span>
        </div>
        <div className="h-2 w-full bg-surface-2 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-1000 ${profileScore === 100 ? "bg-accent" : "bg-warn"}`} style={{ width: `${profileScore}%` }} />
        </div>
        {profileScore < 100 && (
          <p className="text-[12px] text-ink-3 mt-2.5">
            Заполните профиль на 100%, чтобы получать в 2 раза больше приглашений от компаний.
          </p>
        )}
      </div>

      {/* Рекомендации */}
      <div className="rounded-[14px] bg-surface border border-line p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
          <h3 className="text-[14px] font-bold uppercase tracking-wider text-ink-3 flex items-center gap-2">
            <Briefcase size={14} /> Вакансии и кейсы под ваш стек
          </h3>
          <span className="text-[11px] text-ink-3 font-medium">Только за последние 24 часа</span>
        </div>

        {recommendedJobs.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(showAllRecs ? recommendedJobs : recommendedJobs.slice(0, 4)).map((job: any) => (
                <div key={job.id} className="rounded-[14px] bg-surface-2 border border-line p-4 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-[10px] bg-surface border border-line flex items-center justify-center overflow-hidden shrink-0">
                        {job.company_avatar
                          ? <img src={job.company_avatar} className="w-full h-full object-cover" />
                          : <Briefcase size={16} className="text-ink-3" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider mb-0.5 truncate">{job.company_name}</div>
                        <div className="font-semibold text-[14px] text-ink truncate">{job.title}</div>
                      </div>
                    </div>
                    <span className={`text-[10px] px-2 py-1 rounded-[8px] font-bold shrink-0 ${
                      job.type === "case" ? "bg-violet-soft text-violet" : "bg-accent-soft text-accent"
                    }`}>
                      {job.type === "case" ? "Кейс" : "Вакансия"}
                    </span>
                  </div>
                  <div className="flex items-end justify-between mt-auto pt-3 border-t border-line">
                    <div className="flex flex-wrap gap-1.5 text-[11px] text-ink-2">
                      <span className="px-2 py-0.5 bg-surface rounded-[6px] border border-line">{job.stack}</span>
                      {job.format && <span className="px-2 py-0.5 bg-surface rounded-[6px] border border-line">{job.format}</span>}
                    </div>
                    <div className="font-bold text-[13px] text-accent whitespace-nowrap">{job.salary}</div>
                  </div>
                </div>
              ))}
            </div>
            {recommendedJobs.length > 4 && (
              <button onClick={() => setShowAllRecs(!showAllRecs)}
                className="mt-4 w-full py-2.5 bg-surface-2 border border-line rounded-[14px] text-[13px] font-medium text-ink-2 hover:bg-surface-3 transition-colors">
                {showAllRecs ? "Скрыть" : `Показать все (${recommendedJobs.length})`}
              </button>
            )}
          </>
        ) : (
          <div className="text-[12px] text-ink-3 p-4 bg-surface-2 rounded-[14px] text-center border border-dashed border-line-2">
            {isTested ? "Пока нет новых задач под ваш стек" : "Пройдите тест, чтобы получать рекомендации"}
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════ ВКЛАДКА: ОЦЕНКА ТЕСТА ═══════════════ */
function AssessmentTab({ skills, isTested, isPending, isRejected, isBlocked, canRetake, attemptsLeft, nextRetakeDate, onRetake, onOpenInterview }: any) {
  if (!isTested) {
    if (isBlocked) {
      return (
        <div className="rounded-[14px] bg-surface border border-line p-8 text-center">
          <AlertCircle size={40} className="mx-auto text-warn mb-3 opacity-80" />
          <div className="text-[16px] font-bold text-ink mb-1.5">Доступ заблокирован</div>
          <p className="text-[13px] text-ink-3 mb-1">Вы исчерпали все попытки или уже прошли собеседование.</p>
          <p className="text-[13px] text-accent font-medium">Следующая попытка: {nextRetakeDate}</p>
        </div>
      );
    }
    if (isPending) {
      return (
        <div className="rounded-[14px] bg-surface border border-line p-8 text-center">
          <ShieldCheck size={40} className="mx-auto text-accent mb-3 opacity-80" />
          <div className="text-[16px] font-bold text-ink mb-1.5">Собеседование на проверке</div>
          <p className="text-[13px] text-ink-3">Модератор проверяет ваше видео. Результаты появятся позже.</p>
        </div>
      );
    }
    if (isRejected) {
      return (
        <div className="rounded-[14px] bg-surface border border-line p-8 text-center">
          <AlertCircle size={40} className="mx-auto text-warn mb-3 opacity-80" />
          <div className="text-[16px] font-bold text-ink mb-1.5">Собеседование отклонено</div>
          <p className="text-[13px] text-ink-3 mb-3">Осталось попыток: <b className="text-warn">{attemptsLeft} / 3</b></p>
          <button onClick={onOpenInterview} className="px-5 py-2.5 bg-accent text-white rounded-[14px] text-[13px] font-medium hover:bg-accent-2 transition-colors">
            Пройти заново
          </button>
        </div>
      );
    }
    return (
      <div className="rounded-[14px] bg-surface border border-line p-8 text-center">
        <ShieldCheck size={40} className="mx-auto text-ink-4 mb-3 opacity-30" />
        <div className="text-[16px] font-bold text-ink mb-1.5">Навыки не проверены</div>
        <p className="text-[13px] text-ink-3 mb-1">Пройдите собеседование, чтобы подтвердить уровень.</p>
        <p className="text-[13px] text-ink-3 mb-4">Осталось попыток: <b className="text-accent">{attemptsLeft} / 3</b></p>
        <button onClick={onOpenInterview} className="px-5 py-2.5 bg-accent text-white rounded-[14px] text-[13px] font-medium hover:bg-accent-2 transition-colors">
          Начать собеседование
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Карточка уровня */}
      <div className="rounded-[14px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-[15px] flex items-center gap-2">
            <ShieldCheck size={16} className="text-accent" /> Навыки и ИИ-Анализ
          </h3>
          <span className="px-3 py-1 rounded-full bg-accent/15 text-accent text-[12px] font-bold">{skills.final_grade}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
          <ScoreRow label="Архитектурное мышление" value={skills.competency_architecture || 0} delay={0} />
          <ScoreRow label="Ревью кода ИИ" value={skills.competency_code_understanding || 0} delay={1} />
          <ScoreRow label="Работа с ИИ" value={skills.competency_prompting || 0} delay={2} />
          <ScoreRow label="Адаптация" value={skills.competency_adaptability || 0} warn={(skills.competency_adaptability || 0) < 80} delay={3} />
          <ScoreRow label="Soft Skills" value={skills.competency_soft_skills || 0} delay={4} />
        </div>
      </div>

      {/* Вердикт ИИ */}
      {skills.summary && (
        <div className="rounded-[14px] bg-surface border border-line p-5 space-y-4">
          {skills.ai_resume && (
            <div className="bg-accent-soft border border-line rounded-[14px] p-4">
              <h4 className="text-[12px] font-bold uppercase tracking-wider text-accent mb-1.5 flex items-center gap-2">
                <Sparkles size={14} /> ИИ-Резюме для профиля
              </h4>
              <p className="text-[13px] leading-relaxed text-ink-2">{skills.ai_resume}</p>
            </div>
          )}
          <div>
            <h4 className="text-[12px] font-bold uppercase tracking-wider text-ink-3 mb-2 flex items-center gap-2">
              <Brain size={14} /> Вердикт ИИ
            </h4>
            <p className="text-[14px] leading-relaxed text-ink-2">{skills.summary}</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-line">
            <div>
              <h4 className="text-[12px] font-bold text-accent mb-2 flex items-center gap-1">
                <CheckCircle2 size={14} /> Сильные стороны
              </h4>
              <ul className="list-disc pl-4 text-[13px] text-ink-2 space-y-1">
                {skills.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}
              </ul>
            </div>
            <div>
              <h4 className="text-[12px] font-bold text-warn mb-2 flex items-center gap-1">
                <AlertCircle size={14} /> Зоны роста
              </h4>
              <ul className="list-disc pl-4 text-[13px] text-ink-2 space-y-1">
                {skills.gaps?.map((s: string, i: number) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* История собеседования */}
      {skills.chat_history && skills.chat_history.length > 0 && (
        <details className="rounded-[14px] bg-surface border border-line p-4 w-full">
          <summary className="cursor-pointer text-[13px] font-semibold text-ink flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Brain size={14} className="text-accent" /> История собеседования
              <span className="text-[11px] font-normal text-ink-3">({skills.chat_history.length} сообщ.)</span>
            </span>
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
                  <div className={`max-w-[85%] rounded-[14px] px-3 py-2 text-[12px] leading-relaxed ${
                    isUser ? "bg-accent text-white" : "bg-surface-2 border border-line text-ink-2"
                  }`}>
                    <div className="whitespace-pre-wrap break-words">{textPart}</div>
                    {codePart && (
                      <pre className="mt-2 bg-[#1e1e1e] text-[#d4d4d4] p-2.5 rounded-[10px] overflow-x-auto text-[10px] font-mono whitespace-pre">
                        <code>{codePart}</code>
                      </pre>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      )}

      {/* Кнопка перепройти */}
      <div className="pt-2">
        {!canRetake ? (
          <div className="text-center bg-surface-2 border border-line p-4 rounded-[14px]">
            <div className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider mb-1">Грейд подтвержден</div>
            <div className="text-[12px] text-ink-2">Пересдача доступна с <span className="font-bold text-accent">{nextRetakeDate}</span></div>
          </div>
        ) : (
          <button onClick={onRetake}
            className="w-full py-2.5 bg-surface-2 border border-line hover:border-accent hover:text-accent rounded-[14px] text-[13px] font-medium transition-colors flex items-center justify-center gap-2">
            <RefreshCw size={14} /> Перепройти собеседование
          </button>
        )}
      </div>
    </div>
  );
}

/* ═══════════════ ВКЛАДКА: GITHUB + ПРОЕКТЫ ═══════════════ */
function GithubTab({ githubData, projects, showAllRepos, setShowAllRepos, getLangColor, onAddProject, onEditProject, onDeleteProject, onViewProject, isTested }: any) {
  return (
    <div className="space-y-5">
      {/* Мои проекты */}
      <div className="rounded-[14px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-[15px] flex items-center gap-2">
            <ImageIcon size={16} className="text-accent" /> Мои проекты
          </h3>
          <button onClick={onAddProject}
            className="h-8 px-3 rounded-[14px] bg-surface-2 border border-line text-[12px] font-medium flex items-center gap-1.5 hover:bg-surface-3 transition-colors">
            <Plus size={12} /> Добавить
          </button>
        </div>

        {projects.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {projects.map((project: any) => (
              <div key={project.id} onClick={() => onViewProject(project)}
                className="group relative border border-line rounded-[14px] overflow-hidden bg-surface flex flex-col cursor-pointer hover:border-line transition-colors">
                <div className="aspect-video bg-surface-2 relative overflow-hidden">
                  {project.cover || project.image
                    ? <img src={project.cover || project.image} alt={project.title} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-ink-4"><ImageIcon size={24} /></div>}
                  <div className="absolute top-2 right-2 flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onEditProject(project); }}
                      className="w-7 h-7 rounded-full bg-white/90 text-ink-2 hover:text-accent flex items-center justify-center">
                      <Pencil size={12} />
                    </button>
                    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDeleteProject(project.id); }}
                      className="w-7 h-7 rounded-full bg-white/90 text-red-600 hover:text-red-700 flex items-center justify-center">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <div className="p-3 flex-1 flex flex-col">
                  <h4 className="font-medium text-[13px] mb-1">{project.title}</h4>
                  <p className="text-[11px] text-ink-3 line-clamp-2">{project.description}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 border border-dashed border-line-2 rounded-[14px] bg-surface-2">
            <div className="text-[13px] font-medium mb-1">Пока нет проектов</div>
            <button onClick={onAddProject} className="text-[12px] text-accent font-medium hover:underline">Создать первый проект</button>
          </div>
        )}
      </div>

      {/* GitHub */}
      <div className="rounded-[14px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-[15px] flex items-center gap-2">
            <Github size={16} className="text-accent" /> GitHub
          </h3>
          {githubData && <span className="text-[12px] text-ink-3">@{githubData.username}</span>}
        </div>

        {githubData ? (
          <>
            <div className="grid grid-cols-3 gap-3 mb-5">
              <div className="bg-surface-2 rounded-[14px] p-3 text-center border border-line">
                <div className="text-xl font-bold">{githubData.public_repos}</div>
                <div className="text-[11px] text-ink-3">репозиториев</div>
              </div>
              <div className="bg-surface-2 rounded-[14px] p-3 text-center border border-line">
                <div className="text-xl font-bold">{githubData.total_stars}</div>
                <div className="text-[11px] text-ink-3">звёзд</div>
              </div>
              <div className="bg-surface-2 rounded-[14px] p-3 text-center border border-line">
                <div className="text-xl font-bold">{githubData.followers}</div>
                <div className="text-[11px] text-ink-3">подписчиков</div>
              </div>
            </div>

            <div className="mb-5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-3 mb-2">Языки</div>
              <div className="flex w-full h-2.5 rounded-full overflow-hidden mb-3 bg-surface-2">
                {githubData.languages?.map((lang: any, i: number) => (
                  <div key={lang.name} className={getLangColor(lang.name)}
                    style={{ flexGrow: lang.percent, flexBasis: 0 }} title={`${lang.name}: ${lang.percent}%`} />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                {githubData.languages?.map((lang: any, i: number) => (
                  <span key={lang.name} className="inline-flex items-center gap-1.5 text-[12px] text-ink-2">
                    <span className={`w-2 h-2 rounded-full ${getLangColor(lang.name)}`} />
                    <span className="font-medium">{lang.name}</span>
                    <span className="text-ink-3">{lang.percent}%</span>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-3 mb-2">Репозитории</div>
              <div className="space-y-2">
                {githubData.projects?.slice(0, showAllRepos ? undefined : 3).map((p: any) => (
                  <a key={p.name} href={p.url} target="_blank" rel="noreferrer"
                    className="block p-3 border border-line rounded-[14px] hover:bg-surface-2 transition-colors">
                    <div className="flex items-center justify-between mb-1 gap-2">
                      <div className="font-medium text-[13px] text-accent truncate">{p.name}</div>
                      <div className="flex items-center gap-3 text-[11px] text-ink-3 shrink-0">
                        <span className="flex items-center gap-1"><Star size={12} /> {p.stars}</span>
                        <span className="flex items-center gap-1"><GitFork size={12} /> {p.forks}</span>
                        <span className="flex items-center gap-1"><GitCommit size={12} /> {p.commits || 0}</span>
                      </div>
                    </div>
                    <div className="text-[11px] text-ink-3 truncate">{p.description || "Без описания"}</div>
                  </a>
                ))}
                {githubData.projects?.length > 3 && (
                  <button onClick={() => setShowAllRepos(!showAllRepos)}
                    className="mt-3 w-full py-2 bg-surface-2 border border-line rounded-[14px] text-[13px] font-medium text-ink-2 hover:bg-surface-3 transition-colors">
                    {showAllRepos ? "Скрыть" : `Показать все (${githubData.projects.length})`}
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-6">
            <div className="text-[14px] font-medium mb-1">GitHub не подключён</div>
            <a href={`${import.meta.env.VITE_API_URL}/api/auth/github`}
              className="mt-3 px-5 py-2 bg-surface-2 border border-line text-ink rounded-[14px] text-[13px] font-medium hover:bg-surface-3 transition-colors inline-block">
              Подключить
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

<AnimatePresence>
        {isEditOpen && (
          <EditProfileModal key="edit" onClose={() => setIsEditOpen(false)} backendUser={backendUser} onRefresh={onRefresh} />
        )}
        {isProjectModalOpen && (
          <AddProjectModal key="project" onClose={() => setIsProjectModalOpen(false)} backendUser={backendUser} onRefresh={onRefresh} projectToEdit={editingProject} />
        )}
        {isInterviewOpen && (
          <InterviewModal key="interview" onClose={() => { setIsInterviewOpen(false); setPendingJobId(null); }} jobId={pendingJobId} />
        )}
        {viewingProject && (
          <ViewProjectModal key="view" project={viewingProject} onClose={() => setViewingProject(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════ ВКЛАДКА: АКТИВНОСТЬ ═══════════════ */
function ActivityTab({
  backendUser, profileScore, recommendedJobs, showAllRecs, setShowAllRecs, isTested, onOpenInterview,
}: any) {
  return (
    <div className="space-y-5">
      {/* Просмотры и место в топе */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-[14px] bg-surface border border-line p-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-ink-3 mb-1.5">
              <Eye size={14} /> <span className="text-[12px] font-medium">Просмотры профиля</span>
            </div>
            <div className="text-3xl font-bold text-ink">{backendUser?.profile_views || 0}</div>
          </div>
          <TrendingUp size={28} className="text-accent opacity-40" />
        </div>
        <div className="rounded-[14px] bg-surface border border-line p-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-ink-3 mb-1.5">
              <TrendingUp size={14} /> <span className="text-[12px] font-medium">Место в топе</span>
            </div>
            <div className="text-3xl font-bold text-ink">#{backendUser?.top_rank || "—"}</div>
          </div>
          <Briefcase size={28} className="text-accent opacity-40" />
        </div>
      </div>

      {/* Заполненность профиля */}
      <div className="rounded-[14px] bg-surface border border-line p-5">
        <div className="flex justify-between text-[13px] font-medium mb-2">
          <span className="text-ink-2">Заполненность профиля</span>
          <span className={profileScore === 100 ? "text-accent" : "text-warn"}>{profileScore}%</span>
        </div>
        <div className="h-2 w-full bg-surface-2 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-1000 ${profileScore === 100 ? "bg-accent" : "bg-warn"}`} style={{ width: `${profileScore}%` }} />
        </div>
        {profileScore < 100 && (
          <p className="text-[12px] text-ink-3 mt-2.5">
            Заполните профиль на 100%, чтобы получать в 2 раза больше приглашений от компаний.
          </p>
        )}
      </div>

      {/* Рекомендации */}
      <div className="rounded-[14px] bg-surface border border-line p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
          <h3 className="text-[14px] font-bold uppercase tracking-wider text-ink-3 flex items-center gap-2">
            <Briefcase size={14} /> Вакансии и кейсы под ваш стек
          </h3>
          <span className="text-[11px] text-ink-3 font-medium">Только за последние 24 часа</span>
        </div>

        {recommendedJobs.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(showAllRecs ? recommendedJobs : recommendedJobs.slice(0, 4)).map((job: any) => (
                <div key={job.id} className="rounded-[14px] bg-surface-2 border border-line p-4 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-[10px] bg-surface border border-line flex items-center justify-center overflow-hidden shrink-0">
                        {job.company_avatar
                          ? <img src={job.company_avatar} className="w-full h-full object-cover" />
                          : <Briefcase size={16} className="text-ink-3" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider mb-0.5 truncate">{job.company_name}</div>
                        <div className="font-semibold text-[14px] text-ink truncate">{job.title}</div>
                      </div>
                    </div>
                    <span className={`text-[10px] px-2 py-1 rounded-[8px] font-bold shrink-0 ${
                      job.type === "case" ? "bg-violet-soft text-violet" : "bg-accent-soft text-accent"
                    }`}>
                      {job.type === "case" ? "Кейс" : "Вакансия"}
                    </span>
                  </div>
                  <div className="flex items-end justify-between mt-auto pt-3 border-t border-line">
                    <div className="flex flex-wrap gap-1.5 text-[11px] text-ink-2">
                      <span className="px-2 py-0.5 bg-surface rounded-[6px] border border-line">{job.stack}</span>
                      {job.format && <span className="px-2 py-0.5 bg-surface rounded-[6px] border border-line">{job.format}</span>}
                    </div>
                    <div className="font-bold text-[13px] text-accent whitespace-nowrap">{job.salary}</div>
                  </div>
                </div>
              ))}
            </div>
            {recommendedJobs.length > 4 && (
              <button onClick={() => setShowAllRecs(!showAllRecs)}
                className="mt-4 w-full py-2.5 bg-surface-2 border border-line rounded-[14px] text-[13px] font-medium text-ink-2 hover:bg-surface-3 transition-colors">
                {showAllRecs ? "Скрыть" : `Показать все (${recommendedJobs.length})`}
              </button>
            )}
          </>
        ) : (
          <div className="text-[12px] text-ink-3 p-4 bg-surface-2 rounded-[14px] text-center border border-dashed border-line-2">
            {isTested ? "Пока нет новых задач под ваш стек" : "Пройдите тест, чтобы получать рекомендации"}
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════ ВКЛАДКА: ОЦЕНКА ТЕСТА ═══════════════ */
function AssessmentTab({ skills, isTested, isPending, isRejected, isBlocked, canRetake, attemptsLeft, nextRetakeDate, onRetake, onOpenInterview }: any) {
  if (!isTested) {
    if (isBlocked) {
      return (
        <div className="rounded-[14px] bg-surface border border-line p-8 text-center">
          <AlertCircle size={40} className="mx-auto text-warn mb-3 opacity-80" />
          <div className="text-[16px] font-bold text-ink mb-1.5">Доступ заблокирован</div>
          <p className="text-[13px] text-ink-3 mb-1">Вы исчерпали все попытки или уже прошли собеседование.</p>
          <p className="text-[13px] text-accent font-medium">Следующая попытка: {nextRetakeDate}</p>
        </div>
      );
    }
    if (isPending) {
      return (
        <div className="rounded-[14px] bg-surface border border-line p-8 text-center">
          <ShieldCheck size={40} className="mx-auto text-accent mb-3 opacity-80" />
          <div className="text-[16px] font-bold text-ink mb-1.5">Собеседование на проверке</div>
          <p className="text-[13px] text-ink-3">Модератор проверяет ваше видео. Результаты появятся позже.</p>
        </div>
      );
    }
    if (isRejected) {
      return (
        <div className="rounded-[14px] bg-surface border border-line p-8 text-center">
          <AlertCircle size={40} className="mx-auto text-warn mb-3 opacity-80" />
          <div className="text-[16px] font-bold text-ink mb-1.5">Собеседование отклонено</div>
          <p className="text-[13px] text-ink-3 mb-3">Осталось попыток: <b className="text-warn">{attemptsLeft} / 3</b></p>
          <button onClick={onOpenInterview} className="px-5 py-2.5 bg-accent text-white rounded-[14px] text-[13px] font-medium hover:bg-accent-2 transition-colors">
            Пройти заново
          </button>
        </div>
      );
    }
    return (
      <div className="rounded-[14px] bg-surface border border-line p-8 text-center">
        <ShieldCheck size={40} className="mx-auto text-ink-4 mb-3 opacity-30" />
        <div className="text-[16px] font-bold text-ink mb-1.5">Навыки не проверены</div>
        <p className="text-[13px] text-ink-3 mb-1">Пройдите собеседование, чтобы подтвердить уровень.</p>
        <p className="text-[13px] text-ink-3 mb-4">Осталось попыток: <b className="text-accent">{attemptsLeft} / 3</b></p>
        <button onClick={onOpenInterview} className="px-5 py-2.5 bg-accent text-white rounded-[14px] text-[13px] font-medium hover:bg-accent-2 transition-colors">
          Начать собеседование
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Карточка уровня */}
      <div className="rounded-[14px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-[15px] flex items-center gap-2">
            <ShieldCheck size={16} className="text-accent" /> Навыки и ИИ-Анализ
          </h3>
          <span className="px-3 py-1 rounded-full bg-accent/15 text-accent text-[12px] font-bold">{skills.final_grade}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
          <ScoreRow label="Архитектурное мышление" value={skills.competency_architecture || 0} delay={0} />
          <ScoreRow label="Ревью кода ИИ" value={skills.competency_code_understanding || 0} delay={1} />
          <ScoreRow label="Работа с ИИ" value={skills.competency_prompting || 0} delay={2} />
          <ScoreRow label="Адаптация" value={skills.competency_adaptability || 0} warn={(skills.competency_adaptability || 0) < 80} delay={3} />
          <ScoreRow label="Soft Skills" value={skills.competency_soft_skills || 0} delay={4} />
        </div>
      </div>

      {/* Вердикт ИИ */}
      {skills.summary && (
        <div className="rounded-[14px] bg-surface border border-line p-5 space-y-4">
          {skills.ai_resume && (
            <div className="bg-accent-soft border border-line rounded-[14px] p-4">
              <h4 className="text-[12px] font-bold uppercase tracking-wider text-accent mb-1.5 flex items-center gap-2">
                <Sparkles size={14} /> ИИ-Резюме для профиля
              </h4>
              <p className="text-[13px] leading-relaxed text-ink-2">{skills.ai_resume}</p>
            </div>
          )}
          <div>
            <h4 className="text-[12px] font-bold uppercase tracking-wider text-ink-3 mb-2 flex items-center gap-2">
              <Brain size={14} /> Вердикт ИИ
            </h4>
            <p className="text-[14px] leading-relaxed text-ink-2">{skills.summary}</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-line">
            <div>
              <h4 className="text-[12px] font-bold text-accent mb-2 flex items-center gap-1">
                <CheckCircle2 size={14} /> Сильные стороны
              </h4>
              <ul className="list-disc pl-4 text-[13px] text-ink-2 space-y-1">
                {skills.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}
              </ul>
            </div>
            <div>
              <h4 className="text-[12px] font-bold text-warn mb-2 flex items-center gap-1">
                <AlertCircle size={14} /> Зоны роста
              </h4>
              <ul className="list-disc pl-4 text-[13px] text-ink-2 space-y-1">
                {skills.gaps?.map((s: string, i: number) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* История собеседования */}
      {skills.chat_history && skills.chat_history.length > 0 && (
        <details className="rounded-[14px] bg-surface border border-line p-4 w-full">
          <summary className="cursor-pointer text-[13px] font-semibold text-ink flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Brain size={14} className="text-accent" /> История собеседования
              <span className="text-[11px] font-normal text-ink-3">({skills.chat_history.length} сообщ.)</span>
            </span>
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
                  <div className={`max-w-[85%] rounded-[14px] px-3 py-2 text-[12px] leading-relaxed ${
                    isUser ? "bg-accent text-white" : "bg-surface-2 border border-line text-ink-2"
                  }`}>
                    <div className="whitespace-pre-wrap break-words">{textPart}</div>
                    {codePart && (
                      <pre className="mt-2 bg-[#1e1e1e] text-[#d4d4d4] p-2.5 rounded-[10px] overflow-x-auto text-[10px] font-mono whitespace-pre">
                        <code>{codePart}</code>
                      </pre>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      )}

      {/* Кнопка перепройти */}
      <div className="pt-2">
        {!canRetake ? (
          <div className="text-center bg-surface-2 border border-line p-4 rounded-[14px]">
            <div className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider mb-1">Грейд подтвержден</div>
            <div className="text-[12px] text-ink-2">Пересдача доступна с <span className="font-bold text-accent">{nextRetakeDate}</span></div>
          </div>
        ) : (
          <button onClick={onRetake}
            className="w-full py-2.5 bg-surface-2 border border-line hover:border-accent hover:text-accent rounded-[14px] text-[13px] font-medium transition-colors flex items-center justify-center gap-2">
            <RefreshCw size={14} /> Перепройти собеседование
          </button>
        )}
      </div>
    </div>
  );
}

/* ═══════════════ ВКЛАДКА: GITHUB + ПРОЕКТЫ ═══════════════ */
function GithubTab({ githubData, projects, showAllRepos, setShowAllRepos, getLangColor, onAddProject, onEditProject, onDeleteProject, onViewProject, isTested }: any) {
  return (
    <div className="space-y-5">
      {/* Мои проекты */}
      <div className="rounded-[14px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-[15px] flex items-center gap-2">
            <ImageIcon size={16} className="text-accent" /> Мои проекты
          </h3>
          <button onClick={onAddProject}
            className="h-8 px-3 rounded-[14px] bg-surface-2 border border-line text-[12px] font-medium flex items-center gap-1.5 hover:bg-surface-3 transition-colors">
            <Plus size={12} /> Добавить
          </button>
        </div>

        {projects.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {projects.map((project: any) => (
              <div key={project.id} onClick={() => onViewProject(project)}
                className="group relative border border-line rounded-[14px] overflow-hidden bg-surface flex flex-col cursor-pointer hover:border-line transition-colors">
                <div className="aspect-video bg-surface-2 relative overflow-hidden">
                  {project.cover || project.image
                    ? <img src={project.cover || project.image} alt={project.title} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-ink-4"><ImageIcon size={24} /></div>}
                  <div className="absolute top-2 right-2 flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onEditProject(project); }}
                      className="w-7 h-7 rounded-full bg-white/90 text-ink-2 hover:text-accent flex items-center justify-center">
                      <Pencil size={12} />
                    </button>
                    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDeleteProject(project.id); }}
                      className="w-7 h-7 rounded-full bg-white/90 text-red-600 hover:text-red-700 flex items-center justify-center">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <div className="p-3 flex-1 flex flex-col">
                  <h4 className="font-medium text-[13px] mb-1">{project.title}</h4>
                  <p className="text-[11px] text-ink-3 line-clamp-2">{project.description}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 border border-dashed border-line-2 rounded-[14px] bg-surface-2">
            <div className="text-[13px] font-medium mb-1">Пока нет проектов</div>
            <button onClick={onAddProject} className="text-[12px] text-accent font-medium hover:underline">Создать первый проект</button>
          </div>
        )}
      </div>

      {/* GitHub */}
      <div className="rounded-[14px] bg-surface border border-line p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-[15px] flex items-center gap-2">
            <Github size={16} className="text-accent" /> GitHub
          </h3>
          {githubData && <span className="text-[12px] text-ink-3">@{githubData.username}</span>}
        </div>

        {githubData ? (
          <>
            <div className="grid grid-cols-3 gap-3 mb-5">
              <div className="bg-surface-2 rounded-[14px] p-3 text-center border border-line">
                <div className="text-xl font-bold">{githubData.public_repos}</div>
                <div className="text-[11px] text-ink-3">репозиториев</div>
              </div>
              <div className="bg-surface-2 rounded-[14px] p-3 text-center border border-line">
                <div className="text-xl font-bold">{githubData.total_stars}</div>
                <div className="text-[11px] text-ink-3">звёзд</div>
              </div>
              <div className="bg-surface-2 rounded-[14px] p-3 text-center border border-line">
                <div className="text-xl font-bold">{githubData.followers}</div>
                <div className="text-[11px] text-ink-3">подписчиков</div>
              </div>
            </div>

            <div className="mb-5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-3 mb-2">Языки</div>
              <div className="flex w-full h-2.5 rounded-full overflow-hidden mb-3 bg-surface-2">
                {githubData.languages?.map((lang: any, i: number) => (
                  <div key={lang.name} className={LANG_COLORS[i % LANG_COLORS.length]}
                    style={{ flexGrow: lang.percent, flexBasis: 0 }} title={`${lang.name}: ${lang.percent}%`} />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                {githubData.languages?.map((lang: any, i: number) => (
                  <span key={lang.name} className="inline-flex items-center gap-1.5 text-[12px] text-ink-2">
                    <span className={`w-2 h-2 rounded-full ${LANG_COLORS[i % LANG_COLORS.length]}`} />
                    <span className="font-medium">{lang.name}</span>
                    <span className="text-ink-3">{lang.percent}%</span>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-3 mb-2">Репозитории</div>
              <div className="space-y-2">
                {githubData.projects?.slice(0, showAllRepos ? undefined : 3).map((p: any) => (
                  <a key={p.name} href={p.url} target="_blank" rel="noreferrer"
                    className="block p-3 border border-line rounded-[14px] hover:bg-surface-2 transition-colors">
                    <div className="flex items-center justify-between mb-1 gap-2">
                      <div className="font-medium text-[13px] text-accent truncate">{p.name}</div>
                      <div className="flex items-center gap-3 text-[11px] text-ink-3 shrink-0">
                        <span className="flex items-center gap-1"><Star size={12} /> {p.stars}</span>
                        <span className="flex items-center gap-1"><GitFork size={12} /> {p.forks}</span>
                        <span className="flex items-center gap-1"><GitCommit size={12} /> {p.commits || 0}</span>
                      </div>
                    </div>
                    <div className="text-[11px] text-ink-3 truncate">{p.description || "Без описания"}</div>
                  </a>
                ))}
                {githubData.projects?.length > 3 && (
                  <button onClick={() => setShowAllRepos(!showAllRepos)}
                    className="mt-3 w-full py-2 bg-surface-2 border border-line rounded-[14px] text-[13px] font-medium text-ink-2 hover:bg-surface-3 transition-colors">
                    {showAllRepos ? "Скрыть" : `Показать все (${githubData.projects.length})`}
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-6">
            <div className="text-[14px] font-medium mb-1">GitHub не подключён</div>
            <a href={`${import.meta.env.VITE_API_URL}/api/auth/github`}
              className="mt-3 px-5 py-2 bg-surface-2 border border-line text-ink rounded-[14px] text-[13px] font-medium hover:bg-surface-3 transition-colors inline-block">
              Подключить
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
