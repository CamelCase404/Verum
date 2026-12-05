import { motion, AnimatePresence } from "framer-motion";
import { useState, type ReactNode, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";
import {
  ArrowRight, Building2, User, ShieldCheck, Database, Zap, Target,
  Scale, Route, CircleDollarSign, ExternalLink, Timer, ClipboardCheck,
  UserCheck, Link2, Users, FileText, Search, Eye, CheckCircle2,
  Check, X, Bot, Layers, Code2, MessageSquare, Gauge, Star, Clock,
  GitMerge, Award, Banknote, Github, Brain, Lock, Sparkles, TrendingUp
} from "lucide-react";

// ═══════════════════════════════════════════════════════════════
// ПАЛИТРА
// ═══════════════════════════════════════════════════════════════
const C = {
  bg: "#FAF8F3",
  bgAlt: "#FFFFFF",
  bgGreen: "#E8F0EA",
  primary: "#1B4332",
  primaryHover: "#2D6A4F",
  sage: "#84A98C",
  text: "#1A1A1A",
  text2: "#4A4A4A",
  text3: "#8A8A8A",
  line: "#E0DDD5",
};

// ═══════════════════════════════════════════════════════════════
// СТИЛИ LIQUID GLASS
// ═══════════════════════════════════════════════════════════════
const glassLight: CSSProperties = {
  background: "rgba(255, 255, 255, 0.55)",
  backdropFilter: "blur(24px) saturate(140%)",
  WebkitBackdropFilter: "blur(24px) saturate(140%)",
  boxShadow: "inset 0 1px 0 0 rgba(255,255,255,0.6), 0 8px 24px rgba(27,67,50,0.06)",
  border: "1px solid rgba(255,255,255,0.4)",
  borderRadius: "20px",
};

const glassDark: CSSProperties = {
  background: "rgba(27, 67, 50, 0.35)",
  backdropFilter: "blur(24px) saturate(140%)",
  WebkitBackdropFilter: "blur(24px) saturate(140%)",
  boxShadow: "inset 0 1px 0 0 rgba(255,255,255,0.15), 0 8px 24px rgba(0,0,0,0.08)",
  border: "1px solid rgba(255,255,255,0.15)",
  borderRadius: "20px",
};

// ═══════════════════════════════════════════════════════════════
// АНИМАЦИИ
// ═══════════════════════════════════════════════════════════════
const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
};

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.05 } }
};

const vp = { once: true, margin: "0px 0px -80px 0px" };

// ═══════════════════════════════════════════════════════════════
// КОМПОНЕНТЫ
// ═══════════════════════════════════════════════════════════════
function Overline({ children }: { children: ReactNode }) {
  return (
    <div style={{
      fontSize: "12px",
      fontWeight: 500,
      letterSpacing: "0.18em",
      textTransform: "uppercase",
      color: C.primaryHover,
      marginBottom: "16px",
      fontFamily: "Inter, sans-serif"
    }}>
      {children}
    </div>
  );
}

function H2({ children, center = true }: { children: ReactNode; center?: boolean }) {
  return (
    <h2 style={{
      fontFamily: "'Playfair Display', 'Lora', Georgia, serif",
      fontWeight: 500,
      fontSize: "clamp(28px, 4vw, 40px)",
      lineHeight: 1.2,
      letterSpacing: "-0.01em",
      color: C.text,
      margin: 0,
      textAlign: center ? "center" : "left"
    }}>
      {children}
    </h2>
  );
}

function SectionDivider() {
  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 40px" }}>
      <div style={{ height: "1px", background: C.line }} />
    </div>
  );
}

