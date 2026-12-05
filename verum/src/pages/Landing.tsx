import { motion, AnimatePresence } from "framer-motion";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";
import {
  ArrowRight, Building2, User, TrendingUp, Scale,
  ShieldCheck, Bot, Database, Zap, Target,
  FileText, Search, Eye, CheckCircle2,
  Clock, Gauge, Star, Layers, MessageSquare,
  GitMerge, CircleDollarSign, ExternalLink,
  Timer, ClipboardCheck, UserCheck, Link2, Users,
  Code2, ScanSearch, Siren
} from "lucide-react";

// ═══════════════════════════════════════════════════════════════
// HI-TECH ПАЛИТРА
// ═══════════════════════════════════════════════════════════════
const C = {
  bg: "#0A0A0B",
  bg2: "#141416",
  panel: "#1C1C1F",
  text: "#F5F5F5",
  text2: "#8A8A8E",
  line: "#2A2A2E",
  line2: "#4A4A50",
  accent: "#5B9BD5",
  metal: "#3A3A3E",
};

const fade = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } }
};

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.04 } }
};

const vp = { once: true, margin: "0px 0px -80px 0px" };

// ═══════════════════════════════════════════════════════════════
// КОМПОНЕНТЫ
// ═══════════════════════════════════════════════════════════════
function Eyebrow({ index, label }: { index: string; label: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: C.text2, textTransform: "uppercase" }}>{index}</span>
      <div style={{ width: "40px", height: "1px", background: C.line2 }} />
      <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: C.text2, textTransform: "uppercase" }}>{label}</span>
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return (
    <h2 style={{
      fontFamily: "Inter, sans-serif",
      fontWeight: 500,
      fontSize: "clamp(32px, 4vw, 56px)",
      lineHeight: 1.1,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      color: C.text,
      margin: 0
    }}>{children}</h2>
  );
}

function SectionDivider({ index }: { index: string }) {
  return (
    <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div style={{ flex: 1, height: "1px", background: C.line }} />
        <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: C.text2, textTransform: "uppercase" }}>{index}</span>
        <div style={{ flex: 1, height: "1px", background: C.line }} />
      </div>
    </div>
  );
}

function TechCard({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: C.bg2,
      border: `1px solid ${C.line}`,
      padding: "32px",
      transition: "border-color 0.2s ease-out",
      ...style
    }}
    onMouseEnter={(e) => (e.currentTarget.style.borderColor = C.line2)}
    onMouseLeave={(e) => (e.currentTarget.style.borderColor = C.line)}
    >
      {children}
    </div>
  );
}

