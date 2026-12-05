import { motion } from "framer-motion";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";
import {
  ArrowRight, ShieldCheck, FileText, Search,
  CheckCircle2, Brain, Eye, XCircle, Check, Database,
  Clock, TrendingUp, Wallet, Users, Code2,
  BarChart3, Lock, Zap, Gauge, Target, Sparkles,
  MessageSquare, Star, Code, Layers, ExternalLink,
  UserPlus, Timer, ClipboardCheck, UserCheck, Building2, User,
  Route, GitMerge, CircleDollarSign, Scale, Award, Github, Banknote,
  Bot, Link2, Camera, Mic, MonitorOff, Siren, ScanSearch
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 0.84, 0.44, 1] } }
};

const METRICS = [
  { value: "70%", label: "Отсев", icon: XCircle },
  { value: "3 дня", label: "До шортлиста", icon: Clock },
  { value: "80%", label: "Экономия времени", icon: TrendingUp },
  { value: "1.5M ₽", label: "Экономия в год", icon: Wallet },
];

const STEPS = [
  { num: "01", title: "Вакансия", desc: "Стек, грейд, вилка", icon: FileText, color: "var(--accent)" },
  { num: "02", title: "ИИ-тест", desc: "12 вопросов + античит", icon: Bot, color: "var(--blue)" },
  { num: "03", title: "Модерация", desc: "Проверка видео", icon: ShieldCheck, color: "var(--violet)" },
  { num: "04", title: "Шортлист", desc: "Профили с баллами", icon: Users, color: "var(--amber)" },
];

const COMPETENCIES = [
  { icon: Bot, title: "Prompting", desc: "Работа с ИИ" },
  { icon: Layers, title: "Архитектура", desc: "Системный дизайн" },
  { icon: Code, title: "Код", desc: "Аудит AI-кода" },
  { icon: Target, title: "Adaptability", desc: "Работа под давлением" },
  { icon: MessageSquare, title: "Soft skills", desc: "Коммуникация" },
];

const PRICING = [
  { name: "Start", price: "15K", features: ["50 тестов", "5K токенов"], featured: false },
  { name: "Pro", price: "30K", features: ["200 тестов", "20K токенов"], featured: true },
  { name: "Enterprise", price: "80K", features: ["∞ тестов", "∞ токенов"], featured: false },
];

const WHY_US = [
  { icon: Brain, title: "ИИ-судья", desc: "Оценка мышления" },
  { icon: ShieldCheck, title: "Античит", desc: "4 уровня защиты" },
  { icon: Database, title: "Матчинг ×7", desc: "По всем осям" },
  { icon: Lock, title: "Модерация", desc: "Ручная проверка" },
  { icon: Zap, title: "3 дня", desc: "Вместо недель" },
  { icon: Users, title: "Инженеры", desc: "Без вайбкодеров" },
];

const COMPARISON = [
  { bad: "Резюме накручиваются", good: "Метрики + запись" },
  { bad: "2–3 недели", good: "3 дня" },
  { bad: "20 собеседований", good: "Только финал" },
  { bad: "Вайбкодеры", good: "Античит + модерация" },
];

const TEST_STAGES = [
  { num: "01", title: "Prompting", desc: "ТЗ для ИИ", time: "15 мин", icon: Bot },
  { num: "02", title: "Code Review", desc: "Поиск бага", time: "10 мин", icon: ScanSearch },
  { num: "03", title: "Стресс-тест", desc: "Диагностика", time: "10 мин", icon: Siren },
  { num: "04", title: "Reverse Eng", desc: "Рефакторинг", time: "10 мин", icon: Code2 },
];

const TEST_RESULTS = [
  { icon: Gauge, title: "Балл 0–100", desc: "Сводная оценка" },
  { icon: Star, title: "Грейд", desc: "Junior/Middle/Senior" },
  { icon: Layers, title: "Компетенции", desc: "5 осей" },
  { icon: MessageSquare, title: "Резюме", desc: "От ИИ-судьи" },
  { icon: Eye, title: "Видео", desc: "Запись теста" },
  { icon: Clock, title: "Тайм-коды", desc: "Аномалии" },
];

