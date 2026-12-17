import {
  useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Building2, Plus, Pencil, Briefcase, Users, Globe, ShieldCheck, Scale, CheckSquare, Square, Search, ChevronDown, Check, Database, X, Trash2, AlertTriangle, ExternalLink, Layers, LogOut,
} from "lucide-react";
import { EditCompanyModal } from "@/components/modals/EditCompanyModal";
import { CreateJobModal } from "@/components/modals/CreateJobModal";
import { CreateCaseModal } from "@/components/modals/CreateCaseModal";
import { CompareCandidatesModal } from "@/components/modals/CompareCandidatesModal";
import { HireConfirmModal } from "@/components/modals/HireConfirmModal";
import { authApi, companyApi, chatApi } from "@/api";
import { Modal } from "@/components/ui/Modal";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";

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
  { id: "profile", label: "Профиль компании", icon: Building2 },
  { id: "jobs", label: "Вакансии и кейсы", icon: Briefcase },
  { id: "candidates", label: "Поиск кандидатов", icon: Users },
];

function SectionHead({ icon: Icon, title, right }: { icon?: any; title: string; right?: any }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 mb-6">
      <h3 className="flex items-center gap-2.5 font-heading text-[15px] font-bold uppercase tracking-[0.14em] text-ink-2">
        {Icon && <Icon size={17} className="text-accent" />}{title}
      </h3>
      {right}
    </div>
  );
}

