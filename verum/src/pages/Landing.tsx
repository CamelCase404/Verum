import {
    motion,
    AnimatePresence,
    useInView,
    useScroll,
    useSpring,
    useTransform,
    useMotionValue,
    useReducedMotion,
} from "framer-motion";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";
import {
    ArrowRight,
    ChevronRight,
    Plus,
    Minus,
    Check,
    Building2,
    User,
    Brain,
    Layers,
    Code,
    Target,
    MessageSquare,
    Gauge,
    Star,
    Clock,
    ShieldCheck,
    Database,
    Lock,
    Zap,
    Users,
    Banknote,
    Bot,
    Flame,
    Code2,
    FileText,
    Search,
    Eye,
    CheckCircle2,
    MousePointerClick,
    TrendingUp,
    Wallet,
} from "lucide-react";

// ── Общие константы анимаций ──────────────────────────────────────────────

const EASE = [0.16, 0.84, 0.44, 1] as const;
const viewportConfig = {
    once: true,
    amount: 0.15,
    margin: "0px 0px -60px 0px",
};
const riseV = {
    hidden: { opacity: 0, y: 26 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};
const staggerV = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const PRELOAD_IMGS = [
    "/3dModels/ladingPeople.png",
    "/3dModels/createVacancy.png",
    "/3dModels/AItest.png",
    "/3dModels/Moderation.png",
    "/3dModels/clearShortList.png",
    "/3dModels/ai_logo.png",
    "/3dModels/frontend.png",
    "/3dModels/steamLaptop.png",
    "/3dModels/economist.png",
    "/3dModels/laptop_dev.png",
    "/3dModels/Integration.png",
    "/3dModels/bdVacancy.png",
    "/3dModels/handShakes.png",
];
if (typeof window !== "undefined") {
    PRELOAD_IMGS.forEach((src) => {
        const im = new Image();
        im.decoding = "async";
        im.src = src;
    });
}

// ── Контент: метрики ──────────────────────────────────────────────────────

const METRICS = [
    {
        key: "filter",
        target: 70,
        decimals: 0,
        suffix: "%",
        label: "Кандидатов отсеивается",
        why: "Из 100 откликов до финала доходят около 30. ИИ-тест отсеивает тех, кто не может объяснить собственный код: 10 вопросов под стек вакансии, запись видео и античит. Модератор пересматривает только помеченные тайм-коды аномалий.",
    },
    {
        key: "days",
        target: 3,
        decimals: 0,
        suffix: " дня",
        label: "До шортлиста",
        why: "Вакансия создаётся за две минуты, кандидат проходит тест за 45–60 минут, ручная модерация занимает до суток. Шортлист с баллами и контактами готов на третий день — вместо двух-трёх недель переписки и скрининга.",
    },
    {
        key: "time",
        target: 80,
        decimals: 0,
        suffix: "%",
        label: "Экономии времени",
        why: "Тимлид тратит примерно 20 часов на первичные собеседования. Верум заменяет их готовым отчётом: балл 0–100, грейд, разбивка по пяти компетенциям и видео собеседования. Команде остаются только финальные встречи.",
    },
    {
        key: "money",
        target: 1.5,
        decimals: 1,
        suffix: " млн ₽",
        label: "Экономия в год",
        why: "Часы тимлида по ставке senior-инженера плюс простой незакрытой вакансии. При найме шести инженеров в год отказ от первичных собеседований и ускорение закрытия дают около 1.5 млн ₽ экономии.",
    },
];

// ── Контент: 4 шага найма ─────────────────────────────────────────────────

const STEPS = [
    {
        num: "01",
        title: "Создайте вакансию",
        desc: "Укажите стек, грейд и вилку — заполнение за 2 минуты.",
        img: "/3dModels/createVacancy.png",
        icon: FileText,
        details: [
            "Короткая ссылка /v/abc123 для рассылки",
            "Вакансия сразу видна в базе кандидатов",
            "Матчинг по семи осям из коробки",
        ],
    },
    {
        num: "02",
        title: "ИИ-тест кандидата",
        desc: "10 вопросов под ваш стек и грейд с видео и античитом.",
        img: "/3dModels/AItest.png",
        icon: Search,
        details: [
            "3 этапа: промпты, ревью кода, стресс-тест",
            "Запись камеры и микрофона всей сессии",
            "Античит: фокус вкладки, DevTools, копирование",
        ],
    },
    {
        num: "03",
        title: "Ручная модерация",
        desc: "Человек проверяет видео по тайм-кодам аномалий.",
        img: "/3dModels/Moderation.png",
        icon: Eye,
        details: [
            "Модератор смотрит только подозрительные секунды",
            "Тайм-коды аномалий подсвечены автоматически",
            "Решение по профилю — в течение суток",
        ],
    },
    {
        num: "04",
        title: "Чистый шортлист",
        desc: "Готовые профили с баллами и контактами.",
        img: "/3dModels/clearShortList.png",
        icon: CheckCircle2,
        details: [
            "Балл 0–100 и грейд по каждому кандидату",
            "Топ откликов на вакансию собирается сам",
            "Контакты открываются за токены",
        ],
    },
];

// ── Контент: 5 компетенций ────────────────────────────────────────────────

const COMPETENCIES = [
    {
        icon: Brain,
        title: "Работа с ИИ",
        short: "Prompting",
        desc: "Умение формулировать промпты, задавать контекст и управлять ИИ-генерацией так, чтобы результат можно было принять.",
        checks: [
            "Явные ограничения и критерии приёмки",
            "Контекст стека, нагрузки и гарантий доставки",
            "Итерации: что правишь после первого ответа модели",
        ],
    },
    {
        icon: Layers,
        title: "Архитектура",
        short: "System design",
        desc: "Проектирование систем, выбор паттернов и честное обоснование trade-offs вместо перечисления модных технологий.",
        checks: [
            "Обоснование выбора под конкретную боль",
            "Явные trade-offs и границы согласованности",
            "План миграции без простоя",
        ],
    },
    {
        icon: Code,
        title: "Понимание кода",
        short: "Code audit",
        desc: "Аудит AI-кода: поиск галлюцинаций, гонок и скрытых дефектов, которые спокойно проходят линтер и тесты.",
        checks: [
            "Находит race condition, а не только стиль",
            "Описывает сценарий воспроизведения",
            "Предлагает корректный фикс, а не косметическую правку",
        ],
    },
    {
        icon: Target,
        title: "Adaptability",
        short: "Incident",
        desc: "Скорость реакции на инциденты и работа под давлением без слепого следования вредным советам ИИ.",
        checks: [
            "Сначала стабилизация, потом поиск причины",
            "Аргументированный отказ от вредного совета ИИ",
            "Гипотезы проверяются метриками, а не интуицией",
        ],
    },
    {
        icon: MessageSquare,
        title: "Soft skills",
        short: "Communication",
        desc: "Ясность изложения и умение объяснять сложное простыми словами — на языке выгод и рисков собеседника.",
        checks: [
            "Язык выгод и рисков вместо технических деталей",
            "Даёт альтернативу и собственную рекомендацию",
            "Укладывается в отведённое время",
        ],
    },
];

// ── Контент: тарифы ───────────────────────────────────────────────────────

const PRICING = [
    {
        name: "Start",
        price: "15 000 ₽",
        desc: "Для небольших команд и стартапов.",
        features: [
            "50 тестов в месяц",
            "5 000 токенов для доступа к базе",
            "Базовый античит-контроль",
            "Доступ к базе верифицированных",
        ],
        featured: false,
    },
    {
        name: "Pro",
        price: "30 000 ₽",
        desc: "Для растущих компаний с активным наймом.",
        features: [
            "200 тестов в месяц",
            "20 000 токенов",
            "Приоритетная поддержка",
            "Расширенная аналитика",
        ],
        featured: true,
    },
    {
        name: "Enterprise",
        price: "80 000 ₽",
        desc: "Для крупных компаний с большим потоком.",
        features: [
            "Безлимитные тесты",
            "Безлимит токенов",
            "Выделенный менеджер",
            "SLA и кастомные интеграции",
        ],
        featured: false,
    },
];

// ── Контент: способы найма ────────────────────────────────────────────────

const METHODS = [
    {
        badge: "Способ 1",
        title: "Интеграция для своих кандидатов",
        desc: "Уже нашли человека сами — отправьте ему ссылку на тест: он пройдёт его заново под вашу вакансию. Без резюме, созвонов и лишних кругов.",
        img: "/3dModels/Integration.png",
    },
    {
        badge: "Способ 2",
        title: "Найм из базы Верум",
        desc: "Алгоритм подбирает инженеров по семи осям матчинга, вы открываете контакты только тех, кто подошёл.",
        img: "/3dModels/bdVacancy.png",
    },
];

const MATCHING_AXES = [
    {
        title: "Стек",
        desc: "Совпадение или пересечение по ключевым технологиям",
    },
    { title: "Грейд", desc: "Точное попадание или разница в одну ступень" },
    { title: "Языки", desc: "Пересечение языков кандидата и требований" },
    { title: "Зарплата", desc: "Ожидания кандидата вписываются в вилку" },
    { title: "GitHub", desc: "Активность, звёзды репозиториев, реальный код" },
    {
        title: "Балл теста",
        desc: "Итоговый балл 0–100 по результатам ИИ-интервью",
    },
    {
        title: "Soft skills",
        desc: "Коммуникабельность и умение работать в команде",
    },
];

// ── Контент: почему Верум ─────────────────────────────────────────────────

const WHY_US = [
    {
        icon: Brain,
        title: "ИИ-судья",
        desc: "Оценивает архитектурное мышление и работу с кодом.",
        details: [
            "Оценивает ход мыслей, а не совпадение с эталонным ответом",
            "Фиксирует уточняющие вопросы и итерации работы с моделью",
        ],
    },
    {
        icon: ShieldCheck,
        title: "4 уровня античита",
        desc: "Камера, микрофон, фокус, блокировка DevTools.",
        details: [
            "Камера и микрофон пишутся всю сессию",
            "DevTools, копирование и переключение вкладок блокируются",
        ],
    },
    {
        icon: Database,
        title: "Матчинг по 7 осям",
        desc: "Стек, грейд, зарплата, GitHub, soft skills.",
        details: [
            "Стек, грейд, языки, вилка, GitHub, балл и soft skills",
            "Компания видит только подходящих кандидатов",
        ],
    },
    {
        icon: Lock,
        title: "Ручная модерация",
        desc: "Каждый профиль проверяется человеком.",
        details: [
            "Человек пересматривает только помеченные тайм-коды",
            "Решение по профилю — до 24 часов",
        ],
    },
    {
        icon: Zap,
        title: "Результат за 3 дня",
        desc: "Вместо 2–3 недель скрининга.",
        details: [
            "Тест 45–60 минут, модерация до суток",
            "Шортлист с баллами и контактами — на третий день",
        ],
    },
    {
        icon: Users,
        title: "Реальные инженеры",
        desc: "Вайбкодеры отсеиваются на этапе теста.",
        details: [
            "Вайбкодеры не проходят ревью AI-кода",
            "В базе только верифицированные профили",
        ],
    },
];

// ── Контент: этапы теста для разработчика ─────────────────────────────────

const DEV_STAGES = [
    {
        num: "01",
        icon: Bot,
        title: "AI-Driven Prompting",
        count: "5 вопросов",
        desc: "Пишете ТЗ для ИИ-копилота: как ставите задачу, фиксируете ограничения и критерии приёмки.",
        img: "/3dModels/ai_logo.png",
        details: [
            "Формулируешь ТЗ с ограничениями и критериями приёмки",
            "Проверяем точность промпта и качество итераций",
        ],
    },
    {
        num: "02",
        icon: Code2,
        title: "Ревью ИИ-кода",
        count: "3 вопроса",
        desc: "Находите скрытый дефект в реальном коде — с живым API библиотеки, а не из вакуума.",
        img: "/3dModels/frontend.png",
        details: [
            "Ищешь скрытый баг и галлюцинации нейросети",
            "Обосновываешь правки, как на реальном code review",
        ],
    },
    {
        num: "03",
        icon: Flame,
        title: "Стресс-тест",
        count: "2 вопроса",
        desc: "Диагностируете аварию по логам и разберёте вредный совет, который дал ИИ.",
        img: "/3dModels/steamLaptop.png",
        details: [
            "Диагностика аварии по сырым логам под таймером",
            "Отказ от вредного совета ИИ с объяснением",
        ],
    },
];

const DEV_RESULTS = [
    {
        icon: Gauge,
        title: "Итоговый балл 0–100",
        desc: "Сводная оценка по всем трём этапам собеседования.",
        details: ["Сравнение с базой по грейдам", "Динамика по каждому этапу"],
    },
    {
        icon: Star,
        title: "Грейд кандидата",
        desc: "Junior, Middle, Senior или Reject — по реальным ответам.",
        details: [
            "Обоснование грейда в отчёте",
            "Нижняя граница: Junior не получает Middle",
        ],
    },
    {
        icon: Layers,
        title: "5 компетенций",
        desc: "Архитектура, код, работа с ИИ, adaptability, soft skills.",
        details: ["Каждая ось — отдельный балл", "Пробелы подсвечены отдельно"],
    },
    {
        icon: MessageSquare,
        title: "Резюме и рекомендация",
        desc: "Текст от ИИ-судьи: сильные стороны, пробелы, вердикт.",
        details: ["Готовый текст для HR", "Ссылки на ответы-доказательства"],
    },
    {
        icon: Clock,
        title: "Тайм-коды аномалий",
        desc: "Модератор видит только подозрительные секунды.",
        details: [
            "Метки подозрительных секунд",
            "Решение по профилю — до 24 часов",
        ],
    },
];

// ── Тикер актуальных компетенций ──────────────────────────────────────────

const TICKER_ITEMS = [
    "AI-Driven Prompting",
    "System Design",
    "Code Review",
    "Adaptability",
    "Soft Skills",
    "TypeScript 5.6",
    "React 18",
    "Python 3.12",
    "FastAPI",
    "Go 1.23",
    "PostgreSQL 16",
    "ClickHouse",
    "Docker",
    "Kubernetes",
    "LLM-агенты",
    "Highload",
];

function Ticker() {
    const reduce = useReducedMotion();
    const row = [...TICKER_ITEMS, ...TICKER_ITEMS];
    return (
        <div
            className="relative overflow-hidden border-y border-line bg-surface-2"
            aria-label="Актуальные компетенции и стек"
        >
            <motion.div
                className="flex w-max items-center gap-2.5 py-3 pr-2.5"
                animate={reduce ? undefined : { x: ["0%", "-50%"] }}
                transition={
                    reduce
                        ? undefined
                        : { duration: 45, repeat: Infinity, ease: "linear" }
                }
            >
                {row.map((t, i) => (
                    <span
                        key={i}
                        className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-4 py-1.5 text-[13px] font-semibold text-ink-2"
                    >
                        <span
                            className="h-1.5 w-1.5 rounded-full bg-accent"
                            aria-hidden
                        />
                        {t}
                    </span>
                ))}
            </motion.div>
        </div>
    );
}

// ── 3D-сцена: перспектива + наклон от курсора ─────────────────────────────

function TiltScene({
    children,
    className = "",
    max = 10,
}: {
    children: ReactNode;
    className?: string;
    max?: number;
}) {
    const reduce = useReducedMotion();
    const mx = useMotionValue(0);
    const my = useMotionValue(0);
    const rx = useSpring(useTransform(my, [-0.5, 0.5], [max, -max]), {
        stiffness: 140,
        damping: 20,
    });
    const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-max, max]), {
        stiffness: 140,
        damping: 20,
    });

    return (
        <div
            className={className}
            style={{ perspective: 1100 }}
            onPointerMove={(e) => {
                if (reduce) return;
                const r = e.currentTarget.getBoundingClientRect();
                mx.set((e.clientX - r.left) / r.width - 0.5);
                my.set((e.clientY - r.top) / r.height - 0.5);
            }}
            onPointerLeave={() => {
                mx.set(0);
                my.set(0);
            }}
        >
            <motion.div
                style={
                    reduce
                        ? undefined
                        : {
                              rotateX: rx,
                              rotateY: ry,
                              transformStyle: "preserve-3d",
                          }
                }
                className="relative h-full w-full"
            >
                {children}
            </motion.div>
        </div>
    );
}

