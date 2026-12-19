import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Building2, Plus, Pencil, Briefcase, Users, Globe, ShieldCheck, Scale,
  CheckSquare, Square, Search, ChevronDown, Check, X, Trash2,
  AlertTriangle, ExternalLink, LogOut,
} from "lucide-react";
import { EditCompanyModal } from "@/components/modals/EditCompanyModal";
import { CreateJobModal } from "@/components/modals/CreateJobModal";
import { CreateCaseModal } from "@/components/modals/CreateCaseModal";
import { CompareCandidatesModal } from "@/components/modals/CompareCandidatesModal";
import { HireConfirmModal } from "@/components/modals/HireConfirmModal";
import { Modal } from "@/components/ui/Modal";
import { authApi, companyApi, chatApi } from "@/api";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";
import { logoutNow, deleteAccountNow } from "@/lib/logout";

const STACKS = ["Mobile (iOS)", "Mobile (Android)", "Frontend", "Backend", "GameDev", "DevOps / SRE", "Data / ML"];
const STACK_LANGS: Record<string, string[]> = {
  "Mobile (iOS)": ["swift", "objc", "swiftui", "uikit", "combine"],
  "Mobile (Android)": ["kotlin", "java", "compose", "coroutines"],
  Frontend: ["html", "css", "js", "ts", "react", "vue", "svelte"],
  Backend: ["python", "fastapi", "django", "go", "node", "java", "csharp", "next"],
  GameDev: ["unity", "unreal", "godot"],
  "DevOps / SRE": ["docker", "k8s", "terraform", "ansible", "bash"],
  "Data / ML": ["python", "pandas", "pytorch", "tensorflow", "sql"],
};
const ALL_LANGS = Array.from(new Set(Object.values(STACK_LANGS).flat()));

type TabId = "profile" | "jobs" | "candidates";
const TABS: { id: TabId; label: string; icon: any }[] = [
  { id: "profile", label: "Профиль", icon: Building2 },
  { id: "jobs", label: "Вакансии и кейсы", icon: Briefcase },
  { id: "candidates", label: "Кандидаты", icon: Users },
];

function Head({ title, right }: { title: string; right?: any }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
      <h3 className="font-heading text-[17px] font-bold tracking-tight text-ink">{title}</h3>
      {right}
    </div>
  );
}

function Label({ children }: { children: any }) {
  return <div className="mb-3 text-[13.5px] font-bold uppercase tracking-[0.12em] text-ink-4">{children}</div>;
}

