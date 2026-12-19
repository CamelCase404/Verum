import { useState, useEffect } from "react";
import { useModalScrollLock } from "@/hooks/useModalScrollLock";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2, Sparkles, ChevronDown, Check } from "lucide-react";
import { authApi } from "@/api";
import { toast } from "@/components/layout/ToastContainer";

const STACKS = ["Mobile (iOS)","Mobile (Android)","Frontend","Backend", "Fullstack","GameDev","DevOps / SRE","Data / ML", "Data Analyst"];
const LEVELS = ["Junior", "Middle", "Senior"];
const STACK_LANGS: Record<string, string[]> = {
    "Mobile (iOS)": ["Swift", "Objective-C", "SwiftUI", "UIKit", "Combine"],
    "Mobile (Android)": ["Kotlin", "Java", "Jetpack Compose", "Coroutines"],
    "Frontend": ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Vue", "Svelte"],
    "Backend": ["Python", "FastAPI", "Django", "Go", "Node.js", "Java", "C#", "Next.js", "PHP", "Laravel", "Symfony"],
    "GameDev": ["Unity (C#)", "Unreal (C++)", "Godot (GDScript)"],
    "DevOps / SRE": ["Docker", "Kubernetes", "Terraform", "Ansible", "Bash"],
    "Data / ML": ["Python", "Pandas", "PyTorch", "TensorFlow", "SQL", "R"]
};

STACK_LANGS["Fullstack"] = [
    ...(STACK_LANGS["Frontend"] || []),
    ...(STACK_LANGS["Backend"] || []),
];
STACK_LANGS["Data Analyst"] = ["SQL", "Python", "Pandas", "NumPy", "Power BI", "Tableau", "ClickHouse"];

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
    "Data Analyst": 3,
};