export function Landing() {
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);
  const [audience, setAudience] = useState<"company" | "developer">("company");

  const goCompany = () => {
    if (!user) navigate("/register?role=company");
    else if (user.role === "company") navigate("/dashboard");
    else toast("Нужен аккаунт компании");
  };

  const goDev = () => {
    if (!user) navigate("/register?role=developer");
    else if (user.role === "developer") navigate("/dashboard");
    else toast("Нужен аккаунт разработчика");
  };

  return (
    <div className="w-full bg-bg text-ink font-sans">
      {/* BENTO GRID */}
      <div className="max-w-[1400px] mx-auto p-4 md:p-6 lg:p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          
          {/* HERO - 2x2 */}
          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="md:col-span-2 lg:col-span-2 lg:row-span-2 bg-surface border-2 border-accent rounded-2xl p-8 md:p-10 flex flex-col justify-between min-h-[400px]">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent mb-4 font-heading">
                {audience === "company" ? "Для компаний" : "Для разработчиков"}
              </div>
              <h1 className="font-heading font-extrabold text-[clamp(32px,5vw,56px)] leading-[1.05] tracking-tight text-ink mb-6">
                Нанимайте<br />
                <span className="text-accent">проверенных</span><br />
                разработчиков
              </h1>
              <p className="text-[16px] text-ink-2 font-medium leading-relaxed mb-8 max-w-[500px]">
                ИИ-интервью с античитом. Отсеиваем 70% кандидатов. Экономим до 1.5 млн ₽ в год.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button onClick={goCompany} className="h-[48px] px-6 rounded-xl bg-accent text-white font-heading font-bold text-[14px] hover:bg-accent-2 transition-colors inline-flex items-center justify-center gap-2">
                {audience === "company" ? "Нанять" : "Подключить"} <ArrowRight size={16} />
              </button>
              <button onClick={goDev} className="h-[48px] px-6 rounded-xl bg-surface-2 border border-line text-ink font-heading font-bold text-[14px] hover:bg-surface-3 transition-colors inline-flex items-center justify-center gap-2">
                Я разработчик
              </button>
            </div>
          </motion.div>

          {/* ROLE SELECTION - 2x1 */}
          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="md:col-span-2 lg:col-span-2 bg-surface border border-line rounded-2xl p-6">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink-3 mb-4 font-heading">Кто вы?</div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setAudience("company")} className={`p-4 rounded-xl border-2 transition-all text-left ${audience === "company" ? "border-accent bg-accent/5" : "border-line bg-surface-2 hover:border-accent/40"}`}>
                <Building2 size={24} className={`mb-2 ${audience === "company" ? "text-accent" : "text-ink-3"}`} />
                <div className="font-heading text-[14px] font-bold text-ink">Ищу разработчика</div>
              </button>
              <button onClick={() => setAudience("developer")} className={`p-4 rounded-xl border-2 transition-all text-left ${audience === "developer" ? "border-accent bg-accent/5" : "border-line bg-surface-2 hover:border-accent/40"}`}>
                <User size={24} className={`mb-2 ${audience === "developer" ? "text-accent" : "text-ink-3"}`} />
                <div className="font-heading text-[14px] font-bold text-ink">Ищу работу</div>
              </button>
            </div>
          </motion.div>

          {/* METRICS - 4x1 */}
          {METRICS.map((m, i) => (
            <motion.div key={i} initial="hidden" animate="visible" variants={fadeUp} className="bg-surface border border-line rounded-2xl p-5 flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent mb-3">
                <m.icon size={20} />
              </div>
              <div className="font-heading text-[28px] font-extrabold text-ink leading-none mb-1">{m.value}</div>
              <div className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider">{m.label}</div>
            </motion.div>
          ))}

          {/* COMPARISON - 2x1 */}
          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="md:col-span-2 bg-surface border border-line rounded-2xl p-6">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink-3 mb-4 font-heading">Обычный найм</div>
            <ul className="space-y-2">
              {COMPARISON.map((row, i) => (
                <li key={i} className="flex items-start gap-2">
                  <XCircle size={14} className="text-ink-4 shrink-0 mt-0.5" />
                  <span className="text-[13px] text-ink-3">{row.bad}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="md:col-span-2 bg-surface border-2 border-accent rounded-2xl p-6">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent mb-4 font-heading">С Верум</div>
            <ul className="space-y-2">
              {COMPARISON.map((row, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check size={14} className="text-accent shrink-0 mt-0.5" />
                  <span className="text-[13px] text-ink font-semibold">{row.good}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* STEPS - 4x1 */}
          {STEPS.map((step, i) => (
            <motion.div key={i} initial="hidden" animate="visible" variants={fadeUp} className="bg-surface border border-line rounded-2xl p-5 relative">
              <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-accent text-white flex items-center justify-center font-mono text-[10px] font-bold">
                {step.num}
              </div>
              <div className="w-12 h-12 rounded-xl bg-surface-2 border-2 border-line flex items-center justify-center mb-3">
                <step.icon size={24} style={{ color: step.color }} />
              </div>
              <div className="font-heading text-[14px] font-bold text-ink mb-1">{step.title}</div>
              <div className="text-[12px] text-ink-3">{step.desc}</div>
            </motion.div>
          ))}

          {/* COMPETENCIES - 5 cards */}
          {COMPETENCIES.map((c, i) => (
            <motion.div key={i} initial="hidden" animate="visible" variants={fadeUp} className={`${i < 3 ? 'md:col-span-1' : 'md:col-span-1'} bg-surface border border-line rounded-2xl p-5`}>
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent mb-3">
                <c.icon size={20} />
              </div>
              <div className="font-heading text-[14px] font-bold text-ink mb-1">{c.title}</div>
              <div className="text-[12px] text-ink-3">{c.desc}</div>
            </motion.div>
          ))}

          {/* PRICING - 3x1 */}
          {PRICING.map((plan, i) => (
            <motion.div key={i} initial="hidden" animate="visible" variants={fadeUp} className={`rounded-2xl p-6 flex flex-col ${plan.featured ? 'bg-surface border-2 border-accent' : 'bg-surface border border-line'}`}>
              <div className="font-heading text-[16px] font-bold text-ink mb-2">{plan.name}</div>
              <div className="font-heading text-[32px] font-extrabold text-ink mb-4">{plan.price}<span className="text-[12px] text-ink-3 font-medium"> ₽/мес</span></div>
              <ul className="space-y-2 mb-4 flex-1">
                {plan.features.map((f, j) => (
                  <li key={j} className="flex items-start gap-2">
                    <Check size={12} className="text-accent shrink-0 mt-0.5" />
                    <span className="text-[12px] text-ink-2">{f}</span>
                  </li>
                ))}
              </ul>
              <button onClick={goCompany} className={`h-[40px] rounded-xl font-heading font-bold text-[12px] transition-colors ${plan.featured ? "bg-accent text-white hover:bg-accent-2" : "bg-surface-2 border border-line text-ink hover:bg-surface-3"}`}>
                Подключить
              </button>
            </motion.div>
          ))}

          {/* WHY_US - 6 cards */}
          {WHY_US.map((f, i) => (
            <motion.div key={i} initial="hidden" animate="visible" variants={fadeUp} className="bg-surface border border-line rounded-2xl p-5">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent mb-3">
                <f.icon size={20} />
              </div>
              <div className="font-heading text-[14px] font-bold text-ink mb-1">{f.title}</div>
              <div className="text-[12px] text-ink-3">{f.desc}</div>
            </motion.div>
          ))}

          {/* TEST STAGES - 4x1 */}
          {TEST_STAGES.map((s, i) => (
            <motion.div key={i} initial="hidden" animate="visible" variants={fadeUp} className="bg-surface border border-line rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center font-mono text-[11px] font-bold">{s.num}</div>
                <span className="text-[10px] font-bold text-accent bg-accent/10 px-2 py-0.5 rounded">{s.time}</span>
              </div>
              <div className="font-heading text-[13px] font-bold text-ink mb-1">{s.title}</div>
              <div className="text-[11px] text-ink-3">{s.desc}</div>
            </motion.div>
          ))}

          {/* TEST RESULTS - 6 cards */}
          {TEST_RESULTS.map((f, i) => (
            <motion.div key={i} initial="hidden" animate="visible" variants={fadeUp} className="bg-surface border border-line rounded-2xl p-5">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent mb-3">
                <f.icon size={20} />
              </div>
              <div className="font-heading text-[14px] font-bold text-ink mb-1">{f.title}</div>
              <div className="text-[12px] text-ink-3">{f.desc}</div>
            </motion.div>
          ))}

          {/* FINAL CTA - 2x1 */}
          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="md:col-span-2 lg:col-span-4 bg-accent rounded-2xl p-8 text-center">
            <h2 className="font-heading text-[clamp(24px,3vw,36px)] font-extrabold text-white mb-4">
              {audience === "company" ? "Перестаньте тратить часы на собеседования" : "Получите верифицированный профиль за 45 минут"}
            </h2>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {audience === "company" ? (
                <>
                  <button onClick={goCompany} className="h-[48px] px-6 rounded-xl bg-white text-accent font-heading font-bold text-[14px] hover:bg-white/90 transition-colors inline-flex items-center justify-center gap-2">
                    Подключить компанию <ArrowRight size={16} />
                  </button>
                  <button onClick={() => setAudience("developer")} className="h-[48px] px-6 rounded-xl bg-accent-2 text-white font-heading font-bold text-[14px] hover:bg-accent-3 transition-colors inline-flex items-center justify-center gap-2">
                    Я разработчик
                  </button>
                </>
              ) : (
                <>
                  <button onClick={goDev} className="h-[48px] px-6 rounded-xl bg-white text-accent font-heading font-bold text-[14px] hover:bg-white/90 transition-colors inline-flex items-center justify-center gap-2">
                    Пройти тест <ArrowRight size={16} />
                  </button>
                  <button onClick={() => setAudience("company")} className="h-[48px] px-6 rounded-xl bg-accent-2 text-white font-heading font-bold text-[14px] hover:bg-accent-3 transition-colors inline-flex items-center justify-center gap-2">
                    Я компания
                  </button>
                </>
              )}
            </div>
          </motion.div>

        </div>
      </div>
    </div>
  );
}
