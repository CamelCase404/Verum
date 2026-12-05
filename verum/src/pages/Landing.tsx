import { motion, AnimatePresence } from "framer-motion";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";
import {
  ArrowRight, ChevronRight, ShieldCheck, FileText, Search,
  CheckCircle2, Brain, Eye, XCircle, Check, Database,
  Clock, TrendingUp, Wallet, Users, Code2,
  BarChart3, Lock, Zap, Gauge, Target, Sparkles,
  MessageSquare, Star, Code, Layers, Terminal, ExternalLink,
  UserPlus, Coins, Timer, ClipboardCheck, UserCheck, Building2, User,
  Route, GitMerge, CircleDollarSign, Scale, Award, AlertCircle, Github, Banknote,
  Bot, Network, MessageCircleMore, Medal, DollarSign, GitBranch,
  HeartHandshake, Rocket, UserCog, Siren, ScanSearch, Video,
  Radar, FilePlus, Link2, PiggyBank, UserX, Camera, Mic, MonitorOff
} from "lucide-react";

const EASE = [0.16, 0.84, 0.44, 1] as const;

// Простые fade-in без flicker
const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.4, ease: "easeOut" } }
};

const slideUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.04 } }
};

const viewportConfig = { once: true, amount: 0.15, margin: "0px 0px -60px 0px" };

function SectionDivider({ icon: Icon }: { icon: any }) {
  return (
    <div className="relative py-12 md:py-16 flex items-center justify-center">
      <div className="max-w-[1280px] mx-auto px-6 md:px-12 w-full flex items-center gap-6">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-line-2/60 to-line-2" />
        <div className="relative flex items-center justify-center shrink-0">
          <div className="relative w-11 h-11 rounded-full bg-surface border border-line flex items-center justify-center text-accent">
            <Icon size={18} />
          </div>
        </div>
        <div className="flex-1 h-px bg-gradient-to-l from-transparent via-line-2/60 to-line-2" />
      </div>
    </div>
  );
}

function AccentTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-heading text-[clamp(28px,3.5vw,42px)] font-extrabold leading-tight text-ink mb-3">
      {children}
    </h2>
  );
}

const METRICS = [
  { value: "70%", label: "Кандидатов отсеивается", icon: UserX },
  { value: "3 дня", label: "До шортлиста", icon: Clock },
  { value: "80%", label: "Экономии времени", icon: TrendingUp },
  { value: "1.5 млн ₽", label: "Экономия в год", icon: PiggyBank },
];

const STEPS = [
  { num: "01", title: "Создайте вакансию", desc: "Укажите стек, грейд и вилку. Получите ссылку.", icon: FilePlus, color: "var(--accent)" },
  { num: "02", title: "ИИ-тест кандидата", desc: "12 вопросов с записью экрана и античитом.", icon: Bot, color: "var(--blue)" },
  { num: "03", title: "Ручная модерация", desc: "Проверка видео по тайм-кодам аномалий.", icon: ShieldCheck, color: "var(--violet)" },
  { num: "04", title: "Чистый шортлист", desc: "Готовые профили с баллами и контактами.", icon: Users, color: "var(--amber)" },
];

const COMPETENCIES = [
  { icon: Bot, title: "Работа с ИИ (Prompting)", desc: "Умение формулировать промпты, задавать контекст и управлять ИИ-генерацией." },
  { icon: Layers, title: "Архитектура", desc: "Проектирование систем, выбор паттернов и обоснование trade-offs." },
  { icon: Code, title: "Понимание кода", desc: "Аудит AI-кода, поиск галлюцинаций и скрытых багов." },
  { icon: Target, title: "Adaptability", desc: "Скорость реакции на инциденты и работа под давлением." },
  { icon: MessageSquare, title: "Soft skills", desc: "Ясность изложения, умение объяснять сложное простыми словами." },
];

const MATCHING = [
  { icon: Layers, title: "Стек", desc: "Полное совпадение или пересечение по ключевым технологиям." },
  { icon: Award, title: "Грейд", desc: "Точное попадание или разница в одну ступень." },
  { icon: Code2, title: "Языки", desc: "Пересечение языков кандидата и требований вакансии." },
  { icon: Banknote, title: "Зарплата", desc: "Ожидания кандидата вписываются в вилку вакансии." },
  { icon: Github, title: "GitHub", desc: "Активность, звёзды репозиториев и реальный код." },
  { icon: Gauge, title: "Балл теста", desc: "Итоговый балл 0–100 по результатам ИИ-интервью." },
  { icon: Users, title: "Soft skills", desc: "Оценка коммуникабельности и умения работать в команде." },
];

