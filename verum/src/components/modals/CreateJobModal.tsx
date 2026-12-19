import { useState, useEffect } from "react";
import { useModalScrollLock } from "@/hooks/useModalScrollLock";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2, Sparkles, ChevronDown, Check, Copy, Briefcase, Globe, Link as LinkIcon, RefreshCw } from "lucide-react";
import { authApi } from "@/api";
import { toast } from "@/components/layout/ToastContainer";

const STACKS = ["Mobile (iOS)","Mobile (Android)","Frontend","Backend", "Fullstack","GameDev","DevOps / SRE","Data / ML", "Data Analyst"];
const LEVELS = ["Junior", "Middle", "Senior"];
const FORMATS = ["Удалённо", "Гибрид", "Офис"];

const STACK_LANGS: Record<string, {id: string, name: string, libraries: {id: string, name: string}[]}[]> = {
    "Frontend": [
        { id: "js", name: "JavaScript", libraries: [{id: "react", name: "React"}, {id: "vue", name: "Vue.js"}, {id: "angular", name: "Angular"}, {id: "next", name: "Next.js"}] },
        { id: "ts", name: "TypeScript", libraries: [{id: "react", name: "React"}, {id: "vue", name: "Vue.js"}, {id: "angular", name: "Angular"}, {id: "next", name: "Next.js"}] }
    ],
    "Backend": [
        { id: "python", name: "Python", libraries: [{id: "django", name: "Django"}, {id: "fastapi", name: "FastAPI"}, {id: "flask", name: "Flask"}] },
        { id: "node", name: "Node.js", libraries: [{id: "express", name: "Express"}, {id: "nestjs", name: "NestJS"}] },
        { id: "go", name: "Go", libraries: [{id: "gin", name: "Gin"}, {id: "fiber", name: "Fiber"}] },
        { id: "java", name: "Java", libraries: [{id: "spring", name: "Spring Boot"}] },
        { id: "csharp", name: "C#", libraries: [{id: "aspnet", name: "ASP.NET Core"}] },
        { id: "php", name: "PHP", libraries: [{id: "laravel", name: "Laravel"}, {id: "symfony", name: "Symfony"}] }
    ],
    "Mobile (iOS)": [
        { id: "swift", name: "Swift", libraries: [{id: "swiftui", name: "SwiftUI"}, {id: "uikit", name: "UIKit"}] }
    ],
    "Mobile (Android)": [
        { id: "kotlin", name: "Kotlin", libraries: [{id: "compose", name: "Jetpack Compose"}] }
    ],
    "GameDev": [
        { id: "csharp", name: "C#", libraries: [{id: "unity", name: "Unity"}] },
        { id: "cpp", name: "C++", libraries: [{id: "unreal", name: "Unreal Engine"}] },
        { id: "gdscript", name: "GDScript", libraries: [{id: "godot", name: "Godot"}] }
    ],
    "DevOps / SRE": [
        { id: "docker", name: "Docker", libraries: [] }, { id: "k8s", name: "Kubernetes", libraries: [] },
        { id: "terraform", name: "Terraform", libraries: [] }, { id: "ansible", name: "Ansible", libraries: [] }, { id: "bash", name: "Bash", libraries: [] }
    ],
    "Data / ML": [
        { id: "python", name: "Python", libraries: [{id: "pandas", name: "Pandas"}, {id: "pytorch", name: "PyTorch"}, {id: "tensorflow", name: "TensorFlow"}] },
        { id: "sql", name: "SQL", libraries: [] },
        { id: "r", name: "R", libraries: [{id: "tidyverse", name: "Tidyverse"}] }
    ]
};

STACK_LANGS["Fullstack"] = [
    ...(STACK_LANGS["Frontend"] || []),
    ...(STACK_LANGS["Backend"] || []),
];
STACK_LANGS["Data Analyst"] = [
    { id: "sql", name: "SQL", libraries: [{id: "postgres", name: "PostgreSQL"}, {id: "clickhouse", name: "ClickHouse"}] },
    { id: "python", name: "Python", libraries: [{id: "pandas", name: "Pandas"}, {id: "numpy", name: "NumPy"}] },
];

