import {
    motion,
    AnimatePresence,
    MotionConfig,
    useScroll,
    useSpring,
    useTransform,
    useMotionValue,
    useReducedMotion,
    useInView,
} from "framer-motion";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";
import {
    ArrowRight,
    Check,
    Plus,
    Minus,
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
} from "lucide-react";

// ── Анимационные константы ────────────────────────────────────────────────

const EASE_OUT = [0.2, 0, 0, 1] as const;
const VIEWPORT = { once: true, amount: 0.25, margin: "0px 0px -80px 0px" };
const enterV = {
    hidden: { opacity: 0, y: 14 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.4, ease: EASE_OUT },
    },
};
const groupV = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const PRELOAD = [
    "/3dModels/ladingPeople.png",
    "/3dModels/handShakes.png",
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
];
if (typeof window !== "undefined") {
    PRELOAD.forEach((src) => {
        const im = new Image();
        im.decoding = "async";
        im.src = src;
    });
}

// ── Данные ────────────────────────────────────────────────────────────────

const METRICS = [
    {
        key: "filter",
        target: 70,
        decimals: 0,
        suffix: "%",
        label: "кандидатов отсеивается",
        why: "Из 100 откликов до финала доходят около 30. ИИ-тест отсеивает тех, кто не может объяснить собственный код: 10 вопросов под стек вакансии, запись видео и античит. Модератор пересматривает только помеченные тайм-коды аномалий.",
    },
    {
        key: "days",
        target: 3,
        decimals: 0,
        suffix: " дня",
        label: "до шортлиста",
        why: "Вакансия создаётся за две минуты, кандидат проходит тест за 45–60 минут, ручная модерация занимает до суток. Шортлист с баллами и контактами готов на третий день.",
    },
    {
        key: "time",
        target: 80,
        decimals: 0,
        suffix: "%",
        label: "экономии времени",
        why: "Тимлид тратит примерно 20 часов на первичные собеседования. Верум заменяет их готовым отчётом: балл 0–100, грейд, пять компетенций и видео собеседования. Команде остаются финальные встречи.",
    },
    {
        key: "money",
        target: 1.5,
        decimals: 1,
        suffix: " млн ₽",
        label: "экономии в год",
        why: "Часы тимлида по ставке senior-инженера плюс простой незакрытой вакансии. При найме шести инженеров в год отказ от первичных собеседований даёт около 1.5 млн ₽ экономии.",
    },
];

const STACK_STRIP = [
    "TypeScript",
    "React",
    "Python",
    "FastAPI",
    "Go",
    "PostgreSQL",
    "ClickHouse",
    "Docker",
    "Kubernetes",
    "LLM-агенты",
    "System Design",
    "Code Review",
];

const STEPS = [
    {
        title: "Создайте вакансию",
        desc: "Стек, грейд и вилка — заполнение занимает две минуты. Кандидаты получают короткую ссылку вида /v/abc123.",
        img: "/3dModels/createVacancy.png",
        details: ["Вакансия сразу видна в базе кандидатов"],
    },
    {
        title: "Кандидат проходит ИИ-тест",
        desc: "10 вопросов под ваш стек и грейд: промпты для ИИ, ревью кода и стресс-тест. Вся сессия пишется на видео.",
        img: "/3dModels/AItest.png",
        details: ["Античит следит за фокусом вкладки, DevTools и копированием"],
    },
    {
        title: "Ручная модерация",
        desc: "Модератор открывает видео и смотрит только те секунды, которые античит или ИИ-судья отметили как подозрительные.",
        img: "/3dModels/Moderation.png",
        details: ["Решение по профилю — в течение суток"],
    },
    {
        title: "Вы получаете шортлист",
        desc: "Профили с баллами 0–100, грейдами и контактными данными, отсортированные под вашу вакансию.",
        img: "/3dModels/clearShortList.png",
        details: ["Контакты открываются за токены"],
    },
];

const DEV_STAGES = [
    {
        icon: Bot,
        title: "Промпты для ИИ",
        count: "5 вопросов",
        desc: "Пишете техническое задание для ИИ-копилота: ставите задачу, фиксируете ограничения и критерии приёмки.",
        img: "/3dModels/ai_logo.png",
    },
    {
        icon: Code2,
        title: "Ревью ИИ-кода",
        count: "3 вопроса",
        desc: "Находите скрытый дефект в реальном коде — с живым API библиотеки, а не из вакуума.",
        img: "/3dModels/frontend.png",
    },
    {
        icon: Flame,
        title: "Стресс-тест",
        count: "2 вопроса",
        desc: "Диагностируете аварию прода по сырым логам и разбираете вредный совет, который дал ИИ.",
        img: "/3dModels/steamLaptop.png",
    },
];

const DEV_RESULTS = [
    {
        icon: Gauge,
        title: "Балл 0–100",
        desc: "Сводная оценка по всем трём этапам собеседования.",
    },
    {
        icon: Star,
        title: "Грейд",
        desc: "Junior, Middle, Senior или Reject — по реальным ответам, с обоснованием в отчёте.",
    },
    {
        icon: Layers,
        title: "5 компетенций",
        desc: "Архитектура, понимание кода, работа с ИИ, adaptability и soft skills.",
    },
    {
        icon: MessageSquare,
        title: "Резюме от ИИ-судьи",
        desc: "Сильные стороны, пробелы и вердикт — готовый текст для HR.",
    },
    {
        icon: Clock,
        title: "Тайм-коды аномалий",
        desc: "Модератор видит только подозрительные секунды записи.",
    },
    {
        icon: ShieldCheck,
        title: "Профиль в базе",
        desc: "Компании находят вас через матчинг по семи осям.",
    },
];