const PRICING = [
  { name: "Start", price: "15 000 ₽", desc: "Для небольших команд и стартапов.", features: ["50 тестов в месяц", "5 000 токенов для доступа к базе", "Базовый античит-контроль", "Доступ к базе верифицированных"], featured: false },
  { name: "Pro", price: "30 000 ₽", desc: "Для растущих компаний с активным наймом.", features: ["200 тестов в месяц", "20 000 токенов", "Приоритетная поддержка", "Расширенная аналитика"], featured: true },
  { name: "Enterprise", price: "80 000 ₽", desc: "Для крупных компаний с большим потоком.", features: ["Безлимитные тесты", "Безлимит токенов", "Выделенный менеджер", "SLA и кастомные интеграции"], featured: false },
];

const WHY_US = [
  { icon: Brain, title: "ИИ-судья", desc: "Оценивает архитектурное мышление и работу с кодом." },
  { icon: ShieldCheck, title: "4 уровня античита", desc: "Камера, микрофон, фокус, блокировка DevTools." },
  { icon: Database, title: "Матчинг по 7 осям", desc: "Стек, грейд, зарплата, GitHub, soft skills." },
  { icon: Lock, title: "Ручная модерация", desc: "Каждый профиль проверяется человеком." },
  { icon: Zap, title: "Результат за 3 дня", desc: "Вместо 2–3 недель скрининга." },
  { icon: Users, title: "Реальные инженеры", desc: "Вайбкодеры отсеиваются на этапе теста." },
];

const COMPARISON = [
  ["Резюме накручиваются", "Метрики + запись теста"],
  ["2–3 недели на скрининг", "3 дня до финалиста"],
  ["Тимлид на 20 собеседованиях", "Только финальные встречи"],
  ["Вайбкодеры проходят фильтр", "Античит + модерация"],
  ["Субъективное мнение", "100-балльная шкала"],
];

const TEST_STAGES = [
  { num: "01", title: "AI-Driven Prompting", desc: "Написание ТЗ для ИИ-копилота под Highload", time: "15 мин", icon: Bot },
  { num: "02", title: "Ревью ИИ-кода", desc: "Поиск скрытого бага в коде от нейросети", time: "10 мин", icon: ScanSearch },
  { num: "03", title: "Стресс-тест", desc: "Диагностика аварии по логам и отказ от плохого совета ИИ", time: "10 мин", icon: Siren },
  { num: "04", title: "Reverse Engineering", desc: "Промпт для рефакторинга легаси-кода", time: "10 мин", icon: Code2 },
];

const TEST_RESULTS = [
  { icon: Gauge, title: "Итоговый балл 0–100", desc: "Сводная оценка по всем 5 этапам собеседования." },
  { icon: Star, title: "Грейд кандидата", desc: "Junior, Middle, Senior или Reject — по реальным ответам." },
  { icon: Layers, title: "Разбивка по компетенциям", desc: "5 осей: архитектура, код, работа с ИИ, adaptability, soft skills." },
  { icon: MessageSquare, title: "Резюме и рекомендация", desc: "Текст от ИИ-судьи: сильные стороны, пробелы, вердикт." },
  { icon: Eye, title: "Запись видео", desc: "Полное видео собеседования с записью экрана и камеры." },
  { icon: Clock, title: "Тайм-коды аномалий", desc: "Модератор видит только подозрительные секунды." },
];

const NAV_METHODS = [
  { badge: "Способ 1", title: "Интеграция для своих кандидатов", desc: "Уже нашли человека сами (на hh.ru, по рекомендациям)? Отправьте ему ссылку на тест — он пройдёт его заново под вашу вакансию.", icon: Link2, featured: true, steps: ["Создаёте вакансию в ЛК Верума", "Получаете короткую ссылку /v/abc123", "Отправляете ссылку кандидату", "Кандидат проходит тест за 45–60 минут", "Составляется топ откликов на вакансию", "Открываете контакты только прошедших"] },
  { badge: "Способ 2", title: "Найм из базы Верум", desc: "Алгоритм сам подбирает кандидатов по вашим требованиям. Вы открываете контакты только тех, кто подошёл.", icon: Users, featured: false, steps: ["Заполняете профиль компании в Веруме", "В поиске указываете стек, грейд, вилку", "Алгоритм подбирает по 7 осям матчинга", "Смотрите профили: балл, видео, компетенции", "Открываете контакты за токены", "Связываетесь с кандидатом напрямую"] },
];

