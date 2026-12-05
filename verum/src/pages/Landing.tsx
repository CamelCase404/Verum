import { motion, AnimatePresence } from "framer-motion";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";
import {
  ArrowRight, Check, X, Building2, User,
  TrendingUp, Scale, Route, CircleDollarSign, Database,
  ExternalLink, ShieldCheck, Timer, ClipboardCheck,
  Target, Sparkles, Code2, Bot, ScanSearch, Siren,
  FileText, Layers, MessageSquare, Eye, Clock,
  Star, Gauge, Link2, Users, GitMerge
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 0.84, 0.44, 1] } }
};

function AccentTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-heading font-extrabold text-[clamp(40px,6vw,80px)] leading-[0.95] tracking-tight text-ink mb-8">
      {children}
    </h2>
  );
}

const METRICS = [
  { value: "70%", label: "Кандидатов отсеивается" },
  { value: "3 дня", label: "До шортлиста" },
  { value: "80%", label: "Экономии времени" },
  { value: "1.5 млн ₽", label: "Экономия в год" },
];

const STEPS = [
  { num: "01", title: "Создайте вакансию", desc: "Укажите стек, грейд и вилку. Получите ссылку." },
  { num: "02", title: "ИИ-тест кандидата", desc: "12 вопросов с записью экрана и античитом." },
  { num: "03", title: "Ручная модерация", desc: "Проверка видео по тайм-кодам аномалий." },
  { num: "04", title: "Чистый шортлист", desc: "Готовые профили с баллами и контактами." },
];

const COMPETENCIES = [
  { icon: Bot, title: "Работа с ИИ", desc: "Умение формулировать промпты, задавать контекст и управлять ИИ-генерацией." },
  { icon: Layers, title: "Архитектура", desc: "Проектирование систем, выбор паттернов и обоснование trade-offs." },
  { icon: Code2, title: "Понимание кода", desc: "Аудит AI-кода, поиск галлюцинаций и скрытых багов." },
  { icon: Target, title: "Adaptability", desc: "Скорость реакции на инциденты и работа под давлением." },
  { icon: MessageSquare, title: "Soft skills", desc: "Ясность изложения, умение объяснять сложное простыми словами." },
];

const MATCHING = [
  { icon: Layers, title: "Стек", desc: "Полное совпадение или пересечение по ключевым технологиям." },
  { icon: Target, title: "Грейд", desc: "Точное попадание или разница в одну ступень." },
  { icon: Code2, title: "Языки", desc: "Пересечение языков кандидата и требований вакансии." },
  { icon: CircleDollarSign, title: "Зарплата", desc: "Ожидания кандидата вписываются в вилку вакансии." },
  { icon: GitMerge, title: "GitHub", desc: "Активность, звёзды репозиториев и реальный код." },
  { icon: Gauge, title: "Балл теста", desc: "Итоговый балл 0–100 по результатам ИИ-интервью." },
  { icon: Users, title: "Soft skills", desc: "Оценка коммуникабельности и умения работать в команде." },
];

const PRICING = [
  { name: "Start", price: "15 000 ₽", desc: "Для небольших команд и стартапов.", features: ["50 тестов в месяц", "5 000 токенов для доступа к базе", "Базовый античит-контроль", "Доступ к базе верифицированных"], featured: false },
  { name: "Pro", price: "30 000 ₽", desc: "Для растущих компаний с активным наймом.", features: ["200 тестов в месяц", "20 000 токенов", "Приоритетная поддержка", "Расширенная аналитика"], featured: true },
  { name: "Enterprise", price: "80 000 ₽", desc: "Для крупных компаний с большим потоком.", features: ["Безлимитные тесты", "Безлимит токенов", "Выделенный менеджер", "SLA и кастомные интеграции"], featured: false },
];