const STACK_MAP: Record<string, string> = {
    "frontend": "Frontend",
    "backend": "Backend",
    "fullstack": "Fullstack",
    "mobile": "Mobile (iOS)",
    "ios": "Mobile (iOS)",
    "android": "Mobile (Android)",
    "gamedev": "GameDev",
    "devops": "DevOps / SRE",
    "sre": "DevOps / SRE",
    "data": "Data / ML",
    "ml": "Data / ML",
    "analytics": "Data Analyst",
    "analyst": "Data Analyst",
    "data analyst": "Data Analyst",
};

const STACK_MAX_LANGS: Record<string, number> = {
    "Frontend": 4,
    "Backend": 4,
    "Fullstack": 4,
    "Mobile (iOS)": 1,
    "Mobile (Android)": 1,
    "GameDev": 1,
    "DevOps / SRE": 4,
    "Data / ML": 3,
    "Data Analyst": 2,
};

const LANG_ALIASES: Record<string, string> = {
    "javascript": "js", "ecmascript": "js", "typescript": "ts",
    "c#": "csharp", "cs": "csharp", "dotnet": "csharp", ".net": "csharp",
    "c++": "cpp", "cplusplus": "cpp",
    "node.js": "node", "nodejs": "node", "golang": "go",
    "py": "python", "python3": "python", "kubernetes": "k8s",
    "unity": "csharp", "unreal": "cpp", "godot": "gdscript",
    "react": "js", "react native": "js", "vue": "js", "angular": "js", "next.js": "js",
    "fastapi": "python", "django": "python", "flask": "python",
    "pandas": "python", "pytorch": "python", "tensorflow": "python",
    "express": "node", "nestjs": "node", "gin": "go", "fiber": "go",
    "spring": "java", "spring boot": "java", "asp.net": "csharp",
    "laravel": "php", "symfony": "php",
    "swiftui": "swift", "uikit": "swift",
    "jetpack compose": "kotlin", "compose": "kotlin", "tidyverse": "r",
};

export function CreateJobModal({ onClose, backendUser, onRefresh, jobToEdit }: { onClose: () => void, backendUser: any, onRefresh: () => void, jobToEdit?: any }) {
    useModalScrollLock();
  const isEditing = !!jobToEdit;
  
  const [step, setStep] = useState<1 | 2>(1);
  const [isExternal, setIsExternal] = useState(false);
  const [generatedSlug, setGeneratedSlug] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stack, setStack] = useState("Frontend");
    const [language, setLanguage] = useState<string>("");
  const [level, setLevel] = useState("Middle");
  const [format, setFormat] = useState("Удалённо");
  const [languages, setLanguages] = useState<string[]>([]);
  const [libraries, setLibraries] = useState<string[]>([]);
