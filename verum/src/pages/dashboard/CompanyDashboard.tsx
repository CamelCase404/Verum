import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
    Building2,
    Plus,
    Pencil,
    Briefcase,
    Users,
    Globe,
    ShieldCheck,
    Scale,
    CheckSquare,
    Square,
    Star,
    Search,
    ChevronDown,
    Check,
    Layers,
    Database,
    X,
    Trash2,
    AlertTriangle,
} from "lucide-react";
import { EditCompanyModal } from "@/components/modals/EditCompanyModal";
import { CreateJobModal } from "@/components/modals/CreateJobModal";
import { CreateCaseModal } from "@/components/modals/CreateCaseModal";
import { CompareCandidatesModal } from "@/components/modals/CompareCandidatesModal";
import { HireConfirmModal } from "@/components/modals/HireConfirmModal";
import { authApi, companyApi, chatApi } from "@/api";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";

const STACKS = [
    "Mobile (iOS)", "Mobile (Android)", "Frontend", "Backend", "GameDev", "DevOps / SRE", "Data / ML",
];
const STACK_LANGS: Record<string, string[]> = {
    "Mobile (iOS)": ["swift", "objc", "swiftui", "uikit", "combine"],
    "Mobile (Android)": ["kotlin", "java", "compose", "coroutines"],
    "Frontend": ["html", "css", "js", "ts", "react", "vue", "svelte"],
    "Backend": ["python", "fastapi", "django", "go", "node", "java", "csharp", "next"],
    "GameDev": ["unity", "unreal", "godot"],
    "DevOps / SRE": ["docker", "k8s", "terraform", "ansible", "bash"],
    "Data / ML": ["python", "pandas", "pytorch", "tensorflow", "sql"]
};
const ALL_LANGS = Array.from(new Set(Object.values(STACK_LANGS).flat()));