const WHY_US = [
  { icon: Bot, title: "ИИ-судья", desc: "Оценивает архитектурное мышление и работу с кодом." },
  { icon: ShieldCheck, title: "4 уровня античита", desc: "Камера, микрофон, фокус, блокировка DevTools." },
  { icon: Database, title: "Матчинг по 7 осям", desc: "Стек, грейд, зарплата, GitHub, soft skills." },
  { icon: Users, title: "Ручная модерация", desc: "Каждый профиль проверяется человеком." },
  { icon: TrendingUp, title: "Результат за 3 дня", desc: "Вместо 2–3 недель скрининга." },
  { icon: Target, title: "Реальные инженеры", desc: "Вайбкодеры отсеиваются на этапе теста." },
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
    <div className="w-full bg-bg text-ink font-sans">
      {/* HERO */}
      <section className="min-h-screen flex flex-col justify-center px-6 md:px-12 lg:px-20 py-20">
        <div className="max-w-[1400px] mx-auto w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="lg:col-span-8">
              <div className="text-[14px] font-mono uppercase tracking-widest text-ink-3 mb-8">
                {audience === "company" ? "Для компаний" : "Для разработчиков"}
              </div>
              <h1 className="font-heading font-extrabold text-[clamp(48px,8vw,120px)] leading-[0.9] tracking-tight text-ink mb-8">
                Нанимайте только<br />
                <span className="text-accent">проверенных</span><br />
                разработчиков
              </h1>
              <p className="text-[18px] md:text-[24px] text-ink-2 font-medium leading-relaxed max-w-[600px] mb-12">
                Скрининг через ИИ-интервью с античитом и записью видео. Отсеиваем 70% кандидатов и экономим до 1.5 млн ₽ в год.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button onClick={goCompany} className="h-[56px] px-8 bg-accent text-white font-heading font-bold text-[16px] hover:bg-accent-2 transition-colors flex items-center justify-center gap-2 rounded-sm">
                  Нанять <ArrowRight size={20} />
                </button>
                <button onClick={goDev} className="h-[56px] px-8 bg-surface border-2 border-line text-ink font-heading font-bold text-[16px] hover:border-accent transition-colors flex items-center justify-center gap-2 rounded-sm">
                  Я разработчик
                </button>
              </div>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end items-start">
              <div className="bg-surface border-2 border-line p-8 rounded-sm max-w-[320px]">
                <div className="text-[12px] font-mono uppercase tracking-widest text-ink-3 mb-4">Статистика</div>
                <div className="space-y-6">
                  <div>
                    <div className="font-heading text-[48px] font-extrabold text-accent leading-none">70%</div>
                    <div className="text-[14px] text-ink-3 mt-2">Кандидатов отсеивается</div>
                  </div>
                  <div>
                    <div className="font-heading text-[48px] font-extrabold text-ink leading-none">3 дня</div>
                    <div className="text-[14px] text-ink-3 mt-2">До шортлиста</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ROLE SELECTION */}
      <section className="py-20 md:py-32 px-6 md:px-12 lg:px-20 border-t-2 border-line">
        <div className="max-w-[1400px] mx-auto">
          <div className="text-[14px] font-mono uppercase tracking-widest text-ink-3 mb-8">Кто вы?</div>
          <AccentTitle>Выберите свою роль</AccentTitle>
          <p className="text-[18px] text-ink-2 max-w-[600px] mb-16">Мы покажем только то, что важно именно для вас.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <button onClick={() => setAudience("company")} className={`text-left p-8 md:p-12 border-2 transition-all rounded-sm ${audience === "company" ? "border-accent bg-accent/5" : "border-line bg-surface hover:border-accent/40"}`}>
              <Building2 size={48} className={`mb-6 ${audience === "company" ? "text-accent" : "text-ink-3"}`} />
              <h3 className="font-heading text-[32px] font-extrabold text-ink mb-4">Ищу разработчика</h3>
              <p className="text-[16px] text-ink-2 leading-relaxed mb-6">Хочу быстро находить проверенных инженеров и экономить время на скрининге.</p>
              <div className={`text-[14px] font-mono uppercase tracking-widest ${audience === "company" ? "text-accent" : "text-ink-3"}`}>
                {audience === "company" ? "Выбрано →" : "Выбрать →"}
              </div>
            </button>
            <button onClick={() => setAudience("developer")} className={`text-left p-8 md:p-12 border-2 transition-all rounded-sm ${audience === "developer" ? "border-accent bg-accent/5" : "border-line bg-surface hover:border-accent/40"}`}>
              <User size={48} className={`mb-6 ${audience === "developer" ? "text-accent" : "text-ink-3"}`} />
              <h3 className="font-heading text-[32px] font-extrabold text-ink mb-4">Ищу работу</h3>
              <p className="text-[16px] text-ink-2 leading-relaxed mb-6">Хочу попасть в базу проверенных инженеров и получать предложения напрямую.</p>
              <div className={`text-[14px] font-mono uppercase tracking-widest ${audience === "developer" ? "text-accent" : "text-ink-3"}`}>
                {audience === "developer" ? "Выбрано →" : "Выбрать →"}
              </div>
            </button>
          </div>
        </div>
      </section>

      <AnimatePresence mode="wait">
        <motion.div key={audience} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          {audience === "company" ? (
            <>
              {/* Верум vs Обычный найм */}
              <section className="py-20 md:py-32 px-6 md:px-12 lg:px-20 border-t-2 border-line">
                <div className="max-w-[1400px] mx-auto">
                  <div className="text-[14px] font-mono uppercase tracking-widest text-ink-3 mb-8">Сравнение</div>
                  <AccentTitle>Верум vs Обычный найм</AccentTitle>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-0 border-2 border-line">
                    <div className="p-8 md:p-12 border-b-2 md:border-b-0 md:border-r-2 border-line">
                      <h3 className="font-heading text-[24px] font-extrabold text-ink-3 mb-8">Обычный найм</h3>
                      <ul className="space-y-6">
                        {COMPARISON.map((row, i) => (
                          <li key={i} className="flex items-start gap-4">
                            <X size={20} className="text-ink-4 shrink-0 mt-1" />
                            <span className="text-[18px] text-ink-3">{row[0]}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-8 md:p-12 bg-accent/5">
                      <h3 className="font-heading text-[24px] font-extrabold text-accent mb-8">С Верум</h3>
                      <ul className="space-y-6">
                        {COMPARISON.map((row, i) => (
                          <li key={i} className="flex items-start gap-4">
                            <Check size={20} className="text-accent shrink-0 mt-1" />
                            <span className="text-[18px] text-ink font-semibold">{row[1]}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </section>

              {/* Технология */}
              <section className="py-20 md:py-32 px-6 md:px-12 lg:px-20 border-t-2 border-line bg-surface">
                <div className="max-w-[1400px] mx-auto">
                  <div className="text-[14px] font-mono uppercase tracking-widest text-ink-3 mb-8">Технология</div>
                  <AccentTitle>Заменяет 20 часов собеседований</AccentTitle>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 border-2 border-line">
                    {WHY_US.map((f, i) => (
                      <div key={i} className={`p-8 md:p-10 ${i < WHY_US.length - (WHY_US.length % 3 === 0 ? 3 : WHY_US.length % 3) ? 'border-b-2 md:border-b-0' : ''} ${i % 3 !== 2 ? 'md:border-r-2' : ''} border-line`}>
                        <f.icon size={32} className="text-accent mb-6" />
                        <h3 className="font-heading text-[20px] font-extrabold text-ink mb-3">{f.title}</h3>
                        <p className="text-[16px] text-ink-2 leading-relaxed">{f.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Цены */}
              <section className="py-20 md:py-32 px-6 md:px-12 lg:px-20 border-t-2 border-line">
                <div className="max-w-[1400px] mx-auto">
                  <div className="text-[14px] font-mono uppercase tracking-widest text-ink-3 mb-8">Тарифы</div>
                  <AccentTitle>Прозрачные цены</AccentTitle>
                  <p className="text-[18px] text-ink-2 max-w-[600px] mb-16">Без скрытых платежей. Выбирайте план под ваши задачи.</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-2 border-line">
                    {PRICING.map((plan, i) => (
                      <div key={i} className={`p-8 md:p-10 ${i < 2 ? 'md:border-r-2 border-line' : ''} ${plan.featured ? 'bg-accent/5' : ''}`}>
                        {plan.featured && <div className="text-[12px] font-mono uppercase tracking-widest text-accent mb-4">Популярный</div>}
                        <h3 className="font-heading text-[28px] font-extrabold text-ink mb-2">{plan.name}</h3>
                        <p className="text-[16px] text-ink-2 mb-6">{plan.desc}</p>
                        <div className="font-heading text-[48px] font-extrabold text-ink mb-8">{plan.price}<span className="text-[16px] text-ink-3 font-medium">/мес</span></div>
                        <ul className="space-y-3 mb-8">
                          {plan.features.map((f, j) => (
                            <li key={j} className="flex items-start gap-3">
                              <Check size={16} className="text-accent shrink-0 mt-1" />
                              <span className="text-[16px] text-ink-2">{f}</span>
                            </li>
                          ))}
                        </ul>
                        <button onClick={goCompany} className={`w-full h-[48px] font-heading font-bold text-[14px] transition-colors rounded-sm ${plan.featured ? "bg-accent text-white hover:bg-accent-2" : "bg-surface border-2 border-line text-ink hover:border-accent"}`}>
                          Подключить
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Как нанимать */}
              <section className="py-20 md:py-32 px-6 md:px-12 lg:px-20 border-t-2 border-line bg-surface">
                <div className="max-w-[1400px] mx-auto">
                  <div className="text-[14px] font-mono uppercase tracking-widest text-ink-3 mb-8">Процесс</div>
                  <AccentTitle>Как нанимать через Верум</AccentTitle>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
                    {NAV_METHODS.map((method, idx) => (
                      <div key={idx} className={`p-8 md:p-10 border-2 rounded-sm ${method.featured ? "border-accent bg-accent/5" : "border-line"}`}>
                        <div className="text-[12px] font-mono uppercase tracking-widest text-accent mb-4">{method.badge}</div>
                        <method.icon size={40} className="mb-6 text-ink" />
                        <h3 className="font-heading text-[24px] font-extrabold text-ink mb-4">{method.title}</h3>
                        <p className="text-[16px] text-ink-2 mb-8">{method.desc}</p>
                        <ol className="space-y-3">
                          {method.steps.map((text, i) => (
                            <li key={i} className="flex items-start gap-4">
                              <span className={`w-8 h-8 rounded-sm text-[14px] font-bold flex items-center justify-center shrink-0 ${method.featured ? "bg-accent text-white" : "bg-surface border-2 border-line text-ink"}`}>{i + 1}</span>
                              <span className="text-[16px] text-ink-2 pt-1">{text}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                  <div className="border-2 border-line p-8 md:p-10 rounded-sm">
                    <h3 className="font-heading text-[24px] font-extrabold text-ink mb-8">Стоимость открытия контактов</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-2 border-line">
                      {TOKEN_COSTS.map((item, i) => (
                        <div key={i} className={`p-6 text-center ${i < 2 ? 'md:border-r-2 border-line' : ''}`}>
                          <div className="text-[12px] font-mono uppercase tracking-widest text-accent mb-3">{item.grade}</div>
                          <div className="font-heading text-[32px] font-extrabold text-ink">{item.tokens}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <>
              {/* Что происходит за 45-60 минут */}
              <section className="py-20 md:py-32 px-6 md:px-12 lg:px-20 border-t-2 border-line">
                <div className="max-w-[1400px] mx-auto">
                  <div className="text-[14px] font-mono uppercase tracking-widest text-ink-3 mb-8">Процесс</div>
                  <AccentTitle>Что происходит за 45–60 минут</AccentTitle>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0 border-2 border-line">
                    {TEST_STAGES.map((s, i) => (
                      <div key={i} className={`p-8 md:p-10 ${i < 3 ? 'md:border-r-2 border-line' : ''}`}>
                        <div className="text-[12px] font-mono uppercase tracking-widest text-accent mb-4">Этап {s.num}</div>
                        <s.icon size={32} className="text-ink mb-6" />
                        <div className="text-[12px] font-mono uppercase tracking-widest text-ink-3 mb-2">{s.time}</div>
                        <h3 className="font-heading text-[20px] font-extrabold text-ink mb-3">{s.title}</h3>
                        <p className="text-[16px] text-ink-2 leading-relaxed">{s.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Вот как проходит собеседование */}
              <section className="py-20 md:py-32 px-6 md:px-12 lg:px-20 border-t-2 border-line bg-surface">
                <div className="max-w-[1400px] mx-auto">
                  <div className="text-[14px] font-mono uppercase tracking-widest text-ink-3 mb-8">Формат</div>
                  <AccentTitle>Вот как проходит собеседование</AccentTitle>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
                    <div>
                      <p className="text-[20px] text-ink-2 leading-relaxed mb-8">
                        Вы отвечаете на вопросы ИИ-судьи. Каждое интервью записывается — видео, экран, аудио. После теста модератор проверяет запись и подтверждает результат.
                      </p>
                      <div className="space-y-4">
                        {["12 вопросов по вашему стеку", "Запись экрана и камеры", "Античит: фокус, DevTools, копирование", "Ручная модерация каждого теста"].map((item, i) => (
                          <div key={i} className="flex items-start gap-4">
                            <Check size={20} className="text-accent shrink-0 mt-1" />
                            <span className="text-[18px] text-ink">{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="border-2 border-line p-8 rounded-sm bg-bg">
                      <div className="text-[12px] font-mono uppercase tracking-widest text-ink-3 mb-6">Пример вопроса</div>
                      <div className="font-mono text-[14px] text-ink-2 bg-surface p-6 rounded-sm mb-6">
                        <div className="text-ink-3 mb-2">// Найдите проблему в коде:</div>
                        <div><span className="text-accent">async def</span> get_user(user_id: int):</div>
                        <div className="pl-4">query = f"SELECT * FROM users WHERE id = {'{user_id}'}"</div>
                        <div className="pl-4">return await db.execute(query)</div>
                      </div>
                      <div className="text-[14px] text-ink-3">Ваш ответ оценивает ИИ-судья по 5 компетенциям</div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Что вы получаете после теста */}
              <section className="py-20 md:py-32 px-6 md:px-12 lg:px-20 border-t-2 border-line">
                <div className="max-w-[1400px] mx-auto">
                  <div className="text-[14px] font-mono uppercase tracking-widest text-ink-3 mb-8">Результат</div>
                  <AccentTitle>Что вы получаете после теста</AccentTitle>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 border-2 border-line">
                    {TEST_RESULTS.map((f, i) => (
                      <div key={i} className={`p-8 md:p-10 ${i < TEST_RESULTS.length - (TEST_RESULTS.length % 3 === 0 ? 3 : TEST_RESULTS.length % 3) ? 'border-b-2 md:border-b-0' : ''} ${i % 3 !== 2 ? 'md:border-r-2' : ''} border-line`}>
                        <f.icon size={32} className="text-accent mb-6" />
                        <h3 className="font-heading text-[20px] font-extrabold text-ink mb-3">{f.title}</h3>
                        <p className="text-[16px] text-ink-2 leading-relaxed">{f.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Хотите в базу */}
              <section className="py-20 md:py-32 px-6 md:px-12 lg:px-20 border-t-2 border-line bg-accent text-white">
                <div className="max-w-[1400px] mx-auto">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                    <div>
                      <div className="text-[14px] font-mono uppercase tracking-widest text-white/60 mb-8">Следующий шаг</div>
                      <h2 className="font-heading font-extrabold text-[clamp(40px,6vw,80px)] leading-[0.95] tracking-tight mb-8">
                        Хотите в базу<br />проверенных<br />инженеров?
                      </h2>
                      <button onClick={goDev} className="h-[56px] px-8 bg-white text-accent font-heading font-bold text-[16px] hover:bg-white/90 transition-colors flex items-center justify-center gap-2 rounded-sm">
                        Пройти тест <ArrowRight size={20} />
                      </button>
                    </div>
                    <div className="space-y-4">
                      {["Бесплатное прохождение теста", "Верифицированный профиль в базе", "Прямые контакты с компаниями", "Никаких резюме и самопрезентаций", "Тест всего за 45–60 минут"].map((item, i) => (
                        <div key={i} className="flex items-start gap-4 border-2 border-white/20 p-6 rounded-sm">
                          <Check size={20} className="text-white shrink-0 mt-1" />
                          <span className="text-[18px] text-white font-medium">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* FINAL CTA */}
      <section className="py-20 md:py-32 px-6 md:px-12 lg:px-20 border-t-2 border-line">
        <div className="max-w-[1400px] mx-auto text-center">
          <div className="text-[14px] font-mono uppercase tracking-widest text-ink-3 mb-8">Начните сейчас</div>
          <h2 className="font-heading font-extrabold text-[clamp(40px,6vw,80px)] leading-[0.95] tracking-tight text-ink mb-12">
            {audience === "company" ? "Перестаньте тратить часы на собеседования" : "Получите верифицированный профиль за 45 минут"}
          </h2>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {audience === "company" ? (
              <>
                <button onClick={goCompany} className="h-[56px] px-8 bg-accent text-white font-heading font-bold text-[16px] hover:bg-accent-2 transition-colors flex items-center justify-center gap-2 rounded-sm">
                  Подключить компанию <ArrowRight size={20} />
                </button>
                <button onClick={() => setAudience("developer")} className="h-[56px] px-8 bg-surface border-2 border-line text-ink font-heading font-bold text-[16px] hover:border-accent transition-colors flex items-center justify-center gap-2 rounded-sm">
                  Я разработчик
                </button>
              </>
            ) : (
              <>
                <button onClick={goDev} className="h-[56px] px-8 bg-accent text-white font-heading font-bold text-[16px] hover:bg-accent-2 transition-colors flex items-center justify-center gap-2 rounded-sm">
                  Пройти тест <ArrowRight size={20} />
                </button>
                <button onClick={() => setAudience("company")} className="h-[56px] px-8 bg-surface border-2 border-line text-ink font-heading font-bold text-[16px] hover:border-accent transition-colors flex items-center justify-center gap-2 rounded-sm">
                  Я компания
                </button>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