export function CreateCaseModal({ onClose, backendUser, onRefresh }: { onClose: () => void, backendUser: any, onRefresh: () => void }) {
    useModalScrollLock();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stack, setStack] = useState("Frontend");
  const [level, setLevel] = useState("Middle");
  const [budget, setBudget] = useState("");
  const [languages, setLanguages] = useState<string[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const [openStack, setOpenStack] = useState(false);
  const [openLevel, setOpenLevel] = useState(false);
    const maxLangs = STACK_MAX_LANGS[stack] ?? 4;

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const handleAiParse = async () => {
    if (!description.trim()) return toast("Сначала вставьте описание задачи");
    setIsAiLoading(true);
    try {
        const res = await authApi.parseJob(description);
        if (res.data.title) setTitle(res.data.title);

        let nextStack = stack;
        if (res.data.stack) {
            const rawStack = String(res.data.stack).trim();
            const normalized = STACK_MAP[rawStack.toLowerCase()] || rawStack;
            if (STACKS.includes(normalized)) {
                if (normalized !== stack) setLanguages([]);
                setStack(normalized);
                nextStack = normalized;
            } else {
                toast(`Стек «${rawStack}» не распознан — выберите вручную`);
            }
        }

        if (res.data.language) {
            const rawLang = String(res.data.language).trim();
            const key = rawLang.toLowerCase();
            const pool = STACK_LANGS[nextStack] || [];
            const found = pool.find((x) => x.toLowerCase() === key)
                || (key.length >= 3
                    ? pool.find((x) => x.toLowerCase().includes(key) || key.includes(x.toLowerCase()))
                    : undefined);
            if (found) setLanguages([found]);
            else toast(`Язык «${rawLang}» не найден в стеке ${nextStack} — выберите вручную`);
        }

        if (res.data.level) {
            const lv = LEVELS.find((x) => x.toLowerCase() === String(res.data.level).trim().toLowerCase());
            if (lv) setLevel(lv);
        }
        toast("ИИ успешно разобрал задачу!", "success");
    } catch (e: any) {
        toast(e.message || "Ошибка ИИ");
    } finally {
        setIsAiLoading(false);
    }
};

  const budgetNum = parseInt(budget.replace(/\D/g, "") || "0");
const canPublish = !!title.trim() && !!stack && languages.length > 0 && budgetNum > 0;
const publishHint = !title.trim() ? "Введите название кейса"
  : languages.length === 0 ? "Выберите хотя бы один язык"
  : budgetNum <= 0 ? "Укажите бюджет"
  : "";

const handleSave = async () => {
    if (!title.trim()) return toast("Введите название кейса");
    if (!stack) return toast("Выберите стек");
    if (languages.length === 0) return toast("Выберите хотя бы один язык");
if (budgetNum <= 0) return toast("Укажите бюджет кейса");
    setLoading(true);
    try {
      const currentJobs = backendUser?.job_postings || [];
      const newCase = { 
          id: Date.now().toString(), 
          title, 
          description, 
          stack, 
          level, 
          salary: budget ? `Бюджет: ${budget} ₽` : "По договоренности", 
          format: "Удалённо (кейс)",
          languages: languages.join(", "),
          type: "case",
          created_at: new Date().toISOString(),
      };
      await authApi.updateJobs([...currentJobs, newCase]);
      toast("Кейс опубликован", "success");
      onRefresh();
      onClose();
    } catch (e: any) {
      toast(e.message || "Ошибка сохранения");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-surface border border-line rounded-[12px] p-4 sm:p-6 w-full max-w-[calc(100vw-2rem)] sm:max-w-lg relative max-h-[90vh] overflow-y-auto custom-scrollbar">
        <button onClick={onClose} className="absolute top-4 right-4 text-ink-3 hover:text-ink"><X size={20} /></button>
        <h2 className="text-xl font-bold mb-4">Создать кейс</h2>
        
        <div className="space-y-4 mb-6">
          <div className="relative">
            <label className="text-sm font-medium mb-1 flex justify-between items-end">
              <span>Описание задачи</span>
              <button onClick={handleAiParse} disabled={isAiLoading} className="text-xs font-semibold text-accent hover:text-accent-2 flex items-center gap-1 bg-accent/10 px-2 py-1 rounded-md transition-colors">
                {isAiLoading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />} Определить автоматически
              </button>
            </label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="w-full bg-bg-2 border border-transparent focus:border-accent rounded-[10px] p-3 text-sm outline-none focus:ring-1 focus:ring-accent transition-colors placeholder:text-ink-4" placeholder="Опишите, что нужно сделать..." />
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">Название кейса</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full bg-bg-2 border border-transparent focus:border-accent rounded-[10px] p-3 text-sm outline-none focus:ring-1 focus:ring-accent transition-colors" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="relative">
              <label className="text-sm font-medium mb-1 block">Стек</label>
              <button onClick={() => { setOpenStack(!openStack); setOpenLevel(false); }} className="w-full bg-bg-2 border border-transparent hover:border-line-2 rounded-[10px] p-3 text-sm text-left flex justify-between items-center transition-colors">
                {stack} <ChevronDown size={16} className={`transition-transform duration-200 ${openStack ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence>
                {openStack && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="absolute top-full left-0 right-0 mt-1.5 bg-surface border border-line rounded-[10px] shadow-lg z-50 py-1 max-h-48 overflow-y-auto custom-scrollbar">
                    {STACKS.map(s => (
                      <button key={s} onClick={() => { setStack(s); setLanguages([]); setOpenStack(false); }} className="w-full text-left px-3.5 py-2 text-[13px] hover:bg-surface-2 flex items-center justify-between transition-colors text-ink-2">
                        {s} {stack === s && <Check size={14} className="text-accent" />}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="relative">
              <label className="text-sm font-medium mb-1 block">Требуемый уровень</label>
              <button onClick={() => { setOpenLevel(!openLevel); setOpenStack(false); }} className="w-full bg-bg-2 border border-transparent hover:border-line-2 rounded-[10px] p-3 text-sm text-left flex justify-between items-center transition-colors">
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


          {stack && STACK_LANGS[stack] && (
              <div>
                  <label className="text-sm font-medium mb-1 block">Языки (до {maxLangs})</label>
                  <div className="flex flex-wrap gap-2">
                      {STACK_LANGS[stack].map(lang => {
                          const active = languages.includes(lang);
                          return (
                              <button
                                  key={lang}
                                  type="button"
                                  onClick={() => {
                                      if (active) setLanguages(l => l.filter(x => x !== lang));
                                      else if (maxLangs === 1) setLanguages([lang]);
                                   else if (languages.length < maxLangs) setLanguages(l => [...l, lang]);
                                  }}
                                  className={`px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-colors ${active ? "bg-accent text-white border-accent" : "bg-bg-2 border-line text-ink-2 hover:border-line-2"}`}
                              >
                                  {lang}
                              </button>
                          );
                      })}
                  </div>
              </div>
          )}

          <div>
            <label className="text-sm font-medium mb-1 block">Бюджет (₽)</label>
            <input value={budget} inputMode="numeric" onChange={(e) => { const raw = e.target.value.replace(/\D/g, ""); setBudget(raw ? parseInt(raw).toLocaleString("ru-RU") : ""); }} placeholder="Например: 50 000" className="w-full bg-bg-2 border border-transparent focus:border-accent rounded-[10px] p-3 text-sm outline-none focus:ring-1 focus:ring-accent transition-colors" />
          </div>
        </div>

        <div className="flex gap-3 justify-end pt-4 border-t border-line">
      {publishHint && <span className="mr-auto self-center text-[13.5px] text-ink-3">{publishHint}</span>}
          <button onClick={onClose} className="px-4 py-2 rounded-[10px] font-medium hover:bg-surface-2 transition-colors">Отмена</button>
          <button onClick={handleSave} disabled={loading || !canPublish} className="px-5 py-2 bg-accent text-white rounded-[10px] font-medium hover:bg-accent-2 transition-colors flex items-center gap-2 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-accent">
            {loading && <Loader2 size={16} className="animate-spin" />} Опубликовать
          </button>
        </div>
      </motion.div>
    </div>
  );
}