const COMPETENCIES = [
    {
        icon: Brain,
        title: "Работа с ИИ",
        short: "Prompting",
        score: 78,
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
        score: 84,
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
        score: 91,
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
        score: 66,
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
        score: 72,
        desc: "Ясность изложения и умение объяснять сложное простыми словами — на языке выгод и рисков собеседника.",
        checks: [
            "Язык выгод и рисков вместо технических деталей",
            "Даёт альтернативу и собственную рекомендацию",
            "Укладывается в отведённое время",
        ],
    },
];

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

const WHY_US = [
    {
        icon: Brain,
        title: "ИИ-судья",
        desc: "Оценивает ход мыслей, а не совпадение с эталонным ответом. Фиксирует уточняющие вопросы и итерации работы с моделью.",
    },
    {
        icon: ShieldCheck,
        title: "4 уровня античита",
        desc: "Камера и микрофон пишутся всю сессию; DevTools, копирование и переключение вкладок блокируются.",
    },
    {
        icon: Database,
        title: "Матчинг по 7 осям",
        desc: "Стек, грейд, языки, вилка, GitHub, балл и soft skills. Компания видит только подходящих кандидатов.",
    },
    {
        icon: Lock,
        title: "Ручная модерация",
        desc: "Человек пересматривает только помеченные тайм-коды и принимает решение по профилю за сутки.",
    },
    {
        icon: Zap,
        title: "Результат за 3 дня",
        desc: "Тест занимает 45–60 минут, модерация — до суток. Шортлист готов на третий день.",
    },
    {
        icon: Users,
        title: "Реальные инженеры",
        desc: "Вайбкодеры не проходят ревью AI-кода. В базе только верифицированные профили.",
    },
];

// ── Примитивы ─────────────────────────────────────────────────────────────

// Сцена с мягким наклоном от курсора: максимум 4°, пружина без отскока.
function TiltScene({
    children,
    className = "",
}: {
    children: ReactNode;
    className?: string;
}) {
    const reduce = useReducedMotion();
    const mx = useMotionValue(0);
    const my = useMotionValue(0);
    const rx = useSpring(useTransform(my, [-0.5, 0.5], [4, -4]), {
        stiffness: 110,
        damping: 30,
    });
    const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-4, 4]), {
        stiffness: 110,
        damping: 30,
    });

    return (
        <div
            className={className}
            style={{ perspective: 1200 }}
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

// Параллакс при прокрутке: только transform, смещение до ±28px.
function ParallaxWrap({
    children,
    className = "",
    distance = 28,
}: {
    children: ReactNode;
    className?: string;
    distance?: number;
}) {
    const ref = useRef<HTMLDivElement | null>(null);
    const reduce = useReducedMotion();
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ["start end", "end start"],
    });
    const y = useTransform(scrollYProgress, [0, 1], [distance, -distance]);
    return (
        <div ref={ref} className={className}>
            <motion.div style={reduce ? undefined : { y }}>
                {children}
            </motion.div>
        </div>
    );
}

function SectionHead({ title, sub }: { title: string; sub?: string }) {
    return (
        <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT}
            variants={enterV}
            className="mb-10 md:mb-14"
        >
            <h2 className="max-w-[720px] font-heading text-[clamp(28px,3.8vw,46px)] font-extrabold leading-[1.08] tracking-[-0.02em] text-ink [text-wrap:balance]">
                {title}
            </h2>
            {sub && (
                <p className="mt-4 max-w-[62ch] text-[15.5px] md:text-[17px] leading-[1.6] text-ink-2">
                    {sub}
                </p>
            )}
        </motion.div>
    );
}

function PrimaryButton({
    children,
    onClick,
    className = "",
}: {
    children: ReactNode;
    onClick?: () => void;
    className?: string;
}) {
    return (
        <motion.button
            onClick={onClick}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.15, ease: EASE_OUT }}
            className={`inline-flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-accent px-8 font-heading text-[14.5px] font-semibold text-white transition-colors hover:bg-accent-2 ${className}`}
        >
            {children}
        </motion.button>
    );
}