// Плавающий chip поверх 3D-сцены: translateZ даёт настоящий Z-слой.
function FloatChip({
    delay,
    z,
    className,
    children,
}: {
    delay: number;
    z: number;
    className: string;
    children: ReactNode;
}) {
    const reduce = useReducedMotion();
    return (
        <div
            className={`absolute ${className}`}
            style={{ transform: `translateZ(${z}px)` }}
        >
            <motion.div
                animate={reduce ? undefined : { y: [0, -7, 0] }}
                transition={{
                    duration: 5.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay,
                }}
                className="flex items-center gap-2 rounded-[12px] border border-line bg-surface px-3 py-2 text-[13px] font-semibold text-ink shadow-[0_18px_44px_-18px_rgba(0,0,0,0.45)]"
            >
                {children}
            </motion.div>
        </div>
    );
}

// Медленно вращающееся пунктирное кольцо — декор 3D-сцены.
function SpinRing({
    className = "",
    duration = 70,
}: {
    className?: string;
    duration?: number;
}) {
    const reduce = useReducedMotion();
    return (
        <motion.svg
            viewBox="0 0 400 400"
            className={`pointer-events-none absolute ${className}`}
            aria-hidden
            animate={reduce ? undefined : { rotate: 360 }}
            transition={
                reduce
                    ? undefined
                    : { duration, repeat: Infinity, ease: "linear" }
            }
        >
            <circle
                cx="200"
                cy="200"
                r="196"
                fill="none"
                stroke="var(--line-2)"
                strokeWidth="1.5"
                strokeDasharray="3 14"
            />
            <circle
                cx="200"
                cy="200"
                r="160"
                fill="none"
                stroke="var(--line)"
                strokeWidth="1"
                strokeDasharray="2 10"
            />
        </motion.svg>
    );
}

