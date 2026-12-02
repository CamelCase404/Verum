import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    ArrowLeft,
    Loader2,
    User,
    ChevronRight,
    ChevronDown,
    Check,
    Award,
    Search,
    RefreshCw,
    ArrowUpDown,
    Clock3,
    Users,
} from "lucide-react";
import { vacancyApi } from "@/api";

type Phase = "loading" | "ready" | "error";
type SortKey = "score" | "name" | "status";

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
    { key: "score", label: "По баллу" },
    { key: "name", label: "По имени" },
    { key: "status", label: "По статусу" },
];

/* Только сплошные токены border (border-line): альфа-модификаторы на кастомных
   цветах не генерируются и дают белый preflight-бордер на тёмной теме */
const GRADE_TONE: Record<string, string> = {
    Senior: "bg-accent-soft text-accent border-line",
    Middle: "bg-surface-2 text-blue border-line",
    Junior: "bg-amber-500/10 text-amber-500 border-line",
    Reject: "bg-warn-soft text-warn border-line",
};

const MEDAL = [
    "bg-amber-400/15 text-amber-400 border-line",
    "bg-slate-400/15 text-slate-300 border-line",
    "bg-orange-700/15 text-orange-400 border-line",
];

export function VacancyApplicants() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const jobTitle =
        (location.state as { title?: string } | null)?.title ||
        "Отклики на вакансию";

    const [items, setItems] = useState<any[]>([]);
    const [phase, setPhase] = useState<Phase>("loading");
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [query, setQuery] = useState("");
    const [sort, setSort] = useState<SortKey>("score");
    const [openSort, setOpenSort] = useState(false);

    const load = useCallback(
        (refresh: boolean) => {
            if (!id) return;
            if (refresh) setRefreshing(true);
            else setPhase("loading");
            setError(null);
            vacancyApi
                .getTop(id)
                .then((res) => {
                    setItems(res.data.items || []);
                    setPhase("ready");
                })
                .catch((e) => {
                    setError(e.message || "Ошибка загрузки");
                    setPhase("error");
                })
                .finally(() => setRefreshing(false));
        },
        [id],
    );

    useEffect(() => {
        load(false);
    }, [load]);

    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        const filtered = q
            ? items.filter(
                  (c) =>
                      (c.full_name || "").toLowerCase().includes(q) ||
                      (c.final_grade || "").toLowerCase().includes(q) ||
                      (c.summary || "").toLowerCase().includes(q),
              )
            : [...items];
        const statusRank = (s: string) =>
            s === "approved" ? 0 : s === "pending" ? 1 : 2;
        filtered.sort((a, b) => {
            if (sort === "name")
                return (a.full_name || "").localeCompare(
                    b.full_name || "",
                    "ru",
                );
            if (sort === "status")
                return (
                    statusRank(a.status) - statusRank(b.status) ||
                    (b.total_score || 0) - (a.total_score || 0)
                );
            return (b.total_score || 0) - (a.total_score || 0);
        });
        return filtered;
    }, [items, query, sort]);

    const stats = useMemo(
        () => ({
            total: items.length,
            pending: items.filter((c) => c.status === "pending").length,
            avg: items.length
                ? Math.round(
                      items.reduce((s, c) => s + (c.total_score || 0), 0) /
                          items.length,
                  )
                : 0,
        }),
        [items],
    );

    return (
        <div className="max-w-[1000px] w-full mx-auto px-4 py-8 md:py-12">
            <style>{`
                .va-card{animation:va-in .45s cubic-bezier(.22,1,.36,1) both;}
                @keyframes va-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
                .va-skel{position:relative;overflow:hidden;background:rgba(128,128,128,.12);}
                .va-skel::after{content:"";position:absolute;inset:0;transform:translateX(-100%);
                    background:linear-gradient(90deg,transparent,rgba(128,128,128,.14),transparent);
                    animation:va-shimmer 1.4s infinite;}
                @keyframes va-shimmer{100%{transform:translateX(100%)}}
                .va-scroll::-webkit-scrollbar{width:8px;height:8px}
                .va-scroll::-webkit-scrollbar-track{background:transparent}
                .va-scroll::-webkit-scrollbar-thumb{background:rgba(128,128,128,.35);border-radius:8px}
                .va-scroll::-webkit-scrollbar-thumb:hover{background:rgba(30,77,58,.6)}
                @media (prefers-reduced-motion:reduce){.va-card,.va-skel::after{animation:none}}
            `}</style>

            <button
                onClick={() => navigate("/dashboard")}
                className="inline-flex items-center gap-2 text-ink-2 hover:text-accent mb-6 transition-colors text-sm font-medium"
            >
                <ArrowLeft size={16} /> Назад в кабинет
            </button>

            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-ink mb-1">
                        Отклики на вакансию
                    </h1>
                    <p className="text-ink-3 text-[15px]">{jobTitle}</p>
                </div>
                {phase === "ready" && (
                    <div className="flex items-center gap-2 text-[12px] font-semibold">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-2 border border-line text-ink-2">
                            <Users size={13} /> {stats.total}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-2 border border-line text-amber-500">
                            <Clock3 size={13} /> {stats.pending}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-2 border border-line text-ink-2">
                            <Award size={13} /> ср. {stats.avg}
                        </span>
                    </div>
                )}
            </div>

            {phase !== "loading" && (
                <div className="mb-5 flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search
                            size={16}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-4"
                        />
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Поиск по имени, грейду, резюме…"
                            className="w-full bg-surface border border-line rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:border-accent transition-colors placeholder:text-ink-4"
                        />
                    </div>

                    <div className="relative">
                        <button
                            onClick={() => setOpenSort(!openSort)}
                            className="w-full sm:w-44 bg-surface border border-line hover:border-line-2 rounded-xl pl-9 pr-3 py-2.5 text-sm text-left flex justify-between items-center transition-colors text-ink-2"
                        >
                            <ArrowUpDown
                                size={15}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-4 pointer-events-none"
                            />
                            {SORT_OPTIONS.find((o) => o.key === sort)?.label}
                            <ChevronDown
                                size={16}
                                className={`transition-transform duration-200 ${openSort ? "rotate-180" : ""}`}
                            />
                        </button>
                        <AnimatePresence>
                            {openSort && (
                                <motion.div
                                    initial={{ opacity: 0, y: -5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -5 }}
                                    className="absolute top-full right-0 sm:right-auto sm:left-0 mt-1.5 w-44 bg-surface border border-line rounded-xl shadow-xl z-50 py-1"
                                >
                                    {SORT_OPTIONS.map((o) => (
                                        <button
                                            key={o.key}
                                            onClick={() => {
                                                setSort(o.key);
                                                setOpenSort(false);
                                            }}
                                            className="w-full text-left px-3.5 py-2 text-[13px] hover:bg-surface-2 flex items-center justify-between transition-colors text-ink-2"
                                        >
                                            {o.label}{" "}
                                            {sort === o.key && (
                                                <Check
                                                    size={14}
                                                    className="text-accent"
                                                />
                                            )}
                                        </button>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    <button
                        onClick={() => load(true)}
                        disabled={refreshing}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-surface border border-line rounded-xl text-sm font-medium hover:border-accent hover:text-accent transition-colors disabled:opacity-50"
                    >
                        <RefreshCw
                            size={15}
                            className={refreshing ? "animate-spin" : ""}
                        />{" "}
                        Обновить
                    </button>
                </div>
            )}

            {phase === "loading" && (
                <div className="space-y-4" aria-busy="true">
                    {[0, 1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className="flex items-center gap-4 p-4 md:p-5 border border-line rounded-2xl bg-surface"
                        >
                            <div className="va-skel w-8 h-8 rounded-lg shrink-0" />
                            <div className="va-skel w-12 h-12 rounded-full shrink-0" />
                            <div className="flex-1 space-y-2">
                                <div className="va-skel h-4 w-40 rounded" />
                                <div className="va-skel h-3 w-64 max-w-full rounded" />
                            </div>
                            <div className="va-skel h-8 w-16 rounded-lg shrink-0 hidden sm:block" />
                        </div>
                    ))}
                </div>
            )}

            {phase === "error" && (
                <div className="text-center bg-warn-soft/20 p-8 rounded-2xl border border-warn/20">
                    <p className="text-warn font-medium mb-4">{error}</p>
                    <button
                        onClick={() => load(false)}
                        className="px-5 py-2.5 bg-accent text-white rounded-xl font-medium hover:brightness-110 transition-all"
                    >
                        Повторить
                    </button>
                </div>
            )}

            {phase === "ready" && visible.length === 0 && (
                <div className="text-center py-20 border border-dashed border-line-2 rounded-2xl bg-surface-2">
                    <User
                        size={48}
                        className="mx-auto text-ink-4 mb-4 opacity-50"
                    />
                    <h3 className="text-[17px] font-medium text-ink mb-1">
                        {query ? "Ничего не найдено" : "Пока нет откликов"}
                    </h3>
                    <p className="text-[14px] text-ink-3">
                        {query
                            ? "Измените поисковый запрос."
                            : "Разошлите ссылку разработчикам, чтобы они прошли тест."}
                    </p>
                </div>
            )}

            {phase === "ready" && visible.length > 0 && (
                <div className="space-y-4 va-scroll">
                    <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-ink-3 mb-2">
                        <Award size={16} className="text-accent" /> ТОП{" "}
                        {visible.length} кандидатов
                    </div>
                    {visible.map((c, i) => (
                        <div
                            key={c.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => navigate(`/profile/${c.id}`)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    navigate(`/profile/${c.id}`);
                                }
                            }}
                            style={{
                                animationDelay: `${Math.min(i, 8) * 45}ms`,
                            }}
                            className="va-card flex flex-col sm:flex-row sm:items-center gap-4 p-4 md:p-5 border border-line rounded-2xl bg-surface hover:border-accent hover:shadow-sm cursor-pointer transition-[border-color,box-shadow] duration-200 group outline-none focus-visible:border-accent"
                        >
                            <div className="flex items-center gap-4 flex-1 min-w-0">
                                <div
                                    className={`w-8 h-8 flex items-center justify-center rounded-lg border text-[13px] font-bold shrink-0 ${i < 3 ? MEDAL[i] : "bg-surface-2 border-line text-ink-3"}`}
                                >
                                    {i + 1}
                                </div>
                                <div className="w-12 h-12 rounded-full bg-accent-soft text-accent flex items-center justify-center font-semibold text-lg overflow-hidden shrink-0 border border-line">
                                    {c.avatar_url ? (
                                        <img
                                            src={c.avatar_url}
                                            alt=""
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        (c.full_name || "?")
                                            .substring(0, 2)
                                            .toUpperCase()
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <div className="font-semibold text-[16px] text-ink group-hover:text-accent transition-colors truncate">
                                        {c.full_name}
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span
                                            className={`px-2 py-0.5 border rounded text-[11px] uppercase font-bold ${GRADE_TONE[c.final_grade] || "bg-surface-2 border-line text-ink-2"}`}
                                        >
                                            {c.final_grade}
                                        </span>
                                        <span className="text-[13px] text-ink-3 truncate max-w-[300px] sm:max-w-[400px]">
                                            {c.summary}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center justify-between sm:justify-end gap-6 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-line">
                                <div className="text-left sm:text-right w-24">
                                    <div className="text-[11px] text-ink-3 mb-1 uppercase tracking-wider font-semibold">
                                        Балл
                                    </div>
                                    <div className="text-[18px] font-bold text-accent leading-none">
                                        {c.total_score}
                                        <span className="text-[12px] text-ink-3 font-normal">
                                            /100
                                        </span>
                                    </div>
                                    <div className="mt-1.5 h-1 rounded-full bg-surface-2 overflow-hidden">
                                        <div
                                            className="h-full bg-accent rounded-full"
                                            style={{
                                                width: `${Math.max(0, Math.min(100, c.total_score || 0))}%`,
                                            }}
                                        />
                                    </div>
                                    {c.status === "pending" && (
                                        <div className="text-[10px] text-amber-500 font-bold uppercase tracking-wider mt-1">
                                            На проверке
                                        </div>
                                    )}
                                    {c.status === "approved" && (
                                        <div className="text-[10px] text-accent font-bold uppercase tracking-wider mt-1">
                                            Одобрен
                                        </div>
                                    )}
                                </div>
                                <div className="w-8 h-8 rounded-full bg-surface-2 flex items-center justify-center group-hover:bg-accent group-hover:text-white transition-colors">
                                    <ChevronRight size={18} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {refreshing && phase === "ready" && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-ink text-bg text-sm shadow-lg">
                    <Loader2 size={14} className="animate-spin" /> Обновление…
                </div>
            )}
        </div>
    );
}