function SecondaryButton({
    children,
    onClick,
    className = "",
}: {
    children: ReactNode;
    onClick?: () => void;
    className?: string;
}) {
    return (
        <motion.button
            onClick={onClick}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.15, ease: EASE_OUT }}
            className={`inline-flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-line bg-surface px-6 text-[14.5px] font-medium text-ink transition-colors hover:border-ink-4 ${className}`}
        >
            {children}
        </motion.button>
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
    // Одна оркестрированная входная сцена: заголовок → текст → кнопки → цифры.
    const chunk = (delay: number) => ({
        initial: reduce ? undefined : { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.5, delay, ease: EASE_OUT },
    });

    return (
        <section className="relative overflow-hidden pb-16 pt-10 md:pb-24 md:pt-16">
            <div className="mx-auto max-w-[1240px] px-4 md:px-8">
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-14">
                    <div>
                        <motion.h1
                            {...chunk(0)}
                            className="font-heading text-[clamp(40px,5.8vw,78px)] font-extrabold leading-[1.03] tracking-[-0.025em] text-ink [text-wrap:balance]"
                        >
                            Нанимайте только проверенных разработчиков
                        </motion.h1>
                        <motion.p
                            {...chunk(0.1)}
                            className="mt-6 max-w-[54ch] text-[16px] md:text-[18px] leading-[1.6] text-ink-2"
                        >
                            ИИ-интервью с античитом и записью видео: 10 вопросов
                            под ваш стек, отчёт с грейдом и пятью компетенциями.
                            Шортлист — на третий день после старта вакансии.
                        </motion.p>
                        <motion.div
                            {...chunk(0.2)}
                            className="mt-8 flex flex-col items-start gap-3 sm:flex-row"
                        >
                            <PrimaryButton onClick={goCompany}>
                                Нанять <ArrowRight size={16} />
                            </PrimaryButton>
                            <SecondaryButton onClick={goDev}>
                                Я разработчик
                            </SecondaryButton>
                        </motion.div>
                        <motion.div
                            {...chunk(0.3)}
                            className="mt-10 flex max-w-[520px] items-stretch divide-x divide-line border-y border-line"
                        >
                            {[
                                { v: "70%", l: "кандидатов отсеивается" },
                                { v: "3 дня", l: "до шортлиста" },
                                { v: "45 мин", l: "средний тест" },
                            ].map((s) => (
                                <div
                                    key={s.l}
                                    className="flex-1 py-3.5 pl-4 first:pl-0"
                                >
                                    <div className="font-heading text-[24px] md:text-[28px] font-extrabold leading-none tracking-[-0.02em] text-ink tabular-nums">
                                        {s.v}
                                    </div>
                                    <div className="mt-1.5 text-[13px] leading-snug text-ink-3">
                                        {s.l}
                                    </div>
                                </div>
                            ))}
                        </motion.div>
                    </div>

                    <motion.div
                        initial={
                            reduce
                                ? undefined
                                : { opacity: 0, y: 20, scale: 0.985 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{
                            duration: 0.6,
                            delay: 0.15,
                            ease: EASE_OUT,
                        }}
                    >
                        <ParallaxWrap className="relative mx-auto w-full max-w-[600px]">
                            <TiltScene>
                                <img
                                    src="/3dModels/ladingPeople.png"
                                    alt="Команда верифицированных разработчиков"
                                    loading="eager"
                                    decoding="async"
                                    className="w-full object-contain"
                                />
                            </TiltScene>
                        </ParallaxWrap>
                    </motion.div>
                </div>
            </div>
        </section>
    );
}

// ── Полоса актуального стека ──────────────────────────────────────────────

function StackStrip() {
    return (
        <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT}
            variants={enterV}
            className="border-y border-line bg-surface-2/50 py-4"
        >
            <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2.5 px-4 md:px-8">
                <span className="text-[13.5px] font-medium text-ink-3">
                    Вопросы генерируются под актуальный стек:
                </span>
                <span className="flex flex-wrap items-center gap-2">
                    {STACK_STRIP.map((t) => (
                        <span
                            key={t}
                            className="rounded-[8px] border border-line bg-surface px-3 py-1 text-[13px] font-medium text-ink-2"
                        >
                            {t}
                        </span>
                    ))}
                </span>
            </div>
        </motion.div>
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
            desc: "Быстро находить проверенных инженеров и не тратить 20 часов тимлида на первичные собеседования.",
            img: "/3dModels/economist.png",
        },
        {
            key: "developer" as const,
            icon: User,
            title: "Ищу работу",
            desc: "Попасть в базу верифицированных инженеров и получать предложения напрямую — без резюме.",
            img: "/3dModels/laptop_dev.png",
        },
    ];
    return (
        <section className="py-16 md:py-20">
            <div className="mx-auto max-w-[1240px] px-4 md:px-8">
                <SectionHead title="Кому это нужно" />
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={VIEWPORT}
                    variants={groupV}
                    className="grid grid-cols-1 gap-4 md:grid-cols-2"
                >
                    {roles.map((role) => {
                        const active = audience === role.key;
                        return (
                            <motion.button
                                key={role.key}
                                variants={enterV}
                                onClick={() => setAudience(role.key)}
                                aria-pressed={active}
                                className={`group flex cursor-pointer items-center gap-5 rounded-[14px] border p-5 text-left transition-colors duration-200 md:p-6 ${
                                    active
                                        ? "border-accent bg-surface"
                                        : "border-line bg-surface hover:border-ink-4"
                                }`}
                            >
                                <img
                                    src={role.img}
                                    alt=""
                                    aria-hidden
                                    loading="lazy"
                                    decoding="async"
                                    className="hidden h-[120px] w-[120px] shrink-0 object-contain transition-transform duration-300 group-hover:scale-[1.04] sm:block"
                                />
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
                                    <span className="block text-[14px] leading-[1.55] text-ink-3">
                                        {role.desc}
                                    </span>
                                    <span
                                        className={`mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold ${
                                            active
                                                ? "text-accent"
                                                : "text-ink-3"
                                        }`}
                                    >
                                        {active ? "Выбрано" : "Выбрать"}
                                    </span>
                                </span>
                            </motion.button>
                        );
                    })}
                </motion.div>
            </div>
        </section>
    );
}

