import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Loader2, User, ChevronRight, ChevronDown, Check, Search, RefreshCw, ArrowUpDown } from "lucide-react";
import { vacancyApi } from "@/api";

type SortKey = "score" | "name" | "status";
const SORTS: { key: SortKey; label: string }[] = [
  { key: "score", label: "По баллу" },
  { key: "name", label: "По имени" },
  { key: "status", label: "По статусу" },
];
const GRADE_TONE: Record<string, string> = {
  Senior: "bg-accent-soft text-accent",
  Middle: "bg-surface-2 text-ink-2",
  Junior: "bg-surface-2 text-ink-3",
  Reject: "bg-warn-soft text-warn",
};

export function VacancyApplicants() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const jobTitle = (location.state as { title?: string } | null)?.title || "Отклики на вакансию";

  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("score");
  const [openSort, setOpenSort] = useState(false);

  const load = useCallback((refresh: boolean) => {
    if (!id) return;
    refresh ? setRefreshing(true) : setLoading(true);
    setError(null);
    vacancyApi.getTop(id)
      .then((res) => setItems(res.data.items || []))
      .catch((e) => setError(e.message || "Ошибка загрузки"))
      .finally(() => { setLoading(false); setRefreshing(false); });
  }, [id]);

  useEffect(() => { load(false); }, [load]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? items.filter((c) => [c.full_name, c.final_grade, c.summary].some((v) => (v || "").toLowerCase().includes(q)))
      : [...items];
    const rank = (s: string) => (s === "approved" ? 0 : s === "pending" ? 1 : 2);
    list.sort((a, b) => {
      if (sort === "name") return (a.full_name || "").localeCompare(b.full_name || "", "ru");
      if (sort === "status") return rank(a.status) - rank(b.status) || (b.total_score || 0) - (a.total_score || 0);
      return (b.total_score || 0) - (a.total_score || 0);
    });
    return list;
  }, [items, query, sort]);

  const avg = items.length ? Math.round(items.reduce((s, c) => s + (c.total_score || 0), 0) / items.length) : 0;
  const pending = items.filter((c) => c.status === "pending").length;

  return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="mx-auto max-w-[1400px] px-4 py-6 md:px-8 md:py-10">
        <button onClick={() => navigate("/dashboard")} className="mb-6 inline-flex items-center gap-2 text-[15px] text-ink-3 transition-colors hover:text-accent">
          <ArrowLeft size={16} /> Назад в кабинет
        </button>

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div className="min-w-0">
            <h1 className="font-heading text-[26px] font-bold tracking-tight md:text-[32px]">Отклики на вакансию</h1>
            <p className="mt-1 truncate text-[15px] text-ink-3">{jobTitle}</p>
          </div>
          {!loading && !error && (
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
              <div>
                <div className="text-[14px] text-ink-4">Кандидатов</div>
                <div className="font-heading text-[26px] font-extrabold leading-none">{items.length}</div>
              </div>
              <div>
                <div className="text-[14px] text-ink-4">На проверке</div>
                <div className="font-heading text-[26px] font-extrabold leading-none">{pending}</div>
              </div>
              <div>
                <div className="text-[14px] text-ink-4">Средний балл</div>
                <div className="font-heading text-[26px] font-extrabold leading-none text-accent">{avg}</div>
              </div>
            </div>
          )}
        </div>

        {!loading && !error && (
          <div className="mb-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по имени, грейду, резюме…"
                className="w-full rounded-[10px] border border-line bg-surface py-2.5 pl-10 pr-3.5 text-[15px] outline-none transition-colors placeholder:text-ink-4 focus:border-accent" />
            </div>
            <div className="relative">
              <button onClick={() => setOpenSort(!openSort)}
                className="flex w-full items-center justify-between gap-2 rounded-[10px] border border-line bg-surface py-2.5 pl-10 pr-3.5 text-left text-[15px] text-ink-2 transition-colors hover:border-accent/50 sm:w-48">
                <ArrowUpDown size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
                {SORTS.find((o) => o.key === sort)?.label}
                <ChevronDown size={16} className={`transition-transform ${openSort ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence>
                {openSort && (
                  <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full z-30 mt-1.5 w-48 rounded-[10px] border border-line bg-surface py-1 shadow-lg">
                    {SORTS.map((o) => (
                      <button key={o.key} onClick={() => { setSort(o.key); setOpenSort(false); }}
                        className="flex w-full items-center justify-between px-3.5 py-2 text-[14px] text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink">
                        {o.label}{sort === o.key && <Check size={14} className="text-accent" />}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <button onClick={() => load(true)} disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-line bg-surface px-4 py-2.5 text-[15px] font-semibold transition-colors hover:border-accent/50 hover:text-accent disabled:opacity-50">
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} /> Обновить
            </button>
          </div>
        )}

        {loading && (
          <div className="divide-y divide-line border-t border-line">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 py-4">
                <div className="h-6 w-8 animate-pulse rounded bg-surface-2" />
                <div className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-surface-2" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-44 animate-pulse rounded bg-surface-2" />
                  <div className="h-3 w-64 max-w-full animate-pulse rounded bg-surface-2" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="border-y border-line py-14 text-center">
            <p className="mb-4 text-[15px] text-warn">{error}</p>
            <button onClick={() => load(false)} className="rounded-[10px] bg-accent px-5 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-accent-2">Повторить</button>
          </div>
        )}

        {!loading && !error && visible.length === 0 && (
          <div className="border-y border-line py-14 text-center">
            <User size={34} className="mx-auto mb-3 text-ink-4 opacity-50" />
            <div className="font-heading text-[18px] font-bold">{query ? "Ничего не найдено" : "Пока нет откликов"}</div>
            <p className="mt-1 text-[15px] text-ink-3">{query ? "Измените поисковый запрос." : "Разошлите ссылку разработчикам, чтобы они прошли тест."}</p>
          </div>
        )}

        {!loading && !error && visible.length > 0 && (
          <div className="divide-y divide-line border-t border-line">
            {visible.map((c, i) => (
              <motion.div key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: Math.min(i, 8) * 0.04 }}
                role="button" tabIndex={0}
                onClick={() => navigate(`/profile/${c.id}`)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(`/profile/${c.id}`); } }}
                className="group flex cursor-pointer flex-col gap-4 py-4 outline-none focus-visible:bg-surface-2 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <span className={`w-9 shrink-0 font-heading text-[16px] font-extrabold tabular-nums ${i < 3 ? "text-accent" : "text-ink-4"}`}>#{i + 1}</span>
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-[15px] font-bold text-white">
                    {c.avatar_url ? <img src={c.avatar_url} alt="" className="h-full w-full object-cover" /> : (c.full_name || "?").substring(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[16px] font-semibold transition-colors group-hover:text-accent">{c.full_name}</span>
                      <span className={`rounded-[8px] px-2 py-0.5 text-[13.5px] font-bold uppercase ${GRADE_TONE[c.final_grade] || "bg-surface-2 text-ink-2"}`}>{c.final_grade}</span>
                      {c.status === "pending" && <span className="text-[13px] font-semibold text-warn">на проверке</span>}
                      {c.status === "approved" && <span className="text-[13px] font-semibold text-accent">одобрен</span>}
                    </div>
                    <p className="mt-1 line-clamp-1 text-[14.5px] text-ink-3">{c.summary}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center justify-between gap-6 border-t border-line pt-3 sm:justify-end sm:border-0 sm:pt-0">
                  <div className="w-28 text-left sm:text-right">
                    <div className="font-heading text-[22px] font-extrabold leading-none text-accent">
                      {c.total_score}<span className="text-[14px] font-normal text-ink-4">/100</span>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(0, Math.min(100, c.total_score || 0))}%` }} />
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-ink-4 transition-colors group-hover:text-accent" />
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {refreshing && !loading && (
          <div className="fixed bottom-6 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-4 py-2 text-[14px] text-bg shadow-lg">
            <Loader2 size={14} className="animate-spin" /> Обновление…
          </div>
        )}
      </div>
    </div>
  );
}