const MAX_LIBS = 3;
    const maxLangs = STACK_MAX_LANGS[stack] ?? 4;
  
  // Зарплата
  const [salaryFrom, setSalaryFrom] = useState("");
  const [salaryTo, setSalaryTo] = useState("");
  const [isNegotiable, setIsNegotiable] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const [openStack, setOpenStack] = useState(false);
  const [openLevel, setOpenLevel] = useState(false);
  const [openFormat, setOpenFormat] = useState(false);

  // Блокировка скролла (без прыжка вверх)
  useEffect(() => {
      document.body.style.overflow = 'hidden';
      return () => {
          document.body.style.overflow = '';
      };
  }, []);

  // Заполнение полей при редактировании
  useEffect(() => {
    if (jobToEdit) {
      setTitle(jobToEdit.title || "");
      setDescription(jobToEdit.description || "");
      setStack(jobToEdit.stack || "Frontend");
      setLevel(jobToEdit.level || "Middle");
      setFormat(jobToEdit.format || "Удалённо");
      setLibraries(String(jobToEdit.libraries || jobToEdit.library || "").split(",").map(x => x.trim()).filter(Boolean));
      if (jobToEdit.languages) {
          setLanguages(jobToEdit.languages.split(", ").filter(Boolean));
      }
      setIsExternal(jobToEdit.is_external || false);
      if (jobToEdit.slug) setGeneratedSlug(jobToEdit.slug);
      
      const sal = jobToEdit.salary || "";
      if (sal.includes("договоренности") || sal === "") {
          setIsNegotiable(true);
      } else {
          const numbers = sal.match(/\d+/g);
          if (numbers && numbers.length >= 2) {
              setSalaryFrom(parseInt(numbers[0]).toLocaleString("ru-RU"));
              setSalaryTo(parseInt(numbers[1]).toLocaleString("ru-RU"));
          } else if (numbers && numbers.length === 1) {
              if (sal.toLowerCase().startsWith("до")) setSalaryTo(parseInt(numbers[0]).toLocaleString("ru-RU"));
              else setSalaryFrom(parseInt(numbers[0]).toLocaleString("ru-RU"));
          }
      }
    }
  }, [jobToEdit]);

  const generateSlug = (t: string, l: string) => {
      const base = `${l.toLowerCase()}-${t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`;
      return `${base}-${Math.random().toString(36).substring(2, 6)}`;
  };

  const handleAiParse = async () => {
    if (!description.trim()) return toast("Сначала вставьте описание вакансии");
    setIsAiLoading(true);
    try {
        const res = await authApi.parseJob(description);
        if (res.data.title) setTitle(res.data.title);

        const pick = (pool: {id: string, name: string, libraries: {id: string, name: string}[]}[], key: string) => {
            const alias = LANG_ALIASES[key];
            return pool.find((l) => l.id.toLowerCase() === key)
                || pool.find((l) => l.name.toLowerCase() === key)
                || (alias ? pool.find((l) => l.id === alias) : undefined)
                || (key.length >= 3
                    ? pool.find((l) => l.name.toLowerCase().includes(key) || key.includes(l.name.toLowerCase()))
                    : undefined);
        };

        let nextStack = stack;
        if (res.data.stack) {
            const rawStack = String(res.data.stack).trim();
            const normalized = STACK_MAP[rawStack.toLowerCase()] || rawStack;
            if (STACKS.includes(normalized)) {
                if (normalized !== stack) { setLanguages([]); setLibraries([]); }
                setStack(normalized);
                nextStack = normalized;
            } else {
                toast(`Стек «${rawStack}» не распознан — выберите вручную`);
            }
        }

        if (res.data.language) {
            const rawLang = String(res.data.language).trim();
            const key = rawLang.toLowerCase();
            let found = pick(STACK_LANGS[nextStack] || [], key);
            if (!found && (nextStack === "Mobile (iOS)" || nextStack === "Mobile (Android)")) {
                const alt = nextStack === "Mobile (iOS)" ? "Mobile (Android)" : "Mobile (iOS)";
                const altFound = pick(STACK_LANGS[alt] || [], key);
                if (altFound) {
                    nextStack = alt; setStack(alt); setLanguages([]); setLibraries([]);
                    found = altFound;
                }
            }
            if (found) {
                setLanguages([found.id]);
                setLanguage(found.id);
                const libs = found.libraries || [];
                const libMatch = libs.find((lb) =>
                    lb.id.toLowerCase() === key || lb.name.toLowerCase() === key ||
                    (key.length >= 3 && lb.name.toLowerCase().includes(key)));
                setLibraries(libMatch ? [libMatch.id] : (libs.length === 1 ? [libs[0].id] : []));
            } else {
                toast(`Язык «${rawLang}» не найден в стеке ${nextStack} — выберите вручную`);
            }
        }

        if (res.data.level) {
            const lv = LEVELS.find((x) => x.toLowerCase() === String(res.data.level).trim().toLowerCase());
            if (lv) setLevel(lv);
        }
        if (res.data.format) {
            const fm = FORMATS.find((x) => x.toLowerCase() === String(res.data.format).trim().toLowerCase());
            if (fm) setFormat(fm);
        }
        if (res.data.suggested_salary) {
            const raw = res.data.suggested_salary;
            const num = typeof raw === 'number' ? raw : parseInt(String(raw).replace(/\D/g, ''));
            if (!isNaN(num)) setSalaryFrom(num.toString());
        }
        toast("ИИ успешно разобрал вакансию!", "success");
    } catch (e: any) {
        toast(e.message || "Ошибка ИИ");
    } finally {
        setIsAiLoading(false);
    }
};

  // ── Валидация шага 1 ──