const TOKEN_COSTS = [
  { grade: "Junior", tokens: "100 токенов" },
  { grade: "Middle", tokens: "200 токенов" },
  { grade: "Senior", tokens: "350 токенов" },
];

export function Landing() {
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);
  const [audience, setAudience] = useState<"company" | "developer">("company");

  const goCompany = () => {
    if (!user) navigate("/register?role=company");
    else if (user.role === "company") navigate("/dashboard");
    else toast("Для найма нужен аккаунт компании");
  };

  const goDev = () => {
    if (!user) navigate("/register?role=developer");
    else if (user.role === "developer") navigate("/dashboard");
    else toast("Для теста нужен аккаунт разработчика");
  };

  return (
    <div className="w-full bg-bg overflow-hidden text-ink font-sans">
      {/* HERO */}
      <section className="relative pt-24 pb-16 md:pt-32 md:pb-24 overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-20 md:opacity-50 pointer-events-none -z-10" />
        <div className="absolute inset-0 pointer-events-none -z-10">
          <motion.div animate={{ opacity: [0.05, 0.1, 0.05] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] md:w-[900px] md:h-[900px] bg-accent rounded-full blur-[80px] md:blur-[140px]" />
        </div>
        <div className="max-w-[1000px] mx-auto px-6 text-center relative z-10 flex flex-col items-center">
          <h1 className="font-heading font-extrabold text-[clamp(36px,5.5vw,68px)] leading-[1.1] tracking-tight text-ink mb-5 max-w-[900px]">
            Нанимайте только <span className="text-accent">проверенных</span> разработчиков
          </h1>
          <p className="text-[16px] md:text-[19px] text-ink-2 font-medium leading-relaxed mb-8 max-w-[640px]">
            Скрининг через ИИ-интервью с античитом и записью видео. Отсеиваем 70% кандидатов и экономим до 1.5 млн ₽ в год.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5 w-full mt-2">
            <button onClick={goCompany} className="h-[48px] px-8 rounded-md bg-accent text-white font-heading font-bold text-[14px] hover:bg-accent-2 transition-colors inline-flex items-center justify-center gap-2 w-full sm:w-auto">
              Нанять <ArrowRight size={16} />
            </button>
            <button onClick={goDev} className="h-[48px] px-6 text-ink-2 hover:text-ink font-medium text-[14px] transition-colors w-full sm:w-auto flex items-center justify-center relative">
              Я разработчик
              <span className="absolute bottom-[12px] left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] h-px bg-ink scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center"></span>
            </button>
          </div>
        </div>
      </section>

      {/* ROLE SELECTION */}
      <section className="py-16 md:py-20 relative">
        <div className="max-w-[1100px] mx-auto px-6">
          <div className="text-center mb-8 max-w-2xl mx-auto">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent mb-2 font-heading">Кто вы?</div>
            <h2 className="font-heading text-[clamp(26px,3.2vw,38px)] font-extrabold leading-tight text-ink mb-2">Выберите свою роль</h2>
            <p className="text-[15px] text-ink-3 font-medium leading-relaxed">Мы покажем только то, что важно именно для вас.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={slideUp}>
              <button onClick={() => setAudience("company")} className={`w-full h-full group relative text-left p-5 md:p-7 rounded-md border-2 transition-all duration-200 overflow-hidden ${audience === "company" ? "border-accent bg-surface" : "border-line bg-surface hover:border-accent/40"}`}>
                <div className={`relative w-12 h-12 rounded-md flex items-center justify-center mb-4 transition-colors ${audience === "company" ? "bg-accent text-white" : "bg-accent/10 text-accent"}`}><Building2 size={22} /></div>
                <h3 className="relative font-heading text-[20px] font-bold text-ink mb-2">Ищу разработчика</h3>
                <p className="relative text-[14px] text-ink-3 font-medium leading-relaxed mb-3">Хочу быстро находить проверенных инженеров и экономить время на скрининге.</p>
                <div className={`relative inline-flex items-center gap-2 text-[13px] font-bold font-heading ${audience === "company" ? "text-accent" : "text-ink-3"}`}>{audience === "company" ? "Выбрано" : "Выбрать"}<ArrowRight size={12} /></div>
              </button>
            </motion.div>
            <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={slideUp}>
              <button onClick={() => setAudience("developer")} className={`w-full h-full group relative text-left p-5 md:p-7 rounded-md border-2 transition-all duration-200 overflow-hidden ${audience === "developer" ? "border-accent bg-surface" : "border-line bg-surface hover:border-accent/40"}`}>
                <div className={`relative w-12 h-12 rounded-md flex items-center justify-center mb-4 transition-colors ${audience === "developer" ? "bg-accent text-white" : "bg-accent/10 text-accent"}`}><User size={22} /></div>
                <h3 className="relative font-heading text-[20px] font-bold text-ink mb-2">Ищу работу</h3>
                <p className="relative text-[14px] text-ink-3 font-medium leading-relaxed mb-3">Хочу попасть в базу проверенных инженеров и получать предложения напрямую.</p>
                <div className={`relative inline-flex items-center gap-2 text-[13px] font-bold font-heading ${audience === "developer" ? "text-accent" : "text-ink-3"}`}>{audience === "developer" ? "Выбрано" : "Выбрать"}<ArrowRight size={12} /></div>
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      <AnimatePresence mode="wait">
        <motion.div key={audience} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          {audience === "company" ? (
            <>
              <SectionDivider icon={TrendingUp} />
              <section className="py-16 md:py-20 bg-bg">
                <div className="max-w-[1280px] mx-auto px-6">
                  <div className="text-center mb-12 max-w-2xl mx-auto"><AccentTitle>Результаты в деньгах и времени</AccentTitle></div>
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={staggerContainer} className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-10">
                    {METRICS.map((m, i) => (
                      <motion.div variants={fadeIn} key={i} className="text-center">
                        <div className="w-12 h-12 rounded-md bg-accent/10 flex items-center justify-center text-accent mx-auto mb-3"><m.icon size={22} /></div>
                        <div className="font-heading text-[32px] md:text-[40px] font-extrabold text-ink leading-none mb-2">{m.value}</div>
                        <div className="text-[13px] md:text-[14px] font-semibold text-ink-3">{m.label}</div>
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              </section>

              <SectionDivider icon={Scale} />
              <section className="py-16 md:py-20 bg-bg">
                <div className="max-w-[1200px] mx-auto px-6">
                  <div className="text-center mb-10"><AccentTitle>Верум vs Обычный найм</AccentTitle></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-5">
                    <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={slideUp} className="bg-surface border border-line rounded-md p-5 md:p-7">
                      <h3 className="font-heading text-[17px] font-bold text-ink-3 mb-5 pb-3 border-b border-line">Обычный найм</h3>
                      <ul className="space-y-3">{COMPARISON.map((row, i) => (<li key={i} className="flex items-start gap-2.5"><div className="w-5 h-5 rounded-full bg-ink-4/10 flex items-center justify-center shrink-0 mt-0.5"><XCircle size={12} className="text-ink-4" /></div><span className="text-[14px] text-ink-3 font-medium leading-relaxed">{row[0]}</span></li>))}</ul>
                    </motion.div>
                    <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={slideUp} className="bg-surface border-2 border-accent rounded-md p-5 md:p-7 relative overflow-hidden">
                      <h3 className="font-heading text-[17px] font-bold text-accent mb-5 pb-3 border-b border-line flex items-center gap-2"><ShieldCheck size={18} /> С Верум</h3>
                      <ul className="space-y-3">{COMPARISON.map((row, i) => (<li key={i} className="flex items-start gap-2.5"><div className="w-5 h-5 rounded-full bg-accent/15 flex items-center justify-center shrink-0 mt-0.5"><Check size={12} className="text-accent" /></div><span className="text-[14px] text-ink font-semibold leading-relaxed">{row[1]}</span></li>))}</ul>
                    </motion.div>
                  </div>
                </div>
              </section>

              <SectionDivider icon={Route} />
              <section className="py-16 md:py-20 bg-bg">
                <div className="max-w-[1280px] mx-auto px-6">
                  <div className="text-center mb-14"><AccentTitle>От вакансии до финалиста — 4 шага</AccentTitle></div>
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={staggerContainer} className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-5 relative">
                    {STEPS.map((step, i) => (
                      <motion.div variants={fadeIn} key={i} className="relative flex flex-col items-center text-center">
                        <div className="relative mb-5">
                          <div className="w-16 h-16 rounded-full bg-surface border-2 border-line flex items-center justify-center relative z-10"><step.icon size={26} style={{ color: step.color }} /></div>
                          <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-accent text-white flex items-center justify-center font-mono text-[11px] font-bold z-20">{step.num}</div>
                        </div>
                        <h3 className="font-heading text-[16px] font-bold text-ink mb-1.5">{step.title}</h3>
                        <p className="text-[13px] text-ink-3 leading-relaxed font-medium">{step.desc}</p>
                        {i < STEPS.length - 1 && (
                          <div className="hidden md:flex absolute top-[32px] -right-[18px] w-10 items-center z-0">
                            <div className="flex-1 h-[1.5px] bg-accent/30" />
                            <ChevronRight size={14} className="text-accent/50 -ml-1" />
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              </section>

              <SectionDivider icon={Target} />
              <section className="py-16 md:py-20 bg-bg">
                <div className="max-w-[1280px] mx-auto px-6">
                  <div className="mb-10 max-w-2xl"><AccentTitle>5 компетенций в 100-балльной шкале</AccentTitle></div>
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={staggerContainer} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {COMPETENCIES.map((c, i) => (
                      <motion.div variants={fadeIn} key={i} className="bg-surface border border-line rounded-md p-4 hover:border-accent/40 transition-colors">
                        <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center text-accent mb-3"><c.icon size={20} /></div>
                        <h3 className="font-heading text-[14px] font-bold text-ink mb-1.5">{c.title}</h3>
                        <p className="text-[13px] text-ink-3 leading-relaxed">{c.desc}</p>
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              </section>

              <SectionDivider icon={CircleDollarSign} />
              <section className="py-16 md:py-20 bg-bg">
                <div className="max-w-[1280px] mx-auto px-6">
                  <div className="text-center mb-12"><AccentTitle>Прозрачные цены без скрытых платежей</AccentTitle></div>
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={staggerContainer} className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
                    {PRICING.map((plan, i) => (
                      <motion.div variants={fadeIn} key={i} className={`rounded-md p-6 md:p-7 flex flex-col relative ${plan.featured ? "bg-surface border-2 border-accent" : "bg-surface border border-line"}`}>
                        {plan.featured && <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-sm bg-accent text-white text-[10px] font-bold uppercase tracking-wider z-10">Популярный</div>}
                        <h3 className="font-heading text-[18px] font-bold text-ink mb-1.5">{plan.name}</h3>
                        <p className="text-[13px] text-ink-3 font-medium mb-5">{plan.desc}</p>
                        <div className="font-heading text-[32px] font-extrabold text-ink mb-5">{plan.price}<span className="text-[14px] text-ink-3 font-medium">/мес</span></div>
                        <ul className="space-y-2.5 mb-6 flex-1">{plan.features.map((f, j) => (<li key={j} className="flex items-start gap-2"><Check size={14} className="text-accent shrink-0 mt-0.5" /><span className="text-[14px] text-ink-2 font-medium">{f}</span></li>))}</ul>
                        <button onClick={goCompany} className={`h-[44px] rounded-md font-heading font-bold text-[13px] transition-colors flex items-center justify-center gap-2 ${plan.featured ? "bg-accent text-white hover:bg-accent-2" : "bg-surface-2 border border-line text-ink hover:bg-surface-3"}`}>Подключить <ArrowRight size={14} /></button>
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              </section>

              <SectionDivider icon={ExternalLink} />
              <section className="py-16 md:py-20 bg-bg">
                <div className="max-w-[1280px] mx-auto px-6">
                  <div className="text-center mb-12"><AccentTitle>Как нанимать через Верум</AccentTitle></div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5 mb-5">
                    {NAV_METHODS.map((method, idx) => (
                      <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={slideUp} key={idx} className={`rounded-md p-6 md:p-7 relative overflow-hidden ${method.featured ? "bg-surface border-2 border-accent" : "bg-surface border border-line"}`}>
                        <div className="flex items-center gap-2.5 mb-4"><div className={`w-10 h-10 rounded-md flex items-center justify-center ${method.featured ? "bg-accent text-white" : "bg-accent/10 text-accent"}`}><method.icon size={20} /></div><div><div className={`text-[11px] font-bold uppercase ${method.featured ? "text-accent" : "text-ink-3"}`}>{method.badge}</div><h3 className="font-heading text-[18px] font-bold text-ink">{method.title}</h3></div></div>
                        <p className="text-[14px] text-ink-2 mb-4">{method.desc}</p>
                        <ol className="space-y-2">{method.steps.map((text, i) => (<li key={i} className="flex items-start gap-2.5"><span className={`w-5 h-5 rounded-sm text-[12px] font-bold flex items-center justify-center shrink-0 ${method.featured ? "bg-accent text-white" : "bg-surface-2 text-ink-2"}`}>{i + 1}</span><span className="text-[14px] text-ink-2 font-medium">{text}</span></li>))}</ol>
                      </motion.div>
                    ))}
                  </div>
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeIn} className="bg-surface border border-line rounded-md p-6 md:p-7">
                    <h3 className="font-heading text-[18px] font-bold text-ink mb-3">Стоимость открытия контактов</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {TOKEN_COSTS.map((item, i) => (<div key={i} className="bg-surface-2 border border-line rounded-md p-4 text-center"><div className="text-[11px] text-accent mb-1.5">{item.grade}</div><div className="font-heading text-[22px] font-extrabold text-ink">{item.tokens}</div></div>))}
                    </div>
                  </motion.div>
                </div>
              </section>

              <SectionDivider icon={ShieldCheck} />
              <section className="py-16 md:py-20 bg-bg">
                <div className="max-w-[1280px] mx-auto px-6">
                  <div className="mb-10 max-w-2xl"><AccentTitle>Технология, которая заменяет 20 часов собеседований</AccentTitle></div>
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={staggerContainer} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                    {WHY_US.map((f, i) => (
                      <motion.div variants={fadeIn} key={i} className="bg-surface border border-line rounded-md p-5">
                        <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center text-accent mb-3"><f.icon size={20} /></div>
                        <h3 className="font-heading text-[16px] font-bold text-ink mb-1.5">{f.title}</h3>
                        <p className="text-[14px] text-ink-3 leading-relaxed font-medium">{f.desc}</p>
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              </section>
            </>
          ) : (
            <>
              <SectionDivider icon={Timer} />
              <section className="py-16 md:py-20 bg-bg">
                <div className="max-w-[1280px] mx-auto px-6">
                  <div className="mb-10 max-w-2xl"><AccentTitle>Что происходит за 45–60 минут</AccentTitle></div>
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={staggerContainer} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                    {TEST_STAGES.map((s, i) => (
                      <motion.div variants={fadeIn} key={i} className="bg-surface border border-line rounded-md p-5 flex flex-col">
                        <div className="w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center font-mono text-[13px] font-bold mb-4">{s.num}</div>
                        <div className="flex items-center gap-1.5 mb-2"><s.icon size={14} className="text-accent" /><span className="text-[11px] font-bold text-accent bg-accent/10 px-1.5 py-0.5 rounded-sm">{s.time}</span></div>
                        <h3 className="font-heading text-[14px] font-bold text-ink mb-1.5">{s.title}</h3>
                        <p className="text-[13px] text-ink-3 mt-auto">{s.desc}</p>
                      </motion.div>
                    ))}
                  </motion.div>
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeIn} className="mt-6 bg-surface border border-line rounded-md p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center gap-4">
                    <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center text-accent shrink-0"><ShieldCheck size={20} /></div>
                    <div className="flex-1">
                      <h3 className="font-heading text-[16px] font-bold text-ink mb-1">Античит работает всё время</h3>
                      <p className="text-[14px] text-ink-3">Камера и микрофон записываются, детектируется переключение вкладок, блокируются DevTools и копирование.</p>
                      <div className="grid grid-cols-4 gap-2 mt-3">
                        {[
                          { Icon: Camera, label: "Камера" },
                          { Icon: Mic, label: "Микрофон" },
                          { Icon: Eye, label: "Фокус" },
                          { Icon: MonitorOff, label: "DevTools" }
                        ].map((item, i) => (
                          <div key={i} className="bg-bg-2 border border-line rounded-md p-2.5 text-center">
                            <div className="w-5 h-5 mx-auto mb-1 flex items-center justify-center text-accent"><item.Icon size={16} /></div>
                            <div className="text-[9px] text-ink-3 font-semibold">{item.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                </div>
              </section>

              <SectionDivider icon={ClipboardCheck} />
              <section className="py-16 md:py-20 bg-bg">
                <div className="max-w-[1280px] mx-auto px-6">
                  <div className="text-center mb-10"><AccentTitle>Что вы получаете после теста</AccentTitle></div>
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={staggerContainer} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                    {TEST_RESULTS.map((f, i) => (
                      <motion.div variants={fadeIn} key={i} className="bg-surface border border-line rounded-md p-5">
                        <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center text-accent mb-3"><f.icon size={20} /></div>
                        <h3 className="font-heading text-[16px] font-bold text-ink mb-1.5">{f.title}</h3>
                        <p className="text-[14px] text-ink-3 leading-relaxed">{f.desc}</p>
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              </section>

              <SectionDivider icon={Target} />
              <section className="py-16 md:py-20 bg-bg">
                <div className="max-w-[1280px] mx-auto px-6">
                  <div className="mb-10 max-w-2xl"><AccentTitle>5 компетенций в 100-балльной шкале</AccentTitle></div>
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={staggerContainer} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {COMPETENCIES.map((c, i) => (
                      <motion.div variants={fadeIn} key={i} className="bg-surface border border-line rounded-md p-4 hover:border-accent/40 transition-colors">
                        <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center text-accent mb-3"><c.icon size={20} /></div>
                        <h3 className="font-heading text-[14px] font-bold text-ink mb-1.5">{c.title}</h3>
                        <p className="text-[13px] text-ink-3 leading-relaxed">{c.desc}</p>
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              </section>

              <SectionDivider icon={UserCheck} />
              <section className="py-16 md:py-20 bg-bg">
                <div className="max-w-[1200px] mx-auto px-6">
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeIn} className="bg-surface border-2 border-accent rounded-md p-6 md:p-10 relative overflow-hidden">
                    <div className="grid lg:grid-cols-2 gap-8 items-center relative z-10">
                      <div>
                        <h2 className="font-heading text-[clamp(28px,3.5vw,42px)] font-extrabold leading-tight text-ink mb-3">Хотите в базу проверенных инженеров?</h2>
                        <button onClick={goDev} className="h-[48px] px-6 rounded-md bg-accent text-white font-heading font-bold text-[14px] hover:bg-accent-2 transition-colors flex items-center justify-center gap-2 w-full sm:w-auto">Пройти тест <ArrowRight size={16} /></button>
                      </div>
                      <div className="space-y-2">{["Бесплатное прохождение теста", "Верифицированный профиль в базе", "Прямые контакты с компаниями", "Никаких резюме и самопрезентаций", "Тест всего за 45–60 минут"].map((item, i) => (<div key={i} className="flex items-start gap-2.5 bg-surface-2 border border-line rounded-md p-3"><Check size={12} className="text-accent shrink-0 mt-0.5" /><span className="text-[14px] text-ink-2 font-semibold">{item}</span></div>))}</div>
                    </div>
                  </motion.div>
                </div>
              </section>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <SectionDivider icon={Sparkles} />
      <motion.section initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeIn} className="py-20 md:py-24 bg-bg">
        <div className="max-w-[900px] mx-auto px-6 text-center">
          <h2 className="font-heading text-[clamp(32px,4.5vw,52px)] font-extrabold leading-[1.1] text-ink mb-5">
            {audience === "company" ? "Перестаньте тратить часы на собеседования" : "Получите верифицированный профиль за 45 минут"}
          </h2>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            {audience === "company" ? (
              <>
                <button onClick={goCompany} className="h-[48px] px-7 rounded-md bg-accent text-white font-heading font-bold text-[14px] hover:bg-accent-2 transition-colors flex items-center justify-center gap-2">Подключить компанию <ArrowRight size={16} /></button>
                <button onClick={() => setAudience("developer")} className="h-[48px] px-7 rounded-md bg-surface border border-line text-ink font-heading font-bold text-[14px] hover:bg-surface-2 transition-colors flex items-center justify-center gap-2">Я разработчик <ChevronRight size={16} /></button>
              </>
            ) : (
              <>
                <button onClick={goDev} className="h-[48px] px-7 rounded-md bg-accent text-white font-heading font-bold text-[14px] hover:bg-accent-2 transition-colors flex items-center justify-center gap-2">Пройти тест <ArrowRight size={16} /></button>
                <button onClick={() => setAudience("company")} className="h-[48px] px-7 rounded-md bg-surface border border-line text-ink font-heading font-bold text-[14px] hover:bg-surface-2 transition-colors flex items-center justify-center gap-2">Я компания <ChevronRight size={16} /></button>
              </>
            )}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