export function CompanyDashboard({
    backendUser,
    onRefresh,
}: {
    backendUser: any;
    onRefresh: () => void;
}) {
    const navigate = useNavigate();
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isJobOpen, setIsJobOpen] = useState(false);
    const [isCaseOpen, setIsCaseOpen] = useState(false);
    const [activeWorkType, setActiveWorkType] = useState<"vacancies" | "cases">("vacancies");
    const [editingJob, setEditingJob] = useState<any>(null);
    const [isCompareOpen, setIsCompareOpen] = useState(false);
    const [hireCandidate, setHireCandidate] = useState<any>(null);
    const [isHiring, setIsHiring] = useState(false);
    const [jobToDelete, setJobToDelete] = useState<string | null>(null);

    const [activeTab, setActiveTab] = useState<"jobs" | "candidates">("jobs");

    const [candidates, setCandidates] = useState<any[]>([]);
    const [loadingCandidates, setLoadingCandidates] = useState(true);

    // Фильтры (языки убраны)
    const [filterGrade, setFilterGrade] = useState("");
    const [filterStack, setFilterStack] = useState("");
    const [filterLang, setFilterLang] = useState("");
    const [filterType, setFilterType] = useState<"vacancies" | "cases">("vacancies");
    const [selectedJobId, setSelectedJobId] = useState<string>("");

    // Дропдауны
    const [openGrade, setOpenGrade] = useState(false);
    const [openStack, setOpenStack] = useState(false);
    const [openLang, setOpenLang] = useState(false);
    const [openJob, setOpenJob] = useState(false);

    const [selectedCandidates, setSelectedCandidates] = useState<number[]>([]);

    const backendUserStore = useAppStore((s) => s.backendUser);
    const plan = backendUser?.plan ?? backendUserStore?.plan;
    const verificationsLeft = backendUser?.verifications_left ?? backendUserStore?.verifications_left;
    const isEnterprise = plan === "enterprise";

    const allJobs = backendUser?.job_postings || [];
    const jobs = allJobs.filter((j: any) => j.type !== "case");
    const cases = allJobs.filter((j: any) => j.type === "case");
    const currentList = activeWorkType === "vacancies" ? jobs : cases;
    const filteredJobs = filterType === "vacancies" ? jobs.filter((j: any) => !j.is_external) : cases;
    const availableLangs = filterStack ? (STACK_LANGS[filterStack] || ALL_LANGS) : ALL_LANGS;

    const fetchCandidates = () => {
        setLoadingCandidates(true);
        authApi
            .searchCandidates({
                grade: filterGrade,
                stack: filterStack,
                language: filterLang,
                job_id: selectedJobId,
            })
            .then((res) => {
                setCandidates(res.data || []);
                setLoadingCandidates(false);
            })
            .catch((err) => {
                console.error("Ошибка загрузки кандидатов:", err);
                setCandidates([]);
                setLoadingCandidates(false);
            });
    };

    useEffect(() => {
        if (activeTab === "candidates") {
            fetchCandidates();
        }
    }, [filterGrade, filterStack, filterLang, selectedJobId, activeTab]);

    const handleJobClick = (job: any) => {
        setSelectedJobId(job.id);
        setFilterStack(job.stack || "");
        setFilterGrade(job.level || "");
        setActiveTab("candidates");
    };

    const resetFilters = () => {
        setFilterStack("");
        setFilterGrade("");
        setSelectedJobId("");
    };

    const toggleSelect = (id: number) => {
        if (selectedCandidates.includes(id)) {
            setSelectedCandidates((prev) => prev.filter((c) => c !== id));
        } else {
            if (selectedCandidates.length >= 3) {
                toast("Можно сравнивать не более 3-х кандидатов");
                return;
            }
            setSelectedCandidates((prev) => [...prev, id]);
        }
    };

    const candidatesToCompare = candidates.filter((c) => selectedCandidates.includes(c.id));

    const handleHireClick = (cand: any) => {
        setHireCandidate(cand);
    };

    const confirmHire = async () => {
        if (!hireCandidate) return;
        setIsHiring(true);
        try {
            const res = await companyApi.hire(hireCandidate.id);
            // Помечаем кандидата как оплаченного, чтобы кнопка стала "В чат"
            setCandidates(prev => prev.map(c => 
                c.id === hireCandidate.id ? { ...c, is_unlocked: true } : c
            ));
            navigate(`/messages?chat=${res.data.conversation_id}`);
        } catch (e) {
            toast("Ошибка при создании чата");
        } finally {
            setIsHiring(false);
            setHireCandidate(null);
        }
    };

    const handleDeleteJob = (e: React.MouseEvent, jobId: string) => {
        e.stopPropagation();
        setJobToDelete(jobId);
    };

    const confirmDeleteJob = async () => {
        if (!jobToDelete) return;
        try {
            const updatedJobs = allJobs.filter((j: any) => j.id !== jobToDelete);
            await authApi.updateJobs(updatedJobs);
            toast("Вакансия удалена", "success");
            onRefresh();
        } catch (err) {
            toast("Ошибка при удалении", "error");
        } finally {
            setJobToDelete(null);
        }
    };

    const handleJobCreated = () => {
        setIsJobOpen(false);
        onRefresh();
        if (activeWorkType === "cases") {
            // Остаемся
        } else {
            setActiveTab("candidates");
        }
    };

    const selectedJobTitle = jobs.find((j: any) => j.id === selectedJobId)?.title || "Все вакансии";

    const formatSalary = (val: string) => {
        if (!val) return "";
        if (val.toLowerCase().includes("договоренности")) return val;
        const numbers = val.match(/\d+/g);
        if (numbers && numbers.length >= 2) {
            return `от ${parseInt(numbers[0]).toLocaleString('ru-RU')} до ${parseInt(numbers[1]).toLocaleString('ru-RU')} ₽`;
        } else if (numbers && numbers.length === 1) {
            return `от ${parseInt(numbers[0]).toLocaleString('ru-RU')} ₽`;
        }
        return val;
    };

    const CustomSelect = ({ value, options, onChange, open, setOpen, placeholder, icon: Icon }: any) => (
        <div className="relative w-full sm:w-auto flex-1 sm:flex-none">
            <button
                onClick={() => setOpen(!open)}
                className="w-full bg-bg-2 border border-line text-[13px] text-ink rounded-lg p-2.5 outline-none flex items-center justify-between gap-2 hover:border-line-2 transition-colors"
            >
                <span className="flex items-center gap-1.5 truncate">
                    {Icon && <Icon size={14} className="text-ink-3" />}
                    {value || placeholder}
                </span>
                <ChevronDown size={14} className={`transition-transform duration-200 shrink-0 ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div className="absolute top-full right-0 mt-1.5 w-full min-w-[140px] bg-surface border border-line rounded-xl shadow-xl z-50 py-1 overflow-hidden max-h-60 overflow-y-auto">
                    <button
                        onClick={() => { onChange(""); setOpen(false); }}
                        className="w-full text-left px-3.5 py-2 text-[13px] hover:bg-surface-2 flex items-center justify-between transition-colors text-ink-2"
                    >
                        Все {placeholder.toLowerCase().replace("все ", "")}
                        {value === "" && <Check size={14} className="text-accent" />}
                    </button>
                    {options.map((opt: any) => (
                        <button
                            key={opt.value}
                            onClick={() => { onChange(opt.value); setOpen(false); }}
                            className="w-full text-left px-3.5 py-2 text-[13px] hover:bg-surface-2 flex items-center justify-between transition-colors text-ink-2"
                        >
                            {opt.label}
                            {value === opt.value && <Check size={14} className="text-accent shrink-0" />}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );

    return (
        <div className="max-w-[1280px] w-full overflow-hidden mx-auto px-3 md:px-8 py-4 md:py-10 relative">
            
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 md:gap-6 mb-6 md:mb-10">
                <div>
                    <h1 className="text-2xl md:text-4xl font-semibold tracking-tight mb-1 md:mb-2">Кабинет компании</h1>
                    <p className="text-ink-2 text-[13px] md:text-[15px]">Управление вакансиями и поиск талантов</p>
                </div>
                
            </div>

            <div className="grid lg:grid-cols-[1fr_2fr] gap-4 md:gap-6">
                <div className="space-y-4 md:space-y-6 min-w-0">
                    <div className="bg-surface border border-line rounded-2xl p-4 md:p-6 shadow-sm relative group">
                        <button
                            onClick={() => setIsEditOpen(true)}
                            className="absolute top-3 right-3 md:top-4 md:right-4 w-7 h-7 md:w-8 md:h-8 rounded-full bg-surface-2 border border-line flex items-center justify-center text-ink-3 hover:text-accent transition-all z-10"
                        >
                            <Pencil size={12} />
                        </button>
                        
                        {/* Шапка профиля: аватар + имя */}
                        <div className="flex items-start gap-3 md:gap-4 mb-5 pr-10">
                            <div className="w-12 h-12 md:w-16 md:h-16 rounded-full flex items-center justify-center font-semibold text-base md:text-xl text-white shadow-md overflow-hidden bg-blue-500 shrink-0">
                                {backendUser?.avatar_url ? (
                                    <img src={backendUser.avatar_url} alt="Logo" className="w-full h-full object-cover" />
                                ) : (
                                    <Building2 size={24} />
                                )}
                            </div>
                            <div className="min-w-0 flex-1">
                                <h2 className="text-lg md:text-xl font-semibold break-words leading-tight">{backendUser?.full_name}</h2>
                                <p className="text-[12px] md:text-sm text-ink-3 truncate mt-0.5">{backendUser?.email}</p>
                            </div>
                        </div>

                        {/* Виджет баланса (Тесты + Токены + Кнопка) */}
                        <div className="grid grid-cols-2 gap-3 mb-5">
                            <div className="bg-surface-2 border border-line rounded-xl p-3 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center text-ink-3 shrink-0">
                                    <ShieldCheck size={20} />
                                </div>
                                <div>
                                    <div className="text-[10px] uppercase tracking-wider text-ink-3 font-semibold mb-0.5">Доступно тестов</div>
                                    <div className="text-[20px] font-bold text-ink leading-none">{isEnterprise ? "∞" : (verificationsLeft ?? 0)}</div>
                                </div>
                            </div>
                            
                            <div className="bg-surface-2 border border-line rounded-xl p-3 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center text-ink-3 shrink-0">
                                    <Database size={20} />
                                </div>
                                <div>
                                    <div className="text-[10px] uppercase tracking-wider text-ink-3 font-semibold mb-0.5">Доступно токенов</div>
                                    <div className="text-[20px] font-bold text-ink leading-none">{backendUser?.tokens === null ? "∞" : (backendUser?.tokens ?? 0)}</div>
                                </div>
                            </div>
                            
                            <div className="col-span-2 bg-surface-2 border border-line rounded-lg p-3 mb-2">
                                 <div className="text-[10px] uppercase tracking-wider text-ink-3 font-semibold mb-1">Текущий тариф</div>
                                 <div className="flex items-center justify-between">
                                     <div className="font-heading text-[18px] font-bold text-ink capitalize">{plan || "Не выбран"}</div>
                                     {backendUser?.subscription_until && (
                                         <div className="text-[11px] text-ink-3">до {new Date(backendUser.subscription_until).toLocaleDateString("ru-RU")}</div>
                                     )}
                                 </div>
                             </div>
                             <button
                                 onClick={() => navigate("/pricing")}
                                 className={`col-span-2 py-2.5 rounded-lg text-[13px] font-medium transition-all flex items-center justify-center border ${plan ? "bg-surface border-line text-ink hover:bg-surface-3" : "bg-accent border-accent text-white hover:bg-accent-2"}`}
                             >
                                 {plan ? "Сменить тариф" : "Выбрать тариф"}
                             </button>
                        </div>

                        <p className="text-[13px] md:text-[14px] text-ink-2 leading-relaxed break-words [overflow-wrap:anywhere] mb-4 md:mb-6">
                            {backendUser?.bio || "Добавьте описание вашей компании."}
                        </p>
                        
                        <div className="space-y-2 md:space-y-3">
                            <div className="flex justify-between text-[12px] md:text-sm items-center">
                                <span className="text-ink-3">Сайт</span>
                                {backendUser?.website ? (
                                    <a href={backendUser.website} target="_blank" rel="noreferrer" className="font-medium text-accent flex items-center gap-1">
                                        <Globe size={12} /> Перейти
                                    </a>
                                ) : (
                                    <span className="text-ink-3">Не указан</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="space-y-4 md:space-y-6 min-w-0">
                    <div className="flex bg-surface-2 border border-line rounded-xl p-1">
                        <button onClick={() => setActiveTab("jobs")} className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2 ${activeTab === "jobs" ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink"}`}>
                            <Briefcase size={16} /> Мои проекты
                        </button>
                        <button onClick={() => setActiveTab("candidates")} className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2 ${activeTab === "candidates" ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink"}`}>
                            <Users size={16} /> Поиск кандидатов
                        </button>
                    </div>

                    {activeTab === "jobs" && (
                        <div className="bg-surface border border-line rounded-2xl p-4 md:p-6 shadow-sm min-h-[300px]">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
                                <div className="flex bg-surface-2 border border-line rounded-xl p-1 w-full sm:w-auto overflow-x-auto custom-scrollbar">
                                    <button onClick={() => setActiveWorkType("vacancies")} className={`flex-1 sm:flex-none px-4 py-1.5 text-sm font-medium rounded-lg transition-all ${activeWorkType === "vacancies" ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink"}`}>Вакансии</button>
                                    <button onClick={() => setActiveWorkType("cases")} className={`flex-1 sm:flex-none px-4 py-1.5 text-sm font-medium rounded-lg transition-all ${activeWorkType === "cases" ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink"}`}>Кейсы</button>
                                </div>
                                <button
                                    onClick={() => { if (activeWorkType === "vacancies") { setEditingJob(null); setIsJobOpen(true); } else { setIsCaseOpen(true); } }}
                                    className="px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-accent-2 transition-colors w-full sm:w-auto justify-center"
                                >
                                    <Plus size={16} /> Создать {activeWorkType === "vacancies" ? "вакансию" : "кейс"}
                                </button>
                            </div>

                            {currentList.length > 0 ? (
                                <div className="grid sm:grid-cols-2 gap-4">
                                    {currentList.map((job: any) => (
                                        <div key={job.id} onClick={() => {
                if (job.is_external) {
                    navigate(`/dashboard/vacancy/${job.id}`, { state: { title: job.title } });
                } else {
                    handleJobClick(job);
                }
            }} className="relative p-4 border border-line rounded-xl bg-surface-2 flex flex-col justify-between hover:border-line-2 cursor-pointer transition-all group w-full min-w-0">
                                            <div className="absolute top-3 right-3 flex gap-1 z-10 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setEditingJob(job); if (job.type === "case") setIsCaseOpen(true); else setIsJobOpen(true); }}
                                                    className="p-1.5 text-ink-3 hover:text-accent hover:bg-accent/10 rounded transition-colors"
                                                    title="Редактировать"
                                                >
                                                    <Pencil size={14} />
                                                </button>
                                                <button
                                                    onClick={(e) => handleDeleteJob(e, job.id)}
                                                    className="p-1.5 text-ink-3 hover:text-red-500 hover:bg-red-500/10 rounded transition-colors"
                                                    title="Удалить"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                            
                                            <div>
                                                <div className="flex justify-between items-start mb-1 gap-2 pr-16">
                                                    <h4 className="font-semibold text-[15px] text-ink break-words">{job.title}</h4>
                                                    {job.type === "case" && <span className="text-[10px] bg-accent/10 text-accent px-2 py-0.5 rounded-full ml-2">Кейс</span>}
                                                </div>
                                                <p className="text-[12px] text-ink-3 line-clamp-2 mb-3 break-words">{job.description}</p>
                                            </div>
                                            
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-3">
                                                <div className="flex items-center gap-2 text-[11px] text-ink-3 flex-wrap min-w-0">
                                                    <span className="px-2 py-1 bg-surface border border-line rounded">{job.stack}</span>
                                                    {job.languages && <span className="px-2 py-1 bg-surface border border-line rounded max-w-[200px] truncate" title={job.languages}>{job.languages}</span>}
                                                    <span className="px-2 py-1 bg-surface border border-line rounded">{job.level}</span>
                                                    {job.format && <span className="px-2 py-1 bg-surface border border-line rounded">{job.format}</span>}
                                                </div>
                                                {job.salary && <div className="text-[13px] font-bold text-accent sm:whitespace-nowrap shrink-0">{formatSalary(job.salary)}</div>}
                                            </div>
                                            
                                            
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-10 border border-dashed border-line-2 rounded-xl bg-surface-2">
                                    <Briefcase size={32} className="mx-auto text-ink-4 mb-3" />
                                    <div className="text-[15px] font-medium mb-1">{activeWorkType === "vacancies" ? "Пока нет вакансий" : "Пока нет кейсов"}</div>
                                    <button onClick={() => { setEditingJob(null); setIsJobOpen(true); }} className="text-[13px] text-accent font-medium hover:underline">
                                        Создать {activeWorkType === "vacancies" ? "первую вакансию" : "первый кейс"}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === "candidates" && (
                        <div className="flex flex-col gap-6 items-start w-full">
                            {/* ВЕРХНЯЯ ПАНЕЛЬ ФИЛЬТРОВ */}
                            <div className="w-full bg-surface border border-line rounded-2xl p-5 shadow-sm">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-5">
                                    <div className="flex items-center gap-4">
                                        <h3 className="font-semibold text-[16px] flex items-center gap-2"><Search size={18} className="text-accent" /> Фильтры</h3>
                                        <div className="flex bg-surface-2 border border-line rounded-lg p-1">
                                            <button onClick={() => { setFilterType("vacancies"); setSelectedJobId(""); }} className={`px-4 py-1.5 text-[12px] font-medium rounded-md transition-all ${filterType === "vacancies" ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink"}`}>Вакансии</button>
                                            <button onClick={() => { setFilterType("cases"); setSelectedJobId(""); }} className={`px-4 py-1.5 text-[12px] font-medium rounded-md transition-all ${filterType === "cases" ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink"}`}>Кейсы</button>
                                        </div>
                                    </div>
                                    {(filterGrade || filterStack || filterLang || selectedJobId) && (
                                        <button onClick={resetFilters} className="text-[13px] text-ink-3 hover:text-red-400 flex items-center gap-1.5 transition-colors">
                                            <X size={14} /> Сбросить фильтры
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    <div className="relative">
                                        <label className="text-[12px] font-medium mb-1.5 block text-ink-2">Выбрать {filterType === "vacancies" ? "вакансию" : "кейс"}</label>
                                        <button onClick={() => { setOpenJob(!openJob); setOpenGrade(false); setOpenStack(false); setOpenLang(false); }} className="w-full bg-bg-2 border border-line rounded-lg p-2.5 text-[13px] text-left flex justify-between items-center hover:border-line-2 transition-colors">
                                            <span className="truncate">{selectedJobTitle}</span>
                                            <ChevronDown size={14} className={`transition-transform ${openJob ? "rotate-180" : ""}`} />
                                        </button>
                                        {openJob && (
                                            <div className="absolute top-full left-0 right-0 mt-1 bg-surface border border-line rounded-xl shadow-xl z-50 py-1 max-h-60 overflow-y-auto">
                                                <button onClick={() => { resetFilters(); setOpenJob(false); }} className="w-full text-left px-3.5 py-2 text-[13px] hover:bg-surface-2 flex justify-between items-center text-ink-2">
                                                    Все {filterType === "vacancies" ? "вакансии" : "кейсы"}
                                                    {!selectedJobId && <Check size={14} className="text-accent" />}
                                                </button>
                                                {filteredJobs.map((j: any) => (
                                                    <button key={j.id} onClick={() => { handleJobClick(j); setOpenJob(false); }} className="w-full text-left px-3.5 py-2 text-[13px] hover:bg-surface-2 flex justify-between items-center text-ink-2">
                                                        <span className="truncate pr-2">{j.title}</span>
                                                        {selectedJobId === j.id && <Check size={14} className="text-accent" />}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label className="text-[12px] font-medium mb-1.5 block text-ink-2">Стек</label>
                                        <CustomSelect value={filterStack} options={STACKS.map(s => ({value: s, label: s}))} onChange={(v: any) => { setFilterStack(v); setFilterLang(""); }} open={openStack} setOpen={setOpenStack} placeholder="Все стеки" />
                                    </div>
                                    <div>
                                        <label className="text-[12px] font-medium mb-1.5 block text-ink-2">Уровень</label>
                                        <CustomSelect value={filterGrade} options={["Junior", "Middle", "Senior"].map(g => ({value: g, label: g}))} onChange={setFilterGrade} open={openGrade} setOpen={setOpenGrade} placeholder="Все уровни" />
                                    </div>
                                    <div>
                                        <label className="text-[12px] font-medium mb-1.5 block text-ink-2">Язык</label>
                                        <CustomSelect value={filterLang} options={availableLangs.map(l => ({value: l, label: l.toUpperCase()}))} onChange={setFilterLang} open={openLang} setOpen={setOpenLang} placeholder="Все языки" />
                                    </div>
                                </div>
                            </div>

                            {/* СПИСОК КАНДИДАТОВ (на всю ширину) */}
                            <div className="w-full bg-surface border border-line rounded-2xl p-4 md:p-6 shadow-sm min-h-[500px]">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-semibold text-[15px] text-ink-2">Найдено кандидатов: {candidates.length}</h3>
                                    {selectedCandidates.length > 0 && (
                                        <button onClick={() => setIsCompareOpen(true)} className="px-3 py-1.5 bg-surface-2 border border-line rounded-lg text-[12px] font-medium text-accent hover:bg-surface-3 hover:border-accent transition-colors flex items-center gap-1.5">
                                            <Scale size={14} /> Сравнить ({selectedCandidates.length})
                                        </button>
                                    )}
                                </div>

                                {loadingCandidates ? (
                                    <div className="text-center py-10 text-ink-3">Загрузка базы талантов...</div>
                                ) : candidates.length > 0 ? (
                                    <div className="space-y-3">
                                        {candidates.slice(0, 10).map((cand: any) => {
                                            const isSelected = selectedCandidates.includes(cand.id);
                                            return (
                                                <div key={cand.id} className={`flex items-start gap-3 p-3.5 border rounded-xl transition-colors ${cand.is_unlocked ? "opacity-60 bg-surface-3 border-line-2" : isSelected ? "border-accent bg-accent/5" : "border-line bg-surface-2 hover:border-line-2"}`}>
                                                    {!cand.is_unlocked ? (
                                                        <button onClick={() => toggleSelect(cand.id)} className="mt-1 text-ink-3 hover:text-accent transition-colors focus:outline-none">
                                                            {isSelected ? <CheckSquare size={20} className="text-accent" /> : <Square size={20} />}
                                                        </button>
                                                    ) : (
                                                        <div className="w-5 h-5 mt-1 flex items-center justify-center text-ink-4">
                                                            <Check size={16} />
                                                        </div>
                                                    )}

                                                    <div className="flex-1 min-w-0 overflow-hidden">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <div onClick={() => navigate(`/profile/${cand.id}`)} className={`font-semibold text-[15px] truncate flex items-center gap-2 cursor-pointer transition-colors ${cand.is_unlocked ? "text-ink-3" : "text-ink hover:text-accent"}`}>
                                                                {cand.full_name}
                                                                <span className="text-[10px] bg-accent/10 text-accent px-2 py-0.5 rounded-full flex items-center gap-1">
                                                                    <ShieldCheck size={10} /> {cand.final_grade}
                                                                </span>
                                                                {cand.is_unlocked && (
                                                                    <span className="text-[10px] bg-surface text-ink-3 border border-line px-2 py-0.5 rounded-md font-medium">
                                                                        Чат открыт
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className={`text-sm font-bold whitespace-nowrap ml-2 ${cand.is_unlocked ? "text-ink-3" : "text-accent"}`}>~ {cand.estimated_salary.toLocaleString("ru-RU")} ₽</div>
                                                        </div>

                                                        {/* Оставляем только совпадение */}
                                                        <div className="flex items-center gap-4 mt-2">
                                                            <div className="text-[12px] font-medium text-ink-2">Совпадение с вакансией: {cand.match_score}%</div>
                                                        </div>
                                                    </div>

                                                    {cand.is_unlocked ? (
                                                        <button
                                                            onClick={async (e) => { e.stopPropagation(); try { const r = await chatApi.startChat(cand.id); navigate(`/messages?chat=${r.data.conversation_id}`); } catch (err: any) { toast(err.message || "Ошибка открытия чата"); } }}
                                                            className="self-center px-4 py-1.5 bg-surface border border-line-2 text-ink-3 text-[12px] font-medium rounded-lg hover:text-ink hover:bg-surface-2 transition-colors whitespace-nowrap"
                                                        >
                                                            В чат
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={(e) => { 
                                                                e.stopPropagation(); 
                                                                handleHireClick({ ...cand, token_cost: cand.final_grade === "Senior" ? 350 : cand.final_grade === "Middle" ? 200 : 100 }); 
                                                            }}
                                                            className="self-center px-4 py-1.5 bg-accent text-white text-[12px] font-medium rounded-lg hover:bg-accent-2 transition-colors whitespace-nowrap"
                                                        >
                                                            Нанять
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                        
                                        {candidates.length > 10 && (
                                            <button
                                                onClick={() => navigate(`/search?type=candidates${selectedJobId ? `&job_id=${selectedJobId}` : ''}`)}
                                                className="w-full mt-4 py-2.5 bg-surface-2 border border-line rounded-xl text-sm font-medium text-ink hover:bg-surface-3 transition-colors"
                                            >
                                                Показать всех ({candidates.length})
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-10 border border-dashed border-line-2 rounded-xl bg-surface-2">
                                        <Users size={32} className="mx-auto text-ink-4 mb-3" />
                                        <div className="text-[15px] font-medium mb-1">Кандидаты не найдены</div>
                                        <p className="text-[13px] text-ink-3">Попробуйте изменить фильтры.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}                </div>
            </div>

            {isEditOpen && <EditCompanyModal onClose={() => setIsEditOpen(false)} backendUser={backendUser} onRefresh={onRefresh} />}
            {isCaseOpen && <CreateCaseModal onClose={() => setIsCaseOpen(false)} backendUser={backendUser} onRefresh={onRefresh} />}
            {isJobOpen && <CreateJobModal onClose={() => setIsJobOpen(false)} backendUser={backendUser} onRefresh={handleJobCreated} jobToEdit={editingJob} />}
            {isCompareOpen && <CompareCandidatesModal candidates={candidatesToCompare} onClose={() => setIsCompareOpen(false)} />}
            {hireCandidate && <HireConfirmModal candidate={hireCandidate} onClose={() => setHireCandidate(null)} onConfirm={confirmHire} loading={isHiring} />}

            {/* Модалка удаления вакансии */}
            <AnimatePresence>
                {jobToDelete && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            className="bg-surface border border-line rounded-[22px] p-6 sm:p-8 w-full max-w-md shadow-2xl relative"
                        >
                            <div className="w-14 h-14 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-5">
                                <AlertTriangle size={28} />
                            </div>
                            <h3 className="text-xl font-bold text-center mb-2">Удалить вакансию?</h3>
                            <p className="text-ink-2 text-sm text-center leading-relaxed mb-6">
                                Это действие <b className="text-red-500">необратимо</b>. Все отклики и данные, связанные с этой вакансией, будут удалены.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setJobToDelete(null)}
                                    className="flex-1 py-2.5 rounded-xl border border-line font-medium hover:bg-surface-2 transition-colors"
                                >
                                    Отмена
                                </button>
                                <button
                                    onClick={confirmDeleteJob}
                                    className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-medium hover:bg-red-600 transition-colors shadow-sm"
                                >
                                    Да, удалить
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