// ── Метрики с 3D-моделью ──────────────────────────────────────────────────

function useCountUp(
    target: number,
    decimals: number,
    start: boolean,
    duration = 1400,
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
    const val = useCountUp(def.target, def.decimals, start, 1400, delay);
    const text = def.decimals
        ? val.toFixed(def.decimals)
        : String(Math.round(val));
    return (
        <button
            type="button"
            onClick={onSelect}
            aria-pressed={active}
            className="group flex w-full cursor-pointer flex-col items-start gap-1 border-t border-line bg-transparent py-5 pr-5 text-left outline-none"
        >
            <span
                className={`font-heading text-[clamp(32px,3.4vw,46px)] font-extrabold leading-none tracking-[-0.02em] tabular-nums transition-colors duration-200 ${
                    active ? "text-accent" : "text-ink group-hover:text-accent"
                }`}
            >
                {text}
                {def.suffix}
            </span>
            <span className="text-[14px] font-medium leading-snug text-ink-2">
                {def.label}
            </span>
            <span
                className={`mt-1.5 flex items-center gap-1.5 text-[12.5px] font-medium transition-colors ${
                    active ? "text-accent" : "text-ink-4 group-hover:text-ink-3"
                }`}
            >
                {active ? <Minus size={13} /> : <Plus size={13} />}
                {active ? "Свернуть" : "Откуда цифра"}
            </span>
        </button>
    );
}

function MetricsSection() {
    const ref = useRef<HTMLDivElement | null>(null);
    const inView = useInView(ref, { once: true, amount: 0.3 });
    const [sel, setSel] = useState<string | null>(null);
    const cur = METRICS.find((x) => x.key === sel) || null;

    return (
        <section className="border-t border-line py-16 md:py-24">
            <div className="mx-auto max-w-[1240px] px-4 md:px-8">
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
                    <ParallaxWrap
                        className="order-last lg:order-first"
                        distance={22}
                    >
                        <TiltScene className="mx-auto w-full max-w-[420px]">
                            <img
                                src="/3dModels/handShakes.png"
                                alt="Партнёрство и доверие"
                                loading="lazy"
                                decoding="async"
                                className="w-full object-contain"
                            />
                        </TiltScene>
                    </ParallaxWrap>

                    <div ref={ref}>
                        <SectionHead
                            title="Сколько экономит Верум"
                            sub="Нажмите на метрику — покажем, откуда берётся цифра."
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2">
                            {METRICS.map((d, i) => (
                                <MetricCell
                                    key={d.key}
                                    def={d}
                                    start={inView}
                                    delay={i * 100}
                                    active={sel === d.key}
                                    onSelect={() =>
                                        setSel((p) =>
                                            p === d.key ? null : d.key,
                                        )
                                    }
                                />
                            ))}
                        </div>
                        <div className="mt-4 min-h-[64px]">
                            <AnimatePresence mode="wait" initial={false}>
                                {cur ? (
                                    <motion.div
                                        key={cur.key}
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -8 }}
                                        transition={{
                                            duration: 0.2,
                                            ease: EASE_OUT,
                                        }}
                                        className="rounded-[12px] border border-line bg-surface-2 px-5 py-4"
                                    >
                                        <span className="font-heading text-[22px] font-extrabold leading-none text-ink tabular-nums">
                                            {cur.decimals
                                                ? cur.target.toFixed(
                                                      cur.decimals,
                                                  )
                                                : cur.target}
                                            {cur.suffix}
                                        </span>
                                        <span className="ml-3 text-[13.5px] font-semibold text-ink-3">
                                            {cur.label}
                                        </span>
                                        <p className="mt-2 max-w-[80ch] text-[14px] md:text-[15px] leading-[1.6] text-ink-2">
                                            {cur.why}
                                        </p>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="hint"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.15 }}
                                        className="flex h-full items-center px-1 text-[14px] text-ink-3"
                                    >
                                        Выберите метрику, чтобы увидеть расчёт
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

// ── Sticky-шоукейс: текст слева, крупная 3D-картинка справа ───────────────

interface ShowcaseItem {
    title: string;
    desc: string;
    img: string;
    meta?: string;
    icon?: typeof Bot;
}