function Button({ children, onClick, primary = true, style }: { children: ReactNode; onClick: () => void; primary?: boolean; style?: CSSProperties }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: primary ? C.primary : "transparent",
        color: primary ? C.bg : C.primary,
        border: primary ? "1px solid " + C.primary : "1px solid " + C.primary,
        borderRadius: "6px",
        padding: "16px 32px",
        fontSize: "16px",
        fontWeight: 500,
        fontFamily: "Inter, sans-serif",
        cursor: "pointer",
        transition: "all 200ms linear",
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        ...style
      }}
      onMouseEnter={(e) => {
        if (primary) e.currentTarget.style.background = C.primaryHover;
        else e.currentTarget.style.background = C.bgGreen;
      }}
      onMouseLeave={(e) => {
        if (primary) e.currentTarget.style.background = C.primary;
        else e.currentTarget.style.background = "transparent";
      }}
    >
      {children}
    </button>
  );
}

function IconBadge({ icon: Icon }: { icon: any }) {
  return (
    <div style={{
      width: "48px",
      height: "48px",
      borderRadius: "50%",
      background: C.bgGreen,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: "20px"
    }}>
      <Icon size={22} strokeWidth={1.5} style={{ color: C.primary }} />
    </div>
  );
}

function Card({ children, glass = false, style }: { children: ReactNode; glass?: boolean; style?: CSSProperties }) {
  return (
    <div style={{
      background: glass ? undefined : C.bgAlt,
      borderRadius: glass ? "20px" : "10px",
      border: glass ? undefined : `1px solid ${C.line}`,
      padding: "32px",
      transition: "border-color 200ms linear",
      ...(glass ? glassLight : {}),
      ...style
    }}
    onMouseEnter={(e) => { if (!glass) e.currentTarget.style.borderColor = C.sage; }}
    onMouseLeave={(e) => { if (!glass) e.currentTarget.style.borderColor = C.line; }}
    >
      {children}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ДАННЫЕ
// ═══════════════════════════════════════════════════════════════
const METRICS = [
  { value: "70%", label: "Кандидатов отсеивается" },
  { value: "3 дня", label: "До шортлиста" },
  { value: "80%", label: "Экономии времени" },
  { value: "1.5M ₽", label: "Экономия в год" },
];

const STEPS = [
  { num: "01", title: "Создайте вакансию", desc: "Укажите стек, грейд и вилку. Получите ссылку.", icon: FileText },
  { num: "02", title: "ИИ-тест кандидата", desc: "12 вопросов с записью экрана и античитом.", icon: Bot },
  { num: "03", title: "Ручная модерация", desc: "Проверка видео по тайм-кодам аномалий.", icon: ShieldCheck },
  { num: "04", title: "Чистый шортлист", desc: "Готовые профили с баллами и контактами.", icon: Users },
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
  { name: "Start", price: "15 000", features: ["50 тестов в месяц", "5 000 токенов для доступа к базе", "Базовый античит-контроль", "Доступ к базе верифицированных"] },
  { name: "Pro", price: "30 000", features: ["200 тестов в месяц", "20 000 токенов", "Приоритетная поддержка", "Расширенная аналитика"], featured: true },
  { name: "Enterprise", price: "80 000", features: ["Безлимитные тесты", "Безлимит токенов", "Выделенный менеджер", "SLA и кастомные интеграции"] },
];

const WHY_US = [
  { icon: Bot, title: "ИИ-судья", desc: "Оценивает архитектурное мышление и работу с кодом." },
  { icon: ShieldCheck, title: "4 уровня античита", desc: "Камера, микрофон, фокус, блокировка DevTools." },
  { icon: Database, title: "Матчинг по 7 осям", desc: "Стек, грейд, зарплата, GitHub, soft skills." },
  { icon: UserCheck, title: "Ручная модерация", desc: "Каждый профиль проверяется человеком." },
  { icon: Zap, title: "Результат за 3 дня", desc: "Вместо 2–3 недель скрининга." },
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
  { num: "02", title: "Ревью ИИ-кода", desc: "Поиск скрытого бага в коде от нейросети", time: "10 мин", icon: Search },
  { num: "03", title: "Стресс-тест", desc: "Диагностика аварии по логам и отказ от плохого совета ИИ", time: "10 мин", icon: Zap },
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
  { badge: "Способ 01", title: "Интеграция для своих кандидатов", desc: "Уже нашли человека сами (на hh.ru, по рекомендациям)? Отправьте ему ссылку на тест — он пройдёт его заново под вашу вакансию.", icon: Link2, steps: ["Создаёте вакансию в ЛК Верума", "Получаете короткую ссылку /v/abc123", "Отправляете ссылку кандидату", "Кандидат проходит тест за 45–60 минут", "Составляется топ откликов на вакансию", "Открываете контакты только прошедших"] },
  { badge: "Способ 02", title: "Найм из базы Верум", desc: "Алгоритм сам подбирает кандидатов по вашим требованиям. Вы открываете контакты только тех, кто подошёл.", icon: Users, steps: ["Заполняете профиль компании в Веруме", "В поиске указываете стек, грейд, вилку", "Алгоритм подбирает по 7 осям матчинга", "Смотрите профили: балл, видео, компетенции", "Открываете контакты за токены", "Связываетесь с кандидатом напрямую"] },
];

const TOKEN_COSTS = [
  { grade: "Junior", tokens: "100 токенов" },
  { grade: "Middle", tokens: "200 токенов" },
  { grade: "Senior", tokens: "350 токенов" },
];

// ═══════════════════════════════════════════════════════════════
// ГЛАВНЫЙ КОМПОНЕНТ
// ═══════════════════════════════════════════════════════════════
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
    <div style={{ background: C.bg, color: C.text, fontFamily: "Inter, sans-serif", minHeight: "100vh" }}>
      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* NAVIGATION — LIQUID GLASS */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <nav style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        ...glassLight,
        borderRadius: 0,
        borderBottom: "1px solid rgba(224,221,213,0.5)"
      }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px 40px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "22px", fontWeight: 500, color: C.primary, letterSpacing: "-0.01em" }}>
            Verum
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={() => setAudience("company")} style={{
              background: audience === "company" ? C.primary : "transparent",
              color: audience === "company" ? C.bg : C.text2,
              border: "none",
              borderRadius: "6px",
              padding: "8px 16px",
              fontSize: "14px",
              fontWeight: 500,
              fontFamily: "Inter, sans-serif",
              cursor: "pointer",
              transition: "all 200ms linear"
            }}>
              Компаниям
            </button>
            <button onClick={() => setAudience("developer")} style={{
              background: audience === "developer" ? C.primary : "transparent",
              color: audience === "developer" ? C.bg : C.text2,
              border: "none",
              borderRadius: "6px",
              padding: "8px 16px",
              fontSize: "14px",
              fontWeight: 500,
              fontFamily: "Inter, sans-serif",
              cursor: "pointer",
              transition: "all 200ms linear"
            }}>
              Разработчикам
            </button>
          </div>
        </div>
      </nav>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* HERO */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <section style={{ padding: "120px 40px 120px", maxWidth: "1200px", margin: "0 auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "64px", alignItems: "center" }}>
          <div>
            <Overline>{audience === "company" ? "Для компаний" : "Для разработчиков"}</Overline>
            <h1 style={{
              fontFamily: "'Playfair Display', 'Lora', Georgia, serif",
              fontWeight: 500,
              fontSize: "clamp(36px, 5vw, 56px)",
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
              color: C.text,
              margin: "0 0 24px 0"
            }}>
              Нанимайте только<br />проверенных разработчиков
            </h1>
            <p style={{
              fontSize: "17px",
              lineHeight: 1.65,
              color: C.text2,
              margin: "0 0 40px 0",
              maxWidth: "480px"
            }}>
              Скрининг через ИИ-интервью с античитом и записью видео. Отсеиваем 70% кандидатов и экономим до 1.5 млн ₽ в год.
            </p>
            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
              <Button onClick={goCompany} primary>
                {audience === "company" ? "Подключить компанию" : "Нанять"} <ArrowRight size={16} />
              </Button>
              <Button onClick={goDev} primary={false}>
                Я разработчик
              </Button>
            </div>
          </div>
          <div style={{
            position: "relative",
            borderRadius: "8px",
            overflow: "hidden"
          }}>
            {/* Декоративная подложка вместо изображения */}
            <div style={{
              background: C.bgGreen,
              borderRadius: "8px",
              padding: "48px",
              position: "relative"
            }}>
              <div style={{ position: "absolute", top: "8px", left: "8px", right: "-8px", bottom: "-8px", background: C.line, borderRadius: "8px", zIndex: -1 }} />
              <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "64px", fontWeight: 500, color: C.primary, lineHeight: 1, marginBottom: "16px" }}>
                70%
              </div>
              <div style={{ fontSize: "14px", letterSpacing: "0.08em", textTransform: "uppercase", color: C.text2, marginBottom: "32px" }}>
                Кандидатов отсеивается
              </div>
              <div style={{ height: "1px", background: C.line, margin: "24px 0" }} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
                <div>
                  <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "32px", fontWeight: 500, color: C.primary, lineHeight: 1 }}>3 дня</div>
                  <div style={{ fontSize: "12px", letterSpacing: "0.08em", textTransform: "uppercase", color: C.text3, marginTop: "8px" }}>До шортлиста</div>
                </div>
                <div>
                  <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "32px", fontWeight: 500, color: C.primary, lineHeight: 1 }}>80%</div>
                  <div style={{ fontSize: "12px", letterSpacing: "0.08em", textTransform: "uppercase", color: C.text3, marginTop: "8px" }}>Экономия времени</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SectionDivider />

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ROLE SELECTION */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <section style={{ padding: "120px 40px", maxWidth: "1200px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "48px" }}>
          <Overline>Кто вы</Overline>
          <H2>Выберите свою роль</H2>
          <p style={{ fontSize: "17px", color: C.text2, marginTop: "16px", maxWidth: "480px", margin: "16px auto 0" }}>
            Мы покажем только то, что важно именно для вас.
          </p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          {[
            { key: "company" as const, icon: Building2, title: "Ищу разработчика", desc: "Хочу быстро находить проверенных инженеров и экономить время на скрининге." },
            { key: "developer" as const, icon: User, title: "Ищу работу", desc: "Хочу попасть в базу проверенных инженеров и получать предложения напрямую." }
          ].map((role) => {
            const active = audience === role.key;
            return (
              <button
                key={role.key}
                onClick={() => setAudience(role.key)}
                style={{
                  background: C.bgAlt,
                  border: `1px solid ${active ? C.primary : C.line}`,
                  borderRadius: "10px",
                  padding: "40px 32px",
                  textAlign: "left",
                  cursor: "pointer",
                  transition: "all 200ms linear",
                  position: "relative",
                  overflow: "hidden"
                }}
              >
                <IconBadge icon={role.icon} />
                <div style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: "22px",
                  fontWeight: 500,
                  color: C.text,
                  marginBottom: "12px",
                  lineHeight: 1.3
                }}>
                  {role.title}
                </div>
                <p style={{ fontSize: "15px", color: C.text2, lineHeight: 1.6, margin: "0 0 24px 0" }}>
                  {role.desc}
                </p>
                <div style={{
                  fontSize: "14px",
                  fontWeight: 500,
                  color: active ? C.primary : C.text3,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px"
                }}>
                  {active ? "Выбрано" : "Выбрать"} <ArrowRight size={14} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <SectionDivider />

      <AnimatePresence mode="wait">
        <motion.div key={audience} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          {audience === "company" ? (
            <>
              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ВЕРУМ VS ОБЫЧНЫЙ НАЙМ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <section style={{ padding: "120px 40px", background: C.bgAlt }}>
                <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                  <div style={{ textAlign: "center", marginBottom: "48px" }}>
                    <Overline>Сравнение</Overline>
                    <H2>Верум vs Обычный найм</H2>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
                    <Card>
                      <div style={{ fontSize: "12px", letterSpacing: "0.18em", textTransform: "uppercase", color: C.text3, marginBottom: "24px" }}>Обычный найм</div>
                      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                        {COMPARISON.map((row, i) => (
                          <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: "16px", padding: "16px 0", borderBottom: i < COMPARISON.length - 1 ? `1px solid ${C.line}` : "none" }}>
                            <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: C.bgGreen, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }}>
                              <X size={12} strokeWidth={2} style={{ color: C.text3 }} />
                            </div>
                            <span style={{ fontSize: "15px", color: C.text2, lineHeight: 1.5 }}>{row[0]}</span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                    <Card glass>
                      <div style={{ fontSize: "12px", letterSpacing: "0.18em", textTransform: "uppercase", color: C.primaryHover, marginBottom: "24px" }}>С Верум</div>
                      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                        {COMPARISON.map((row, i) => (
                          <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: "16px", padding: "16px 0", borderBottom: i < COMPARISON.length - 1 ? `1px solid rgba(224,221,213,0.5)` : "none" }}>
                            <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: C.primary, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }}>
                              <Check size={12} strokeWidth={2.5} style={{ color: C.bg }} />
                            </div>
                            <span style={{ fontSize: "15px", color: C.text, lineHeight: 1.5, fontWeight: 500 }}>{row[1]}</span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </div>
                </div>
              </section>

              <SectionDivider />

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ЦИФРЫ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <section style={{ padding: "120px 40px", background: C.bgGreen }}>
                <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                  <div style={{ textAlign: "center", marginBottom: "48px" }}>
                    <Overline>Цифры</Overline>
                    <H2>Результаты в деньгах и времени</H2>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "24px" }}>
                    {METRICS.map((m, i) => (
                      <div key={i} style={{ textAlign: "center", padding: "24px" }}>
                        <div style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontSize: "clamp(40px, 5vw, 64px)",
                          fontWeight: 500,
                          color: C.primary,
                          lineHeight: 1,
                          marginBottom: "16px"
                        }}>
                          {m.value}
                        </div>
                        <div style={{
                          fontSize: "14px",
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          color: C.text2
                        }}>
                          {m.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <SectionDivider />

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ТЕХНОЛОГИЯ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <section style={{ padding: "120px 40px" }}>
                <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                  <div style={{ textAlign: "center", marginBottom: "48px" }}>
                    <Overline>Технология</Overline>
                    <H2>Заменяет 20 часов собеседований</H2>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "24px" }}>
                    {WHY_US.map((f, i) => (
                      <Card key={i}>
                        <IconBadge icon={f.icon} />
                        <div style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontSize: "22px",
                          fontWeight: 500,
                          color: C.text,
                          marginBottom: "12px",
                          lineHeight: 1.3
                        }}>
                          {f.title}
                        </div>
                        <p style={{ fontSize: "15px", color: C.text2, lineHeight: 1.6, margin: 0 }}>
                          {f.desc}
                        </p>
                      </Card>
                    ))}
                  </div>
                </div>
              </section>

              <SectionDivider />

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* 4 ШАГА */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <section style={{ padding: "120px 40px", background: C.bgAlt }}>
                <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                  <div style={{ textAlign: "center", marginBottom: "48px" }}>
                    <Overline>Процесс</Overline>
                    <H2>От вакансии до финалиста — 4 шага</H2>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "24px" }}>
                    {STEPS.map((step, i) => (
                      <div key={i} style={{ position: "relative" }}>
                        <div style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontSize: "48px",
                          fontWeight: 500,
                          color: C.sage,
                          lineHeight: 1,
                          marginBottom: "16px"
                        }}>
                          {step.num}
                        </div>
                        <IconBadge icon={step.icon} />
                        <div style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontSize: "20px",
                          fontWeight: 500,
                          color: C.text,
                          marginBottom: "8px",
                          lineHeight: 1.3
                        }}>
                          {step.title}
                        </div>
                        <p style={{ fontSize: "15px", color: C.text2, lineHeight: 1.6, margin: 0 }}>
                          {step.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <SectionDivider />

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ЦЕНЫ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <section style={{ padding: "120px 40px" }}>
                <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                  <div style={{ textAlign: "center", marginBottom: "48px" }}>
                    <Overline>Тарифы</Overline>
                    <H2>Прозрачные цены без скрытых платежей</H2>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "24px" }}>
                    {PRICING.map((plan, i) => (
                      <Card key={i} glass={plan.featured} style={{
                        position: "relative",
                        display: "flex",
                        flexDirection: "column"
                      }}>
                        {plan.featured && (
                          <div style={{
                            position: "absolute",
                            top: "-12px",
                            left: "50%",
                            transform: "translateX(-50%)",
                            background: C.primary,
                            color: C.bg,
                            fontSize: "11px",
                            fontWeight: 500,
                            letterSpacing: "0.18em",
                            textTransform: "uppercase",
                            padding: "6px 16px",
                            borderRadius: "6px"
                          }}>
                            Популярный
                          </div>
                        )}
                        <div style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontSize: "22px",
                          fontWeight: 500,
                          color: C.text,
                          marginBottom: "8px"
                        }}>
                          {plan.name}
                        </div>
                        <div style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontSize: "48px",
                          fontWeight: 500,
                          color: C.primary,
                          lineHeight: 1,
                          marginBottom: "24px"
                        }}>
                          {plan.price} <span style={{ fontSize: "16px", color: C.text3, fontFamily: "Inter, sans-serif" }}>₽/мес</span>
                        </div>
                        <div style={{ height: "1px", background: C.line, margin: "0 0 24px 0" }} />
                        <ul style={{ listStyle: "none", padding: 0, margin: "0 0 32px 0", flex: 1 }}>
                          {plan.features.map((f, j) => (
                            <li key={j} style={{ display: "flex", alignItems: "flex-start", gap: "12px", padding: "8px 0", fontSize: "15px", color: C.text2 }}>
                              <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: C.primary, flexShrink: 0, marginTop: "7px" }} />
                              {f}
                            </li>
                          ))}
                        </ul>
                        <Button onClick={goCompany} primary={plan.featured}>
                          Подключить
                        </Button>
                      </Card>
                    ))}
                  </div>
                </div>
              </section>

              <SectionDivider />

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* КАК НАНИМАТЬ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <section style={{ padding: "120px 40px", background: C.bgAlt }}>
                <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                  <div style={{ textAlign: "center", marginBottom: "48px" }}>
                    <Overline>Методы</Overline>
                    <H2>Как нанимать через Верум</H2>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", marginBottom: "48px" }}>
                    {NAV_METHODS.map((method, i) => (
                      <Card key={i}>
                        <div style={{ fontSize: "12px", letterSpacing: "0.18em", textTransform: "uppercase", color: C.primaryHover, marginBottom: "16px" }}>
                          {method.badge}
                        </div>
                        <IconBadge icon={method.icon} />
                        <div style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontSize: "22px",
                          fontWeight: 500,
                          color: C.text,
                          marginBottom: "12px",
                          lineHeight: 1.3
                        }}>
                          {method.title}
                        </div>
                        <p style={{ fontSize: "15px", color: C.text2, lineHeight: 1.6, margin: "0 0 24px 0" }}>
                          {method.desc}
                        </p>
                        <div style={{ height: "1px", background: C.line, margin: "0 0 24px 0" }} />
                        <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
                          {method.steps.map((text, j) => (
                            <li key={j} style={{ display: "flex", alignItems: "flex-start", gap: "16px", padding: "8px 0", fontSize: "15px", color: C.text2 }}>
                              <span style={{
                                fontFamily: "'Playfair Display', Georgia, serif",
                                fontSize: "14px",
                                color: C.sage,
                                fontWeight: 500,
                                flexShrink: 0,
                                minWidth: "20px"
                              }}>
                                {String(j + 1).padStart(2, "0")}
                              </span>
                              {text}
                            </li>
                          ))}
                        </ol>
                      </Card>
                    ))}
                  </div>
                  <Card>
                    <div style={{
                      fontFamily: "'Playfair Display', Georgia, serif",
                      fontSize: "22px",
                      fontWeight: 500,
                      color: C.text,
                      marginBottom: "24px"
                    }}>
                      Стоимость открытия контактов
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "24px" }}>
                      {TOKEN_COSTS.map((item, i) => (
                        <div key={i} style={{ textAlign: "center", padding: "24px", borderRight: i < 2 ? `1px solid ${C.line}` : "none" }}>
                          <div style={{ fontSize: "12px", letterSpacing: "0.18em", textTransform: "uppercase", color: C.primaryHover, marginBottom: "12px" }}>
                            {item.grade}
                          </div>
                          <div style={{
                            fontFamily: "'Playfair Display', Georgia, serif",
                            fontSize: "28px",
                            fontWeight: 500,
                            color: C.text
                          }}>
                            {item.tokens}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </section>
            </>
          ) : (
            <>
              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ЧТО ПРОИСХОДИТ ЗА 45–60 МИНУТ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <section style={{ padding: "120px 40px", background: C.bgAlt }}>
                <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                  <div style={{ textAlign: "center", marginBottom: "48px" }}>
                    <Overline>Процесс</Overline>
                    <H2>Что происходит за 45–60 минут</H2>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "24px" }}>
                    {TEST_STAGES.map((s, i) => (
                      <Card key={i}>
                        <div style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontSize: "48px",
                          fontWeight: 500,
                          color: C.sage,
                          lineHeight: 1,
                          marginBottom: "16px"
                        }}>
                          {s.num}
                        </div>
                        <IconBadge icon={s.icon} />
                        <div style={{ fontSize: "12px", letterSpacing: "0.18em", textTransform: "uppercase", color: C.primaryHover, marginBottom: "8px" }}>
                          {s.time}
                        </div>
                        <div style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontSize: "20px",
                          fontWeight: 500,
                          color: C.text,
                          marginBottom: "8px",
                          lineHeight: 1.3
                        }}>
                          {s.title}
                        </div>
                        <p style={{ fontSize: "15px", color: C.text2, lineHeight: 1.6, margin: 0 }}>
                          {s.desc}
                        </p>
                      </Card>
                    ))}
                  </div>
                </div>
              </section>

              <SectionDivider />

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ВОТ КАК ПРОХОДИТ СОБЕСЕДОВАНИЕ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <section style={{ padding: "120px 40px" }}>
                <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                  <div style={{ textAlign: "center", marginBottom: "48px" }}>
                    <Overline>Формат</Overline>
                    <H2>Вот как проходит собеседование</H2>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "64px", alignItems: "start" }}>
                    <div>
                      <p style={{ fontSize: "17px", color: C.text2, lineHeight: 1.65, margin: "0 0 32px 0" }}>
                        Вы отвечаете на вопросы ИИ-судьи. Каждое интервью записывается — видео, экран, аудио. После теста модератор проверяет запись и подтверждает результат.
                      </p>
                      <div style={{ height: "1px", background: C.line, margin: "0 0 24px 0" }} />
                      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                        {["12 вопросов по вашему стеку", "Запись экрана и камеры", "Античит: фокус, DevTools, копирование", "Ручная модерация каждого теста"].map((item, i) => (
                          <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: "16px", padding: "12px 0", fontSize: "15px", color: C.text }}>
                            <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: C.primary, flexShrink: 0, marginTop: "7px" }} />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Card>
                      <div style={{ fontSize: "12px", letterSpacing: "0.18em", textTransform: "uppercase", color: C.text3, marginBottom: "24px" }}>
                        Пример вопроса
                      </div>
                      <div style={{
                        background: C.bg,
                        border: `1px solid ${C.line}`,
                        borderRadius: "8px",
                        padding: "24px",
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: "13px",
                        color: C.text2,
                        marginBottom: "24px"
                      }}>
                        <div style={{ color: C.text3, marginBottom: "8px" }}>{"// Найдите проблему:"}</div>
                        <div><span style={{ color: C.primary }}>async def</span> get_user(user_id: int):</div>
                        <div style={{ paddingLeft: "16px" }}>query = f"SELECT * FROM users WHERE id = {'{user_id}'}"</div>
                        <div style={{ paddingLeft: "16px" }}><span style={{ color: C.primary }}>return</span> await db.execute(query)</div>
                      </div>
                      <div style={{ fontSize: "14px", color: C.text3 }}>
                        Ответ оценивает ИИ-судья по 5 компетенциям
                      </div>
                    </Card>
                  </div>
                </div>
              </section>

              <SectionDivider />

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ЧТО ВЫ ПОЛУЧАЕТЕ ПОСЛЕ ТЕСТА */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <section style={{ padding: "120px 40px", background: C.bgGreen }}>
                <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                  <div style={{ textAlign: "center", marginBottom: "48px" }}>
                    <Overline>Результат</Overline>
                    <H2>Что вы получаете после теста</H2>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "24px" }}>
                    {TEST_RESULTS.map((f, i) => (
                      <Card key={i}>
                        <IconBadge icon={f.icon} />
                        <div style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontSize: "20px",
                          fontWeight: 500,
                          color: C.text,
                          marginBottom: "8px",
                          lineHeight: 1.3
                        }}>
                          {f.title}
                        </div>
                        <p style={{ fontSize: "15px", color: C.text2, lineHeight: 1.6, margin: 0 }}>
                          {f.desc}
                        </p>
                      </Card>
                    ))}
                  </div>
                </div>
              </section>

              <SectionDivider />

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ХОТИТЕ В БАЗУ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <section style={{ padding: "120px 40px" }}>
                <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
                  <Card glass style={{ padding: "64px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "64px", alignItems: "center" }}>
                      <div>
                        <Overline>Следующий шаг</Overline>
                        <h2 style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontWeight: 500,
                          fontSize: "clamp(28px, 4vw, 40px)",
                          lineHeight: 1.2,
                          letterSpacing: "-0.01em",
                          color: C.text,
                          margin: "0 0 32px 0"
                        }}>
                          Хотите в базу проверенных инженеров?
                        </h2>
                        <Button onClick={goDev} primary>
                          Пройти тест <ArrowRight size={16} />
                        </Button>
                      </div>
                      <div>
                        <div style={{ height: "1px", background: C.line, marginBottom: "24px" }} />
                        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                          {["Бесплатное прохождение теста", "Верифицированный профиль в базе", "Прямые контакты с компаниями", "Никаких резюме и самопрезентаций", "Тест всего за 45–60 минут"].map((item, i) => (
                            <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: "16px", padding: "12px 0", fontSize: "15px", color: C.text }}>
                              <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: C.primary, flexShrink: 0, marginTop: "7px" }} />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </Card>
                </div>
              </section>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <SectionDivider />

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* FINAL CTA */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <section style={{ padding: "120px 40px", background: C.bgAlt }}>
        <div style={{ maxWidth: "800px", margin: "0 auto", textAlign: "center" }}>
          <Overline>Начните сейчас</Overline>
          <h2 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontWeight: 500,
            fontSize: "clamp(28px, 4vw, 40px)",
            lineHeight: 1.2,
            letterSpacing: "-0.01em",
            color: C.text,
            margin: "0 0 40px 0"
          }}>
            {audience === "company"
              ? "Перестаньте тратить часы на собеседования"
              : "Получите верифицированный профиль за 45 минут"}
          </h2>
          <div style={{ display: "flex", gap: "16px", justifyContent: "center", flexWrap: "wrap" }}>
            {audience === "company" ? (
              <>
                <Button onClick={goCompany} primary>
                  Подключить компанию <ArrowRight size={16} />
                </Button>
                <Button onClick={() => setAudience("developer")} primary={false}>
                  Я разработчик
                </Button>
              </>
            ) : (
              <>
                <Button onClick={goDev} primary>
                  Пройти тест <ArrowRight size={16} />
                </Button>
                <Button onClick={() => setAudience("company")} primary={false}>
                  Я компания
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* FOOTER */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <footer style={{ borderTop: `1px solid ${C.line}`, padding: "40px" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "14px", color: C.text3 }}>
          <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "18px", color: C.primary }}>
            Verum
          </div>
          <div>
            © 2026 VerumSkills. Все права защищены.
          </div>
        </div>
      </footer>
    </div>
  );
}
