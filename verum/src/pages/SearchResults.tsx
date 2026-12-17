import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Search, Building2, ShieldCheck, ChevronDown, SlidersHorizontal, X, Check } from "lucide-react";
import { authApi } from "@/api";
import { toast } from "@/components/layout/ToastContainer";
import { motion, AnimatePresence } from "framer-motion";

const STACKS = ["Mobile (iOS)", "Mobile (Android)", "Frontend", "Backend", "GameDev", "DevOps / SRE", "Data / ML"];
const LEVELS = ["Junior", "Middle", "Senior"];
const FORMATS = ["Удалённо", "Гибрид", "Офис"];
const STACK_LANGS: Record<string, string[]> = {
  Frontend: ["html", "css", "js", "ts", "react", "vue"],
  Backend: ["python", "go", "java", "csharp", "node"],
  Fullstack: ["html", "css", "js", "ts", "react", "vue", "python", "go", "java", "csharp", "node"],
  Mobile: ["kotlin", "swift", "java", "ts"],
  DevOps: ["bash", "python", "go"],
  "Data / ML": ["python", "sql", "go"],
};
const ALL_LANGS = ["html", "css", "js", "ts", "react", "vue", "python", "go", "java", "csharp", "kotlin", "swift", "bash", "sql", "node"];