function Select({ value, options, onChange, open, setOpen, placeholder }: any) {
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-left text-[13.5px] transition-colors hover:border-accent/50">
        <span className={`truncate ${value ? "text-ink" : "text-ink-4"}`}>{value || placeholder}</span>
        <ChevronDown size={15} className={`shrink-0 text-ink-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-60 overflow-y-auto rounded-[10px] border border-line bg-surface py-1 shadow-lg">
            <button onClick={() => { onChange(""); setOpen(false); }}
              className="flex w-full items-center justify-between px-3.5 py-2 text-[13px] text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink">
              {placeholder}{!value && <Check size={13} className="text-accent" />}
            </button>
            {options.map((o: any) => (
              <button key={o.value} onClick={() => { onChange(o.value); setOpen(false); }}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-[13px] text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink">
                <span className="truncate">{o.label}</span>{value === o.value && <Check size={13} className="shrink-0 text-accent" />}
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


  const [candidates, setCandidates] = useState<any[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(true);
  const [filterGrade, setFilterGrade] = useState("");
  const [filterStack, setFilterStack] = useState("");
  const [filterLang, setFilterLang] = useState("");
  const [filterType, setFilterType] = useState<"vacancies" | "cases">("vacancies");
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [openGrade, setOpenGrade] = useState(false);
  const [openStack, setOpenStack] = useState(false);
  const [openLang, setOpenLang] = useState(false);
  const [openJob, setOpenJob] = useState(false);
  const [selectedCandidates, setSelectedCandidates] = useState<any[]>([]);

  const backendUserStore = useAppStore((s) => s.backendUser);
  const plan = backendUser?.plan ?? backendUserStore?.plan;
  const verificationsLeft = backendUser?.verifications_left ?? backendUserStore?.verifications_left;
  const isEnterprise = plan === "enterprise";
  const allJobs = backendUser?.job_postings || [];
  const jobs = allJobs.filter((j: any) => j.type !== "case");
  const cases = allJobs.filter((j: any) => j.type === "case");
  const currentList = activeWorkType === "vacancies" ? jobs : cases;
  const filteredJobs = filterType === "vacancies" ? jobs.filter((j: any) => !j.is_external) : cases;
  const availableLangs = filterStack ? STACK_LANGS[filterStack] || ALL_LANGS : ALL_LANGS;
  const selectedJobTitle = jobs.find((j: any) => j.id === selectedJobId)?.title || "";

  const fetchCandidates = () => {
    setLoadingCandidates(true);
    authApi.searchCandidates({ grade: filterGrade, stack: filterStack, language: filterLang, job_id: selectedJobId })
      .then((res) => { setCandidates(res.data || []); setLoadingCandidates(false); })
      .catch((err) => { console.error("Ошибка загрузки кандидатов:", err); setCandidates([]); setLoadingCandidates(false); });
  };

  useEffect(() => {
    if (tab === "candidates") fetchCandidates();
  }, [filterGrade, filterStack, filterLang, selectedJobId, tab]);

  const handleJobClick = (job: any) => {
    setSelectedJobId(job.id);
    setFilterStack(job.stack || "");
    setFilterGrade(job.level || "");
    setTab("candidates");
  };
  const resetFilters = () => { setFilterStack(""); setFilterGrade(""); setFilterLang(""); setSelectedJobId(""); };
  const toggleSelect = (id: any) => {
    if (selectedCandidates.includes(id)) setSelectedCandidates((p) => p.filter((c) => c !== id));
    else {
      if (selectedCandidates.length >= 3) { toast("Можно сравнивать не более 3-х кандидатов"); return; }
      setSelectedCandidates((p) => [...p, id]);
    }
  };
  const candidatesToCompare = candidates.filter((c) => selectedCandidates.includes(c.id));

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

  const handleJobCreated = () => {
    setIsJobOpen(false);
    onRefresh();
    if (activeWorkType !== "cases") setTab("candidates");
  };

  const formatSalary = (val: string) => {
    if (!val) return "";
    if (val.toLowerCase().includes("договоренности")) return val;
    const n = val.match(/\d+/g);
    if (n && n.length >= 2) return `от ${parseInt(n[0]).toLocaleString("ru-RU")} до ${parseInt(n[1]).toLocaleString("ru-RU")} ₽`;
    if (n && n.length === 1) return `от ${parseInt(n[0]).toLocaleString("ru-RU")} ₽`;
    return val;
  };

  return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-6 md:py-10">
        <div className="mb-8 border-b border-line pb-5">
          <h1 className="font-heading text-[26px] md:text-[32px] font-bold tracking-tight">Кабинет компании</h1>
          <p className="text-[14.5px] text-ink-3 mt-1">Управление вакансиями и поиск проверенных инженеров</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-8 lg:gap-14">
          {/* ЛЕВОЕ МЕНЮ */}
          <aside className="lg:sticky lg:top-8 self-start">
            <div className="mb-6 px-1">
              <div className="font-heading text-[17px] font-bold truncate">{backendUser?.full_name || "Компания"}</div>
              <div className="text-[13.5px] text-ink-4 truncate">{backendUser?.email || ""}</div>
            </div>
            <nav className="space-y-1">
              {TABS.map((t) => {
                const on = tab === t.id;
                return (
                  <button key={t.id} onClick={() => setTab(t.id)}
                    className={`relative w-full flex items-center gap-3 px-4 py-3 text-[15.5px] font-semibold transition-colors ${on ? "text-ink" : "text-ink-3 hover:text-ink"}`}>
                    {on && (
                      <>
                        <motion.span layoutId="c-tab-bg" className="absolute inset-0 rounded-[10px] bg-surface/70" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                        <motion.span layoutId="c-tab-bar" className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-accent" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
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
                    <SectionHead title="О компании" right={
                      <button onClick={() => setIsEditOpen(true)} className="h-9 px-4 rounded-[10px] border border-line bg-surface text-[13.5px] font-semibold inline-flex items-center gap-2 hover:text-accent hover:border-accent/50 transition-colors">
                        <Pencil size={13} /> Редактировать
                      </button>
                    } />
                    <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-10 lg:gap-14 items-start">
                      <div>
                        <div className="w-[96px] h-[96px] rounded-full overflow-hidden bg-accent flex items-center justify-center text-white shrink-0">
                          {backendUser?.avatar_url ? <img src={backendUser.avatar_url} alt="" className="w-full h-full object-cover" /> : <Building2 size={34} />}
                        </div>
                        <h2 className="font-heading text-[22px] font-bold mt-4 break-words">{backendUser?.full_name || "Компания"}</h2>
                        <div className="text-[13.5px] text-ink-4 mt-1 truncate">{backendUser?.email}</div>
                        {backendUser?.website ? (
                          <a href={backendUser.website} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-[14px] font-semibold text-accent hover:underline">
                            <Globe size={14} /> Сайт компании <ExternalLink size={12} />
                          </a>
                        ) : (
                          <div className="mt-3 text-[13.5px] text-ink-4">Сайт не указан — добавьте его в редактировании профиля</div>
                        )}
                      </div>
                      <div>
                        <div className="text-[12px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-3">Описание</div>
                        <p className="text-[16px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
                          {backendUser?.bio || "Расскажите о компании: продукт, стек, размер команды и чем предстоит заниматься инженерам."}
                        </p>
                      </div>
                    </div>

                    <div className="mt-12">
                      <SectionHead icon={Database} title="Тариф и баланс" right={
                        <button onClick={() => navigate("/pricing")} className="h-9 px-4 rounded-[10px] border border-line bg-surface text-[13.5px] font-semibold hover:text-accent hover:border-accent/50 transition-colors">
                          {plan ? "Сменить тариф" : "Выбрать тариф"}
                        </button>
                      } />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-14 gap-y-7">
                        <div>
                          <div className="text-[13.5px] text-ink-4 mb-1">Доступно тестов</div>
                          <div className="font-heading text-[26px] font-extrabold leading-none">{isEnterprise ? "∞" : verificationsLeft ?? 0}</div>
                        </div>
                        <div>
                          <div className="text-[13.5px] text-ink-4 mb-1">Доступно токенов</div>
                          <div className="font-heading text-[26px] font-extrabold leading-none">{backendUser?.tokens === null ? "∞" : backendUser?.tokens ?? 0}</div>
                        </div>
                        <div>
                          <div className="text-[13.5px] text-ink-4 mb-1">Текущий тариф</div>
                          <div className="text-[18px] font-semibold capitalize">{plan || "не выбран"}</div>
                        </div>
                        <div>
                          <div className="text-[13.5px] text-ink-4 mb-1">Подписка действует до</div>
                          <div className="text-[18px] font-semibold">{backendUser?.subscription_until ? new Date(backendUser.subscription_until).toLocaleDateString("ru-RU") : "—"}</div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-12">
                      <SectionHead icon={Layers} title="Активность" />
                      <div className="grid grid-cols-2 gap-12">
                        <div>
                          <div className="text-[13.5px] text-ink-4 mb-1">Вакансий опубликовано</div>
                          <div className="font-heading text-[38px] font-extrabold leading-none">{jobs.length}</div>
                        </div>
                        <div>
                          <div className="text-[13.5px] text-ink-4 mb-1">Кейсов создано</div>
                          <div className="font-heading text-[38px] font-extrabold leading-none">{cases.length}</div>
                        </div>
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

                {tab === "jobs" && (
                  <div>
                    <SectionHead title="Вакансии и кейсы" right={
                      <button onClick={() => { if (activeWorkType === "vacancies") { setEditingJob(null); setIsJobOpen(true); } else setIsCaseOpen(true); }}
                        className="h-9 px-4 rounded-[10px] bg-accent text-white text-[13.5px] font-semibold inline-flex items-center gap-2 hover:bg-accent-2 transition-colors">
                        <Plus size={14} /> Создать {activeWorkType === "vacancies" ? "вакансию" : "кейс"}
                      </button>
                    } />
                    <div className="mb-6 inline-flex rounded-[10px] border border-line bg-surface p-1">
                      {(["vacancies", "cases"] as const).map((t) => (
                        <button key={t} onClick={() => setActiveWorkType(t)}
                          className={`px-4 py-1.5 rounded-[8px] text-[13px] font-semibold transition-colors ${activeWorkType === t ? "bg-accent text-white" : "text-ink-3 hover:text-ink"}`}>
                          {t === "vacancies" ? "Вакансии" : "Кейсы"}
                        </button>
                      ))}
                    </div>

                    {currentList.length > 0 ? (
                      <div className="divide-y divide-line border-t border-line">
                        {currentList.map((job: any) => (
                          <div key={job.id} onClick={() => { job.is_external ? navigate(`/dashboard/vacancy/${job.id}`, { state: { title: job.title } }) : handleJobClick(job); }}
                            className="group flex items-start justify-between gap-4 py-4 cursor-pointer">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[15.5px] group-hover:text-accent transition-colors">{job.title}</span>
                                {job.type === "case" && <span className="text-[10.5px] px-2 py-0.5 rounded-[8px] bg-accent-soft text-accent font-bold">Кейс</span>}
                                {job.is_external && <span className="text-[10.5px] px-2 py-0.5 rounded-[8px] bg-surface-2 border border-line text-ink-3 font-bold">Внешняя</span>}
                              </div>
                              <p className="text-[13.5px] text-ink-3 line-clamp-1 mt-1">{job.description}</p>
                              <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-ink-4">
                                {job.stack && <span>{job.stack}</span>}
                                {job.level && <span>· {job.level}</span>}
                                {job.format && <span>· {job.format}</span>}
                                {job.languages && <span className="truncate max-w-[240px]">· {job.languages}</span>}
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              {job.salary && <span className="font-bold text-[14.5px] text-accent whitespace-nowrap">{formatSalary(job.salary)}</span>}
                              <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={(e) => { e.stopPropagation(); setEditingJob(job); job.type === "case" ? setIsCaseOpen(true) : setIsJobOpen(true); }} aria-label="Редактировать"
                                  className="w-8 h-8 rounded-[8px] border border-line bg-surface text-ink-2 hover:text-accent hover:border-accent/50 flex items-center justify-center"><Pencil size={13} /></button>
                                <button onClick={(e) => { e.stopPropagation(); setJobToDelete(job.id); }} aria-label="Удалить"
                                  className="w-8 h-8 rounded-[8px] border border-line bg-surface text-ink-2 hover:text-warn hover:border-warn/50 flex items-center justify-center"><Trash2 size={13} /></button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[14.5px] text-ink-3">
                        {activeWorkType === "vacancies" ? "Пока нет вакансий." : "Пока нет кейсов."}{" "}
                        <button onClick={() => { setEditingJob(null); activeWorkType === "vacancies" ? setIsJobOpen(true) : setIsCaseOpen(true); }} className="text-accent font-semibold hover:underline">Создать</button>
                      </p>
                    )}
                  </div>
                )}

                {tab === "candidates" && (
                  <div>
                    <SectionHead icon={Search} title="Поиск кандидатов" right={
                      selectedCandidates.length > 0 ? (
                        <button onClick={() => setIsCompareOpen(true)} className="h-9 px-4 rounded-[10px] border border-line bg-surface text-[13.5px] font-semibold inline-flex items-center gap-2 text-accent hover:border-accent/50 transition-colors">
                          <Scale size={14} /> Сравнить ({selectedCandidates.length})
                        </button>
                      ) : undefined
                    } />

                    <div className="mb-5 flex flex-wrap items-center gap-3">
                      <div className="inline-flex rounded-[10px] border border-line bg-surface p-1">
                        {(["vacancies", "cases"] as const).map((t) => (
                          <button key={t} onClick={() => { setFilterType(t); setSelectedJobId(""); }}
                            className={`px-3.5 py-1.5 rounded-[8px] text-[13px] font-semibold transition-colors ${filterType === t ? "bg-accent text-white" : "text-ink-3 hover:text-ink"}`}>
                            {t === "vacancies" ? "Вакансии" : "Кейсы"}
                          </button>
                        ))}
                      </div>
                      {(filterGrade || filterStack || filterLang || selectedJobId) && (
                        <button onClick={resetFilters} className="text-[13px] text-ink-3 hover:text-ink inline-flex items-center gap-1.5 transition-colors">
                          <X size={13} /> Сбросить фильтры
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
                      <Select value={selectedJobTitle} options={filteredJobs.map((j: any) => ({ value: j.id, label: j.title }))}
                        onChange={(v: string) => { v ? handleJobClick(filteredJobs.find((j: any) => j.id === v)) : resetFilters(); }}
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

                    <div className="text-[13.5px] text-ink-4 border-b border-line pb-3 mb-2">Найдено кандидатов: {candidates.length}</div>

                    {loadingCandidates ? (
                      <p className="text-[14.5px] text-ink-3 py-8">Загрузка базы инженеров…</p>
                    ) : candidates.length > 0 ? (
                      <>
                        <div className="divide-y divide-line">
                          {candidates.slice(0, 10).map((cand: any) => {
                            const sel = selectedCandidates.includes(cand.id);
                            return (
                              <div key={cand.id} className="flex items-start gap-3.5 py-4">
                                {!cand.is_unlocked ? (
                                  <button onClick={() => toggleSelect(cand.id)} aria-label="Выбрать для сравнения" className="mt-1 text-ink-4 hover:text-accent transition-colors">
                                    {sel ? <CheckSquare size={19} className="text-accent" /> : <Square size={19} />}
                                  </button>
                                ) : (
                                  <span className="mt-1 w-[19px] flex justify-center text-ink-4"><Check size={16} /></span>
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button onClick={() => navigate(`/profile/${cand.id}`)} className={`font-semibold text-[15.5px] truncate transition-colors ${cand.is_unlocked ? "text-ink-3" : "hover:text-accent"}`}>
                                      {cand.full_name}
                                    </button>
                                    <span className="inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-[8px] bg-accent-soft text-accent font-bold">
                                      <ShieldCheck size={10} /> {cand.final_grade}
                                    </span>
                                    {cand.is_unlocked && <span className="text-[10.5px] px-2 py-0.5 rounded-[8px] bg-surface-2 border border-line text-ink-3 font-semibold">Чат открыт</span>}
                                  </div>
                                  <div className="text-[13px] text-ink-4 mt-1">Совпадение с вакансией: {cand.match_score}%</div>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className={`font-bold text-[14.5px] whitespace-nowrap ${cand.is_unlocked ? "text-ink-4" : "text-accent"}`}>
                                    ~{cand.estimated_salary?.toLocaleString("ru-RU")} ₽
                                  </span>
                                  {cand.is_unlocked ? (
                                    <button onClick={async () => { try { const r = await chatApi.startChat(cand.id); navigate(`/messages?chat=${r.data.conversation_id}`); } catch (e: any) { toast(e.message || "Ошибка открытия чата"); } }}
                                      className="h-9 px-4 rounded-[10px] border border-line bg-surface text-[13px] font-semibold text-ink-2 hover:text-ink hover:border-accent/50 transition-colors">В чат</button>
                                  ) : (
                                    <button onClick={() => setHireCandidate({ ...cand, token_cost: cand.final_grade === "Senior" ? 350 : cand.final_grade === "Middle" ? 200 : 100 })}
                                      className="h-9 px-4 rounded-[10px] bg-accent text-white text-[13px] font-semibold hover:bg-accent-2 transition-colors">Нанять</button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {candidates.length > 10 && (
                          <button onClick={() => navigate(`/search?type=candidates${selectedJobId ? `&job_id=${selectedJobId}` : ""}`)}
                            className="mt-4 text-[14px] font-semibold text-ink-3 hover:text-accent transition-colors">
                            Показать всех ({candidates.length})
                          </button>
                        )}
                      </>
                    ) : (
                      <p className="text-[14.5px] text-ink-3 py-8">Кандидаты не найдены — попробуйте изменить фильтры.</p>
                    )}
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {isEditOpen && <EditCompanyModal onClose={() => setIsEditOpen(false)} backendUser={backendUser} onRefresh={onRefresh} />}
      {isCaseOpen && <CreateCaseModal onClose={() => setIsCaseOpen(false)} backendUser={backendUser} onRefresh={onRefresh} />}
      {isJobOpen && <CreateJobModal onClose={() => setIsJobOpen(false)} backendUser={backendUser} onRefresh={handleJobCreated} jobToEdit={editingJob} />}
      {isCompareOpen && <CompareCandidatesModal candidates={candidatesToCompare} onClose={() => setIsCompareOpen(false)} />}
      {hireCandidate && <HireConfirmModal candidate={hireCandidate} onClose={() => setHireCandidate(null)} onConfirm={confirmHire} loading={isHiring} />}

      <AnimatePresence>
        {jobToDelete && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-[3px] p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="w-full max-w-md rounded-[14px] border border-line bg-surface p-6 sm:p-8">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-surface-2 text-warn"><AlertTriangle size={26} /></div>
              <h3 className="font-heading text-[19px] font-bold text-center mb-2">Удалить вакансию?</h3>
              <p className="text-[14px] text-ink-2 text-center leading-relaxed mb-6">
                Действие необратимо: все отклики и данные, связанные с этой вакансией, будут удалены.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setJobToDelete(null)} className="flex-1 py-2.5 rounded-[10px] border border-line font-semibold hover:bg-surface-2 transition-colors">Отмена</button>
                <button onClick={confirmDeleteJob} className="flex-1 py-2.5 rounded-[10px] bg-ink text-bg font-semibold hover:opacity-90 transition-opacity">Да, удалить</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
