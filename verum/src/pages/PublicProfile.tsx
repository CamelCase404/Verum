import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { authApi, chatApi } from "@/api";
import {
  Target, ArrowLeft, Github, ShieldCheck, Star, GitFork, GitCommit,
  Image as ImageIcon, Globe, Briefcase, AlertCircle, MessageSquare,
  Brain, CheckCircle2, XCircle, Sparkles, ExternalLink, Building2,
  Layers, Code2, Zap, Activity, ChevronDown,
} from "lucide-react";
import { ViewJobModal } from "@/components/modals/ViewJobModal";
import { Modal } from "@/components/ui/Modal";
import { HireConfirmModal } from "@/components/modals/HireConfirmModal";
import { useAppStore } from "@/store/useAppStore";

const LANG_COLORS = ["bg-[#3178c6]", "bg-[#e34c26]", "bg-[#178600]", "bg-[#3572A5]", "bg-[#f1e05a]", "bg-[#89e051]"];

const AXES = [
  { key: "architecture", label: "Архитектура", icon: Layers, pos: { x: 50, y: 6 } },
  { key: "code_understanding", label: "Ревью кода ИИ", icon: Code2, pos: { x: 92, y: 38 } },
  { key: "prompting", label: "Работа с ИИ", icon: Brain, pos: { x: 76, y: 86 } },
  { key: "adaptability", label: "Адаптация", icon: Zap, pos: { x: 24, y: 86 } },
  { key: "soft_skills", label: "Soft Skills", icon: Activity, pos: { x: 8, y: 38 } },
];

const THRESHOLD = 75;

function useCountUp(target: number, duration = 850) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

function Head({ title, right }: { title: string; right?: any }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
      <h3 className="font-heading text-[17px] font-bold tracking-tight text-ink">{title}</h3>
      {right}
    </div>
  );
}

function Label({ children, right }: { children: any; right?: any }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <span className="text-[13.5px] font-bold uppercase tracking-[0.12em] text-ink-4">{children}</span>
      {right}
    </div>
  );
}

function ScoreSummary({ value, comments }: { value: number; comments: any[] }) {
  const shown = useCountUp(value, 1100);
  const axes = AXES.map((a) => {
    const c = (comments || []).find((x: any) => x.skill === a.key);
    return { key: a.key, label: a.label, score: c?.score ?? 0 };
  });
  const passed = axes.filter((a) => a.score >= THRESHOLD).length;
  const strong = value >= THRESHOLD;

  return (
    <div className="mb-8 grid grid-cols-1 items-end gap-8 border-b border-line pb-7 lg:grid-cols-[minmax(0,auto)_minmax(0,1fr)_minmax(0,auto)] lg:gap-12">
      <div>
        <div className="mb-1.5 text-[13px] font-bold uppercase tracking-[0.14em] text-ink-4">Суммарный балл</div>
        <div className="flex items-baseline gap-2">
          <span className={`font-heading text-[64px] font-extrabold leading-none tabular-nums ${strong ? "text-accent" : "text-ink"}`}>{shown}</span>
          <span className="font-heading text-[24px] font-bold text-ink-4">/100</span>
        </div>
      </div>

      <div className="min-w-0">
        <div className="mb-2 flex items-center justify-between text-[13.5px]">
          <span className="text-ink-4">Шкала оценки</span>
          <span className={`font-semibold ${strong ? "text-accent" : "text-ink-3"}`}>
            {strong ? "порог пройден" : "ниже порога 75"}
          </span>
        </div>
        <div className="relative h-3 overflow-hidden rounded-full bg-surface-2">
          <motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, value))}%` }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            className={`h-full rounded-full ${strong ? "bg-accent" : "bg-ink-4"}`} />
          <span className="absolute top-0 h-full w-[2px] bg-bg" style={{ left: `${THRESHOLD}%` }} />
        </div>
        <div className="relative mt-2 h-5 text-[13px] text-ink-4">
          <span className="absolute left-0">0</span>
          <span className="absolute -translate-x-1/2 font-semibold text-accent" style={{ left: `${THRESHOLD}%` }}>75</span>
          <span className="absolute right-0">100</span>
        </div>
      </div>

      <div>
        <div className="mb-2 text-[13px] font-bold uppercase tracking-[0.14em] text-ink-4">Оси выше порога</div>
        <div className="flex items-end gap-4">
          <span className="font-heading text-[30px] font-extrabold leading-none tabular-nums">
            {passed}<span className="text-[18px] text-ink-4">/{axes.length}</span>
          </span>
          <div className="flex items-end gap-1.5">
            {axes.map((a) => (
              <motion.span key={a.key} title={`${a.label}: ${a.score}`}
                initial={{ height: 6 }} animate={{ height: 8 + (a.score / 100) * 26 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
                className={`w-2.5 rounded-[3px] ${a.score >= THRESHOLD ? "bg-accent" : "bg-ink-4"}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════ НАВЫКИ: селектор → радар → карточка по выбору ══════════ */