function FilterSelect({ label, value, options, open, setOpen, onChange, placeholder = "Любой" }: any) {
  return (
    <div className="relative mb-4">
      <label className="text-[13px] font-medium mb-1.5 block text-ink-3">{label}</label>
      <button onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-left text-[13.5px] transition-colors hover:border-accent/50">
        <span className={`truncate ${value ? "text-ink" : "text-ink-4"}`}>{value || placeholder}</span>
        <ChevronDown size={15} className={`shrink-0 text-ink-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-52 overflow-y-auto rounded-[10px] border border-line bg-surface py-1 shadow-lg">
            <button onClick={() => { onChange(""); setOpen(false); }}
              className="flex w-full items-center justify-between px-3.5 py-2 text-[13px] text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink">
              {placeholder}{value === "" && <Check size={13} className="text-accent" />}
            </button>
            {options.map((opt: string) => (
              <button key={opt} onClick={() => { onChange(opt); setOpen(false); }}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-[13px] text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink">
                <span className="truncate">{opt}</span>{value === opt && <Check size={13} className="shrink-0 text-accent" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function SearchResults() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const type = params.get("type");
  const isJobsSearch = type === "jobs";
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const formatSalary = (val: string | number) => {
    if (!val) return "";
    const strVal = String(val);
    if (strVal.toLowerCase().includes("договоренности")) return strVal;
    const numbers = strVal.match(/\d+/g);
    if (numbers && numbers.length >= 2) return `${parseInt(numbers[0]).toLocaleString("ru-RU")} — ${parseInt(numbers[1]).toLocaleString("ru-RU")} ₽`;
    if (numbers && numbers.length === 1) return `от ${parseInt(numbers[0]).toLocaleString("ru-RU")} ₽`;
    return strVal;
  };

  const [stack, setStack] = useState(params.get("stack") || "");
  const [level, setLevel] = useState(params.get("level") || "");
  const [format, setFormat] = useState(params.get("format") || "");
  const [lang, setLang] = useState(params.get("lang") || "");
  const [minSalary, setMinSalary] = useState(params.get("salary") || "");
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [openStack, setOpenStack] = useState(false);
  const [openLevel, setOpenLevel] = useState(false);
  const [openFormat, setOpenFormat] = useState(false);
  const [openLang, setOpenLang] = useState(false);
  const availableLangs = stack ? STACK_LANGS[stack] || ALL_LANGS : ALL_LANGS;

  useEffect(() => {
    setStack(params.get("stack") || "");
    setLevel(params.get("level") || "");
    setFormat(params.get("format") || "");
    setLang(params.get("lang") || "");
    setMinSalary(params.get("salary") || "");
  }, [params]);

  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      try {
        const filters = {
          stack: params.get("stack") || undefined,
          level: params.get("level") || undefined,
          format: params.get("format") || undefined,
          language: params.get("lang") || undefined,
          min_salary: params.get("salary") ? parseInt(params.get("salary")!) : undefined,
        };
        const res = isJobsSearch ? await authApi.searchJobs(filters) : await authApi.searchCandidates(filters);
        setResults(res.data || []);
      } catch {
        toast("Ошибка загрузки результатов");
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, [params, isJobsSearch]);

  const applyFilters = () => {
    const newParams = new URLSearchParams();
    newParams.set("type", type || "");
    if (stack) newParams.set("stack", stack);
    if (level) newParams.set("level", level);
    if (format) newParams.set("format", format);
    if (lang) newParams.set("lang", lang);
    if (minSalary) newParams.set("salary", minSalary.replace(/\D/g, ""));
    setParams(newParams);
    setIsMobileFiltersOpen(false);
  };
  const resetFilters = () => {
    setStack(""); setLevel(""); setFormat(""); setLang(""); setMinSalary("");
    setParams({ type: type || "" });
    setIsMobileFiltersOpen(false);
  };
  const handleStackSelect = (s: string) => {
    setStack(s);
    setOpenStack(false);
    if (s && STACK_LANGS[s] && !STACK_LANGS[s].includes(lang)) setLang("");
  };

  const filtersBlock = (
    <>
      <FilterSelect label="Стек" value={stack} options={STACKS} open={openStack}
        setOpen={(v: boolean) => { setOpenStack(v); setOpenLevel(false); setOpenFormat(false); setOpenLang(false); }} onChange={handleStackSelect} />
      <FilterSelect label="Уровень" value={level} options={LEVELS} open={openLevel}
        setOpen={(v: boolean) => { setOpenLevel(v); setOpenStack(false); setOpenFormat(false); setOpenLang(false); }} onChange={setLevel} />
      {isJobsSearch ? (
        <FilterSelect label="Формат" value={format} options={FORMATS} open={openFormat}
          setOpen={(v: boolean) => { setOpenFormat(v); setOpenStack(false); setOpenLevel(false); setOpenLang(false); }} onChange={setFormat} />
      ) : (
        <FilterSelect label="Язык" value={lang ? lang.toUpperCase() : ""} options={availableLangs.map((l) => l.toUpperCase())} open={openLang}
          setOpen={(v: boolean) => { setOpenLang(v); setOpenStack(false); setOpenLevel(false); setOpenFormat(false); }} onChange={(v: string) => setLang(v.toLowerCase())} />
      )}
      <div className="mb-6">
        <label className="text-[13px] font-medium mb-1.5 block text-ink-3">Зарплата от (₽)</label>
        <input value={minSalary} onChange={(e) => setMinSalary(e.target.value.replace(/\D/g, ""))}
          className="w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-[13.5px] outline-none transition-colors focus:border-accent" />
      </div>
      <button onClick={applyFilters} className="w-full rounded-[10px] bg-accent py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-accent-2">
        Применить
      </button>
    </>
  );

  return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-6 md:py-10">
        <button onClick={() => navigate("/")} className="mb-6 inline-flex items-center gap-2 text-[14px] text-ink-3 transition-colors hover:text-accent">
          <ArrowLeft size={16} /> На главную
        </button>

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            <h1 className="font-heading text-[26px] md:text-[32px] font-bold tracking-tight">
              {isJobsSearch ? "Вакансии под ваш стек" : "Топ разработчиков"}
            </h1>
            <p className="text-[14.5px] text-ink-3 mt-1">Найдено: {results.length}</p>
          </div>
          <button onClick={() => setIsMobileFiltersOpen(!isMobileFiltersOpen)}
            className="lg:hidden h-9 px-4 rounded-[10px] border border-line bg-surface text-[13px] font-semibold inline-flex items-center gap-2 hover:border-accent/50 transition-colors">
            <SlidersHorizontal size={14} /> Фильтры
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-8 lg:gap-14 items-start">
          {/* ЛЕВЫЕ ФИЛЬТРЫ */}
          <aside className={`lg:sticky lg:top-24 self-start ${isMobileFiltersOpen ? "block" : "hidden lg:block"}`}>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3 mb-5">
              <h2 className="flex items-center gap-2.5 font-heading text-[15px] font-bold uppercase tracking-[0.14em] text-ink-2">
                <SlidersHorizontal size={16} className="text-accent" /> Фильтры
              </h2>
              <button onClick={resetFilters} className="text-[12.5px] text-ink-4 transition-colors hover:text-ink inline-flex items-center gap-1">
                <X size={12} /> Сбросить
              </button>
            </div>
            {filtersBlock}
          </aside>

          {/* РЕЗУЛЬТАТЫ */}
          <main className="min-w-0">
            {loading ? (
              <p className="py-14 text-center text-[14.5px] text-ink-3">Загрузка…</p>
            ) : results.length === 0 ? (
              <div className="border-y border-line py-14 text-center">
                <Search size={32} className="mx-auto mb-3 text-ink-4 opacity-50" />
                <div className="font-heading text-[17px] font-bold">Ничего не найдено</div>
                <p className="text-[14px] text-ink-3 mt-1">Попробуйте изменить фильтры поиска</p>
              </div>
            ) : isJobsSearch ? (
              <div className="divide-y divide-line border-t border-line">
                {results.map((job: any, i: number) => (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: i * 0.04 }}
                    key={job.id} onClick={() => navigate(`/profile/${job.company_id}`)}
                    className="group flex items-start justify-between gap-4 py-4 cursor-pointer">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-[15.5px] transition-colors group-hover:text-accent">{job.title}</div>
                      <p className="text-[13.5px] text-ink-3 line-clamp-1 mt-1">{job.description}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-4">
                        <span>{job.level}</span><span>·</span><span>{job.format}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="flex h-5 w-5 items-center justify-center overflow-hidden rounded-full bg-accent text-white">
                            {job.company_avatar ? <img src={job.company_avatar} alt="" className="h-full w-full object-cover" /> : <Building2 size={11} />}
                          </span>
                          {job.company_name}
                        </span>
                      </div>
                    </div>
                    {job.salary && <span className="shrink-0 whitespace-nowrap font-bold text-[14.5px] text-accent">{formatSalary(job.salary)}</span>}
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-line border-t border-line">
                {results.map((cand: any, i: number) => (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: i * 0.04 }}
                    key={cand.id} onClick={() => navigate(`/profile/${cand.id}`)}
                    className="group flex items-center gap-4 py-4 cursor-pointer">
                    <span className="w-9 shrink-0 font-heading text-[15px] font-extrabold tabular-nums text-ink-4">#{i + 1}</span>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-[14px] font-bold text-white">
                      {cand.avatar_url ? <img src={cand.avatar_url} alt="" className="h-full w-full object-cover" /> : cand.full_name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[15.5px] transition-colors group-hover:text-accent truncate">{cand.full_name}</span>
                        <span className="inline-flex items-center gap-1 rounded-[8px] bg-accent-soft px-2 py-0.5 text-[10.5px] font-bold text-accent">
                          <ShieldCheck size={10} /> {cand.final_grade}
                        </span>
                      </div>
                      <div className="text-[13px] text-ink-4 mt-0.5 truncate">{cand.stack} · {cand.language}</div>
                      <div className="text-[12.5px] text-ink-3 mt-1">Балл теста: <b className="text-ink-2">{cand.total_score}/100</b></div>
                    </div>
                    <span className="shrink-0 whitespace-nowrap font-bold text-[14.5px] text-accent">~{cand.estimated_salary.toLocaleString("ru-RU")} ₽</span>
                  </motion.div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
