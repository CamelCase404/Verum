import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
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

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 0.84, 0.44, 1] } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.04, delayChildren: 0.02 } }
};

const viewportConfig = { once: true, amount: 0.1, margin: "0px 0px -60px 0px" };

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-3 mb-3">
      {children}
    </div>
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
  { icon: Bot, title: "Работа с ИИ", desc: "Умение формулировать промпты, задавать контекст и управлять ИИ-генерацией." },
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
  { bad: "Резюме накручиваются", good: "Метрики + запись теста" },
  { bad: "2–3 недели на скрининг", good: "3 дня до финалиста" },
  { bad: "Тимлид на 20 собеседованиях", good: "Только финальные встречи" },
  { bad: "Вайбкодеры проходят фильтр", good: "Античит + модерация" },
  { bad: "Субъективное мнение", good: "100-балльная шкала" },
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
    <div className="w-full bg-bg text-ink font-sans">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 lg:px-12 py-8 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* HERO — большая карточка 2x2 */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="md:col-span-2 lg:col-span-2 row-span-2 bg-surface border-2 border-accent rounded-lg p-8 md:p-10 flex flex-col justify-between min-h-[320px] md:min-h-[400px]"
          >
            <div>
              <Label>{audience === "company" ? "Для компаний" : "Для разработчиков"}</Label>
              <h1 className="font-heading font-extrabold text-[clamp(28px,4.5vw,48px)] leading-[1.05] tracking-tight text-ink mb-4">
                Нанимайте только<br />
                <span className="text-accent">проверенных</span><br />
                разработчиков
              </h1>
              <p className="text-[15px] text-ink-2 font-medium leading-relaxed mb-6 max-w-[480px]">
                Скрининг через ИИ-интервью с античитом и записью видео. Отсеиваем 70% кандидатов и экономим до 1.5 млн ₽ в год.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button onClick={goCompany} className="h-[44px] px-6 rounded-md bg-accent text-white font-heading font-bold text-[13px] hover:bg-accent-2 transition-colors inline-flex items-center justify-center gap-2">
                {audience === "company" ? "Нанять" : "Подключить"} <ArrowRight size={14} />
              </button>
              <button onClick={goDev} className="h-[44px] px-6 rounded-md bg-surface-2 border border-line text-ink font-heading font-bold text-[13px] hover:bg-surface-3 transition-colors inline-flex items-center justify-center gap-2">
                Я разработчик
              </button>
            </div>
          </motion.div>

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* STATS — 2 маленькие карточки справа от HERO */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="bg-surface border border-line rounded-lg p-5 flex flex-col justify-center">
            <div className="font-heading text-[36px] font-extrabold text-accent leading-none mb-2">70%</div>
            <div className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider">Кандидатов отсеивается</div>
          </motion.div>

          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="bg-surface border border-line rounded-lg p-5 flex flex-col justify-center">
            <div className="font-heading text-[36px] font-extrabold text-ink leading-none mb-2">3 дня</div>
            <div className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider">До шортлиста</div>
          </motion.div>

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* ROLE SELECTION — 2 карточки */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="md:col-span-2">
            <button
              onClick={() => setAudience("company")}
              className={`w-full h-full text-left p-6 rounded-lg border-2 transition-all duration-200 ${audience === "company" ? "border-accent bg-accent/5" : "border-line bg-surface hover:border-accent/40"}`}
            >
              <Label>Кто вы? — Компания</Label>
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${audience === "company" ? "bg-accent text-white" : "bg-accent/10 text-accent"}`}>
                  <Building2 size={22} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-heading text-[18px] font-bold text-ink mb-1">Ищу разработчика</h3>
                  <p className="text-[13px] text-ink-3 font-medium leading-relaxed mb-3">Хочу быстро находить проверенных инженеров и экономить время на скрининге.</p>
                  <div className={`text-[12px] font-bold font-heading ${audience === "company" ? "text-accent" : "text-ink-3"}`}>
                    {audience === "company" ? "Выбрано →" : "Выбрать →"}
                  </div>
                </div>
              </div>
            </button>
          </motion.div>

          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="md:col-span-2">
            <button
              onClick={() => setAudience("developer")}
              className={`w-full h-full text-left p-6 rounded-lg border-2 transition-all duration-200 ${audience === "developer" ? "border-accent bg-accent/5" : "border-line bg-surface hover:border-accent/40"}`}
            >
              <Label>Кто вы? — Разработчик</Label>
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${audience === "developer" ? "bg-accent text-white" : "bg-accent/10 text-accent"}`}>
                  <User size={22} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-heading text-[18px] font-bold text-ink mb-1">Ищу работу</h3>
                  <p className="text-[13px] text-ink-3 font-medium leading-relaxed mb-3">Хочу попасть в базу проверенных инженеров и получать предложения напрямую.</p>
                  <div className={`text-[12px] font-bold font-heading ${audience === "developer" ? "text-accent" : "text-ink-3"}`}>
                    {audience === "developer" ? "Выбрано →" : "Выбрать →"}
                  </div>
                </div>
              </div>
            </button>
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div key={audience} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="contents">
              {audience === "company" ? (
                <>
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* METRICS — 4 карточки */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {METRICS.map((m, i) => (
                    <motion.div key={i} initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="bg-surface border border-line rounded-lg p-5 flex flex-col items-center text-center">
                      <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center text-accent mb-3">
                        <m.icon size={20} />
                      </div>
                      <div className="font-heading text-[28px] font-extrabold text-ink leading-none mb-1.5">{m.value}</div>
                      <div className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider">{m.label}</div>
                    </motion.div>
                  ))}

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* COMPARISON — 2 карточки 2x1 */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="md:col-span-2 bg-surface border border-line rounded-lg p-6">
                    <Label>Обычный найм</Label>
                    <ul className="space-y-2.5">
                      {COMPARISON.map((row, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <div className="w-5 h-5 rounded-full bg-ink-4/10 flex items-center justify-center shrink-0 mt-0.5">
                            <XCircle size={12} className="text-ink-4" />
                          </div>
                          <span className="text-[13px] text-ink-3 font-medium leading-relaxed">{row.bad}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>

                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="md:col-span-2 bg-surface border-2 border-accent rounded-lg p-6">
                    <Label>С Верум</Label>
                    <ul className="space-y-2.5">
                      {COMPARISON.map((row, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <div className="w-5 h-5 rounded-full bg-accent/15 flex items-center justify-center shrink-0 mt-0.5">
                            <Check size={12} className="text-accent" />
                          </div>
                          <span className="text-[13px] text-ink font-semibold leading-relaxed">{row.good}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* STEPS — 4 карточки */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {STEPS.map((step, i) => (
                    <motion.div key={i} initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="bg-surface border border-line rounded-lg p-5 relative">
                      <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center font-mono text-[10px] font-bold">
                        {step.num}
                      </div>
                      <div className="w-12 h-12 rounded-md bg-surface-2 border border-line flex items-center justify-center mb-3">
                        <step.icon size={22} style={{ color: step.color }} />
                      </div>
                      <h3 className="font-heading text-[14px] font-bold text-ink mb-1">{step.title}</h3>
                      <p className="text-[12px] text-ink-3 leading-relaxed">{step.desc}</p>
                    </motion.div>
                  ))}

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* COMPETENCIES — 5 карточек (3+2) */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {COMPETENCIES.map((c, i) => (
                    <motion.div key={i} initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className={`${i < 3 ? 'md:col-span-1' : 'md:col-span-1'} bg-surface border border-line rounded-lg p-5 hover:border-accent/40 transition-colors`}>
                      <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center text-accent mb-3">
                        <c.icon size={20} />
                      </div>
                      <h3 className="font-heading text-[14px] font-bold text-ink mb-1">{c.title}</h3>
                      <p className="text-[12px] text-ink-3 leading-relaxed">{c.desc}</p>
                    </motion.div>
                  ))}

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* PRICING — 3 карточки */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {PRICING.map((plan, i) => (
                    <motion.div key={i} initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className={`rounded-lg p-6 flex flex-col relative ${plan.featured ? 'bg-surface border-2 border-accent' : 'bg-surface border border-line'}`}>
                      {plan.featured && (
                        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-sm bg-accent text-white text-[10px] font-bold uppercase tracking-wider z-10">
                          Популярный
                        </div>
                      )}
                      <Label>{plan.name}</Label>
                      <div className="font-heading text-[28px] font-extrabold text-ink mb-1">{plan.price}</div>
                      <div className="text-[11px] text-ink-3 mb-4">/мес</div>
                      <ul className="space-y-2 mb-5 flex-1">
                        {plan.features.map((f, j) => (
                          <li key={j} className="flex items-start gap-2">
                            <Check size={12} className="text-accent shrink-0 mt-0.5" />
                            <span className="text-[12px] text-ink-2 font-medium">{f}</span>
                          </li>
                        ))}
                      </ul>
                      <button onClick={goCompany} className={`h-[40px] rounded-md font-heading font-bold text-[12px] transition-colors flex items-center justify-center gap-2 ${plan.featured ? "bg-accent text-white hover:bg-accent-2" : "bg-surface-2 border border-line text-ink hover:bg-surface-3"}`}>
                        Подключить
                      </button>
                    </motion.div>
                  ))}

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* NAV METHODS — 2 большие карточки 2x1 */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {NAV_METHODS.map((method, idx) => (
                    <motion.div key={idx} initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className={`md:col-span-2 rounded-lg p-6 relative overflow-hidden ${method.featured ? "bg-surface border-2 border-accent" : "bg-surface border border-line"}`}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`w-10 h-10 rounded-md flex items-center justify-center ${method.featured ? "bg-accent text-white" : "bg-accent/10 text-accent"}`}>
                          <method.icon size={20} />
                        </div>
                        <div>
                          <div className={`text-[11px] font-bold uppercase tracking-wider ${method.featured ? "text-accent" : "text-ink-3"}`}>{method.badge}</div>
                          <h3 className="font-heading text-[16px] font-bold text-ink">{method.title}</h3>
                        </div>
                      </div>
                      <p className="text-[13px] text-ink-2 mb-4">{method.desc}</p>
                      <ol className="space-y-1.5">
                        {method.steps.map((text, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className={`w-5 h-5 rounded-sm text-[11px] font-bold flex items-center justify-center shrink-0 ${method.featured ? "bg-accent text-white" : "bg-surface-2 text-ink-2"}`}>
                              {i + 1}
                            </span>
                            <span className="text-[13px] text-ink-2 font-medium">{text}</span>
                          </li>
                        ))}
                      </ol>
                    </motion.div>
                  ))}

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* TOKEN COSTS — 3 карточки */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {TOKEN_COSTS.map((item, i) => (
                    <motion.div key={i} initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="bg-surface border border-line rounded-lg p-5 text-center">
                      <div className="text-[11px] text-accent mb-1.5 uppercase tracking-wider font-bold">{item.grade}</div>
                      <div className="font-heading text-[20px] font-extrabold text-ink">{item.tokens}</div>
                    </motion.div>
                  ))}

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* WHY_US — 6 карточек (3+3) */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {WHY_US.map((f, i) => (
                    <motion.div key={i} initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="bg-surface border border-line rounded-lg p-5 hover:border-accent/40 transition-colors">
                      <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center text-accent mb-3">
                        <f.icon size={20} />
                      </div>
                      <h3 className="font-heading text-[14px] font-bold text-ink mb-1">{f.title}</h3>
                      <p className="text-[12px] text-ink-3 leading-relaxed">{f.desc}</p>
                    </motion.div>
                  ))}

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* FINAL CTA — большая карточка 4x1 */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="md:col-span-2 lg:col-span-4 bg-accent rounded-lg p-8 text-center">
                    <h2 className="font-heading text-[clamp(22px,3vw,32px)] font-extrabold text-white mb-4 leading-tight">
                      Перестаньте тратить часы на собеседования
                    </h2>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <button onClick={goCompany} className="h-[44px] px-6 rounded-md bg-white text-accent font-heading font-bold text-[13px] hover:bg-white/90 transition-colors inline-flex items-center justify-center gap-2">
                        Подключить компанию <ArrowRight size={14} />
                      </button>
                      <button onClick={() => setAudience("developer")} className="h-[44px] px-6 rounded-md bg-accent-2 text-white font-heading font-bold text-[13px] hover:bg-accent-3 transition-colors inline-flex items-center justify-center gap-2">
                        Я разработчик
                      </button>
                    </div>
                  </motion.div>
                </>
              ) : (
                <>
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* TEST STAGES — 4 карточки */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {TEST_STAGES.map((s, i) => (
                    <motion.div key={i} initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="bg-surface border border-line rounded-lg p-5 flex flex-col">
                      <div className="w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center font-mono text-[12px] font-bold mb-3">{s.num}</div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <s.icon size={14} className="text-accent" />
                        <span className="text-[10px] font-bold text-accent bg-accent/10 px-1.5 py-0.5 rounded-sm">{s.time}</span>
                      </div>
                      <h3 className="font-heading text-[14px] font-bold text-ink mb-1">{s.title}</h3>
                      <p className="text-[12px] text-ink-3 mt-auto">{s.desc}</p>
                    </motion.div>
                  ))}

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* ANTICHEAT — большая карточка 4x1 */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="md:col-span-2 lg:col-span-4 bg-surface border border-line rounded-lg p-6 flex flex-col md:flex-row items-start md:items-center gap-4">
                    <div className="w-12 h-12 rounded-md bg-accent/10 flex items-center justify-center text-accent shrink-0">
                      <ShieldCheck size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-heading text-[16px] font-bold text-ink mb-1">Античит работает всё время</h3>
                      <p className="text-[13px] text-ink-3 mb-3">Камера и микрофон записываются, детектируется переключение вкладок, блокируются DevTools и копирование.</p>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { Icon: Camera, label: "Камера" },
                          { Icon: Mic, label: "Микрофон" },
                          { Icon: Eye, label: "Фокус" },
                          { Icon: MonitorOff, label: "DevTools" }
                        ].map((item, i) => (
                          <div key={i} className="bg-bg-2 border border-line rounded-md p-2 text-center">
                            <div className="w-5 h-5 mx-auto mb-1 flex items-center justify-center text-accent">
                              <item.Icon size={16} />
                            </div>
                            <div className="text-[9px] text-ink-3 font-semibold">{item.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* TEST RESULTS — 6 карточек (3+3) */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {TEST_RESULTS.map((f, i) => (
                    <motion.div key={i} initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="bg-surface border border-line rounded-lg p-5 hover:border-accent/40 transition-colors">
                      <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center text-accent mb-3">
                        <f.icon size={20} />
                      </div>
                      <h3 className="font-heading text-[14px] font-bold text-ink mb-1">{f.title}</h3>
                      <p className="text-[12px] text-ink-3 leading-relaxed">{f.desc}</p>
                    </motion.div>
                  ))}

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* COMPETENCIES — 5 карточек */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {COMPETENCIES.map((c, i) => (
                    <motion.div key={i} initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="bg-surface border border-line rounded-lg p-5 hover:border-accent/40 transition-colors">
                      <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center text-accent mb-3">
                        <c.icon size={20} />
                      </div>
                      <h3 className="font-heading text-[14px] font-bold text-ink mb-1">{c.title}</h3>
                      <p className="text-[12px] text-ink-3 leading-relaxed">{c.desc}</p>
                    </motion.div>
                  ))}

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* CTA — большая карточка 2x1 */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="md:col-span-2 bg-surface border-2 border-accent rounded-lg p-6">
                    <Label>Следующий шаг</Label>
                    <h2 className="font-heading text-[clamp(20px,2.5vw,28px)] font-extrabold text-ink mb-3 leading-tight">
                      Хотите в базу проверенных инженеров?
                    </h2>
                    <button onClick={goDev} className="h-[44px] px-6 rounded-md bg-accent text-white font-heading font-bold text-[13px] hover:bg-accent-2 transition-colors inline-flex items-center justify-center gap-2 mb-4">
                      Пройти тест <ArrowRight size={14} />
                    </button>
                    <ul className="space-y-1.5">
                      {["Бесплатное прохождение теста", "Верифицированный профиль в базе", "Прямые контакты с компаниями", "Никаких резюме и самопрезентаций", "Тест всего за 45–60 минут"].map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check size={12} className="text-accent shrink-0 mt-0.5" />
                          <span className="text-[12px] text-ink-2 font-semibold">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>

                  {/* ═══════════════════════════════════════════════════════════════ */}
                  {/* FINAL CTA — большая карточка 4x1 */}
                  {/* ═══════════════════════════════════════════════════════════════ */}
                  <motion.div initial="hidden" whileInView="visible" viewport={viewportConfig} variants={fadeUp} className="md:col-span-2 lg:col-span-4 bg-accent rounded-lg p-8 text-center">
                    <h2 className="font-heading text-[clamp(22px,3vw,32px)] font-extrabold text-white mb-4 leading-tight">
                      Получите верифицированный профиль за 45 минут
                    </h2>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <button onClick={goDev} className="h-[44px] px-6 rounded-md bg-white text-accent font-heading font-bold text-[13px] hover:bg-white/90 transition-colors inline-flex items-center justify-center gap-2">
                        Пройти тест <ArrowRight size={14} />
                      </button>
                      <button onClick={() => setAudience("company")} className="h-[44px] px-6 rounded-md bg-accent-2 text-white font-heading font-bold text-[13px] hover:bg-accent-3 transition-colors inline-flex items-center justify-center gap-2">
                        Я компания
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