const availableLibraries = languages.flatMap(
  (langId) => STACK_LANGS[stack]?.find((l) => l.id === langId)?.libraries || []
);
const needsLibrary = availableLibraries.length > 0 && stack !== "Fullstack";
const salaryFromNum = parseInt(salaryFrom.replace(/\D/g, "") || "0");
const salaryToNum = parseInt(salaryTo.replace(/\D/g, "") || "0");
const hasSalary = isNegotiable || salaryFromNum > 0 || salaryToNum > 0;
const salaryOrderOk = isNegotiable || !salaryFromNum || !salaryToNum || salaryFromNum <= salaryToNum;
const canGoNext =
  !!title.trim() && !!stack && languages.length > 0 &&
  (!needsLibrary || libraries.length > 0) && hasSalary && salaryOrderOk;
const nextHint = !title.trim() ? "Введите название вакансии"
  : languages.length === 0 ? "Выберите хотя бы один язык"
  : (needsLibrary && !libraries.length) ? "Выберите библиотеку / фреймворк"
  : !hasSalary ? "Укажите зарплату или «По договоренности»"
  : !salaryOrderOk ? "Зарплата «от» больше «до»"
  : "";

// Сбрасываем библиотеки, не подходящие выбранным языкам
useEffect(() => {
    if (!libraries.length) return;
    const avail = new Set(availableLibraries.map((l) => l.id));
    const kept = libraries.filter((id) => avail.has(id));
    if (kept.length !== libraries.length) setLibraries(kept);
}, [stack, languages]);