// ── Заголовки секций ──────────────────────────────────────────────────────

function SectionHead({
    kicker,
    title,
    sub,
}: {
    kicker: string;
    title: string;
    sub?: string;
}) {
    return (
        <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={viewportConfig}
            variants={riseV}
            className="mb-8 md:mb-10"
        >
            <div className="mb-3 flex items-center gap-2.5">
                <span
                    className="h-[3px] w-8 rounded-full bg-accent"
                    aria-hidden
                />
                <span className="text-[12.5px] font-bold uppercase tracking-[0.18em] text-accent">
                    {kicker}
                </span>
            </div>
            <h2 className="font-heading text-[clamp(28px,4.2vw,52px)] font-extrabold leading-[1.05] tracking-tight text-ink">
                {title}
            </h2>
            {sub && (
                <p className="mt-3 max-w-[640px] text-[15px] md:text-[16.5px] leading-relaxed text-ink-2">
                    {sub}
                </p>
            )}
        </motion.div>
    );
}

// Пословное появление строк заголовка при монтировании.
function AnimatedWords({
    segments,
    delayBase = 0.1,
}: {
    segments: { t: string; accent?: boolean }[];
    delayBase?: number;
}) {
    const reduce = useReducedMotion();
    let wi = 0;
    return (
        <>
            {segments.map((seg, si) =>
                seg.t.split(" ").map((w, i) => {
                    const delay = delayBase + wi++ * 0.07;
                    return (
                        <motion.span
                            key={`${si}-${i}`}
                            className={`inline-block ${w ? "mr-[0.26em]" : ""} ${seg.accent ? "text-accent" : ""}`}
                            initial={reduce ? undefined : { opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay, ease: EASE }}
                        >
                            {w}
                        </motion.span>
                    );
                }),
            )}
        </>
    );
}

// ── Hero ──────────────────────────────────────────────────────────────────

function Hero({
    goCompany,
    goDev,
}: {
    goCompany: () => void;
    goDev: () => void;
}) {
    const reduce = useReducedMotion();
    const { scrollY } = useScroll();
    const sceneY = useTransform(scrollY, [0, 700], [0, 90]);
    const ringY = useTransform(scrollY, [0, 700], [0, 40]);

    return (
        <section className="relative overflow-hidden pt-24 pb-12 md:pt-32 md:pb-16">
            <div className="mx-auto max-w-[1360px] px-3 md:px-5 lg:px-8">
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
                    <div>
                        <motion.div
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, ease: EASE }}
                            className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent-line bg-accent-soft px-4 py-1.5 text-[13px] font-bold text-accent"
                        >
                            <span className="relative flex h-2 w-2" aria-hidden>
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                            </span>
                            ИИ-интервью · античит · верифицированная база
                        </motion.div>

                        <h1 className="font-heading text-[clamp(38px,6vw,80px)] font-extrabold leading-[1.02] tracking-tight text-ink">
                            <AnimatedWords
                                segments={[
                                    { t: "Нанимайте только" },
                                    { t: "проверенных", accent: true },
                                    { t: "разработчиков" },
                                ]}
                            />
                        </h1>

                        <motion.p
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.6,
                                delay: 0.45,
                                ease: EASE,
                            }}
                            className="mt-5 max-w-[520px] text-[15.5px] md:text-[17.5px] font-medium leading-relaxed text-ink-2"
                        >
                            Скрининг через ИИ-интервью с античитом и записью
                            видео: 10 вопросов под ваш стек, отчёт с грейдом и
                            пятью компетенциями. Отсеиваем 70% кандидатов и
                            экономим до 1.5 млн ₽ в год.
                        </motion.p>

                        <motion.div
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.6,
                                delay: 0.55,
                                ease: EASE,
                            }}
                            className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center"
                        >
                            <button
                                onClick={goCompany}
                                className="inline-flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-md bg-accent px-8 font-heading text-[14px] font-semibold text-white transition-colors hover:bg-accent-2"
                            >
                                Нанять <ArrowRight size={16} />
                            </button>
                            <button
                                onClick={goDev}
                                className="inline-flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-md border border-line bg-surface px-6 text-[14px] font-medium text-ink-2 transition-colors hover:border-ink-3 hover:text-ink"
                            >
                                Я разработчик
                            </button>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.6, delay: 0.7 }}
                            className="mt-9 grid max-w-[560px] grid-cols-3 divide-x divide-line border-y border-line"
                        >
                            {[
                                { v: "70%", l: "кандидатов отсеивается" },
                                { v: "3 дня", l: "до шортлиста" },
                                { v: "45 мин", l: "средний тест" },
                            ].map((s) => (
                                <div key={s.l} className="px-4 py-3 first:pl-0">
                                    <div className="font-heading text-[22px] md:text-[26px] font-extrabold leading-none text-ink tabular-nums">
                                        {s.v}
                                    </div>
                                    <div className="mt-1 text-[12.5px] leading-snug text-ink-3">
                                        {s.l}
                                    </div>
                                </div>
                            ))}
                        </motion.div>
                    </div>

                    {/* 3D-сцена hero */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
                        style={reduce ? undefined : { y: sceneY }}
                    >
                        <TiltScene
                            className="relative mx-auto w-full max-w-[560px]"
                            max={9}
                        >
                            <motion.div
                                aria-hidden
                                style={reduce ? undefined : { y: ringY }}
                                className="absolute inset-0 flex items-center justify-center"
                            >
                                <SpinRing
                                    className="h-[105%] w-[105%]"
                                    duration={80}
                                />
                            </motion.div>
                            <div
                                className="relative flex items-center justify-center py-6"
                                style={{ transform: "translateZ(30px)" }}
                            >
                                <img
                                    src="/3dModels/ladingPeople.png"
                                    alt="Команда верифицированных разработчиков"
                                    loading="eager"
                                    decoding="async"
                                    className="w-full max-w-[520px] object-contain drop-shadow-2xl"
                                />
                            </div>
                            <FloatChip
                                delay={0.4}
                                z={60}
                                className="left-0 top-6 sm:-left-4"
                            >
                                <CheckCircle2
                                    size={15}
                                    className="shrink-0 text-accent"
                                />
                                <span className="whitespace-nowrap">
                                    Грейд: Senior · 91
                                </span>
                            </FloatChip>
                            <FloatChip
                                delay={1.4}
                                z={85}
                                className="-right-1 top-1/3 sm:-right-6"
                            >
                                <ShieldCheck
                                    size={15}
                                    className="shrink-0 text-accent"
                                />
                                <span className="whitespace-nowrap">
                                    Античит: чисто
                                </span>
                            </FloatChip>
                            <FloatChip
                                delay={2.2}
                                z={45}
                                className="bottom-4 left-8"
                            >
                                <Gauge
                                    size={15}
                                    className="shrink-0 text-accent"
                                />
                                <span className="whitespace-nowrap">
                                    5 компетенций · отчёт готов
                                </span>
                            </FloatChip>
                        </TiltScene>
                    </motion.div>
                </div>
            </div>
        </section>
    );
}