function Button({ children, onClick, primary }: { children: ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{
        height: "48px",
        padding: "0 32px",
        background: primary ? C.text : "transparent",
        color: primary ? C.bg : C.text,
        border: `1px solid ${primary ? C.text : C.line2}`,
        fontFamily: "Inter, sans-serif",
        fontSize: "13px",
        fontWeight: 500,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        cursor: "pointer",
        transition: "all 0.15s ease-out",
        display: "inline-flex",
        alignItems: "center",
        gap: "8px"
      }}
      onMouseEnter={(e) => {
        if (!primary) {
          e.currentTarget.style.background = C.text;
          e.currentTarget.style.color = C.bg;
        } else {
          e.currentTarget.style.background = "#E0E0E0";
        }
      }}
      onMouseLeave={(e) => {
        if (!primary) {
          e.currentTarget.style.background = "transparent";
          e.currentTarget.style.color = C.text;
        } else {
          e.currentTarget.style.background = C.text;
        }
      }}
    >
      {children}
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════
// ДАННЫЕ
// ═══════════════════════════════════════════════════════════════
const METRICS = [
  { value: "70%", label: "Кандидатов отсеивается" },
  { value: "3 ДНЯ", label: "До шортлиста" },
  { value: "80%", label: "Экономии времени" },
  { value: "1.5M ₽", label: "Экономия в год" },
];

const STEPS = [
  { num: "01", title: "Вакансия", desc: "Стек, грейд, вилка. Ссылка." },
  { num: "02", title: "ИИ-тест", desc: "12 вопросов, запись, античит." },
  { num: "03", title: "Модерация", desc: "Проверка видео по тайм-кодам." },
  { num: "04", title: "Шортлист", desc: "Профили с баллами и контактами." },
];

const COMPETENCIES = [
  { icon: Bot, title: "PROMPTING", desc: "Управление ИИ-генерацией" },
  { icon: Layers, title: "ARCHITECTURE", desc: "Паттерны и trade-offs" },
  { icon: Code2, title: "CODE REVIEW", desc: "Аудит AI-кода" },
  { icon: Target, title: "ADAPTABILITY", desc: "Работа под давлением" },
  { icon: MessageSquare, title: "SOFT SKILLS", desc: "Ясность изложения" },
];

const MATCHING = [
  { icon: Layers, title: "СТЕК" },
  { icon: Target, title: "ГРЕЙД" },
  { icon: Code2, title: "ЯЗЫКИ" },
  { icon: CircleDollarSign, title: "ЗАРПЛАТА" },
  { icon: GitMerge, title: "GITHUB" },
  { icon: Gauge, title: "БАЛЛ" },
  { icon: Users, title: "SOFT" },
];

const PRICING = [
  { name: "START", price: "15 000", features: ["50 тестов/мес", "5 000 токенов", "Базовый античит", "Доступ к базе"] },
  { name: "PRO", price: "30 000", features: ["200 тестов/мес", "20 000 токенов", "Приоритетная поддержка", "Расширенная аналитика"], featured: true },
  { name: "ENTERPRISE", price: "80 000", features: ["Безлимит тестов", "Безлимит токенов", "Выделенный менеджер", "SLA и интеграции"] },
];

const WHY_US = [
  { icon: Bot, title: "ИИ-СУДЬЯ", desc: "Оценка архитектурного мышления" },
  { icon: ShieldCheck, title: "4 УРОВНЯ АНТИЧИТА", desc: "Камера, микрофон, фокус, DevTools" },
  { icon: Database, title: "МАТЧИНГ ×7", desc: "Стек, грейд, зарплата, GitHub, soft" },
  { icon: UserCheck, title: "РУЧНАЯ МОДЕРАЦИЯ", desc: "Каждый профиль проверен человеком" },
  { icon: Zap, title: "3 ДНЯ", desc: "Вместо 2–3 недель скрининга" },
  { icon: Target, title: "РЕАЛЬНЫЕ ИНЖЕНЕРЫ", desc: "Вайбкодеры отсеиваются" },
];

const COMPARISON = [
  ["Резюме накручиваются", "Метрики + запись теста"],
  ["2–3 недели скрининг", "3 дня до финалиста"],
  ["20 собеседований", "Только финальные встречи"],
  ["Вайбкодеры проходят", "Античит + модерация"],
  ["Субъективное мнение", "100-балльная шкала"],
];

const TEST_STAGES = [
  { num: "01", title: "AI PROMPTING", desc: "ТЗ для ИИ-копилота", time: "15 MIN" },
  { num: "02", title: "CODE REVIEW", desc: "Поиск бага в AI-коде", time: "10 MIN" },
  { num: "03", title: "STRESS TEST", desc: "Диагностика по логам", time: "10 MIN" },
  { num: "04", title: "REVERSE ENG", desc: "Рефакторинг легаси", time: "10 MIN" },
];

const TEST_RESULTS = [
  { icon: Gauge, title: "БАЛЛ 0–100", desc: "Сводная оценка" },
  { icon: Star, title: "ГРЕЙД", desc: "Junior / Middle / Senior" },
  { icon: Layers, title: "КОМПЕТЕНЦИИ", desc: "5 осей оценки" },
  { icon: MessageSquare, title: "РЕЗЮМЕ", desc: "Сильные стороны, пробелы" },
  { icon: Eye, title: "ВИДЕО", desc: "Запись экрана и камеры" },
  { icon: Clock, title: "ТАЙМ-КОДЫ", desc: "Подозрительные секунды" },
];

const NAV_METHODS = [
  { badge: "METHOD_01", title: "ИНТЕГРАЦИЯ", desc: "Отправьте ссылку кандидату", steps: ["Вакансия в ЛК", "Ссылка /v/abc123", "Кандидат проходит тест", "Топ откликов", "Контакты прошедших"] },
  { badge: "METHOD_02", title: "БАЗА ВЕРУМ", desc: "Алгоритм подбирает сам", steps: ["Профиль компании", "Стек, грейд, вилка", "Матчинг ×7", "Профили с баллами", "Контакты за токены"] },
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
    else toast("Нужен аккаунт компании");
  };

  const goDev = () => {
    if (!user) navigate("/register?role=developer");
    else if (user.role === "developer") navigate("/dashboard");
    else toast("Нужен аккаунт разработчика");
  };

  return (
    <div style={{ background: C.bg, color: C.text, fontFamily: "Inter, sans-serif", minHeight: "100vh", overflow: "hidden" }}>
      {/* Сетка-чертёж на фоне */}
      <div style={{
        position: "fixed",
        inset: 0,
        backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
        backgroundSize: "80px 80px",
        opacity: 0.04,
        pointerEvents: "none",
        zIndex: 0
      }} />

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* HERO */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <section style={{ position: "relative", zIndex: 1, minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 48px", maxWidth: "1400px", margin: "0 auto" }}>
        <Eyebrow index="01" label="SYSTEM / RECRUITMENT" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "48px", alignItems: "center" }}>
          <div>
            <h1 style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 500,
              fontSize: "clamp(48px, 7vw, 96px)",
              lineHeight: 1.05,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: C.text,
              margin: "0 0 32px 0"
            }}>
              НАНИМАЙТЕ<br />
              <span style={{ color: C.accent }}>ПРОВЕРЕННЫХ</span><br />
              РАЗРАБОТЧИКОВ
            </h1>
            <p style={{ fontSize: "16px", lineHeight: 1.6, color: C.text2, maxWidth: "480px", margin: "0 0 40px 0" }}>
              ИИ-интервью с античитом и записью видео. Отсеиваем 70% кандидатов. Экономим до 1.5 млн ₽ в год.
            </p>
            <div style={{ display: "flex", gap: "16px" }}>
              <Button onClick={goCompany} primary>НАНЯТЬ <ArrowRight size={14} /></Button>
              <Button onClick={goDev}>Я РАЗРАБОТЧИК</Button>
            </div>
          </div>
          <div style={{ border: `1px solid ${C.line}`, padding: "32px", background: C.bg2 }}>
            <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: C.text2, textTransform: "uppercase", marginBottom: "24px" }}>SYS.METRICS</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
              <div>
                <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "48px", fontWeight: 300, color: C.accent, lineHeight: 1 }}>70%</div>
                <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", color: C.text2, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: "8px" }}>Отсев</div>
              </div>
              <div>
                <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "48px", fontWeight: 300, color: C.text, lineHeight: 1 }}>3Д</div>
                <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", color: C.text2, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: "8px" }}>До шортлиста</div>
              </div>
              <div>
                <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "48px", fontWeight: 300, color: C.text, lineHeight: 1 }}>80%</div>
                <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", color: C.text2, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: "8px" }}>Экономия времени</div>
              </div>
              <div>
                <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "48px", fontWeight: 300, color: C.text, lineHeight: 1 }}>1.5M</div>
                <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", color: C.text2, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: "8px" }}>₽ / год</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SectionDivider index="02 / ROLE_SELECTION" />

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ROLE SELECTION */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <section style={{ position: "relative", zIndex: 1, padding: "80px 48px", maxWidth: "1400px", margin: "0 auto" }}>
        <Eyebrow index="02" label="ROLE / SELECTION" />
        <Heading>ВЫБЕРИТЕ РОЛЬ</Heading>
        <p style={{ fontSize: "15px", color: C.text2, maxWidth: "480px", margin: "16px 0 48px 0", lineHeight: 1.6 }}>Покажем только то, что важно для вас.</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          {[
            { key: "company" as const, icon: Building2, title: "ИЩУ РАЗРАБОТЧИКА", desc: "Быстро находить проверенных инженеров" },
            { key: "developer" as const, icon: User, title: "ИЩУ РАБОТУ", desc: "Попасть в базу проверенных инженеров" }
          ].map((role) => {
            const active = audience === role.key;
            return (
              <button
                key={role.key}
                onClick={() => setAudience(role.key)}
                style={{
                  background: active ? C.bg2 : "transparent",
                  border: `1px solid ${active ? C.accent : C.line}`,
                  padding: "40px",
                  textAlign: "left",
                  cursor: "pointer",
                  transition: "all 0.15s ease-out"
                }}
              >
                <role.icon size={32} strokeWidth={1.5} style={{ color: active ? C.accent : C.text2, marginBottom: "24px" }} />
                <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 500, fontSize: "20px", letterSpacing: "0.08em", textTransform: "uppercase", color: C.text, marginBottom: "12px" }}>{role.title}</div>
                <div style={{ fontSize: "14px", color: C.text2, lineHeight: 1.6, marginBottom: "24px" }}>{role.desc}</div>
                <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: active ? C.accent : C.text2, textTransform: "uppercase" }}>
                  {active ? "ВЫБРАНО →" : "ВЫБРАТЬ →"}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <AnimatePresence mode="wait">
        <motion.div key={audience} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {audience === "company" ? (
            <>
              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ВЕРУМ VS ОБЫЧНЫЙ НАЙМ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <SectionDivider index="03 / COMPARISON" />
              <section style={{ position: "relative", zIndex: 1, padding: "80px 48px", maxWidth: "1400px", margin: "0 auto" }}>
                <Eyebrow index="03" label="COMPARISON / TABLE" />
                <Heading>ВЕРУМ VS ОБЫЧНЫЙ НАЙМ</Heading>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0", marginTop: "48px", border: `1px solid ${C.line}` }}>
                  <div style={{ padding: "40px", borderRight: `1px solid ${C.line}` }}>
                    <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: C.text2, textTransform: "uppercase", marginBottom: "32px" }}>LEGACY_METHOD</div>
                    {COMPARISON.map((row, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "16px", marginBottom: "24px" }}>
                        <div style={{ width: "20px", height: "20px", border: `1px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }}>
                          <div style={{ width: "8px", height: "1px", background: C.text2 }} />
                        </div>
                        <span style={{ fontSize: "15px", color: C.text2, lineHeight: 1.5 }}>{row[0]}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ padding: "40px", background: C.bg2 }}>
                    <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: C.accent, textTransform: "uppercase", marginBottom: "32px" }}>VERUM_METHOD</div>
                    {COMPARISON.map((row, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "16px", marginBottom: "24px" }}>
                        <div style={{ width: "20px", height: "20px", border: `1px solid ${C.accent}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }}>
                          <div style={{ width: "8px", height: "8px", background: C.accent }} />
                        </div>
                        <span style={{ fontSize: "15px", color: C.text, lineHeight: 1.5, fontWeight: 500 }}>{row[1]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ТЕХНОЛОГИЯ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <SectionDivider index="04 / TECHNOLOGY" />
              <section style={{ position: "relative", zIndex: 1, padding: "80px 48px", maxWidth: "1400px", margin: "0 auto" }}>
                <Eyebrow index="04" label="TECHNOLOGY / SPECS" />
                <Heading>ЗАМЕНЯЕТ 20 ЧАСОВ СОБЕСЕДОВАНИЙ</Heading>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0", marginTop: "48px", border: `1px solid ${C.line}` }}>
                  {WHY_US.map((f, i) => (
                    <div key={i} style={{
                      padding: "40px",
                      borderRight: i % 3 !== 2 ? `1px solid ${C.line}` : "none",
                      borderBottom: i < 3 ? `1px solid ${C.line}` : "none"
                    }}>
                      <f.icon size={24} strokeWidth={1.5} style={{ color: C.accent, marginBottom: "24px" }} />
                      <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 500, fontSize: "14px", letterSpacing: "0.1em", textTransform: "uppercase", color: C.text, marginBottom: "12px" }}>{f.title}</div>
                      <div style={{ fontSize: "14px", color: C.text2, lineHeight: 1.6 }}>{f.desc}</div>
                    </div>
                  ))}
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ЦЕНЫ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <SectionDivider index="05 / PRICING" />
              <section style={{ position: "relative", zIndex: 1, padding: "80px 48px", maxWidth: "1400px", margin: "0 auto" }}>
                <Eyebrow index="05" label="PRICING / PLANS" />
                <Heading>ПРОЗРАЧНЫЕ ЦЕНЫ</Heading>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0", marginTop: "48px", border: `1px solid ${C.line}` }}>
                  {PRICING.map((plan, i) => (
                    <div key={i} style={{
                      padding: "40px",
                      borderRight: i < 2 ? `1px solid ${C.line}` : "none",
                      background: plan.featured ? C.bg2 : "transparent"
                    }}>
                      {plan.featured && <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: C.accent, textTransform: "uppercase", marginBottom: "16px" }}>RECOMMENDED</div>}
                      <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 500, fontSize: "18px", letterSpacing: "0.1em", textTransform: "uppercase", color: C.text, marginBottom: "24px" }}>{plan.name}</div>
                      <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "40px", fontWeight: 300, color: C.text, marginBottom: "32px" }}>{plan.price}<span style={{ fontSize: "14px", color: C.text2 }}> ₽/мес</span></div>
                      <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: "24px" }}>
                        {plan.features.map((f, j) => (
                          <div key={j} style={{ display: "flex", alignItems: "flex-start", gap: "12px", marginBottom: "16px" }}>
                            <div style={{ width: "6px", height: "6px", background: C.accent, flexShrink: 0, marginTop: "6px" }} />
                            <span style={{ fontSize: "14px", color: C.text2 }}>{f}</span>
                          </div>
                        ))}
                      </div>
                      <div style={{ marginTop: "32px" }}>
                        <Button onClick={goCompany} primary={plan.featured}>ПОДКЛЮЧИТЬ</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* КАК НАНИМАТЬ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <SectionDivider index="06 / METHODS" />
              <section style={{ position: "relative", zIndex: 1, padding: "80px 48px", maxWidth: "1400px", margin: "0 auto" }}>
                <Eyebrow index="06" label="METHODS / PROCESS" />
                <Heading>КАК НАНИМАТЬ ЧЕРЕЗ ВЕРУМ</Heading>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", marginTop: "48px" }}>
                  {NAV_METHODS.map((method, i) => (
                    <TechCard key={i}>
                      <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: C.accent, textTransform: "uppercase", marginBottom: "24px" }}>{method.badge}</div>
                      <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 500, fontSize: "18px", letterSpacing: "0.08em", textTransform: "uppercase", color: C.text, marginBottom: "16px" }}>{method.title}</div>
                      <div style={{ fontSize: "14px", color: C.text2, lineHeight: 1.6, marginBottom: "32px" }}>{method.desc}</div>
                      <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: "24px" }}>
                        {method.steps.map((text, j) => (
                          <div key={j} style={{ display: "flex", alignItems: "flex-start", gap: "16px", marginBottom: "16px" }}>
                            <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", color: C.text2, flexShrink: 0 }}>{String(j + 1).padStart(2, "0")}</span>
                            <span style={{ fontSize: "14px", color: C.text2 }}>{text}</span>
                          </div>
                        ))}
                      </div>
                    </TechCard>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <>
              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ЧТО ПРОИСХОДИТ ЗА 45–60 МИНУТ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <SectionDivider index="03 / PROCESS" />
              <section style={{ position: "relative", zIndex: 1, padding: "80px 48px", maxWidth: "1400px", margin: "0 auto" }}>
                <Eyebrow index="03" label="PROCESS / TIMELINE" />
                <Heading>ЧТО ПРОИСХОДИТ ЗА 45–60 МИНУТ</Heading>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0", marginTop: "48px", border: `1px solid ${C.line}` }}>
                  {TEST_STAGES.map((s, i) => (
                    <div key={i} style={{
                      padding: "40px",
                      borderRight: i < 3 ? `1px solid ${C.line}` : "none"
                    }}>
                      <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "32px", fontWeight: 300, color: C.accent, marginBottom: "24px" }}>{s.num}</div>
                      <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.15em", color: C.text2, textTransform: "uppercase", marginBottom: "16px" }}>{s.time}</div>
                      <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 500, fontSize: "14px", letterSpacing: "0.08em", textTransform: "uppercase", color: C.text, marginBottom: "12px" }}>{s.title}</div>
                      <div style={{ fontSize: "13px", color: C.text2, lineHeight: 1.6 }}>{s.desc}</div>
                    </div>
                  ))}
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ВОТ КАК ПРОХОДИТ СОБЕСЕДОВАНИЕ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <SectionDivider index="04 / FORMAT" />
              <section style={{ position: "relative", zIndex: 1, padding: "80px 48px", maxWidth: "1400px", margin: "0 auto" }}>
                <Eyebrow index="04" label="FORMAT / SPEC" />
                <Heading>ВОТ КАК ПРОХОДИТ СОБЕСЕДОВАНИЕ</Heading>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "48px", marginTop: "48px", alignItems: "start" }}>
                  <div>
                    <p style={{ fontSize: "16px", color: C.text2, lineHeight: 1.7, marginBottom: "32px" }}>
                      Вы отвечаете на вопросы ИИ-судьи. Каждое интервью записывается — видео, экран, аудио. После теста модератор проверяет запись и подтверждает результат.
                    </p>
                    <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: "24px" }}>
                      {["12 вопросов по стеку", "Запись экрана и камеры", "Античит: фокус, DevTools", "Ручная модерация"].map((item, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "16px", marginBottom: "16px" }}>
                          <div style={{ width: "6px", height: "6px", background: C.accent, flexShrink: 0, marginTop: "7px" }} />
                          <span style={{ fontSize: "15px", color: C.text }}>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <TechCard>
                    <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: C.text2, textTransform: "uppercase", marginBottom: "24px" }}>SAMPLE_QUESTION</div>
                    <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "13px", color: C.text2, background: C.bg, padding: "20px", marginBottom: "24px", border: `1px solid ${C.line}` }}>
                      <div style={{ color: C.text2, marginBottom: "8px" }}>// Найдите проблему:</div>
                      <div><span style={{ color: C.accent }}>async def</span> get_user(user_id: int):</div>
                      <div style={{ paddingLeft: "16px" }}>query = f"SELECT * FROM users WHERE id = {'{user_id}'}"</div>
                      <div style={{ paddingLeft: "16px" }}><span style={{ color: C.accent }}>return</span> await db.execute(query)</div>
                    </div>
                    <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "12px", color: C.text2 }}>Ответ оценивает ИИ-судья по 5 компетенциям</div>
                  </TechCard>
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ЧТО ВЫ ПОЛУЧАЕТЕ ПОСЛЕ ТЕСТА */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <SectionDivider index="05 / RESULTS" />
              <section style={{ position: "relative", zIndex: 1, padding: "80px 48px", maxWidth: "1400px", margin: "0 auto" }}>
                <Eyebrow index="05" label="RESULTS / OUTPUT" />
                <Heading>ЧТО ВЫ ПОЛУЧАЕТЕ ПОСЛЕ ТЕСТА</Heading>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0", marginTop: "48px", border: `1px solid ${C.line}` }}>
                  {TEST_RESULTS.map((f, i) => (
                    <div key={i} style={{
                      padding: "40px",
                      borderRight: i % 3 !== 2 ? `1px solid ${C.line}` : "none",
                      borderBottom: i < 3 ? `1px solid ${C.line}` : "none"
                    }}>
                      <f.icon size={24} strokeWidth={1.5} style={{ color: C.accent, marginBottom: "24px" }} />
                      <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 500, fontSize: "14px", letterSpacing: "0.1em", textTransform: "uppercase", color: C.text, marginBottom: "12px" }}>{f.title}</div>
                      <div style={{ fontSize: "14px", color: C.text2, lineHeight: 1.6 }}>{f.desc}</div>
                    </div>
                  ))}
                </div>
              </section>

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* ХОТИТЕ В БАЗУ */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              <SectionDivider index="06 / CTA" />
              <section style={{ position: "relative", zIndex: 1, padding: "80px 48px", maxWidth: "1400px", margin: "0 auto" }}>
                <div style={{ border: `1px solid ${C.accent}`, padding: "64px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "48px", alignItems: "center" }}>
                  <div>
                    <Eyebrow index="NEXT" label="ACTION" />
                    <h2 style={{ fontFamily: "Inter, sans-serif", fontWeight: 500, fontSize: "clamp(32px, 4vw, 48px)", lineHeight: 1.1, letterSpacing: "0.06em", textTransform: "uppercase", color: C.text, margin: "0 0 32px 0" }}>
                      ХОТИТЕ В БАЗУ<br />ПРОВЕРЕННЫХ<br />ИНЖЕНЕРОВ?
                    </h2>
                    <Button onClick={goDev} primary>ПРОЙТИ ТЕСТ <ArrowRight size={14} /></Button>
                  </div>
                  <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: "32px" }}>
                    {["Бесплатное прохождение", "Верифицированный профиль", "Прямые контакты с компаниями", "Без резюме и самопрезентаций", "Тест за 45–60 минут"].map((item, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "16px", marginBottom: "16px" }}>
                        <div style={{ width: "6px", height: "6px", background: C.accent, flexShrink: 0, marginTop: "7px" }} />
                        <span style={{ fontSize: "15px", color: C.text }}>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* FINAL CTA */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <SectionDivider index="07 / FINAL" />
      <section style={{ position: "relative", zIndex: 1, padding: "80px 48px", maxWidth: "900px", margin: "0 auto", textAlign: "center" }}>
        <Eyebrow index="07" label="FINAL / ACTION" />
        <h2 style={{ fontFamily: "Inter, sans-serif", fontWeight: 500, fontSize: "clamp(32px, 5vw, 56px)", lineHeight: 1.1, letterSpacing: "0.06em", textTransform: "uppercase", color: C.text, margin: "0 0 40px 0" }}>
          {audience === "company" ? "ПЕРЕСТАНЬТЕ ТРАТИТЬ ЧАСЫ НА СОБЕСЕДОВАНИЯ" : "ПОЛУЧИТЕ ВЕРИФИЦИРОВАННЫЙ ПРОФИЛЬ ЗА 45 МИНУТ"}
        </h2>
        <div style={{ display: "flex", gap: "16px", justifyContent: "center" }}>
          {audience === "company" ? (
            <>
              <Button onClick={goCompany} primary>ПОДКЛЮЧИТЬ КОМПАНИЮ <ArrowRight size={14} /></Button>
              <Button onClick={() => setAudience("developer")}>Я РАЗРАБОТЧИК</Button>
            </>
          ) : (
            <>
              <Button onClick={goDev} primary>ПРОЙТИ ТЕСТ <ArrowRight size={14} /></Button>
              <Button onClick={() => setAudience("company")}>Я КОМПАНИЯ</Button>
            </>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <div style={{ borderTop: `1px solid ${C.line}`, padding: "32px 48px", maxWidth: "1400px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: C.text2, textTransform: "uppercase" }}>VERUM © 2026</div>
        <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "11px", letterSpacing: "0.2em", color: C.text2, textTransform: "uppercase" }}>SYS.VERSION 2.0.1</div>
      </div>
    </div>
  );
}