const handleNext = () => {
  if (!title.trim()) return toast("Введите название вакансии");
  if (!stack) return toast("Выберите стек");
  if (languages.length === 0) return toast("Выберите хотя бы один язык");
  if (needsLibrary && !libraries.length) return toast("Выберите библиотеку / фреймворк");
  if (!hasSalary) return toast("Укажите зарплату или отметьте «По договоренности»");
  if (!salaryOrderOk) return toast("Зарплата «от» не может быть больше «до»");
  if (!generatedSlug) setGeneratedSlug(generateSlug(title, level));
  setStep(2);
};

  const handleSave = async () => {
    setLoading(true);
    try {
      let finalSalary = "По договоренности";
      if (!isNegotiable) {
          const cleanFrom = salaryFrom.replace(/\D/g, "");
          const cleanTo = salaryTo.replace(/\D/g, "");
          if (cleanFrom && cleanTo) finalSalary = `от ${cleanFrom} до ${cleanTo} ₽`;
          else if (cleanFrom) finalSalary = `от ${cleanFrom} ₽`;
          else if (cleanTo) finalSalary = `до ${cleanTo} ₽`;
          else finalSalary = "По договоренности";
      }

      let finalSlug = generatedSlug;
      if (isExternal && !finalSlug) {
          finalSlug = generateSlug(title, level);
      }

      const currentJobs = backendUser?.job_postings || [];
      
      if (isEditing) {
        const updatedJobs = currentJobs.map((j: any) => 
          j.id === jobToEdit.id ? { ...j, title, description, stack, level, salary: finalSalary, format, languages: languages.join(", "), libraries: libraries.join(","), is_external: isExternal, slug: isExternal ? finalSlug : null, created_at: j.created_at || new Date().toISOString() } : j
        );
        await authApi.updateJobs(updatedJobs);
        toast("Вакансия обновлена", "success");
      } else {
        const newJob = { 
            id: Date.now().toString(), 
            title, description, stack, level, salary: finalSalary, format, languages: languages.join(", "),
            libraries: libraries.join(","),
            is_external: isExternal,
            slug: isExternal ? finalSlug : null,
            created_at: new Date().toISOString(),
        };
        await authApi.updateJobs([...currentJobs, newJob]);
        toast("Вакансия опубликована", "success");
      }
      
      onRefresh();
      onClose();
    } catch (e: any) {
      toast(e.message || "Ошибка сохранения");
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
      const TEST_URL = import.meta.env.VITE_TEST_FRONTEND_URL || window.location.origin;
      const url = `${TEST_URL}/v/${generatedSlug}`;
      navigator.clipboard.writeText(url);
      toast("Ссылка скопирована", "success");
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-surface border border-line rounded-[12px] p-4 sm:p-6 w-full max-w-[calc(100vw-2rem)] sm:max-w-lg relative max-h-[90vh] overflow-y-auto custom-scrollbar">
        <button onClick={onClose} className="absolute top-4 right-4 text-ink-3 hover:text-ink z-10"><X size={20} /></button>
        
        {step === 1 && (
            <>
                <h2 className="text-xl font-bold mb-4">{isEditing ? "Редактировать вакансию" : "Создать вакансию"}</h2>
                
                <div className="space-y-4 mb-6">
                  <div className="relative">
                    <label className="text-sm font-medium mb-1 flex justify-between items-end">
                      <span>Описание вакансии</span>
                      <button onClick={handleAiParse} disabled={isAiLoading} className="text-xs font-semibold text-accent hover:text-accent-2 flex items-center gap-1 bg-accent/10 px-2 py-1 rounded-md transition-colors">
                        {isAiLoading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />} Определить автоматически
                      </button>
                    </label>
                    <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="w-full bg-bg-2 border border-transparent focus:border-accent rounded-[10px] p-3 text-sm outline-none focus:ring-1 focus:ring-accent transition-colors placeholder:text-ink-4" placeholder="Скопируйте сюда текст вакансии..." />
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1 block">Название вакансии</label>
                    <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full bg-bg-2 border border-transparent focus:border-accent rounded-[10px] p-3 text-sm outline-none focus:ring-1 focus:ring-accent transition-colors" />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <label className="text-sm font-medium mb-1 block">Стек</label>
                      <button onClick={() => { setOpenStack(!openStack); setOpenLevel(false); setOpenFormat(false); }} className="w-full bg-bg-2 border border-transparent hover:border-line-2 rounded-[10px] p-3 text-sm text-left flex justify-between items-center transition-colors">
                        {stack} <ChevronDown size={16} className={`transition-transform duration-200 ${openStack ? "rotate-180" : ""}`} />
                      </button>
                      <AnimatePresence>
                        {openStack && (
                          <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="absolute top-full left-0 right-0 mt-1.5 bg-surface border border-line rounded-[10px] shadow-lg z-50 py-1 max-h-48 overflow-y-auto custom-scrollbar">
                            {STACKS.map(s => (
                              <button key={s} onClick={() => { setStack(s); setLanguages([]); setLibraries([]); setOpenStack(false); }} className="w-full text-left px-3.5 py-2 text-[13px] hover:bg-surface-2 flex items-center justify-between transition-colors text-ink-2">
                                {s} {stack === s && <Check size={14} className="text-accent" />}
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="relative">
                      <label className="text-sm font-medium mb-1 block">Уровень</label>
                      <button onClick={() => { setOpenLevel(!openLevel); setOpenStack(false); setOpenFormat(false); }} className="w-full bg-bg-2 border border-transparent hover:border-line-2 rounded-[10px] p-3 text-sm text-left flex justify-between items-center transition-colors">
                        {level} <ChevronDown size={16} className={`transition-transform duration-200 ${openLevel ? "rotate-180" : ""}`} />
                      </button>
                      <AnimatePresence>
                        {openLevel && (
                          <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="absolute top-full left-0 right-0 mt-1.5 bg-surface border border-line rounded-[10px] shadow-lg z-50 py-1 max-h-48 overflow-y-auto custom-scrollbar">
                            {LEVELS.map(l => (
                              <button key={l} onClick={() => { setLevel(l); setOpenLevel(false); }} className="w-full text-left px-3.5 py-2 text-[13px] hover:bg-surface-2 flex items-center justify-between transition-colors text-ink-2">
                                {l} {level === l && <Check size={14} className="text-accent" />}
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Выбор языков */}
                  {stack && STACK_LANGS[stack] && (
                      <div>
                          <label className="text-sm font-medium mb-1 block">Языки (до {maxLangs})</label>
                          <div className="flex flex-wrap gap-2">
                              {STACK_LANGS[stack].map(lang => {
                                  const active = languages.includes(lang.id);
                                  return (
                                      <button
                                          key={lang.id}
                                          type="button"
                                          onClick={() => {
                                              if (active) setLanguages(l => l.filter(x => x !== lang.id));
                                              else if (maxLangs === 1) setLanguages([lang.id]);
                                           else if (languages.length < maxLangs) setLanguages(l => [...l, lang.id]);
                                          }}
                                          className={`px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-colors ${active ? "bg-accent text-white border-accent" : "bg-bg-2 border-line text-ink-2 hover:border-line-2"}`}
                                      >
                                          {lang.name}
                                      </button>
                                  );
                              })}
                          </div>
                      </div>
                  )}


                                    {availableLibraries.length > 0 && (
                      <div>
                          <label className="text-sm font-medium mb-1 block">
                              Библиотека / Фреймворк (до {MAX_LIBS} — вопросы будут миксоваться){stack === "Fullstack" ? " (необязательно)" : ""}
                          </label>
                          <div className="flex flex-wrap gap-2">
                              {availableLibraries
                                  .filter((lib, i, self) => self.findIndex((l) => l.id === lib.id) === i)
                                  .map((lib) => {
                                      const active = libraries.includes(lib.id);
                                      return (
                                          <button key={lib.id} type="button" onClick={() => setLibraries(prev => prev.includes(lib.id) ? prev.filter(x => x !== lib.id) : (prev.length >= MAX_LIBS ? prev : [...prev, lib.id]))}
                                              className={`px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-colors ${active ? "bg-accent text-white border-accent" : "bg-bg-2 border-line text-ink-2 hover:border-line-2"}`}>
                                              {lib.name}
                                          </button>
                                      );
                                  })}
                          </div>
                      </div>
                  )}
                  <div className="relative">
                    <label className="text-sm font-medium mb-1 block">Формат</label>
                    <button onClick={() => { setOpenFormat(!openFormat); setOpenStack(false); setOpenLevel(false); }} className="w-full bg-bg-2 border border-transparent hover:border-line-2 rounded-[10px] p-3 text-sm text-left flex justify-between items-center transition-colors">
                      {format} <ChevronDown size={16} className={`transition-transform duration-200 ${openFormat ? "rotate-180" : ""}`} />
                    </button>
                    <AnimatePresence>
                      {openFormat && (
                        <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="absolute top-full left-0 right-0 mt-1.5 bg-surface border border-line rounded-[10px] shadow-lg z-50 py-1 max-h-48 overflow-y-auto custom-scrollbar">
                          {FORMATS.map(f => (
                            <button key={f} onClick={() => { setFormat(f); setOpenFormat(false); }} className="w-full text-left px-3.5 py-2 text-[13px] hover:bg-surface-2 flex items-center justify-between transition-colors text-ink-2">
                              {f} {format === f && <Check size={14} className="text-accent" />}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="pt-2">
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-medium block">Зарплата (₽)</label>
                      <button 
                        type="button"
                        onClick={() => setIsNegotiable(!isNegotiable)}
                        className="flex items-center gap-2 group cursor-pointer py-2 -my-2"
                      >
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${isNegotiable ? 'bg-accent border-accent' : 'border-line-2 group-hover:border-accent bg-surface'}`}>
                          {isNegotiable && <Check size={14} className="text-white" />}
                        </div>
                        <span className={`text-[13px] transition-colors ${isNegotiable ? 'text-ink font-medium' : 'text-ink-3 group-hover:text-ink'}`}>По договоренности</span>
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                      <input 
                        value={salaryFrom} 
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, "");
                          setSalaryFrom(raw ? parseInt(raw).toLocaleString("ru-RU") : "");
                        }} 
                        disabled={isNegotiable}
                        className="w-full bg-bg-2 border border-transparent focus:border-accent rounded-[10px] py-2.5 px-4 text-[15px] outline-none focus:ring-2 focus:ring-accent/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed" 
                        placeholder="От"
                      />
                      <span className="text-ink-3 font-medium text-center sm:text-left hidden sm:block">—</span>
                      <span className="text-ink-3 font-medium text-center block sm:hidden text-xs my-1">до</span>
                      <input 
                        value={salaryTo} 
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, "");
                          setSalaryTo(raw ? parseInt(raw).toLocaleString("ru-RU") : "");
                        }} 
                        disabled={isNegotiable}
                        className="w-full bg-bg-2 border border-transparent focus:border-accent rounded-[10px] py-2.5 px-4 text-[15px] outline-none focus:ring-2 focus:ring-accent/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed" 
                        placeholder="До"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-line">
                 {nextHint && <span className="mr-auto self-center text-[13.5px] text-ink-3">{nextHint}</span>}
                  <button onClick={onClose} className="px-4 py-2 rounded-[10px] font-medium hover:bg-surface-2 transition-colors">Отмена</button>
                  <button
                 onClick={handleNext}
                 disabled={!canGoNext}
                 title={nextHint || undefined}
                 className="px-5 py-2 bg-accent text-white rounded-[10px] font-medium hover:bg-accent-2 transition-colors flex items-center gap-2 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-accent"
               >
                 Далее
               </button>
                </div>
            </>
        )}

        {step === 2 && (
            <>
                <h2 className="text-xl font-bold mb-2">Где размещена вакансия?</h2>
                <p className="text-[13px] text-ink-3 mb-6">Это определит, как кандидаты будут откликаться.</p>
                
                <div className="space-y-3 mb-8">
                    <button onClick={() => setIsExternal(false)} className={`w-full flex items-start gap-4 p-4 rounded-[10px] border transition-all text-left ${!isExternal ? "border-accent bg-accent/5" : "border-line bg-surface-2 hover:border-line-2"}`}>
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${!isExternal ? "bg-accent text-white" : "bg-surface text-ink-3"}`}>
                            <Briefcase size={20} />
                        </div>
                        <div>
                            <div className="font-semibold text-[15px] mb-1">Только на Verum</div>
                            <div className="text-[13.5px] text-ink-3 leading-relaxed">Мы сами подберем кандидатов из нашей базы, подходящих под ваши требования.</div>
                        </div>
                    </button>

                    <button onClick={() => setIsExternal(true)} className={`w-full flex items-start gap-4 p-4 rounded-[10px] border transition-all text-left ${isExternal ? "border-accent bg-accent/5" : "border-line bg-surface-2 hover:border-line-2"}`}>
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isExternal ? "bg-accent text-white" : "bg-surface text-ink-3"}`}>
                            <Globe size={20} />
                        </div>
                        <div>
                            <div className="font-semibold text-[15px] mb-1">На внешнем ресурсе (hh.ru)</div>
                            <div className="text-[13.5px] text-ink-3 leading-relaxed">Вы получите ссылку, которую сможете прикрепить к вакансии на hh.ru. Кандидаты пройдут тест и попадут в топ.</div>
                        </div>
                    </button>
                </div>

                {isExternal && (
                    <div className="bg-surface-2 border border-line rounded-[10px] p-4 mb-8">
                        <div className="text-[13.5px] font-semibold text-ink-3 uppercase tracking-wider mb-2">Ваша персональная ссылка</div>
                        <div className="flex items-center gap-2">
                            <input readOnly value={`${(import.meta.env.VITE_TEST_FRONTEND_URL || window.location.origin)}/v/${generatedSlug}`} className="flex-1 bg-bg-2 border border-line rounded-lg px-3 py-2 text-[13px] text-ink-2 outline-none" />
                            <button onClick={() => setGeneratedSlug(generateSlug(title, level))} className="p-2 bg-surface border border-line rounded-lg hover:text-accent transition-colors" title="Сгенерировать новую ссылку"><RefreshCw size={16} /></button>
                            <button onClick={copyLink} className="p-2 bg-surface border border-line rounded-lg hover:text-accent transition-colors" title="Копировать"><Copy size={16} /></button>
                        </div>
                    </div>
                )}

                <div className="flex justify-end gap-3 pt-4 border-t border-line">
                    <button onClick={() => setStep(1)} className="px-5 py-2.5 rounded-[10px] font-medium hover:bg-surface-2 transition-colors">Назад</button>
                    <button onClick={handleSave} disabled={loading || !canGoNext} className="px-6 py-2.5 bg-accent text-white rounded-[10px] font-medium hover:bg-accent-2 transition-colors flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-accent">
                        {loading && <Loader2 size={16} className="animate-spin" />}
                        {isExternal ? "Сохранить и скопировать" : "Сохранить"}
                    </button>
                </div>
            </>
        )}
      </motion.div>
    </div>
  );
}