// ── Выбор роли ────────────────────────────────────────────────────────────

function RolePicker({
    audience,
    setAudience,
}: {
    audience: "company" | "developer";
    setAudience: (a: "company" | "developer") => void;
}) {
    const roles = [
        {
            key: "company" as const,
            icon: Building2,
            title: "Ищу разработчика",
            desc: "Хочу быстро находить проверенных инженеров и экономить время на скрининге.",
            img: "/3dModels/economist.png",
        },
        {
            key: "developer" as const,
            icon: User,
            title: "Ищу работу",
            desc: "Хочу попасть в базу проверенных инженеров и получать предложения напрямую.",
            img: "/3dModels/laptop_dev.png",
        },
    ];
    return (
        <section className="py-10 md:py-12">
            <div className="mx-auto max-w-[1360px] px-3 md:px-5 lg:px-8">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {roles.map((role) => {
                        const active = audience === role.key;
                        return (
                            <motion.button
                                key={role.key}
                                onClick={() => setAudience(role.key)}
                                initial="hidden"
                                whileInView="visible"
                                viewport={viewportConfig}
                                variants={riseV}
                                className={`group flex cursor-pointer items-center gap-5 rounded-[14px] border-2 p-5 text-left transition-colors duration-200 md:p-6 ${
                                    active
                                        ? "border-accent bg-surface"
                                        : "border-line bg-surface hover:border-accent/50"
                                }`}
                            >
                                <TiltScene
                                    className="hidden h-[86px] w-[86px] shrink-0 sm:block"
                                    max={12}
                                >
                                    <img
                                        src={role.img}
                                        alt=""
                                        aria-hidden
                                        className="h-full w-full object-contain drop-shadow-lg"
                                        style={{
                                            transform: "translateZ(20px)",
                                        }}
                                    />
                                </TiltScene>
                                <span className="min-w-0">
                                    <span className="mb-1.5 flex items-center gap-2">
                                        <role.icon
                                            size={17}
                                            className={
                                                active
                                                    ? "text-accent"
                                                    : "text-ink-3"
                                            }
                                        />
                                        <span className="font-heading text-[18px] font-bold text-ink">
                                            {role.title}
                                        </span>
                                    </span>
                                    <span className="block text-[13.5px] leading-snug text-ink-3">
                                        {role.desc}
                                    </span>
                                    <span
                                        className={`mt-2.5 inline-flex items-center gap-1.5 text-[13px] font-semibold ${active ? "text-accent" : "text-ink-3 group-hover:text-accent"}`}
                                    >
                                        {active ? "Выбрано" : "Выбрать"}{" "}
                                        <ArrowRight size={12} />
                                    </span>
                                </span>
                            </motion.button>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

// ── Метрики с count-up ────────────────────────────────────────────────────

function useCountUp(
    target: number,
    decimals: number,
    start: boolean,
    duration = 1500,
    delay = 0,
) {
    const [val, setVal] = useState(0);
    useEffect(() => {
        if (!start) return;
        let raf = 0;
        const run = () => {
            const t0 = performance.now();
            const tick = (t: number) => {
                const pr = Math.min(1, (t - t0) / duration);
                const e = 1 - Math.pow(1 - pr, 3);
                setVal(parseFloat((target * e).toFixed(decimals)));
                if (pr < 1) raf = requestAnimationFrame(tick);
            };
            raf = requestAnimationFrame(tick);
        };
        const to = window.setTimeout(run, delay);
        return () => {
            window.clearTimeout(to);
            cancelAnimationFrame(raf);
        };
    }, [start, target, decimals, duration, delay]);
    return val;
}

function MetricCell({
    def,
    start,
    delay,
    active,
    onSelect,
}: {
    def: (typeof METRICS)[number];
    start: boolean;
    delay: number;
    active: boolean;
    onSelect: () => void;
}) {
    const val = useCountUp(def.target, def.decimals, start, 1500, delay);
    const text = def.decimals
        ? (val ?? 0).toFixed(def.decimals)
        : String(Math.round(val ?? 0));
    return (
        <motion.button
            type="button"
            onClick={onSelect}
            aria-pressed={active}
            initial={{ opacity: 0, y: 16 }}
            animate={start ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: delay / 1000, ease: EASE }}
            className="group flex w-full cursor-pointer flex-col items-start gap-1.5 bg-transparent px-5 py-4 text-left outline-none"
        >
            <div
                className={`font-heading text-[clamp(28px,3.2vw,44px)] font-extrabold leading-none tabular-nums transition-colors duration-200 ${active ? "text-accent" : "text-ink group-hover:text-accent"}`}
            >
                {text}
                {def.suffix}
            </div>
            <div className="text-[13.5px] font-medium leading-snug text-ink-2">
                {def.label}
            </div>
            <span
                className={`mt-1 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.12em] transition-colors ${active ? "text-accent" : "text-ink-4 group-hover:text-accent"}`}
            >
                {active ? <Minus size={12} /> : <Plus size={12} />}
                {active ? "Свернуть" : "Откуда цифра"}
            </span>
        </motion.button>
    );
}

function MetricsBand() {
    const ref = useRef<HTMLDivElement | null>(null);
    const inView = useInView(ref, { once: true, amount: 0.3 });
    const [sel, setSel] = useState<string | null>(null);
    const cur = METRICS.find((x) => x.key === sel) || null;

    return (
        <section className="border-t border-line py-12 md:py-16">
            <div className="mx-auto max-w-[1360px] px-3 md:px-5 lg:px-8">
                <SectionHead
                    kicker="Цифры"
                    title="Сколько экономит Верум"
                    sub="Нажмите на метрику — покажем, откуда берётся цифра."
                />
                <div ref={ref}>
                    <div className="grid grid-cols-1 divide-y divide-line rounded-[14px] border border-line bg-surface sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
                        {METRICS.map((d, i) => (
                            <MetricCell
                                key={d.key}
                                def={d}
                                start={inView}
                                delay={i * 110}
                                active={sel === d.key}
                                onSelect={() =>
                                    setSel((p) => (p === d.key ? null : d.key))
                                }
                            />
                        ))}
                    </div>
                    <div className="mt-4 overflow-hidden rounded-[14px] border border-line bg-surface-2">
                        <AnimatePresence mode="wait">
                            {cur ? (
                                <motion.div
                                    key={cur.key}
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.3, ease: EASE }}
                                >
                                    <div className="flex items-start gap-4 px-5 py-4 md:px-6">
                                        <span className="font-heading text-[24px] md:text-[30px] font-extrabold leading-none text-accent tabular-nums shrink-0">
                                            {cur.decimals
                                                ? cur.target.toFixed(
                                                      cur.decimals,
                                                  )
                                                : cur.target}
                                            {cur.suffix}
                                        </span>
                                        <div className="min-w-0">
                                            <div className="mb-1 text-[13px] font-bold uppercase tracking-[0.12em] text-ink-3">
                                                {cur.label}
                                            </div>
                                            <p className="text-[14px] md:text-[15.5px] leading-relaxed text-ink-2">
                                                {cur.why}
                                            </p>
                                        </div>
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="hint"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.25 }}
                                >
                                    <div className="flex items-center gap-3 px-5 py-4 text-[14px] font-medium text-ink-3 md:px-6">
                                        <MousePointerClick
                                            size={17}
                                            className="shrink-0 text-accent"
                                        />
                                        Выберите метрику, чтобы увидеть расчёт
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </section>
    );
}

// ── 4 шага: плотная сетка вместо карусели ─────────────────────────────────

function StepsGrid() {
    return (
        <section className="border-t border-line py-12 md:py-16">
            <div className="mx-auto max-w-[1360px] px-3 md:px-5 lg:px-8">
                <SectionHead
                    kicker="Процесс"
                    title="От вакансии до финалиста — 4 шага"
                    sub="Каждый шаг с 3D-иллюстрацией: наведите курсор, чтобы повернуть модель."
                />
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={viewportConfig}
                    variants={staggerV}
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
                >
                    {STEPS.map((st) => (
                        <motion.div
                            key={st.num}
                            variants={riseV}
                            className="flex flex-col rounded-[14px] border border-line bg-surface p-5 transition-colors hover:border-accent/50"
                        >
                            <div className="mb-3 flex items-center justify-between">
                                <span className="font-heading text-[30px] font-extrabold leading-none text-accent/25 tabular-nums">
                                    {st.num}
                                </span>
                                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
                                    <st.icon size={17} />
                                </span>
                            </div>
                            <TiltScene
                                className="mx-auto mb-4 h-[130px] w-full"
                                max={14}
                            >
                                <img
                                    src={st.img}
                                    alt={st.title}
                                    loading="lazy"
                                    decoding="async"
                                    className="mx-auto h-full w-auto max-w-full object-contain drop-shadow-xl"
                                    style={{ transform: "translateZ(24px)" }}
                                />
                            </TiltScene>
                            <h3 className="font-heading text-[17px] font-bold text-ink">
                                {st.title}
                            </h3>
                            <p className="mt-1.5 text-[13.5px] leading-snug text-ink-3">
                                {st.desc}
                            </p>
                            <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                                {st.details.map((d) => (
                                    <li
                                        key={d}
                                        className="flex items-start gap-2 text-[13px] leading-snug text-ink-2"
                                    >
                                        <span
                                            className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                                            aria-hidden
                                        />
                                        {d}
                                    </li>
                                ))}
                            </ul>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}

// ── Компетенции: интерактивная паутина ────────────────────────────────────

const COMP_POS = [
    { x: 50, y: 8 },
    { x: 90, y: 38 },
    { x: 74, y: 84 },
    { x: 26, y: 84 },
    { x: 10, y: 38 },
];

function useDriftValues(n: number, min = 42, max = 94, stepMs = 2200) {
    const [targets, setTargets] = useState<number[]>(() =>
        Array.from({ length: n }, () => min + Math.random() * (max - min)),
    );
    const [disp, setDisp] = useState<number[]>(targets);
    useEffect(() => {
        const iv = window.setInterval(() => {
            setTargets((t) =>
                t.map((v) =>
                    Math.min(
                        max,
                        Math.max(min, v + (Math.random() * 2 - 1) * 20),
                    ),
                ),
            );
        }, stepMs);
        return () => window.clearInterval(iv);
    }, [n, min, max, stepMs]);
    useEffect(() => {
        let raf = 0;
        const tick = () => {
            setDisp((d) => d.map((v, i) => v + (targets[i] - v) * 0.055));
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [targets]);
    return disp;
}

function CompetencyExplorer() {
    const [hover, setHover] = useState<number | null>(null);
    const vals = useDriftValues(COMPETENCIES.length);
    const pt = (i: number) => {
        const v = vals[i] / 100;
        return {
            x: 50 + (COMP_POS[i].x - 50) * v,
            y: 50 + (COMP_POS[i].y - 50) * v,
        };
    };
    const poly = COMPETENCIES.map((_, i) => {
        const p = pt(i);
        return `${p.x},${p.y}`;
    }).join(" ");
    const outer = COMP_POS.map((p) => `${p.x},${p.y}`).join(" ");
    const mid = COMP_POS.map(
        (p) => `${50 + (p.x - 50) * 0.5},${50 + (p.y - 50) * 0.5}`,
    ).join(" ");
    const cur = hover === null ? null : COMPETENCIES[hover];

    return (
        <section className="border-t border-line py-12 md:py-16">
            <div className="mx-auto max-w-[1360px] px-3 md:px-5 lg:px-8">
                <SectionHead
                    kicker="Оценка"
                    title="5 компетенций в 100-балльной шкале"
                    sub="Наведите на узел паутины — описание оси и что именно проверяет ИИ-судья."
                />
                <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
                    <div className="relative mx-auto aspect-square w-full max-w-[460px]">
                        <svg
                            viewBox="0 0 100 100"
                            className="absolute inset-0 h-full w-full"
                            aria-hidden
                        >
                            {COMP_POS.map((p, i) => (
                                <line
                                    key={i}
                                    x1={50}
                                    y1={50}
                                    x2={p.x}
                                    y2={p.y}
                                    stroke="currentColor"
                                    className="text-line-2"
                                    strokeWidth={0.4}
                                    opacity={0.7}
                                    vectorEffect="non-scaling-stroke"
                                />
                            ))}
                            <polygon
                                points={mid}
                                fill="none"
                                stroke="currentColor"
                                className="text-line-2"
                                strokeWidth={0.35}
                                strokeDasharray="2 3"
                                opacity={0.45}
                            />
                            <polygon
                                points={outer}
                                fill="none"
                                stroke="currentColor"
                                className="text-line-2"
                                strokeWidth={0.4}
                                strokeDasharray="2 3"
                                opacity={0.6}
                            />
                            <polygon
                                points={poly}
                                fill="currentColor"
                                fillOpacity={0.16}
                                stroke="currentColor"
                                className="text-accent"
                                strokeWidth={1}
                                vectorEffect="non-scaling-stroke"
                            />
                            {COMPETENCIES.map((_, i) => {
                                const p = pt(i);
                                return (
                                    <circle
                                        key={i}
                                        cx={p.x}
                                        cy={p.y}
                                        r={1.4}
                                        fill="currentColor"
                                        className="text-accent"
                                    />
                                );
                            })}
                        </svg>
                        {COMPETENCIES.map((c, i) => (
                            <button
                                key={c.title}
                                type="button"
                                aria-label={c.title}
                                onMouseEnter={() => setHover(i)}
                                onMouseLeave={() => setHover(null)}
                                onFocus={() => setHover(i)}
                                onBlur={() => setHover(null)}
                                className="group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center gap-1.5"
                                style={{
                                    left: `${COMP_POS[i].x}%`,
                                    top: `${COMP_POS[i].y}%`,
                                }}
                            >
                                <span
                                    className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-300 group-hover:scale-110 ${hover === i ? "border-accent bg-accent text-white" : "border-line bg-surface text-accent"}`}
                                >
                                    <c.icon size={18} />
                                </span>
                                <span
                                    className={`whitespace-nowrap text-[13.5px] font-semibold ${hover === i ? "text-ink" : "text-ink-3"}`}
                                >
                                    {c.title}
                                </span>
                            </button>
                        ))}
                    </div>
                    <div className="flex min-h-[240px] items-center">
                        <AnimatePresence mode="wait" initial={false}>
                            {cur && hover !== null ? (
                                <motion.div
                                    key={cur.title}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -12 }}
                                    transition={{ duration: 0.22 }}
                                    className="w-full"
                                >
                                    <div className="mb-3 flex items-center gap-3">
                                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-accent-soft text-accent">
                                            <cur.icon size={20} />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <h3 className="font-heading text-[20px] font-bold leading-tight text-ink md:text-[24px]">
                                                {cur.title}
                                            </h3>
                                            <div className="text-[13px] font-semibold uppercase tracking-[0.18em] text-ink-4">
                                                {cur.short}
                                            </div>
                                        </div>
                                        <span className="font-heading text-[32px] font-extrabold tabular-nums text-accent">
                                            {Math.round(vals[hover])}
                                        </span>
                                    </div>
                                    <p className="mb-4 text-[15px] leading-relaxed text-ink-2 md:text-[16.5px]">
                                        {cur.desc}
                                    </p>
                                    <ul className="space-y-1.5">
                                        {cur.checks.map((ch: string) => (
                                            <li
                                                key={ch}
                                                className="flex items-start gap-2.5 text-[13.5px] text-ink-3"
                                            >
                                                <Check
                                                    size={14}
                                                    className="mt-[3px] shrink-0 text-accent"
                                                />
                                                {ch}
                                            </li>
                                        ))}
                                    </ul>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="hint"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="flex w-full flex-col items-center justify-center gap-3 text-center"
                                >
                                    <motion.span
                                        animate={{ y: [0, -6, 0] }}
                                        transition={{
                                            duration: 2.2,
                                            repeat: Infinity,
                                            ease: "easeInOut",
                                        }}
                                        className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent"
                                    >
                                        <MousePointerClick size={19} />
                                    </motion.span>
                                    <p className="text-[15px] md:text-[16px] font-medium text-ink-2">
                                        Наведите на узел паутины, чтобы увидеть
                                        описание компетенции
                                    </p>
                                    <p className="text-[13px] uppercase tracking-[0.14em] text-ink-4">
                                        Показатели осей обновляются в реальном
                                        времени
                                    </p>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </section>
    );
}

// ── Тарифы ────────────────────────────────────────────────────────────────

function PricingGrid({ goCompany }: { goCompany: () => void }) {
    return (
        <section className="border-t border-line py-12 md:py-16">
            <div className="mx-auto max-w-[1360px] px-3 md:px-5 lg:px-8">
                <SectionHead
                    kicker="Тарифы"
                    title="Прозрачные цены без скрытых платежей"
                    sub="Оплата за тесты и токены доступа к базе. Enterprise — безлимит."
                />
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={viewportConfig}
                    variants={staggerV}
                    className="grid grid-cols-1 gap-4 md:grid-cols-3"
                >
                    {PRICING.map((plan) => (
                        <motion.div
                            key={plan.name}
                            variants={riseV}
                            className={`relative flex flex-col rounded-[14px] p-6 md:p-7 ${plan.featured ? "border-2 border-accent bg-surface" : "border border-line bg-surface"}`}
                        >
                            {plan.featured && (
                                <div className="absolute -top-3 left-6 rounded-sm bg-accent px-2.5 py-0.5 text-[12px] font-bold uppercase tracking-wider text-white">
                                    Популярный
                                </div>
                            )}
                            <h3 className="font-heading text-[19px] font-bold text-ink">
                                {plan.name}
                            </h3>
                            <p className="mt-1 text-[13px] text-ink-3">
                                {plan.desc}
                            </p>
                            <div className="mt-4 mb-5 font-heading text-[32px] font-extrabold text-ink">
                                {plan.price}
                                <span className="text-[14px] font-medium text-ink-3">
                                    /мес
                                </span>
                            </div>
                            <ul className="mb-6 flex-1 space-y-2.5">
                                {plan.features.map((f) => (
                                    <li
                                        key={f}
                                        className="flex items-start gap-2"
                                    >
                                        <Check
                                            size={14}
                                            className="mt-0.5 shrink-0 text-accent"
                                        />
                                        <span className="text-[14px] text-ink-2">
                                            {f}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            <button
                                onClick={goCompany}
                                className={`inline-flex h-[44px] cursor-pointer items-center justify-center rounded-md font-heading text-[13px] font-semibold transition-colors ${
                                    plan.featured
                                        ? "bg-accent text-white hover:bg-accent-2"
                                        : "border border-line bg-surface-2 text-ink hover:bg-surface-3"
                                }`}
                            >
                                Подключить
                            </button>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}

// ── Калькулятор стоимости найма ───────────────────────────────────────────

function HireCalc() {
    const [grade, setGrade] = useState<"Junior" | "Middle" | "Senior">(
        "Middle",
    );
    const base: Record<string, number> = {
        Junior: 60000,
        Middle: 150000,
        Senior: 250000,
    };
    const tokens: Record<string, number> = {
        Junior: 100,
        Middle: 200,
        Senior: 350,
    };
    const rate = Math.round(base[grade] / 160);
    const tokenPrice = 3;
    const verum = tokens[grade] * tokenPrice + 2 * rate;
    const usual = 20 * rate;
    const save = Math.max(0, usual - verum);
    return (
        <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-[0.14em] text-ink-3">
                    <Banknote size={15} className="text-accent" /> Стоимость
                    найма
                </span>
                <div className="flex gap-1.5">
                    {(["Junior", "Middle", "Senior"] as const).map((g) => (
                        <button
                            key={g}
                            onClick={() => setGrade(g)}
                            className={`cursor-pointer rounded-[10px] px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                                grade === g
                                    ? "bg-accent text-white"
                                    : "border border-line bg-surface-2 text-ink-3 hover:text-ink"
                            }`}
                        >
                            {g}
                        </button>
                    ))}
                </div>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-[10px] border border-line bg-surface-2 px-3.5 py-2.5">
                    <div className="mb-1 text-[12.5px] text-ink-4">
                        Через Верум
                    </div>
                    <div className="font-heading text-[17px] font-extrabold leading-none">
                        {verum.toLocaleString("ru-RU")} ₽
                    </div>
                </div>
                <div className="rounded-[10px] border border-line bg-surface-2 px-3.5 py-2.5">
                    <div className="mb-1 text-[12.5px] text-ink-4">
                        Обычный скрининг
                    </div>
                    <div className="font-heading text-[17px] font-extrabold leading-none text-ink-3">
                        {usual.toLocaleString("ru-RU")} ₽
                    </div>
                </div>
                <div className="rounded-[10px] border border-accent bg-accent-soft px-3.5 py-2.5">
                    <div className="mb-1 text-[12.5px] text-accent">
                        Экономия
                    </div>
                    <div className="font-heading text-[17px] font-extrabold leading-none text-accent">
                        ≈{save.toLocaleString("ru-RU")} ₽
                    </div>
                </div>
            </div>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink-3">
                Час тимлида = зарплата грейда / 160; токен ≈ 3 ₽; Верум ≈ 2 часа
                + контакт, обычный скрининг ≈ 20 часов и 12–17 дней.
            </p>
        </div>
    );
}

// ── Способы найма: две плотные карточки ───────────────────────────────────

function MethodsGrid() {
    return (
        <section className="border-t border-line py-12 md:py-16">
            <div className="mx-auto max-w-[1360px] px-3 md:px-5 lg:px-8">
                <SectionHead
                    kicker="Как нанимать"
                    title="Два способа закрыть вакансию"
                    sub="Свой кандидат или подбор из базы — оба с ИИ-тестом и модерацией."
                />
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {METHODS.map((m, i) => (
                        <motion.div
                            key={m.badge}
                            initial="hidden"
                            whileInView="visible"
                            viewport={viewportConfig}
                            variants={riseV}
                            transition={{ delay: i * 0.08 }}
                            className="flex flex-col rounded-[14px] border border-line bg-surface p-5 md:p-6"
                        >
                            <div className="mb-3 flex items-center gap-3">
                                <span className="rounded-sm bg-accent-soft px-2.5 py-1 text-[12px] font-bold uppercase tracking-[0.14em] text-accent">
                                    {m.badge}
                                </span>
                            </div>
                            <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-[150px_minmax(0,1fr)]">
                                <TiltScene
                                    className="mx-auto h-[150px] w-full"
                                    max={13}
                                >
                                    <img
                                        src={m.img}
                                        alt={m.title}
                                        loading="lazy"
                                        decoding="async"
                                        className="mx-auto h-full w-auto max-w-full object-contain drop-shadow-xl"
                                        style={{
                                            transform: "translateZ(22px)",
                                        }}
                                    />
                                </TiltScene>
                                <div>
                                    <h3 className="font-heading text-[19px] md:text-[21px] font-bold text-ink">
                                        {m.title}
                                    </h3>
                                    <p className="mt-2 text-[14px] md:text-[15px] leading-relaxed text-ink-2">
                                        {m.desc}
                                    </p>
                                </div>
                            </div>
                            {i === 1 && (
                                <div className="mt-5 border-t border-line pt-4">
                                    <HireCalc />
                                    <div className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                        {MATCHING_AXES.map((a) => (
                                            <div
                                                key={a.title}
                                                className="flex items-start gap-2 rounded-[10px] border border-line bg-surface-2 px-3 py-2"
                                            >
                                                <Check
                                                    size={13}
                                                    className="mt-[3px] shrink-0 text-accent"
                                                />
                                                <span className="min-w-0">
                                                    <span className="block text-[13px] font-bold text-ink">
                                                        {a.title}
                                                    </span>
                                                    <span className="block text-[12px] leading-snug text-ink-3">
                                                        {a.desc}
                                                    </span>
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}

// ── Почему Верум: bento-сетка 6 карточек ──────────────────────────────────

function WhyGrid() {
    return (
        <section className="border-t border-line py-12 md:py-16">
            <div className="mx-auto max-w-[1360px] px-3 md:px-5 lg:px-8">
                <SectionHead
                    kicker="Технология"
                    title="Заменяем 20 часов собеседований"
                    sub="Каждая карточка — отдельный механизм отбора, который работает на всех кандидатах."
                />
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={viewportConfig}
                    variants={staggerV}
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                >
                    {WHY_US.map((f) => (
                        <motion.div
                            key={f.title}
                            variants={riseV}
                            className="group rounded-[14px] border border-line bg-surface p-5 transition-colors hover:border-accent/50"
                        >
                            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-[12px] bg-accent-soft text-accent transition-transform duration-300 group-hover:scale-110">
                                <f.icon size={20} />
                            </span>
                            <h3 className="font-heading text-[16.5px] font-bold text-ink">
                                {f.title}
                            </h3>
                            <p className="mt-1 text-[13.5px] leading-snug text-ink-3">
                                {f.desc}
                            </p>
                            <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                                {f.details.map((d) => (
                                    <li
                                        key={d}
                                        className="flex items-start gap-2 text-[13px] leading-snug text-ink-2"
                                    >
                                        <Check
                                            size={13}
                                            className="mt-[3px] shrink-0 text-accent"
                                        />
                                        {d}
                                    </li>
                                ))}
                            </ul>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}

// ── Разработчик: этапы теста ──────────────────────────────────────────────

function DevStagesGrid() {
    return (
        <section className="border-t border-line py-12 md:py-16">
            <div className="mx-auto max-w-[1360px] px-3 md:px-5 lg:px-8">
                <SectionHead
                    kicker="Формат теста"
                    title="10 вопросов, три этапа, 45–60 минут"
                    sub="Тест под ваш стек и грейд: вопросы генерирует ИИ под актуальный стек 2026 года, с записью видео и античитом."
                />
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={viewportConfig}
                    variants={staggerV}
                    className="grid grid-cols-1 gap-4 md:grid-cols-3"
                >
                    {DEV_STAGES.map((st) => (
                        <motion.div
                            key={st.num}
                            variants={riseV}
                            className="flex flex-col rounded-[14px] border border-line bg-surface p-5 transition-colors hover:border-accent/50"
                        >
                            <div className="mb-3 flex items-center justify-between gap-2">
                                <span className="flex items-center gap-2.5">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
                                        <st.icon size={19} />
                                    </span>
                                    <span className="font-heading text-[26px] font-extrabold leading-none text-accent/25 tabular-nums">
                                        {st.num}
                                    </span>
                                </span>
                                <span className="rounded-full border border-accent-line bg-accent-soft px-3 py-1 text-[12.5px] font-bold text-accent">
                                    {st.count}
                                </span>
                            </div>
                            <h3 className="font-heading text-[18px] font-bold text-ink">
                                {st.title}
                            </h3>
                            <p className="mt-1.5 text-[13.5px] leading-snug text-ink-3">
                                {st.desc}
                            </p>
                            <TiltScene
                                className="mx-auto my-4 h-[140px] w-full"
                                max={13}
                            >
                                <img
                                    src={st.img}
                                    alt={st.title}
                                    loading="lazy"
                                    decoding="async"
                                    className="mx-auto h-full w-auto max-w-full object-contain drop-shadow-xl"
                                    style={{ transform: "translateZ(24px)" }}
                                />
                            </TiltScene>
                            <ul className="mt-auto space-y-1.5 border-t border-line pt-3">
                                {st.details.map((d) => (
                                    <li
                                        key={d}
                                        className="flex items-start gap-2 text-[13px] leading-snug text-ink-2"
                                    >
                                        <span
                                            className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                                            aria-hidden
                                        />
                                        {d}
                                    </li>
                                ))}
                            </ul>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}

// ── Разработчик: результаты ───────────────────────────────────────────────

function DevResultsGrid() {
    return (
        <section className="border-t border-line py-12 md:py-16">
            <div className="mx-auto max-w-[1360px] px-3 md:px-5 lg:px-8">
                <SectionHead
                    kicker="Результат"
                    title="Что вы получаете после теста"
                    sub="Профиль с баллами остаётся в базе: компании находят вас сами."
                />
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={viewportConfig}
                    variants={staggerV}
                    className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3"
                >
                    {DEV_RESULTS.map((r) => (
                        <motion.div
                            key={r.title}
                            variants={riseV}
                            className="flex items-start gap-3.5 rounded-[14px] border border-line bg-surface p-4 transition-colors hover:border-accent/50 md:p-5"
                        >
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-accent-soft text-accent">
                                <r.icon size={20} />
                            </span>
                            <div className="min-w-0">
                                <h3 className="font-heading text-[15.5px] font-bold text-ink">
                                    {r.title}
                                </h3>
                                <p className="mt-0.5 text-[13px] leading-snug text-ink-3">
                                    {r.desc}
                                </p>
                                <ul className="mt-2 space-y-1">
                                    {r.details.map((d) => (
                                        <li
                                            key={d}
                                            className="flex items-start gap-1.5 text-[12.5px] leading-snug text-ink-2"
                                        >
                                            <Check
                                                size={12}
                                                className="mt-[3px] shrink-0 text-accent"
                                            />
                                            {d}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </motion.div>
                    ))}
                    <motion.div
                        variants={riseV}
                        className="flex flex-col justify-center rounded-[14px] border-2 border-accent bg-accent-soft p-5"
                    >
                        <div className="mb-1.5 flex items-center gap-2">
                            <TrendingUp size={18} className="text-accent" />
                            <span className="font-heading text-[16px] font-bold text-ink">
                                Профиль виден компаниям
                            </span>
                        </div>
                        <p className="text-[13.5px] leading-snug text-ink-2">
                            Чем выше балл, тем чаще вас находят: матчинг по семи
                            осям открывает компании прямой доступ к вашему
                            профилю.
                        </p>
                        <span className="mt-3 flex items-center gap-2 text-[13px] font-semibold text-accent">
                            <Wallet size={14} /> Бесплатное прохождение теста
                        </span>
                    </motion.div>
                </motion.div>
            </div>
        </section>
    );
}

// ── Финальный CTA ─────────────────────────────────────────────────────────

function FinalCta({
    audience,
    setAudience,
    goCompany,
    goDev,
}: {
    audience: "company" | "developer";
    setAudience: (a: "company" | "developer") => void;
    goCompany: () => void;
    goDev: () => void;
}) {
    const ref = useRef<HTMLDivElement | null>(null);
    const inView = useInView(ref, { once: true, amount: 0.4 });
    return (
        <section ref={ref} className="border-t border-line py-14 md:py-20">
            <div className="mx-auto max-w-[1080px] px-3 md:px-5 lg:px-8 text-center">
                <motion.h2
                    initial={{ opacity: 0, y: 26 }}
                    animate={inView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.6, ease: EASE }}
                    className="font-heading text-[clamp(30px,5vw,64px)] font-extrabold leading-[1.04] tracking-tight text-ink"
                >
                    {audience === "company"
                        ? "Перестаньте тратить часы на собеседования"
                        : "Получите верифицированный профиль за 45 минут"}
                </motion.h2>
                <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={inView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.6, delay: 0.15, ease: EASE }}
                    className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
                >
                    {audience === "company" ? (
                        <>
                            <button
                                onClick={goCompany}
                                className="inline-flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-md bg-accent px-8 font-heading text-[14px] font-semibold text-white transition-colors hover:bg-accent-2"
                            >
                                Подключить компанию <ArrowRight size={16} />
                            </button>
                            <button
                                onClick={() => setAudience("developer")}
                                className="inline-flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-md border border-line bg-surface px-7 font-heading text-[14px] font-semibold text-ink transition-colors hover:bg-surface-2"
                            >
                                Я разработчик <ChevronRight size={16} />
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={goDev}
                                className="inline-flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-md bg-accent px-8 font-heading text-[14px] font-semibold text-white transition-colors hover:bg-accent-2"
                            >
                                Пройти тест <ArrowRight size={16} />
                            </button>
                            <button
                                onClick={() => setAudience("company")}
                                className="inline-flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-md border border-line bg-surface px-7 font-heading text-[14px] font-semibold text-ink transition-colors hover:bg-surface-2"
                            >
                                Я компания <ChevronRight size={16} />
                            </button>
                        </>
                    )}
                </motion.div>
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={inView ? { opacity: 1 } : {}}
                    transition={{ duration: 0.6, delay: 0.3 }}
                    className="mt-6 text-[13.5px] text-ink-3"
                >
                    Шортлист с баллами и контактами — на третий день после
                    старта вакансии.
                </motion.p>
            </div>
        </section>
    );
}

// ── Landing ───────────────────────────────────────────────────────────────

export function Landing() {
    const navigate = useNavigate();
    const user = useAppStore((s) => s.user);
    const [audience, setAudience] = useState<"company" | "developer">(
        "company",
    );
    const { scrollYProgress } = useScroll();
    const progress = useSpring(scrollYProgress, {
        stiffness: 120,
        damping: 26,
    });

    const goCompany = () => {
        if (!user) navigate("/register?role=company");
        else if (user?.role === "company") navigate("/dashboard");
        else toast("Для найма нужен аккаунт компании");
    };
    const goDev = () => {
        if (!user) navigate("/register?role=developer");
        else if (user?.role === "developer") navigate("/dashboard");
        else toast("Для теста нужен аккаунт разработчика");
    };

    return (
        <div className="w-full bg-bg text-ink font-sans">
            {/* Индикатор прогресса скролла */}
            <motion.div
                aria-hidden
                style={{ scaleX: progress }}
                className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-accent"
            />

            <Hero goCompany={goCompany} goDev={goDev} />
            <Ticker />
            <RolePicker audience={audience} setAudience={setAudience} />

            <AnimatePresence mode="wait">
                <motion.div
                    key={audience}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    transition={{ duration: 0.3, ease: EASE }}
                >
                    {audience === "company" ? (
                        <>
                            <MetricsBand />
                            <StepsGrid />
                            <CompetencyExplorer />
                            <PricingGrid goCompany={goCompany} />
                            <MethodsGrid />
                            <WhyGrid />
                        </>
                    ) : (
                        <>
                            <DevStagesGrid />
                            <DevResultsGrid />
                            <CompetencyExplorer />
                            <section className="border-t border-line py-12 md:py-16">
                                <div className="mx-auto max-w-[1160px] px-3 md:px-5 lg:px-8">
                                    <motion.div
                                        initial="hidden"
                                        whileInView="visible"
                                        viewport={viewportConfig}
                                        variants={riseV}
                                        className="rounded-[14px] border-2 border-accent bg-surface p-6 md:p-9"
                                    >
                                        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-2">
                                            <div>
                                                <h2 className="font-heading text-[clamp(24px,3vw,38px)] font-extrabold leading-tight text-ink">
                                                    Хотите в базу проверенных
                                                    инженеров?
                                                </h2>
                                                <button
                                                    onClick={goDev}
                                                    className="mt-5 inline-flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-md bg-accent px-7 font-heading text-[14px] font-semibold text-white transition-colors hover:bg-accent-2"
                                                >
                                                    Пройти тест{" "}
                                                    <ArrowRight size={16} />
                                                </button>
                                            </div>
                                            <div className="space-y-2">
                                                {[
                                                    "Бесплатное прохождение теста",
                                                    "Верифицированный профиль в базе",
                                                    "Прямые контакты с компаниями",
                                                    "Никаких резюме и самопрезентаций",
                                                    "Тест всего за 45–60 минут",
                                                ].map((item) => (
                                                    <div
                                                        key={item}
                                                        className="flex items-start gap-2.5 rounded-lg border border-line bg-surface-2 p-3"
                                                    >
                                                        <Check
                                                            size={13}
                                                            className="mt-0.5 shrink-0 text-accent"
                                                        />
                                                        <span className="text-[14px] font-semibold text-ink-2">
                                                            {item}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </motion.div>
                                </div>
                            </section>
                        </>
                    )}
                </motion.div>
            </AnimatePresence>

            <FinalCta
                audience={audience}
                setAudience={setAudience}
                goCompany={goCompany}
                goDev={goDev}
            />
        </div>
    );
}