function SkillExplorer({ comments, materials }: { comments: any[]; materials: Record<string, any[]> }) {
  const [sel, setSel] = useState<string | null>(null);

  const axes = AXES.map((a) => {
    const c = (comments || []).find((x: any) => x.skill === a.key);
    return { ...a, score: c?.score ?? 0, comment: c?.comment ?? "", verdict: c?.verdict ?? "mid", has: !!c };
  });
  const cur = axes.find((a) => a.key === sel) || null;

  const ring = (r: number) => AXES.map((a) => `${50 + (a.pos.x - 50) * r},${50 + (a.pos.y - 50) * r}`).join(" ");
  const pts = axes.map((a) => `${50 + (a.pos.x - 50) * (a.score / 100)},${50 + (a.pos.y - 50) * (a.score / 100)}`).join(" ");

  return (
    <div>
      {/* селектор осей — управляющая панель этого же блока */}
      <div className="mb-7 flex flex-wrap gap-2">
        {axes.map((a) => {
          const on = sel === a.key;
          return (
            <button key={a.key} onClick={() => setSel(on ? null : a.key)}
              className={`inline-flex items-center gap-2 rounded-[10px] border px-3.5 py-2 text-[14px] font-semibold transition-colors ${
                on ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2 hover:border-accent hover:text-accent"
              }`}>
              <a.icon size={15} /> {a.label}
              <span className={`tabular-nums ${on ? "text-white opacity-80" : a.score >= THRESHOLD ? "text-accent" : "text-ink-4"}`}>{a.score}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)] lg:gap-14">
        {/* РАДАР */}
        <div className="relative mx-auto aspect-square w-full max-w-[430px]">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
            {[0.25, 0.5, 1].map((r) => (
              <polygon key={r} points={ring(r)} fill="none" stroke="currentColor" className="text-line-2" strokeWidth={0.35} opacity={0.45} />
            ))}
            <polygon points={ring(THRESHOLD / 100)} fill="none" stroke="currentColor" className="text-accent" strokeWidth={0.4} strokeDasharray="1.6 2.2" opacity={0.5} />
            {/* спицы одинаковые для всех осей — без подсветки выбранной */}
            {AXES.map((a) => (
              <line key={a.key} x1={50} y1={50} x2={a.pos.x} y2={a.pos.y} stroke="currentColor"
                className="text-line-2" strokeWidth={0.35} opacity={0.5} />
            ))}
            <motion.polygon points={pts} fill="currentColor" stroke="currentColor" className="text-accent" strokeWidth={0.9}
              vectorEffect="non-scaling-stroke" initial={{ pathLength: 0, fillOpacity: 0, opacity: 0 }}
              animate={{ pathLength: 1, fillOpacity: 0.16, opacity: 1 }} transition={{ duration: 1.1, ease: "easeOut" }} />
          </svg>

          {axes.map((a) => {
            const on = sel === a.key;
            return (
              <button key={a.key} type="button" aria-label={a.label} onClick={() => setSel(on ? null : a.key)}
                className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5"
                style={{ left: `${a.pos.x}%`, top: `${a.pos.y}%` }}>
                <span className={`flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-300 group-hover:scale-110 ${
                  on ? "border-accent bg-accent text-white" : "border-line bg-surface text-accent"
                }`}>
                  <a.icon size={19} />
                </span>
                <span className={`whitespace-nowrap text-[13.5px] font-semibold transition-colors ${on ? "text-ink" : "text-ink-3"}`}>{a.label}</span>
              </button>
            );
          })}
        </div>

        {/* ПАНЕЛЬ */}
        <div className="flex min-h-[250px] items-center">
          <AnimatePresence mode="wait" initial={false}>
            {cur ? (
              <ScoreCard key={cur.key} axis={cur} materials={materials[cur.key] || []} />
            ) : (
              <motion.div key="idle" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="w-full">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[12px] border border-line bg-surface-2 text-accent">
                  <Target size={21} />
                </div>
                <p className="text-[16px] leading-relaxed text-ink-2">
                  Выберите компетенцию — покажем балл, вердикт ИИ и разбор именно по этой оси.
                </p>
                <div className="mt-5 flex flex-wrap gap-4 text-[13.5px] text-ink-4">
                  <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-accent" /> 75+ — норма</span>
                  <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-ink-4" /> ниже 75 — зона роста</span>
                  <span className="inline-flex items-center gap-2"><span className="h-[2px] w-5 border-t-2 border-dashed border-accent" /> порог 75</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function ScoreCard({ axis, materials }: { axis: any; materials: any[] }) {
  const shown = useCountUp(axis.score);
  const strong = axis.score >= THRESHOLD;
  const verdictLabel = axis.score >= THRESHOLD ? "Сильная сторона" : axis.score >= 50 ? "Средний уровень" : "Зона роста";

  return (
    <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="w-full">
      <div className="mb-4 flex items-start gap-4">
        <motion.span initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 320, damping: 20 }}
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] border border-line ${
            strong ? "bg-accent-soft text-accent" : "bg-surface-2 text-ink-3"
          }`}>
          <axis.icon size={24} />
        </motion.span>
        <div className="min-w-0 flex-1">
          <h4 className="font-heading text-[21px] font-bold leading-tight">{axis.label}</h4>
          <span className={`mt-1.5 inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-[13px] font-bold ${
            strong ? "bg-accent-soft text-accent" : "bg-surface-2 text-ink-3"
          }`}>
            {strong ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />} {verdictLabel}
          </span>
        </div>
        <div className={`font-heading text-[44px] font-extrabold leading-none tabular-nums ${strong ? "text-accent" : "text-ink-2"}`}>
          {shown}
        </div>
      </div>

      <div className="relative mb-5 h-2 overflow-hidden rounded-full bg-surface-2">
        <motion.div initial={{ width: 0 }} animate={{ width: `${axis.score}%` }} transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className={`h-full rounded-full ${strong ? "bg-accent" : "bg-ink-4"}`} />
        <span className="absolute top-0 h-full w-[2px] bg-bg" style={{ left: `${THRESHOLD}%` }} />
      </div>

      <p className="text-[15.5px] leading-relaxed text-ink-2">
        {axis.comment || (strong ? "Компетенция выше порога — подтверждена на собеседовании." : "Ось ниже порога 75. Разбор появится после пересдачи.")}
      </p>

      {materials.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <Label>Материалы по оси</Label>
          <div className="flex flex-col gap-2.5">
            {materials.map((l: any) => (
              <a key={l.u} href={l.u} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-ink-3 transition-colors hover:text-accent">
                <ExternalLink size={14} /> {l.t}
                {l.provider && <span className="text-[13px] font-normal text-ink-4">· {l.provider}</span>}
              </a>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

/* ══════════ ВЕРДИКТ ИИ: одна вертикальная линия чтения ══════════ */
function VerdictBlock({ summary, aiResume, strengths, gaps }: { summary: string; aiResume?: string; strengths: string[]; gaps: string[] }) {
  const [tab, setTab] = useState<"plus" | "minus">("plus");
  const [openResume, setOpenResume] = useState(false);
  const list = tab === "plus" ? strengths : gaps;

  const TABS = [
    { id: "plus" as const, label: "Сильные стороны", n: strengths.length, icon: CheckCircle2, tone: "text-accent" },
    { id: "minus" as const, label: "Зоны роста", n: gaps.length, icon: XCircle, tone: "text-warn" },
  ];

  return (
    <div>
      <Head title="Вердикт ИИ" />

      {/* 1 — вердикт */}
      <blockquote className="relative border-l-2 border-accent pl-5">
        <span className="absolute -left-[13px] top-0 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white">
          <Sparkles size={12} />
        </span>
        <p className="text-[16px] leading-relaxed text-ink-2">{summary}</p>
      </blockquote>

      {/* 2 — переключатель, во всю ширину, с явным активным состоянием */}
      <div className="mt-7 flex w-full rounded-[10px] border border-line bg-surface p-1">
        {TABS.map((t) => {
          const on = tab === t.id;
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`relative flex flex-1 items-center justify-center gap-2 rounded-[8px] px-4 py-2.5 text-[15px] font-semibold transition-colors ${
                on ? "text-white" : "text-ink-3 hover:text-ink"
              }`}>
              {on && (
                <motion.span layoutId="verdict-pill" className="absolute inset-0 rounded-[8px] bg-accent"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <t.icon size={16} className="relative" />
              <span className="relative">{t.label}</span>
              <span className={`relative rounded-[6px] px-1.5 py-0.5 text-[13px] tabular-nums ${on ? "bg-white/20 text-white" : "bg-surface-2 text-ink-3"}`}>{t.n}</span>
            </button>
          );
        })}
      </div>

      {/* 3 — список выбранной вкладки */}
      <div className="mt-5">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.24 }}>
            {list.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {list.map((s, i) => (
                  <motion.div key={`${tab}-${i}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-start gap-3.5 rounded-[12px] border border-line bg-surface p-4 transition-colors hover:border-accent">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] ${
                      tab === "plus" ? "bg-accent-soft text-accent" : "bg-warn-soft text-warn"
                    }`}>
                      {tab === "plus" ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                    </span>
                    <p className="text-[15px] leading-relaxed text-ink-2">{s}</p>
                  </motion.div>
                ))}
              </div>
            ) : (
              <p className="text-[15px] text-ink-3">{tab === "plus" ? "Сильные стороны не выделены." : "Зон роста не выявлено."}</p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 4 — резюме, свёрнуто по умолчанию */}
      {aiResume && aiResume.trim() !== summary.trim() && (
        <div className="mt-7 border-t border-line pt-5">
          <button onClick={() => setOpenResume((v) => !v)}
            className="flex w-full items-center justify-between text-left text-[15px] font-semibold text-ink-2 transition-colors hover:text-accent">
            <span className="inline-flex items-center gap-2"><Brain size={16} className="text-accent" /> ИИ-резюме для профиля</span>
            <ChevronDown size={17} className={`text-ink-4 transition-transform ${openResume ? "rotate-180" : ""}`} />
          </button>
          <AnimatePresence initial={false}>
            {openResume && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: "easeOut" }} className="overflow-hidden">
                <p className="pt-3 text-[15px] leading-relaxed text-ink-2">{aiResume}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

export function PublicProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showAllRepos, setShowAllRepos] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [isHireOpen, setIsHireOpen] = useState(false);
  const currentUser = useAppStore((s) => s.user);

  useEffect(() => {
    if (!id || !id.trim()) { setLoading(false); setUser(null); return; }
    authApi.getPublicUser(id as string)
      .then((res) => { setUser(res.data); setLoading(false); })
      .catch(() => { setLoading(false); setUser(null); });
  }, [id]);

  const formatSalaryText = (val: string) => {
    if (!val) return "";
    if (val.toLowerCase().includes("договоренности")) return val;
    const n = val.match(/\d+/g);
    if (n && n.length >= 2) return `${parseInt(n[0]).toLocaleString("ru-RU")} — ${parseInt(n[1]).toLocaleString("ru-RU")} ₽`;
    if (n && n.length === 1) return `${parseInt(n[0]).toLocaleString("ru-RU")} ₽`;
    return val;
  };

  if (loading) return <div className="p-10 text-center text-[15px] text-ink-3">Загрузка профиля…</div>;
  if (!user) return <div className="p-10 text-center text-[15px] text-ink-3">Пользователь не найден</div>;

  const skills = user?.skills;
  const isTested = !!skills && skills.final_grade && skills.final_grade !== "Reject";
  const githubData = user?.github_stats;
  const isCompany = user.role === "company";
  const initials = user?.full_name?.substring(0, 2).toUpperCase() || "??";

  const estimatedSalary = (() => {
    if (!isTested) return 0;
    const base: Record<string, number> = { Junior: 60000, Middle: 150000, Senior: 250000 };
    const t = (base[skills.final_grade] || 0) * (0.8 + ((skills.total_score_100 || 0) / 100) * 0.5);
    return Math.round(t + Math.min((githubData?.total_stars || 0) * 1000, 30000));
  })();
  const estimatedCase = Math.round((skills?.total_score_100 || 50) * 500 + 10000);

  const handleStartChat = async () => {
    if (!currentUser) { window.location.href = "/login"; return; }
    if (currentUser.role !== "company") { alert("Чат с разработчиком может открыть только компания."); return; }
    if (user.is_unlocked) {
      try { const res = await chatApi.startChat(user.id); window.location.href = `/messages?chat=${res.data.conversation_id}`; }
      catch (e) { console.error(e); }
    } else setIsHireOpen(true);
  };

  const rows = [
    { l: "Уровень", v: isTested ? skills.final_grade : "не подтверждён", accent: isTested },
    { l: "Опыт", v: `${user.experience_years || 0} лет` },
    ...(isTested ? [
      { l: "Зарплата (найм)", v: `~${(user.expected_salary || estimatedSalary).toLocaleString("ru-RU")} ₽`, sub: `системная ~${estimatedSalary.toLocaleString("ru-RU")} ₽` },
      { l: "Стоимость кейса", v: `~${(user.project_rate || estimatedCase).toLocaleString("ru-RU")} ₽`, sub: `системная ~${estimatedCase.toLocaleString("ru-RU")} ₽` },
    ] : []),
    ...(skills?.stack_id ? [{ l: "Стек", v: skills.stack_id, cap: true }] : []),
  ];

  return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="mx-auto max-w-[1400px] px-4 py-6 md:px-8 md:py-10">
        <button onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-2 text-[15px] text-ink-3 transition-colors hover:text-accent">
          <ArrowLeft size={16} /> Назад
        </button>

        <div className="mb-8 border-b border-line pb-5">
          <h1 className="font-heading text-[26px] font-bold tracking-tight md:text-[32px]">{user.full_name}</h1>
          <p className="mt-1 text-[15px] text-ink-3">{isCompany ? "Профиль компании" : "Профиль разработчика"}</p>
        </div>

        {/* ШАПКА */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
          <div>
            <div className={`flex h-[92px] w-[92px] items-center justify-center overflow-hidden rounded-full text-[28px] font-bold text-white ${isTested ? "bg-accent" : "bg-ink-4"}`}>
              {user.avatar_url ? <img src={user.avatar_url} alt="" className="h-full w-full object-cover" /> : isCompany ? <Building2 size={34} /> : initials}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <h2 className="break-words font-heading text-[22px] font-bold">{user.full_name}</h2>
            </div>
            {user.github_username && (
              <a href={`https://github.com/${user.github_username}`} target="_blank" rel="noreferrer"
                className="mt-1.5 inline-flex items-center gap-2 text-[14px] text-ink-4 transition-colors hover:text-accent">
                <Github size={14} /> @{user.github_username}
              </a>
            )}
            {user.website && (
              <a href={user.website} target="_blank" rel="noreferrer"
                className="mt-2 flex items-center gap-2 text-[15px] font-semibold text-accent hover:underline">
                <Globe size={15} /> Сайт <ExternalLink size={13} />
              </a>
            )}
            {!isCompany && (
              <button onClick={handleStartChat}
                className={`mt-5 inline-flex h-10 items-center gap-2 rounded-[10px] px-5 text-[14.5px] font-semibold transition-colors ${user.is_unlocked ? "border border-line bg-surface text-ink-2 hover:border-accent/50 hover:text-accent" : "bg-accent text-white hover:bg-accent-2"}`}>
                <MessageSquare size={15} /> {user.is_unlocked ? "Перейти в чат" : "Написать сообщение"}
              </button>
            )}
          </div>

          <div>
            <Label>{isCompany ? "О компании" : "О себе"}</Label>
            <p className="text-[16px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
              {user.bio || (isCompany ? "Компания пока не добавила описание." : "Разработчик пока не добавил описание.")}
            </p>
            {!isCompany && (
              <div className="mt-6 grid grid-cols-1 gap-x-12 gap-y-3 sm:grid-cols-2">
                {rows.map((r: any) => (
                  <div key={r.l} className="flex items-baseline justify-between gap-4 border-b border-line pb-2.5">
                    <span className="text-[14px] text-ink-4">{r.l}</span>
                    <span className="text-right">
                      <span className={`text-[15px] font-semibold ${r.accent ? "text-accent" : "text-ink"} ${r.cap ? "capitalize" : ""}`}>{r.v}</span>
                      {r.sub && <span className="block text-[13px] text-ink-4">{r.sub}</span>}
                    </span>
                  </div>
                ))}
                {skills?.language_id && (
                  <div className="sm:col-span-2">
                    <div className="mb-1.5 text-[14px] text-ink-4">Языки</div>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.language_id.split(",").map((l: string) => (
                        <span key={l} className="rounded-[8px] border border-line bg-surface-2 px-2 py-1 text-[13px] font-semibold uppercase text-ink-2">{l.trim()}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* МЭТЧИНГ */}
        {user.match_details?.length > 0 && currentUser?.role === "company" && (
          <div className="mt-12">
            <Head title="Совпадение с вашей вакансией" />
            <div className="grid gap-x-12 gap-y-6 sm:grid-cols-2">
              {user.match_details.map((m: any, i: number) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06, duration: 0.4 }}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3">
                    <span className="text-[15px] font-semibold">{m.name}</span>
                    <span className="text-[15px] font-bold tabular-nums">{m.score}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <motion.div initial={{ width: 0 }} whileInView={{ width: `${m.score}%` }} viewport={{ once: true }}
                      transition={{ duration: 1, delay: i * 0.08, ease: "easeOut" }} className={`h-full ${m.score >= 80 ? "bg-accent" : "bg-ink-4"}`} />
                  </div>
                  {m.score < 100 && <div className="mt-1.5 text-[13.5px] text-ink-4">{m.desc}</div>}
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* НАВЫКИ */}
        {!isCompany && (
          <div className="mt-12">
            <Head title="Навыки" />
            {isTested ? (
              <>
                <ScoreSummary value={skills.total_score_100 || 0} comments={skills.skill_comments || []} />
                <SkillExplorer comments={skills.skill_comments || []} materials={skills.materials || {}} />
              </>
            ) : (
              <div className="border-y border-line py-14 text-center">
                <ShieldCheck size={34} className="mx-auto mb-3 text-ink-4 opacity-40" />
                <div className="font-heading text-[18px] font-bold">Навыки не подтверждены</div>
                <p className="mt-1 text-[15px] text-ink-3">Разработчик ещё не проходил собеседование.</p>
              </div>
            )}
          </div>
        )}

        {/* ВЕРДИКТ */}
        {!isCompany && isTested && skills.summary && (
          <div className="mt-12">
            <VerdictBlock summary={skills.summary} aiResume={skills.ai_resume} strengths={skills.strengths || []} gaps={skills.gaps || []} />
          </div>
        )}

        {/* ВАКАНСИИ КОМПАНИИ */}
        {isCompany && (
          <div className="mt-12">
            <Head title="Вакансии компании" />
            {user.job_postings?.length > 0 ? (
              <div className="divide-y divide-line border-t border-line">
                {user.job_postings.map((job: any) => (
                  <div key={job.id} onClick={() => setSelectedJob(job)} className="group flex cursor-pointer items-start justify-between gap-4 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="text-[16px] font-semibold transition-colors group-hover:text-accent">{job.title}</div>
                      <p className="mt-1 line-clamp-1 text-[14.5px] text-ink-3">{job.description}</p>
                      <div className="mt-2 flex flex-wrap gap-x-2 text-[13.5px] text-ink-4">
                        {job.stack && <span>{job.stack}</span>}{job.level && <span>· {job.level}</span>}{job.format && <span>· {job.format}</span>}
                      </div>
                    </div>
                    {job.salary && <span className="shrink-0 whitespace-nowrap text-[15px] font-bold text-accent">{formatSalaryText(job.salary)}</span>}
                  </div>
                ))}
              </div>
            ) : <p className="text-[15px] text-ink-3">У компании пока нет активных вакансий.</p>}
          </div>
        )}

        <ChatHistoryBlock messages={skills?.chat_history || []} />

        {/* ПОРТФОЛИО */}
        {user.projects?.length > 0 && (
          <div className="mt-12">
            <Head title="Портфолио" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {user.projects.map((proj: any, i: number) => (
                <motion.div key={proj.id} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06, duration: 0.4 }}
                  onClick={() => setSelectedProject(proj)}
                  className="group cursor-pointer overflow-hidden rounded-[12px] border border-line bg-surface transition-colors hover:border-accent/40">
                  <div className="aspect-video overflow-hidden bg-surface-2">
                    {proj.cover ? <img src={proj.cover} alt={proj.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                      : <div className="flex h-full w-full items-center justify-center text-ink-4"><ImageIcon size={22} /></div>}
                  </div>
                  <div className="p-3.5">
                    <h4 className="truncate text-[15px] font-semibold transition-colors group-hover:text-accent">{proj.title}</h4>
                    <p className="mt-1 line-clamp-2 text-[14px] text-ink-3">{proj.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* GITHUB */}
        {githubData && (
          <div className="mt-12">
            <Head title="GitHub" right={<span className="text-[14px] text-ink-4">@{githubData.username}</span>} />
            <div className="mb-8 grid grid-cols-3 gap-10">
              {[{ v: githubData.public_repos, l: "репозиториев" }, { v: githubData.total_stars, l: "звёзд" }, { v: githubData.followers, l: "подписчиков" }].map((x) => (
                <div key={x.l}>
                  <div className="font-heading text-[30px] font-extrabold leading-none">{x.v}</div>
                  <div className="mt-1 text-[14px] text-ink-4">{x.l}</div>
                </div>
              ))}
            </div>
            {githubData.languages?.length > 0 && (
              <>
                <Label>Языки</Label>
                <div className="mb-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
                  {githubData.languages.map((lang: any, i: number) => (
                    <motion.div key={lang.name} initial={{ flexGrow: 0 }} whileInView={{ flexGrow: lang.percent }} viewport={{ once: true }}
                      transition={{ duration: 0.9, delay: i * 0.06, ease: "easeOut" }} className={LANG_COLORS[i % LANG_COLORS.length]} style={{ flexBasis: 0 }} title={`${lang.name}: ${lang.percent}%`} />
                  ))}
                </div>
                <div className="mb-10 flex flex-wrap gap-x-5 gap-y-2">
                  {githubData.languages.map((lang: any, i: number) => (
                    <span key={lang.name} className="inline-flex items-center gap-2 text-[14px] text-ink-3">
                      <span className={`h-2.5 w-2.5 rounded-full ${LANG_COLORS[i % LANG_COLORS.length]}`} />
                      <span className="font-semibold text-ink-2">{lang.name}</span>{lang.percent}%
                    </span>
                  ))}
                </div>
              </>
            )}
            <Label>Репозитории</Label>
            <div className="divide-y divide-line border-y border-line">
              {githubData.projects?.slice(0, showAllRepos ? undefined : 4).map((p: any) => (
                <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className="group flex items-center justify-between gap-4 py-3.5">
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold text-accent group-hover:underline">{p.name}</span>
                    <span className="block truncate text-[14px] text-ink-4">{p.description || "Без описания"}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-4 text-[14px] text-ink-4">
                    <span className="flex items-center gap-1.5"><Star size={13} />{p.stars}</span>
                    <span className="flex items-center gap-1.5"><GitFork size={13} />{p.forks}</span>
                    <span className="flex items-center gap-1.5"><GitCommit size={13} />{p.commits || 0}</span>
                  </span>
                </a>
              ))}
            </div>
            {githubData.projects?.length > 4 && (
              <button onClick={() => setShowAllRepos(!showAllRepos)} className="mt-3 text-[14.5px] font-semibold text-ink-3 transition-colors hover:text-accent">
                {showAllRepos ? "Скрыть" : `Показать все (${githubData.projects.length})`}
              </button>
            )}
          </div>
        )}
      </div>

      {selectedJob && <ViewJobModal job={selectedJob} companyName={user.full_name} onClose={() => setSelectedJob(null)} />}
      {isHireOpen && (
        <HireConfirmModal
          candidate={{ ...user, token_cost: skills?.final_grade === "Senior" ? 350 : skills?.final_grade === "Middle" ? 200 : 100 }}
          onClose={() => setIsHireOpen(false)} onConfirm={() => setIsHireOpen(false)} loading={false} />
      )}
      {selectedProject && (
        <Modal onClose={() => setSelectedProject(null)} size="lg">
          <div className="flex max-h-[85vh] flex-col">
            <div className="border-b border-line p-5"><h2 className="pr-8 font-heading text-[19px] font-bold">{selectedProject.title}</h2></div>
            <div className="space-y-6 overflow-y-auto p-6">
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">{selectedProject.description}</p>
              {selectedProject.cover && (
                <div className="overflow-hidden rounded-[12px] border border-line bg-surface-2">
                  <img src={selectedProject.cover} alt="" className="max-h-[400px] w-full object-contain" />
                </div>
              )}
              {selectedProject.images?.length > 1 && (
                <div>
                  <Label>Дополнительные фото</Label>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {selectedProject.images.slice(1).map((img: string, i: number) => (
                      <a key={i} href={img} target="_blank" rel="noreferrer" className="aspect-video overflow-hidden rounded-[10px] border border-line transition-opacity hover:opacity-80">
                        <img src={img} alt="" className="h-full w-full object-cover" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ChatHistoryBlock({ messages }: { messages: Array<{ role: string; content: string }> }) {
  const [open, setOpen] = useState(false);
  if (!messages?.length) return null;
  return (
    <div className="mt-12">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between gap-3 border-b border-line pb-4 text-left">
        <span className="inline-flex items-center gap-2.5 font-heading text-[17px] font-bold tracking-tight">
          <MessageSquare size={17} className="text-accent" /> История собеседования
          <span className="text-[14px] font-normal text-ink-4">({messages.length})</span>
        </span>
        <ChevronDown size={18} className={`text-ink-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }} className="overflow-hidden">
            <div className="mt-5 max-h-[460px] space-y-2.5 overflow-y-auto pr-2">
              {messages.map((m, i) => {
                const isUser = m.role === "user";
                const cm = m.content.match(/\n\nКод:\n([\s\S]*)$/);
                const textPart = cm ? m.content.slice(0, cm.index) : m.content;
                const codePart = cm ? cm[1] : "";
                return (
                  <div key={i} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-[12px] px-3.5 py-2.5 text-[14px] leading-relaxed ${isUser ? "bg-accent text-white" : "border border-line bg-surface-2 text-ink-2"}`}>
                      <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{textPart}</div>
                      {codePart && <pre className="mt-2 overflow-x-auto rounded-[10px] bg-[#1e1e1e] p-2.5 font-mono text-[13px] whitespace-pre text-[#d4d4d4]"><code>{codePart}</code></pre>}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