function Select({ value, options, onChange, open, setOpen, placeholder }: any) {
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-left text-[14px] transition-colors hover:border-accent/50">
        <span className={`truncate ${value ? "text-ink" : "text-ink-4"}`}>{value || placeholder}</span>
        <ChevronDown size={16} className={`shrink-0 text-ink-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-60 overflow-y-auto rounded-[10px] border border-line bg-surface py-1 shadow-lg">
            <button onClick={() => { onChange(""); setOpen(false); }}
              className="flex w-full items-center justify-between px-3.5 py-2 text-[13.5px] text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink">
              {placeholder}{!value && <Check size={14} className="text-accent" />}
            </button>
            {options.map((o: any) => (
              <button key={o.value} onClick={() => { onChange(o.value); setOpen(false); }}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-[13.5px] text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink">
                <span className="truncate">{o.label}</span>{value === o.value && <Check size={14} className="shrink-0 text-accent" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function CompanyDashboard({ backendUser, onRefresh }: { backendUser: any; onRefresh: () => void }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>("profile");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isJobOpen, setIsJobOpen] = useState(false);
  const [isCaseOpen, setIsCaseOpen] = useState(false);
  const [activeWorkType, setActiveWorkType] = useState<"vacancies" | "cases">("vacancies");
  const [editingJob, setEditingJob] = useState<any>(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [hireCandidate, setHireCandidate] = useState<any>(null);
  const [isHiring, setIsHiring] = useState(false);
  const [jobToDelete, setJobToDelete] = useState<string | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [candidates, setCandidates] = useState<any[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(true);
  const [filterGrade, setFilterGrade] = useState("");
  const [filterStack, setFilterStack] = useState("");
  const [filterLang, setFilterLang] = useState("");
  const [filterType, setFilterType] = useState<"vacancies" | "cases">("vacancies");
  const [selectedJobId, setSelectedJobId] = useState("");
  const [openGrade, setOpenGrade] = useState(false);
  const [openStack, setOpenStack] = useState(false);
  const [openLang, setOpenLang] = useState(false);
  const [openJob, setOpenJob] = useState(false);
  const [selected, setSelected] = useState<any[]>([]);

  const store = useAppStore((s) => s.backendUser);
  const plan = backendUser?.plan ?? store?.plan;
  const verificationsLeft = backendUser?.verifications_left ?? store?.verifications_left;
  const isEnterprise = plan === "enterprise";
  const allJobs = backendUser?.job_postings || [];
  const jobs = allJobs.filter((j: any) => j.type !== "case");
  const cases = allJobs.filter((j: any) => j.type === "case");
  const currentList = activeWorkType === "vacancies" ? jobs : cases;
  const filteredJobs = filterType === "vacancies" ? jobs.filter((j: any) => !j.is_external) : cases;
  const availableLangs = filterStack ? STACK_LANGS[filterStack] || ALL_LANGS : ALL_LANGS;
  const selectedJobTitle = allJobs.find((j: any) => j.id === selectedJobId)?.title || "";

  useEffect(() => {
    if (tab !== "candidates") return;
    setLoadingCandidates(true);
    authApi.searchCandidates({ grade: filterGrade, stack: filterStack, language: filterLang, job_id: selectedJobId })
      .then((res) => setCandidates(res.data || []))
      .catch(() => setCandidates([]))
      .finally(() => setLoadingCandidates(false));
  }, [filterGrade, filterStack, filterLang, selectedJobId, tab]);

  const pickJob = (job: any) => {
    setSelectedJobId(job.id);
    setFilterStack(job.stack || "");
    setFilterGrade(job.level || "");
    setTab("candidates");
  };
  const resetFilters = () => { setFilterStack(""); setFilterGrade(""); setFilterLang(""); setSelectedJobId(""); };
  const toggleSelect = (id: any) => {
    if (selected.includes(id)) setSelected((p) => p.filter((c) => c !== id));
    else if (selected.length >= 3) toast("Можно сравнивать не более 3 кандидатов");
    else setSelected((p) => [...p, id]);
  };
  const confirmHire = async () => {
    if (!hireCandidate) return;
    setIsHiring(true);
    try {
      const res = await companyApi.hire(hireCandidate.id);
      setCandidates((prev) => prev.map((c) => (c.id === hireCandidate.id ? { ...c, is_unlocked: true } : c)));
      navigate(`/messages?chat=${res.data.conversation_id}`);
    } catch { toast("Ошибка при создании чата"); }
    finally { setIsHiring(false); setHireCandidate(null); }
  };
  const confirmDeleteJob = async () => {
    if (!jobToDelete) return;
    try {
      await authApi.updateJobs(allJobs.filter((j: any) => j.id !== jobToDelete));
      toast("Вакансия удалена", "success");
      onRefresh();
    } catch { toast("Ошибка при удалении", "error"); }
    finally { setJobToDelete(null); }
  };
  const formatSalary = (val: string) => {
    if (!val) return "";
    if (val.toLowerCase().includes("договоренности")) return val;
    const n = val.match(/\d+/g);
    if (n && n.length >= 2) return `${parseInt(n[0]).toLocaleString("ru-RU")} — ${parseInt(n[1]).toLocaleString("ru-RU")} ₽`;
    if (n && n.length === 1) return `от ${parseInt(n[0]).toLocaleString("ru-RU")} ₽`;
    return val;
  };

  return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="mx-auto max-w-[1400px] px-4 py-6 md:px-8 md:py-10">
        <div className="mb-8 border-b border-line pb-5">
          <h1 className="font-heading text-[26px] font-bold tracking-tight md:text-[32px]">Кабинет компании</h1>
          <p className="mt-1 text-[15px] text-ink-3">Вакансии, кейсы и проверенные инженеры</p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
          <aside className="self-start lg:sticky lg:top-24">
            <div className="mb-5 px-1">
              <div className="truncate font-heading text-[17px] font-bold">{backendUser?.full_name || "Компания"}</div>
              <div className="truncate text-[14px] text-ink-4">{backendUser?.email}</div>
            </div>
            <nav className="space-y-1">
              {TABS.map((t) => {
                const on = tab === t.id;
                return (
                  <button key={t.id} onClick={() => setTab(t.id)}
                    className={`relative flex w-full items-center gap-3 px-4 py-3 text-[15.5px] font-semibold transition-colors ${on ? "text-ink" : "text-ink-3 hover:text-ink"}`}>
                    {on && (
                      <>
                        <motion.span layoutId="c-bg" className="absolute inset-0 rounded-[10px] bg-surface" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                        <motion.span layoutId="c-bar" className="absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-full bg-accent" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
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
                    <Head title="Профиль компании" right={
                      <button onClick={() => setIsEditOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[14px] font-semibold transition-colors hover:border-accent/50 hover:text-accent">
                        <Pencil size={14} /> Редактировать
                      </button>
                    } />
                    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
                      <div>
                        <div className="flex h-[92px] w-[92px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-white">
                          {backendUser?.avatar_url ? <img src={backendUser.avatar_url} alt="" className="h-full w-full object-cover" /> : <Building2 size={34} />}
                        </div>
                        <h2 className="mt-4 break-words font-heading text-[22px] font-bold">{backendUser?.full_name || "Компания"}</h2>
                        <div className="mt-1 truncate text-[14px] text-ink-4">{backendUser?.email}</div>
                        {backendUser?.website ? (
                          <a href={backendUser.website} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-[15px] font-semibold text-accent hover:underline">
                            <Globe size={15} /> Сайт компании <ExternalLink size={13} />
                          </a>
                        ) : (
                          <div className="mt-3 text-[14px] text-ink-4">Сайт не указан</div>
                        )}
                      </div>
                      <div>
                        <Label>О компании</Label>
                        <p className="text-[16px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
                          {backendUser?.bio || "Расскажите о компании: продукт, стек, размер команды и чем предстоит заниматься инженерам."}
                        </p>
                      </div>
                    </div>

                    <div className="mt-8 border-t border-line pt-6">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <Label>Тариф и баланс</Label>
                        <button onClick={() => navigate("/pricing")} className="h-9 rounded-[10px] border border-line bg-surface px-4 text-[14px] font-semibold transition-colors hover:border-accent/50 hover:text-accent">
                          {plan ? "Сменить тариф" : "Выбрать тариф"}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
                        <div>
                          <div className="mb-1 text-[14px] text-ink-4">Тестов доступно</div>
                          <div className="font-heading text-[30px] font-extrabold leading-none">{isEnterprise ? "∞" : verificationsLeft ?? 0}</div>
                        </div>
                        <div>
                          <div className="mb-1 text-[14px] text-ink-4">Токенов доступно</div>
                          <div className="font-heading text-[30px] font-extrabold leading-none">{backendUser?.tokens === null ? "∞" : backendUser?.tokens ?? 0}</div>
                        </div>
                        <div>
                          <div className="mb-1 text-[14px] text-ink-4">Тариф</div>
                          <div className="text-[19px] font-semibold capitalize">{plan || "не выбран"}</div>
                        </div>
                        <div>
                          <div className="mb-1 text-[14px] text-ink-4">Действует до</div>
                          <div className="text-[19px] font-semibold">{backendUser?.subscription_until ? new Date(backendUser.subscription_until).toLocaleDateString("ru-RU") : "—"}</div>
                        </div>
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
                      <p className="mt-3 text-[14px] leading-relaxed text-ink-4">Удаление необратимо: профиль, вакансии и отклики будут стёрты.</p>
                    </div>
                  </div>
                )}

                {tab === "jobs" && (
                  <div>
                    <Head title="Вакансии и кейсы" right={
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="text-[14.5px] text-ink-3">
                          <b className="text-ink">{jobs.length}</b> вакансий · <b className="text-ink">{cases.length}</b> кейсов
                        </span>
                        <button onClick={() => { if (activeWorkType === "vacancies") { setEditingJob(null); setIsJobOpen(true); } else setIsCaseOpen(true); }}
                          className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-accent px-4 text-[14px] font-semibold text-white transition-colors hover:bg-accent-2">
                          <Plus size={15} /> Создать
                        </button>
                      </div>
                    } />
                    <div className="mb-5 inline-flex rounded-[10px] border border-line bg-surface p-1">
                      {(["vacancies", "cases"] as const).map((t) => (
                        <button key={t} onClick={() => setActiveWorkType(t)}
                          className={`rounded-[8px] px-4 py-1.5 text-[14px] font-semibold transition-colors ${activeWorkType === t ? "bg-accent text-white" : "text-ink-3 hover:text-ink"}`}>
                          {t === "vacancies" ? "Вакансии" : "Кейсы"}
                        </button>
                      ))}
                    </div>

                    {currentList.length > 0 ? (
                      <div className="divide-y divide-line border-t border-line">
                        {currentList.map((job: any) => (
                          <div key={job.id}
                            onClick={() => { job.is_external ? navigate(`/dashboard/vacancy/${job.id}`, { state: { title: job.title } }) : pickJob(job); }}
                            className="group flex cursor-pointer items-start justify-between gap-4 py-4">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[16px] font-semibold transition-colors group-hover:text-accent">{job.title}</span>
                                {job.type === "case" && <span className="rounded-[8px] bg-accent-soft px-2 py-0.5 text-[13.5px] font-bold text-accent">Кейс</span>}
                                {job.is_external && <span className="rounded-[8px] border border-line bg-surface-2 px-2 py-0.5 text-[13.5px] font-bold text-ink-3">Внешняя</span>}
                              </div>
                              <p className="mt-1 line-clamp-1 text-[14.5px] text-ink-3">{job.description}</p>
                              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-ink-4">
                                {job.stack && <span>{job.stack}</span>}
                                {job.level && <span>· {job.level}</span>}
                                {job.format && <span>· {job.format}</span>}
                                {job.languages && <span className="max-w-[260px] truncate">· {job.languages}</span>}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-3">
                              {job.salary && <span className="whitespace-nowrap text-[15px] font-bold text-accent">{formatSalary(job.salary)}</span>}
                              <div className="flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                                <button onClick={(e) => { e.stopPropagation(); setEditingJob(job); job.type === "case" ? setIsCaseOpen(true) : setIsJobOpen(true); }} aria-label="Редактировать"
                                  className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-line bg-surface text-ink-2 hover:border-accent/50 hover:text-accent"><Pencil size={14} /></button>
                                <button onClick={(e) => { e.stopPropagation(); setJobToDelete(job.id); }} aria-label="Удалить"
                                  className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-line bg-surface text-ink-2 hover:border-warn/50 hover:text-warn"><Trash2 size={14} /></button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[15px] text-ink-3">
                        {activeWorkType === "vacancies" ? "Пока нет вакансий." : "Пока нет кейсов."}{" "}
                        <button onClick={() => { setEditingJob(null); activeWorkType === "vacancies" ? setIsJobOpen(true) : setIsCaseOpen(true); }} className="font-semibold text-accent hover:underline">Создать</button>
                      </p>
                    )}
                  </div>
                )}

                {tab === "candidates" && (
                  <div>
                    <Head title="Поиск кандидатов" right={
                      selected.length > 0 ? (
                        <button onClick={() => setIsCompareOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[14px] font-semibold text-accent transition-colors hover:border-accent/50">
                          <Scale size={15} /> Сравнить ({selected.length})
                        </button>
                      ) : undefined
                    } />
                    <div className="mb-4 flex flex-wrap items-center gap-3">
                      <div className="inline-flex rounded-[10px] border border-line bg-surface p-1">
                        {(["vacancies", "cases"] as const).map((t) => (
                          <button key={t} onClick={() => { setFilterType(t); setSelectedJobId(""); }}
                            className={`rounded-[8px] px-3.5 py-1.5 text-[14px] font-semibold transition-colors ${filterType === t ? "bg-accent text-white" : "text-ink-3 hover:text-ink"}`}>
                            {t === "vacancies" ? "Вакансии" : "Кейсы"}
                          </button>
                        ))}
                      </div>
                      {(filterGrade || filterStack || filterLang || selectedJobId) && (
                        <button onClick={resetFilters} className="inline-flex items-center gap-1.5 text-[14px] text-ink-3 transition-colors hover:text-ink">
                          <X size={14} /> Сбросить
                        </button>
                      )}
                    </div>
                    <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <Select value={selectedJobTitle} options={filteredJobs.map((j: any) => ({ value: j.id, label: j.title }))}
                        onChange={(v: string) => { v ? pickJob(filteredJobs.find((j: any) => j.id === v)) : resetFilters(); }}
                        open={openJob} setOpen={(v: boolean) => { setOpenJob(v); setOpenGrade(false); setOpenStack(false); setOpenLang(false); }}
                        placeholder={filterType === "vacancies" ? "Все вакансии" : "Все кейсы"} />
                      <Select value={filterStack} options={STACKS.map((s) => ({ value: s, label: s }))}
                        onChange={(v: string) => { setFilterStack(v); setFilterLang(""); }}
                        open={openStack} setOpen={(v: boolean) => { setOpenStack(v); setOpenJob(false); setOpenGrade(false); setOpenLang(false); }} placeholder="Все стеки" />
                      <Select value={filterGrade} options={["Junior", "Middle", "Senior"].map((g) => ({ value: g, label: g }))}
                        onChange={setFilterGrade} open={openGrade}
                        setOpen={(v: boolean) => { setOpenGrade(v); setOpenJob(false); setOpenStack(false); setOpenLang(false); }} placeholder="Все уровни" />
                      <Select value={filterLang} options={availableLangs.map((l) => ({ value: l, label: l.toUpperCase() }))}
                        onChange={setFilterLang} open={openLang}
                        setOpen={(v: boolean) => { setOpenLang(v); setOpenJob(false); setOpenStack(false); setOpenGrade(false); }} placeholder="Все языки" />
                    </div>

                    <div className="mb-2 border-b border-line pb-3 text-[14.5px] text-ink-4">Найдено: {candidates.length}</div>
                    {loadingCandidates ? (
                      <p className="py-8 text-[15px] text-ink-3">Загрузка базы инженеров…</p>
                    ) : candidates.length > 0 ? (
                      <>
                        <div className="divide-y divide-line">
                          {candidates.slice(0, 10).map((c: any) => {
                            const sel = selected.includes(c.id);
                            return (
                              <div key={c.id} className="flex items-start gap-3.5 py-4">
                                {!c.is_unlocked ? (
                                  <button onClick={() => toggleSelect(c.id)} aria-label="Выбрать" className="mt-1 text-ink-4 transition-colors hover:text-accent">
                                    {sel ? <CheckSquare size={20} className="text-accent" /> : <Square size={20} />}
                                  </button>
                                ) : <span className="mt-1 flex w-5 justify-center text-ink-4"><Check size={17} /></span>}
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button onClick={() => navigate(`/profile/${c.id}`)} className={`truncate text-[16px] font-semibold transition-colors ${c.is_unlocked ? "text-ink-3" : "hover:text-accent"}`}>{c.full_name}</button>
                                    <span className="inline-flex items-center gap-1 rounded-[8px] bg-accent-soft px-2 py-0.5 text-[13.5px] font-bold text-accent"><ShieldCheck size={11} />{c.final_grade}</span>
                                    {c.is_unlocked && <span className="rounded-[8px] border border-line bg-surface-2 px-2 py-0.5 text-[13.5px] font-semibold text-ink-3">Чат открыт</span>}
                                  </div>
                                  <div className="mt-1 text-[14px] text-ink-4">Совпадение: {c.match_score}%</div>
                                </div>
                                <div className="flex shrink-0 items-center gap-3">
                                  <span className={`whitespace-nowrap text-[15px] font-bold ${c.is_unlocked ? "text-ink-4" : "text-accent"}`}>~{c.estimated_salary?.toLocaleString("ru-RU")} ₽</span>
                                  {c.is_unlocked ? (
                                    <button onClick={async () => { try { const r = await chatApi.startChat(c.id); navigate(`/messages?chat=${r.data.conversation_id}`); } catch (e: any) { toast(e.message || "Ошибка чата"); } }}
                                      className="h-9 rounded-[10px] border border-line bg-surface px-4 text-[14px] font-semibold text-ink-2 transition-colors hover:border-accent/50 hover:text-ink">В чат</button>
                                  ) : (
                                    <button onClick={() => setHireCandidate({ ...c, token_cost: c.final_grade === "Senior" ? 350 : c.final_grade === "Middle" ? 200 : 100 })}
                                      className="h-9 rounded-[10px] bg-accent px-4 text-[14px] font-semibold text-white transition-colors hover:bg-accent-2">Нанять</button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {candidates.length > 10 && (
                          <button onClick={() => navigate(`/search?type=candidates${selectedJobId ? `&job_id=${selectedJobId}` : ""}`)}
                            className="mt-4 text-[15px] font-semibold text-ink-3 transition-colors hover:text-accent">Показать всех ({candidates.length})</button>
                        )}
                      </>
                    ) : <p className="py-8 text-[15px] text-ink-3">Кандидаты не найдены — измените фильтры.</p>}
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {isEditOpen && <EditCompanyModal onClose={() => setIsEditOpen(false)} backendUser={backendUser} onRefresh={onRefresh} />}
      {isCaseOpen && <CreateCaseModal onClose={() => setIsCaseOpen(false)} backendUser={backendUser} onRefresh={onRefresh} />}
      {isJobOpen && <CreateJobModal onClose={() => setIsJobOpen(false)} backendUser={backendUser} onRefresh={() => { setIsJobOpen(false); onRefresh(); }} jobToEdit={editingJob} />}
      {isCompareOpen && <CompareCandidatesModal candidates={candidates.filter((c) => selected.includes(c.id))} onClose={() => setIsCompareOpen(false)} />}
      {hireCandidate && <HireConfirmModal candidate={hireCandidate} onClose={() => setHireCandidate(null)} onConfirm={confirmHire} loading={isHiring} />}

      {isDeleteOpen && (
        <Modal onClose={() => setIsDeleteOpen(false)} size="sm">
          <div className="p-6 sm:p-7">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-surface-2 text-warn"><AlertTriangle size={26} /></div>
            <h3 className="mb-2 text-center font-heading text-[19px] font-bold">Удалить аккаунт?</h3>
            <p className="mb-6 text-center text-[14.5px] leading-relaxed text-ink-2">Действие необратимо. Профиль, вакансии и отклики будут удалены.</p>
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
        {jobToDelete && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[3px]">
            <motion.div initial={{ scale: 0.95, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="w-full max-w-md rounded-[14px] border border-line bg-surface p-6 sm:p-8">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-surface-2 text-warn"><AlertTriangle size={26} /></div>
              <h3 className="mb-2 text-center font-heading text-[19px] font-bold">Удалить вакансию?</h3>
              <p className="mb-6 text-center text-[14.5px] leading-relaxed text-ink-2">Все отклики и данные этой вакансии будут удалены безвозвратно.</p>
              <div className="flex gap-3">
                <button onClick={() => setJobToDelete(null)} className="flex-1 rounded-[10px] border border-line py-2.5 font-semibold transition-colors hover:bg-surface-2">Отмена</button>
                <button onClick={confirmDeleteJob} className="flex-1 rounded-[10px] bg-ink py-2.5 font-semibold text-bg transition-opacity hover:opacity-90">Да, удалить</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