function StickyShowcase({
    items,
    numbered = false,
}: {
    items: ShowcaseItem[];
    numbered?: boolean;
}) {
    const [active, setActive] = useState(0);
    const rowRefs = useRef<(HTMLDivElement | null)[]>([]);

    useEffect(() => {
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((e) => {
                    if (e.isIntersecting) {
                        const idx = rowRefs.current.indexOf(
                            e.target as HTMLDivElement,
                        );
                        if (idx >= 0) setActive(idx);
                    }
                });
            },
            { rootMargin: "-45% 0px -45% 0px" },
        );
        rowRefs.current.forEach((el) => el && io.observe(el));
        return () => io.disconnect();
    }, [items]);

    const cur = items[active];

    return (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-16">
            <div>
                {items.map((it, i) => (
                    <div
                        key={it.title}
                        ref={(el) => {
                            rowRefs.current[i] = el;
                        }}
                        className={`border-t border-line py-8 transition-opacity duration-300 md:py-10 ${
                            active === i ? "opacity-100" : "opacity-45"
                        }`}
                    >
                        <div className="mb-2.5 flex items-center gap-3">
                            {numbered && (
                                <span className="font-heading text-[15px] font-extrabold text-ink-4 tabular-nums">
                                    {String(i + 1).padStart(2, "0")}
                                </span>
                            )}
                            {it.icon && (
                                <it.icon
                                    size={18}
                                    className={
                                        active === i
                                            ? "text-accent"
                                            : "text-ink-3"
                                    }
                                />
                            )}
                            <h3 className="font-heading text-[19px] md:text-[22px] font-bold leading-tight tracking-[-0.01em] text-ink">
                                {it.title}
                            </h3>
                            {it.meta && (
                                <span className="ml-auto shrink-0 text-[13px] font-semibold text-accent">
                                    {it.meta}
                                </span>
                            )}
                        </div>
                        <img
                            src={it.img}
                            alt={it.title}
                            loading="lazy"
                            decoding="async"
                            className="mb-4 h-[180px] w-auto object-contain lg:hidden"
                        />
                        <p className="max-w-[58ch] text-[14.5px] md:text-[15.5px] leading-[1.6] text-ink-2">
                            {it.desc}
                        </p>
                    </div>
                ))}
                <div className="border-t border-line" />
            </div>

            <div className="hidden lg:block">
                <div className="sticky top-24">
                    <TiltScene className="relative mx-auto h-[440px] w-full max-w-[480px]">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.img
                                key={cur.img}
                                src={cur.img}
                                alt={cur.title}
                                loading="eager"
                                decoding="async"
                                initial={{ opacity: 0, y: 10, scale: 0.99 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.25, ease: EASE_OUT }}
                                className="absolute inset-0 m-auto h-full w-auto max-w-full object-contain"
                            />
                        </AnimatePresence>
                    </TiltScene>
                    <div className="mt-5 flex items-center justify-center gap-1.5">
                        {items.map((it, i) => (
                            <button
                                key={it.title}
                                type="button"
                                aria-label={it.title}
                                onClick={() => setActive(i)}
                                className={`h-1.5 cursor-pointer rounded-full transition-all duration-200 ${
                                    i === active
                                        ? "w-7 bg-accent"
                                        : "w-2.5 bg-line hover:bg-ink-4"
                                }`}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function StepsSection() {
    const items: ShowcaseItem[] = STEPS.map((s) => ({
        title: s.title,
        desc: s.desc,
        img: s.img,
    }));
    return (
        <section className="border-t border-line py-16 md:py-24">
            <div className="mx-auto max-w-[1240px] px-4 md:px-8">
                <SectionHead
                    title="От вакансии до финалиста — четыре шага"
                    sub="Прокручивайте страницу — картинка меняется вместе с активным шагом."
                />
                <StickyShowcase items={items} numbered />
            </div>
        </section>
    );
}

function StagesSection() {
    const items: ShowcaseItem[] = DEV_STAGES.map((s) => ({
        title: s.title,
        desc: s.desc,
        img: s.img,
        meta: s.count,
        icon: s.icon,
    }));
    return (
        <section className="border-t border-line py-16 md:py-24">
            <div className="mx-auto max-w-[1240px] px-4 md:px-8">
                <SectionHead
                    title="10 вопросов, три этапа, 45–60 минут"
                    sub="Тест под ваш стек и грейд: вопросы генерирует ИИ под актуальный стек, с записью видео и античитом."
                />
                <StickyShowcase items={items} />
            </div>
        </section>
    );
}

// ── Компетенции ───────────────────────────────────────────────────────────

const COMP_POS = [
    { x: 50, y: 8 },
    { x: 90, y: 38 },
    { x: 74, y: 84 },
    { x: 26, y: 84 },
    { x: 10, y: 38 },
];

function CompetenciesSection() {
    const [hover, setHover] = useState<number | null>(null);
    const reduce = useReducedMotion();
    const pt = (i: number) => {
        const v = COMPETENCIES[i].score / 100;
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
        <section className="border-t border-line py-16 md:py-24">
            <div className="mx-auto max-w-[1240px] px-4 md:px-8">
                <SectionHead
                    title="Пять компетенций в 100-балльной шкале"
                    sub="Наведите на узел — описание оси и то, что именно проверяет ИИ-судья. На графике пример профиля кандидата."
                />
                <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                    <div className="relative mx-auto aspect-square w-full max-w-[440px]">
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
                            <motion.polygon
                                points={poly}
                                fill="currentColor"
                                fillOpacity={0.14}
                                stroke="currentColor"
                                className="text-accent"
                                strokeWidth={1}
                                vectorEffect="non-scaling-stroke"
                                initial={
                                    reduce
                                        ? undefined
                                        : { opacity: 0, scale: 0.7 }
                                }
                                whileInView={{ opacity: 1, scale: 1 }}
                                viewport={VIEWPORT}
                                transition={{ duration: 0.7, ease: EASE_OUT }}
                                style={{ transformOrigin: "50px 50px" }}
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
                                aria-label={`${c.title}: ${c.score} из 100`}
                                onMouseEnter={() => setHover(i)}
                                onMouseLeave={() => setHover(null)}
                                onFocus={() => setHover(i)}
                                onBlur={() => setHover(null)}
                                className="absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center gap-1.5"
                                style={{
                                    left: `${COMP_POS[i].x}%`,
                                    top: `${COMP_POS[i].y}%`,
                                }}
                            >
                                <span
                                    className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors duration-200 ${
                                        hover === i
                                            ? "border-accent bg-accent text-white"
                                            : "border-line bg-surface text-ink-2"
                                    }`}
                                >
                                    <c.icon size={18} />
                                </span>
                                <span
                                    className={`whitespace-nowrap text-[13.5px] font-semibold tabular-nums ${
                                        hover === i ? "text-ink" : "text-ink-3"
                                    }`}
                                >
                                    {c.title} · {c.score}
                                </span>
                            </button>
                        ))}
                    </div>
                    <div className="flex min-h-[260px] items-center">
                        <AnimatePresence mode="wait" initial={false}>
                            {cur && hover !== null ? (
                                <motion.div
                                    key={cur.title}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{
                                        duration: 0.2,
                                        ease: EASE_OUT,
                                    }}
                                    className="w-full"
                                >
                                    <div className="mb-3 flex items-center gap-3">
                                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-line bg-surface-2 text-ink-2">
                                            <cur.icon size={20} />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <h3 className="font-heading text-[20px] md:text-[23px] font-bold leading-tight tracking-[-0.01em] text-ink">
                                                {cur.title}
                                            </h3>
                                            <div className="text-[13px] text-ink-4">
                                                {cur.short}
                                            </div>
                                        </div>
                                        <span className="font-heading text-[30px] font-extrabold tabular-nums text-accent">
                                            {cur.score}
                                        </span>
                                    </div>
                                    <p className="mb-4 max-w-[60ch] text-[15px] md:text-[16px] leading-[1.6] text-ink-2">
                                        {cur.desc}
                                    </p>
                                    <ul className="space-y-1.5">
                                        {cur.checks.map((ch) => (
                                            <li
                                                key={ch}
                                                className="flex items-start gap-2.5 text-[13.5px] leading-snug text-ink-3"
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
                                    transition={{ duration: 0.15 }}
                                    className="w-full text-[15px] leading-[1.6] text-ink-3"
                                >
                                    Наведите на узел паутины, чтобы увидеть
                                    описание компетенции и критерии оценки.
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

function PricingSection({ goCompany }: { goCompany: () => void }) {
    return (
        <section className="border-t border-line py-16 md:py-24">
            <div className="mx-auto max-w-[1240px] px-4 md:px-8">
                <SectionHead
                    title="Тарифы"
                    sub="Оплата за тесты и токены доступа к базе. Enterprise — безлимит и выделенный менеджер."
                />
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={VIEWPORT}
                    variants={groupV}
                    className="grid grid-cols-1 gap-4 md:grid-cols-3"
                >
                    {PRICING.map((plan) => (
                        <motion.div
                            key={plan.name}
                            variants={enterV}
                            whileHover={{ y: -4 }}
                            transition={{ duration: 0.2, ease: EASE_OUT }}
                            className={`flex flex-col rounded-[14px] p-6 md:p-7 ${
                                plan.featured
                                    ? "border-2 border-accent bg-surface"
                                    : "border border-line bg-surface"
                            }`}
                        >
                            <div className="mb-1 flex items-baseline justify-between gap-2">
                                <h3 className="font-heading text-[19px] font-bold text-ink">
                                    {plan.name}
                                </h3>
                                {plan.featured && (
                                    <span className="text-[12.5px] font-semibold text-accent">
                                        Популярный
                                    </span>
                                )}
                            </div>
                            <p className="text-[13.5px] text-ink-3">
                                {plan.desc}
                            </p>
                            <div className="mb-5 mt-4 font-heading text-[32px] font-extrabold tracking-[-0.02em] text-ink tabular-nums">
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
                                        <span className="text-[14px] leading-snug text-ink-2">
                                            {f}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            <button
                                onClick={goCompany}
                                className={`inline-flex h-[44px] cursor-pointer items-center justify-center rounded-[10px] font-heading text-[13.5px] font-semibold transition-colors ${
                                    plan.featured
                                        ? "bg-accent text-white hover:bg-accent-2"
                                        : "border border-line bg-surface-2 text-ink hover:border-ink-4"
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

// ── Калькулятор найма ─────────────────────────────────────────────────────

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
        <div className="rounded-[12px] border border-line bg-surface-2 p-4 md:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[13px] font-semibold text-ink-2">
                    <Banknote size={15} className="text-ink-3" /> Стоимость
                    найма
                </span>
                <div className="flex gap-1.5">
                    {(["Junior", "Middle", "Senior"] as const).map((g) => (
                        <button
                            key={g}
                            onClick={() => setGrade(g)}
                            aria-pressed={grade === g}
                            className={`cursor-pointer rounded-[8px] px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                                grade === g
                                    ? "bg-accent text-white"
                                    : "border border-line bg-surface text-ink-3 hover:text-ink"
                            }`}
                        >
                            {g}
                        </button>
                    ))}
                </div>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-[10px] border border-line bg-surface px-3.5 py-2.5">
                    <div className="mb-1 text-[12.5px] text-ink-4">
                        Через Верум
                    </div>
                    <div className="font-heading text-[17px] font-extrabold leading-none tabular-nums">
                        {verum.toLocaleString("ru-RU")} ₽
                    </div>
                </div>
                <div className="rounded-[10px] border border-line bg-surface px-3.5 py-2.5">
                    <div className="mb-1 text-[12.5px] text-ink-4">
                        Обычный скрининг
                    </div>
                    <div className="font-heading text-[17px] font-extrabold leading-none text-ink-3 tabular-nums">
                        {usual.toLocaleString("ru-RU")} ₽
                    </div>
                </div>
                <div className="rounded-[10px] border border-accent bg-surface px-3.5 py-2.5">
                    <div className="mb-1 text-[12.5px] text-accent">
                        Экономия
                    </div>
                    <div className="font-heading text-[17px] font-extrabold leading-none text-accent tabular-nums">
                        ≈{save.toLocaleString("ru-RU")} ₽
                    </div>
                </div>
            </div>
            <p className="mt-2.5 max-w-[80ch] text-[12.5px] leading-[1.55] text-ink-3">
                Час тимлида = зарплата грейда / 160; токен ≈ 3 ₽; Верум ≈ 2 часа
                + контакт, обычный скрининг ≈ 20 часов и 12–17 дней.
            </p>
        </div>
    );
}

// ── Два способа закрыть вакансию ──────────────────────────────────────────

function MethodsSection() {
    const methods: {
        label: string;
        title: string;
        desc: string;
        img: string;
        points?: string[];
        calc?: boolean;
    }[] = [
        {
            label: "Способ 1",
            title: "Свой кандидат",
            desc: "Нашли человека сами — отправьте ссылку на тест. Он пройдёт его заново под вашу вакансию: без резюме, созвонов и лишних кругов.",
            img: "/3dModels/Integration.png",
            points: [
                "Ссылка на тест под вашу вакансию",
                "Отчёт и грейд так же, как для базы",
                "Модерация и античит включены",
            ],
        },
        {
            label: "Способ 2",
            title: "Из базы Верум",
            desc: "Алгоритм подбирает инженеров под вашу вакансию по семи осям матчинга. Вы открываете контакты только тех, кто подошёл.",
            img: "/3dModels/bdVacancy.png",
            calc: true,
        },
    ];
    return (
        <section className="border-t border-line py-16 md:py-24">
            <div className="mx-auto max-w-[1240px] px-4 md:px-8">
                <SectionHead
                    title="Два способа закрыть вакансию"
                    sub="В обоих вариантах — ИИ-тест, ручная модерация и отчёт с грейдом."
                />
                <div className="space-y-14 md:space-y-20">
                    {methods.map((m) => (
                        <motion.div
                            key={m.label}
                            initial="hidden"
                            whileInView="visible"
                            viewport={VIEWPORT}
                            variants={enterV}
                            className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-14"
                        >
                            <div>
                                <div className="mb-2 text-[13px] font-semibold text-ink-4">
                                    {m.label}
                                </div>
                                <h3 className="font-heading text-[24px] md:text-[30px] font-extrabold leading-tight tracking-[-0.02em] text-ink">
                                    {m.title}
                                </h3>
                                <p className="mt-3 max-w-[56ch] text-[15px] md:text-[16.5px] leading-[1.6] text-ink-2">
                                    {m.desc}
                                </p>
                                {m.points && (
                                    <ul className="mt-5 space-y-2.5">
                                        {m.points.map((p) => (
                                            <li
                                                key={p}
                                                className="flex items-start gap-2.5 text-[14px] leading-snug text-ink-2"
                                            >
                                                <Check
                                                    size={15}
                                                    className="mt-[3px] shrink-0 text-accent"
                                                />
                                                {p}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                {m.calc && (
                                    <div className="mt-6 max-w-[560px]">
                                        <HireCalc />
                                    </div>
                                )}
                            </div>
                            <ParallaxWrap className="w-full" distance={18}>
                                <TiltScene className="group mx-auto h-[260px] w-full max-w-[460px] md:h-[320px]">
                                    <img
                                        src={m.img}
                                        alt={m.title}
                                        loading="lazy"
                                        decoding="async"
                                        className="absolute inset-0 m-auto h-full w-auto max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                                    />
                                </TiltScene>
                            </ParallaxWrap>
                        </motion.div>
                    ))}
                </div>

                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={VIEWPORT}
                    variants={groupV}
                    className="mt-16 border-t border-line pt-10"
                >
                    <h3 className="mb-6 font-heading text-[18px] md:text-[20px] font-bold text-ink">
                        Матчинг по семи осям
                    </h3>
                    <div className="grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
                        {MATCHING_AXES.map((a) => (
                            <motion.div key={a.title} variants={enterV}>
                                <div className="text-[14px] font-semibold text-ink">
                                    {a.title}
                                </div>
                                <div className="mt-0.5 text-[13px] leading-snug text-ink-3">
                                    {a.desc}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </motion.div>
            </div>
        </section>
    );
}

// ── Почему Верум ──────────────────────────────────────────────────────────

function WhySection() {
    return (
        <section className="border-t border-line py-16 md:py-24">
            <div className="mx-auto max-w-[1240px] px-4 md:px-8">
                <SectionHead title="Технология, которая заменяет 20 часов собеседований" />
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={VIEWPORT}
                    variants={groupV}
                    className="grid grid-cols-1 gap-x-12 sm:grid-cols-2"
                >
                    {WHY_US.map((f) => (
                        <motion.div
                            key={f.title}
                            variants={enterV}
                            className="flex items-start gap-4 border-t border-line py-6"
                        >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-line bg-surface-2 text-ink-2">
                                <f.icon size={18} />
                            </span>
                            <div className="min-w-0">
                                <h3 className="font-heading text-[16.5px] font-bold text-ink">
                                    {f.title}
                                </h3>
                                <p className="mt-1 max-w-[56ch] text-[14px] leading-[1.55] text-ink-3">
                                    {f.desc}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}

// ── Результаты для разработчика ───────────────────────────────────────────

function DevResultsSection() {
    return (
        <section className="border-t border-line py-16 md:py-24">
            <div className="mx-auto max-w-[1240px] px-4 md:px-8">
                <SectionHead
                    title="Что вы получаете после теста"
                    sub="Профиль с баллами остаётся в базе: компании находят вас сами."
                />
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={VIEWPORT}
                    variants={groupV}
                    className="grid grid-cols-1 gap-x-12 sm:grid-cols-2 lg:grid-cols-3"
                >
                    {DEV_RESULTS.map((r) => (
                        <motion.div
                            key={r.title}
                            variants={enterV}
                            className="flex items-start gap-3.5 border-t border-line py-6"
                        >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-line bg-surface-2 text-ink-2">
                                <r.icon size={18} />
                            </span>
                            <div className="min-w-0">
                                <h3 className="font-heading text-[16px] font-bold text-ink">
                                    {r.title}
                                </h3>
                                <p className="mt-1 text-[13.5px] leading-[1.55] text-ink-3">
                                    {r.desc}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}

// ── CTA ───────────────────────────────────────────────────────────────────

function DevCtaSection({ goDev }: { goDev: () => void }) {
    return (
        <section className="border-t border-line py-16 md:py-24">
            <div className="mx-auto max-w-[1240px] px-4 md:px-8">
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={VIEWPORT}
                    variants={enterV}
                    className="rounded-[16px] border border-line bg-surface p-6 md:p-10"
                >
                    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2">
                        <div>
                            <h2 className="max-w-[20ch] font-heading text-[clamp(26px,3.2vw,40px)] font-extrabold leading-[1.08] tracking-[-0.02em] text-ink [text-wrap:balance]">
                                Хотите в базу проверенных инженеров?
                            </h2>
                            <div className="mt-6">
                                <PrimaryButton onClick={goDev}>
                                    Пройти тест <ArrowRight size={16} />
                                </PrimaryButton>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                            {[
                                "Бесплатное прохождение теста",
                                "Верифицированный профиль в базе",
                                "Прямые контакты с компаниями",
                                "Никаких резюме и самопрезентаций",
                            ].map((item) => (
                                <div
                                    key={item}
                                    className="flex items-start gap-2.5 border-t border-line py-3.5"
                                >
                                    <Check
                                        size={14}
                                        className="mt-[3px] shrink-0 text-accent"
                                    />
                                    <span className="text-[14px] leading-snug text-ink-2">
                                        {item}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}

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
        <section ref={ref} className="border-t border-line py-20 md:py-28">
            <div className="mx-auto max-w-[900px] px-4 text-center md:px-8">
                <motion.h2
                    initial={{ opacity: 0, y: 14 }}
                    animate={inView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.45, ease: EASE_OUT }}
                    className="font-heading text-[clamp(30px,4.6vw,58px)] font-extrabold leading-[1.05] tracking-[-0.025em] text-ink [text-wrap:balance]"
                >
                    {audience === "company"
                        ? "Перестаньте тратить часы на собеседования"
                        : "Получите верифицированный профиль за 45 минут"}
                </motion.h2>
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={inView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.4, delay: 0.1, ease: EASE_OUT }}
                    className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
                >
                    {audience === "company" ? (
                        <>
                            <PrimaryButton onClick={goCompany}>
                                Подключить компанию <ArrowRight size={16} />
                            </PrimaryButton>
                            <SecondaryButton
                                onClick={() => setAudience("developer")}
                            >
                                Я разработчик
                            </SecondaryButton>
                        </>
                    ) : (
                        <>
                            <PrimaryButton onClick={goDev}>
                                Пройти тест <ArrowRight size={16} />
                            </PrimaryButton>
                            <SecondaryButton
                                onClick={() => setAudience("company")}
                            >
                                Я компания
                            </SecondaryButton>
                        </>
                    )}
                </motion.div>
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
        <MotionConfig reducedMotion="user">
            <div className="w-full bg-bg text-ink font-sans">
                <Hero goCompany={goCompany} goDev={goDev} />
                <StackStrip />
                <RolePicker audience={audience} setAudience={setAudience} />

                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={audience}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: EASE_OUT }}
                    >
                        {audience === "company" ? (
                            <>
                                <MetricsSection />
                                <StepsSection />
                                <CompetenciesSection />
                                <PricingSection goCompany={goCompany} />
                                <MethodsSection />
                                <WhySection />
                            </>
                        ) : (
                            <>
                                <StagesSection />
                                <CompetenciesSection />
                                <DevResultsSection />
                                <DevCtaSection goDev={goDev} />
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
        </MotionConfig>
    );
}
