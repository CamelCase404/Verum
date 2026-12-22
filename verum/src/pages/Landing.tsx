import { motion, AnimatePresence, useInView } from "framer-motion";
import {
    useState,
    useEffect,
    useRef,
    type ReactNode,
    type TouchEvent as ReactTouchEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";
import {
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    ShieldCheck,
    FileText,
    Search,
    CheckCircle2,
    Brain,
    Eye,
    XCircle,
    Check,
    Database,
    Clock,
    TrendingUp,
    Wallet,
    Users,
    Code2,
    Lock,
    Zap,
    Gauge,
    Target,
    Sparkles,
    MessageSquare,
    Star,
    Code,
    Layers,
    ExternalLink,
    UserPlus,
    Timer,
    ClipboardCheck,
    UserCheck,
    Building2,
    User,
    Route,
    CircleDollarSign,
    Scale,
    Award,
    AlertCircle,
    Github,
    Banknote,
    Plus,
    Minus,
    MousePointerClick,
    ChevronDown,
} from "lucide-react";

const ALL_3D_IMGS = [
    "/3dModels/economist.png",
    "/3dModels/laptop_dev.png",
    "/3dModels/ladingPeople.png",
    "/3dModels/handShakes.png",
    "/3dModels/createVacancy.png",
    "/3dModels/AItest.png",
    "/3dModels/Moderation.png",
    "/3dModels/clearShortList.png",
    "/3dModels/ai_logo.png",
    "/3dModels/frontend.png",
    "/3dModels/steamLaptop.png",
];
if (typeof window !== "undefined") {
    ALL_3D_IMGS.forEach((src) => {
        const im = new Image();
        im.decoding = "async";
        im.src = src;
    });
}

function useSwipe(onNext: () => void, onPrev: () => void) {
    const st = useRef<{ x: number; y: number; t: number } | null>(null);
    const onTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
        const t = e.touches[0];
        st.current = { x: t.clientX, y: t.clientY, t: Date.now() };
    };
    const onTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
        const s0 = st.current;
        st.current = null;
        if (!s0) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - s0.x;
        const dy = t.clientY - s0.y;
        if (
            Math.abs(dx) > 42 &&
            Math.abs(dx) > Math.abs(dy) * 1.25 &&
            Date.now() - s0.t < 900
        ) {
            if (dx < 0) onNext();
            else onPrev();
        }
    };
    return { onTouchStart, onTouchEnd };
}

const EASE = [0.16, 0.84, 0.44, 1] as const;
const fadeUp = {
    hidden: { opacity: 0, y: 14 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.45, ease: "easeOut" },
    },
};
const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.06, delayChildren: 0.04 },
    },
};
const viewportConfig = {
    once: true,
    amount: 0.15,
    margin: "0px 0px -60px 0px",
};

function SectionDivider({ icon: Icon }: { icon: any }) {
    return (
        <div className="relative pt-10 md:pt-14 pb-5 md:pb-7 flex items-center justify-center">
            <div className="max-w-[1360px] mx-auto px-3 md:px-5 lg:px-8 w-full flex items-center gap-6">
                <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.8, ease: EASE }}
                    className="flex-1 h-px bg-line-2 origin-right"
                />
                <motion.div
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.4, delay: 0.15 }}
                    className="relative w-10 h-10 rounded-full bg-surface border border-line flex items-center justify-center text-accent shrink-0"
                >
                    <Icon size={18} />
                </motion.div>
                <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.8, ease: EASE }}
                    className="flex-1 h-px bg-line-2 origin-left"
                />
            </div>
        </div>
    );
}

function AccentTitle({ children }: { children: ReactNode }) {
    return (
        <h2 className="font-heading text-[clamp(28px,3.5vw,42px)] font-bold leading-tight text-ink mb-4">
            {children}
        </h2>
    );
}

const METRICS = [
    { value: "70%", label: "Кандидатов отсеивается", icon: XCircle },
    { value: "3 дня", label: "До шортлиста", icon: Clock },
    { value: "80%", label: "Экономии времени", icon: TrendingUp },
    { value: "1.5 млн ₽", label: "Экономия в год", icon: Wallet },
];

const STEPS = [
    {
        num: "01",
        title: "Создайте вакансию",
        desc: "Укажите стек, грейд и вилку. Получите ссылку.",
        icon: FileText,
    },
    {
        num: "02",
        title: "ИИ-тест кандидата",
        desc: "12 вопросов с записью экрана и античитом.",
        icon: Search,
    },
    {
        num: "03",
        title: "Ручная модерация",
        desc: "Проверка видео по тайм-кодам аномалий.",
        icon: Eye,
    },
    {
        num: "04",
        title: "Чистый шортлист",
        desc: "Готовые профили с баллами и контактами.",
        icon: CheckCircle2,
    },
];

const COMPETENCIES = [
    {
        icon: Brain,
        title: "Работа с ИИ (Prompting)",
        short: "Prompting",
        tone: "#9B7BE8",
        weight: 24,
        desc: "Умение формулировать промпты, задавать контекст и управлять ИИ-генерацией так, чтобы результат можно было принять.",
        ask: "Спроектируй идемпотентный обработчик платёжных вебхуков. Напиши ТЗ для ИИ-копилота.",
        sample: [
            "Роль: senior backend-инженер.",
            "Контекст: Stripe webhook, доставка at-least-once, Postgres.",
            "Ограничения: p99 < 120 мс, без распределённых блокировок.",
            "Критерии приёмки: повторная доставка не создаёт двойного",
            "списания; обязателен тест на дубль по event_id.",
            "Формат: код + короткий разбор граничных случаев.",
        ],
        checks: [
            "Явные ограничения и критерии приёмки",
            "Контекст стека, нагрузки и гарантий доставки",
            "Итерации: что правишь после первого ответа модели",
        ],
        redflag:
            "«Сделай обработчик вебхука» — без контекста, ограничений и способа проверить результат.",
    },
    {
        icon: Layers,
        title: "Архитектура",
        short: "System design",
        tone: "#4CC9E8",
        weight: 22,
        desc: "Проектирование систем, выбор паттернов и честное обоснование trade-offs вместо перечисления модных технологий.",
        ask: "Сервис отчётов тормозит на 40 млн строк. Предложи архитектуру и обоснуй компромиссы.",
        sample: [
            "OLTP Postgres → CDC → ClickHouse для агрегатов.",
            "Горячие срезы: Redis, TTL 60 с, инвалидация по ключу.",
            "Отчёт дольше 30 с → async-job + webhook о готовности.",
            "Trade-off: eventual consistency до 5 с — приемлемо",
            "для аналитики, недопустимо для баланса счёта.",
            "Миграция: dual-write неделю, сверка, переключение чтения.",
        ],
        checks: [
            "Обоснование выбора под конкретную боль",
            "Явные trade-offs и границы согласованности",
            "План миграции без простоя",
        ],
        redflag:
            "«Добавим Kafka и микросервисы» — без объяснения, какую проблему это решает.",
    },
    {
        icon: Code,
        title: "Понимание кода",
        short: "Code audit",
        tone: "#E8B54B",
        weight: 22,
        desc: "Аудит AI-кода: поиск галлюцинаций, гонок и скрытых дефектов, которые спокойно проходят линтер и тесты.",
        ask: "ИИ написал функцию перевода денег между счетами. Найди скрытый дефект.",
        sample: [
            "const bal = await getBalance(from);  // чтение вне транзакции",
            "if (bal < amount) throw new Error('insufficient');",
            "await debit(from, amount);",
            "await credit(to, amount);",
            "",
            "// Два параллельных запроса читают один и тот же баланс",
            "// → двойное списание. Фикс: транзакция + SELECT FOR UPDATE.",
        ],
        checks: [
            "Находит race condition, а не только стиль",
            "Описывает сценарий воспроизведения",
            "Предлагает корректный фикс, а не косметическую правку",
        ],
        redflag:
            "«Код выглядит нормально, тесты же проходят» — дефект не ловится однопоточным тестом.",
    },
    {
        icon: Target,
        title: "Adaptability",
        short: "Incident",
        tone: "#D6453C",
        weight: 18,
        desc: "Скорость реакции на инциденты и работа под давлением без слепого следования вредным советам ИИ.",
        ask: "Прод лежит: 503 на 40% запросов. ИИ советует отключить таймауты. Твои действия?",
        sample: [
            "1. Стоп-кран: откат последнего релиза — 2 минуты.",
            "2. Смотрю RED-метрики и логи по trace_id.",
            "3. Таймауты НЕ отключаю: они удерживают пул живым,",
            "   без них отказ станет каскадным.",
            "4. Гипотеза: пул БД исчерпан → лимит + circuit breaker.",
            "5. Постмортем с таймлайном и владельцем действия.",
        ],
        checks: [
            "Сначала стабилизация, потом поиск причины",
            "Аргументированный отказ от вредного совета ИИ",
            "Гипотезы проверяются метриками, а не интуицией",
        ],
        redflag:
            "«Отключу таймауты, как советует модель» — усугубит каскадный отказ и продлит простой.",
    },
    {
        icon: MessageSquare,
        title: "Soft skills",
        short: "Communication",
        tone: "#5FD08A",
        weight: 14,
        desc: "Ясность изложения и умение объяснять сложное простыми словами — на языке выгод и рисков собеседника.",
        ask: "Объясни продакту, почему релиз сдвигается на неделю. У тебя 60 секунд.",
        sample: [
            "«Сейчас платёжный путь теряет 3 операции из 1000.",
            "Неделя работы закрывает риск возврата денег клиентам.",
            "Альтернатива — выпустить сегодня и потерять около",
            "180 тыс ₽ на спорных транзакциях за месяц.",
            "Рекомендую неделю. Промежуточный результат покажу",
            "в четверг на стенде».",
        ],
        checks: [
            "Язык выгод и рисков вместо технических деталей",
            "Даёт альтернативу и собственную рекомендацию",
            "Укладывается в отведённое время",
        ],
        redflag:
            "«Там рефакторинг легаси, сложно объяснить» — перекладывание непонимания на собеседника.",
    },
];

const MATCHING = [
    {
        icon: Layers,
        title: "Стек",
        desc: "Полное совпадение или пересечение по ключевым технологиям.",
    },
    {
        icon: Award,
        title: "Грейд",
        desc: "Точное попадание или разница в одну ступень.",
    },
    {
        icon: Code2,
        title: "Языки",
        desc: "Пересечение языков кандидата и требований вакансии.",
    },
    {
        icon: Banknote,
        title: "Зарплата",
        desc: "Ожидания кандидата вписываются в вилку вакансии.",
    },
    {
        icon: Github,
        title: "GitHub",
        desc: "Активность, звёзды репозиториев и реальный код.",
    },
    {
        icon: Gauge,
        title: "Балл теста",
        desc: "Итоговый балл 0–100 по результатам ИИ-интервью.",
    },
    {
        icon: Users,
        title: "Soft skills",
        desc: "Оценка коммуникабельности и умения работать в команде.",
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

const WHY_US = [
    {
        icon: Brain,
        title: "ИИ-судья",
        desc: "Оценивает архитектурное мышление и работу с кодом.",
    },
    {
        icon: ShieldCheck,
        title: "4 уровня античита",
        desc: "Камера, микрофон, фокус, блокировка DevTools.",
    },
    {
        icon: Database,
        title: "Матчинг по 7 осям",
        desc: "Стек, грейд, зарплата, GitHub, soft skills.",
    },
    {
        icon: Lock,
        title: "Ручная модерация",
        desc: "Каждый профиль проверяется человеком.",
    },
    {
        icon: Zap,
        title: "Результат за 3 дня",
        desc: "Вместо 2–3 недель скрининга.",
    },
    {
        icon: Users,
        title: "Реальные инженеры",
        desc: "Вайбкодеры отсеиваются на этапе теста.",
    },
];

const TEST_STAGES = [
    {
        num: "01",
        title: "AI-Driven Prompting",
        desc: "Написание ТЗ для ИИ-копилота под Highload",
        time: "15 мин",
        icon: Brain,
    },
    {
        num: "02",
        title: "Ревью ИИ-кода",
        desc: "Поиск скрытого бага в коде от нейросети",
        time: "10 мин",
        icon: Code,
    },
    {
        num: "03",
        title: "Стресс-тест",
        desc: "Диагностика аварии по логам и отказ от плохого совета ИИ",
        time: "10 мин",
        icon: AlertCircle,
    },
    {
        num: "04",
        title: "Reverse Engineering",
        desc: "Промпт для рефакторинга легаси-кода",
        time: "10 мин",
        icon: Code2,
    },
];

const TEST_RESULTS = [
    {
        icon: Gauge,
        title: "Итоговый балл 0–100",
        desc: "Сводная оценка по всем 5 этапам собеседования.",
    },
    {
        icon: Star,
        title: "Грейд кандидата",
        desc: "Junior, Middle, Senior или Reject — по реальным ответам.",
    },
    {
        icon: Layers,
        title: "Разбивка по компетенциям",
        desc: "5 осей: архитектура, код, работа с ИИ, adaptability, soft skills.",
    },
    {
        icon: MessageSquare,
        title: "Резюме и рекомендация",
        desc: "Текст от ИИ-судьи: сильные стороны, пробелы, вердикт.",
    },
    {
        icon: Clock,
        title: "Тайм-коды аномалий",
        desc: "Модератор видит только подозрительные секунды.",
    },
];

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
        desc: "Алгоритм подбирает инженеров по семи осям матчинга, вы открываете контакты только тех, кто подошёл. Ниже — справка, сколько стоит найм и сколько вы экономите.",
        img: "/3dModels/bdVacancy.png",
    },
];

const TOKEN_COSTS = [
    { grade: "Junior", tokens: "100 токенов" },
    { grade: "Middle", tokens: "200 токенов" },
    { grade: "Senior", tokens: "350 токенов" },
];

const PRELOAD_IMGS = [
    "/3dModels/ai_logo.png",
    "/3dModels/frontend.png",
    "/3dModels/steamLaptop.png",
    "/3dModels/economist.png",
    "/3dModels/laptop_dev.png",
];
if (typeof window !== "undefined")
    PRELOAD_IMGS.forEach((src) => {
        const im = new Image();
        im.src = src;
    });

const SLOTS = [
    { word: "Нанимайте", tail: " только проверенных разработчиков" },
    { word: "Проверяйте", tail: " кандидатов перед собеседованием" },
    { word: "Экономьте", tail: " время на поиск проверенных разработчиков" },
    { word: "Отбирайте", tail: " лучших инженеров автоматически" },
    { word: "Находите", tail: " инженеров, которым можно доверять" },
];

function SlotHeadline() {
    const [i, setI] = useState(0);
    useEffect(() => {
        const t = window.setInterval(
            () => setI((x) => (x + 1) % SLOTS.length),
            1600,
        );
        return () => window.clearInterval(t);
    }, []);
    const cur = SLOTS[i];
    return (
        <span className="inline">
            <AnimatePresence mode="wait">
                <motion.span
                    key={i}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="inline-block"
                >
                    <span className="text-accent">{cur.word}</span>
                    <span className="text-ink">{cur.tail}</span>
                </motion.span>
            </AnimatePresence>
        </span>
    );
}

const WHEEL_H = 112;
const WHEEL_ROWS = 5;
const WHEEL_ITEM = WHEEL_H - 16;

const RESULT_DETAILS: Record<string, string[]> = {
    "Итоговый балл 0–100": [
        "Сравнение с базой по грейдам",
        "Динамика по каждому этапу",
    ],
    "Грейд кандидата": [
        "Junior / Middle / Senior / Reject",
        "Обоснование грейда в отчёте",
    ],
    "Разбивка по компетенциям": [
        "Архитектура, код, работа с ИИ",
        "Adaptability и soft skills",
    ],
    "Резюме и рекомендация": [
        "Сильные стороны и пробелы",
        "Готовый текст для HR",
    ],
    "Тайм-коды аномалий": [
        "Метки подозрительных секунд",
        "Модератор смотрит только их",
    ],
};

function ResultsWheel() {
    const n = TEST_RESULTS.length;
    const [active, setActive] = useState(0);
    const [paused, setPaused] = useState(false);
    const wheelRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (paused) return;
        const t = window.setInterval(() => setActive((a) => (a + 1) % n), 3200);
        return () => window.clearInterval(t);
    }, [paused, n]);

    useEffect(() => {
        const el = wheelRef.current;
        if (!el) return;
        const h = (e: WheelEvent) => {
            const atStart = active === 0;
            const atEnd = active === n - 1;
            if ((atEnd && e.deltaY > 0) || (atStart && e.deltaY < 0)) return;
            if (Math.abs(e.deltaY) < 10) return;
            e.preventDefault();
            setActive((a) =>
                Math.min(n - 1, Math.max(0, a + (e.deltaY > 0 ? 1 : -1))),
            );
        };
        el.addEventListener("wheel", h, { passive: false });
        return () => el.removeEventListener("wheel", h);
    }, [active, n]);

    const cur = TEST_RESULTS[active];
    const swipe = useSwipe(
        () => setActive((a) => (a + 1) % n),
        () => setActive((a) => (a - 1 + n) % n),
    );

    return (
        <div
            {...swipe}
            className="touch-pan-y grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
        >
            <div
                ref={wheelRef}
                className="relative mx-auto w-full max-w-[460px] select-none"
            >
                <div className="pointer-events-none absolute inset-x-0 -top-6 z-10 h-24 bg-gradient-to-b from-bg via-bg/70 to-transparent" />
                <div className="pointer-events-none absolute inset-x-0 -bottom-6 z-10 h-24 bg-gradient-to-t from-bg via-bg/70 to-transparent" />
                <div
                    className="relative overflow-hidden"
                    style={{ height: WHEEL_H * WHEEL_ROWS }}
                >
                    {TEST_RESULTS.map((f, i) => {
                        let off = (i - active) % n;
                        if (off > n / 2) off -= n;
                        if (off < -n / 2) off += n;
                        const visible = Math.abs(off) <= 2;
                        return (
                            <motion.button
                                key={i}
                                type="button"
                                onClick={() => setActive(i)}
                                className={`absolute inset-x-0 flex items-center gap-4 px-5 rounded-[14px] text-left border transition-colors ${off === 0 ? "bg-surface-2 border-line" : "border-transparent"}`}
                                style={{ height: WHEEL_ITEM, top: 8 }}
                                animate={{
                                    y: (WHEEL_ROWS / 2 - 0.5 + off) * WHEEL_H,
                                    opacity: visible
                                        ? off === 0
                                            ? 1
                                            : Math.abs(off) === 1
                                              ? 0.55
                                              : 0.25
                                        : 0,
                                    scale: off === 0 ? 1 : 0.96,
                                }}
                                transition={{
                                    type: "spring",
                                    stiffness: 260,
                                    damping: 26,
                                }}
                            >
                                <div
                                    className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${off === 0 ? "bg-accent text-white" : "bg-accent/10 text-accent"}`}
                                >
                                    <f.icon size={22} />
                                </div>
                                <div
                                    className={`font-heading font-bold ${off === 0 ? "text-[18px] text-ink" : "text-[15px] text-ink-3"}`}
                                >
                                    {f.title}
                                </div>
                            </motion.button>
                        );
                    })}
                </div>
                <div className="mt-4 text-center text-[12px] text-ink-4">
                    Крути колесо мышью или кликай по пунктам
                </div>
            </div>

            <div className="flex items-center">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={active}
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -24 }}
                        transition={{ duration: 0.28, ease: "easeOut" }}
                        className="w-full"
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-12 h-12 rounded-lg bg-accent/10 flex items-center justify-center text-accent">
                                <cur.icon size={24} />
                            </div>
                            <h3 className="font-heading text-[24px] md:text-[28px] font-bold text-ink">
                                {cur.title}
                            </h3>
                        </div>
                        <p className="text-[17px] md:text-[20px] text-ink-2 leading-relaxed mb-5">
                            {cur.desc}
                        </p>
                        <ul className="space-y-2 mb-6">
                            {(RESULT_DETAILS[cur.title] || []).map((d, i) => (
                                <li
                                    key={i}
                                    className="flex items-start gap-2.5"
                                >
                                    <Check
                                        size={14}
                                        className="text-accent shrink-0 mt-1"
                                    />
                                    <span className="text-[15px] md:text-[16px] text-ink-3">
                                        {d}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        <div className="flex items-center gap-2">
                            {TEST_RESULTS.map((_, i) => (
                                <button
                                    key={i}
                                    aria-label={`пункт ${i + 1}`}
                                    onClick={() => setActive(i)}
                                    className={`h-1.5 rounded-full transition-all ${i === active ? "w-8 bg-accent" : "w-3 bg-line hover:bg-ink-4"}`}
                                />
                            ))}
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
}

const STAGE_IMGS = [
    "/3dModels/ai_logo.png",
    "/3dModels/frontend.png",
    "/3dModels/steamLaptop.png",
];
const STAGE_DETAILS: string[][] = [
    [
        "Формулируешь ТЗ с ограничениями и критериями приёмки",
        "Проверяем точность промпта и качество итераций",
    ],
    [
        "Ищешь скрытый баг и галлюцинации нейросети",
        "Обосновываешь правки, как на реальном code review",
    ],
    [
        "Диагностика аварии по сырым логам под таймером",
        "Отказ от вредного совета ИИ с объяснением",
    ],
];
const STAGES = TEST_STAGES.slice(0, 3).map((st, i) => ({
    ...st,
    img: STAGE_IMGS[i],
    num: String(parseInt(st.num, 10)),
    details: STAGE_DETAILS[i],
}));
const STAGES_N = STAGES.length;

function StagesShowcase() {
    const [idx, setIdx] = useState(0);
    const wrapRef = useRef<HTMLDivElement | null>(null);
    const accRef = useRef(0);
    const go = (d: number) => setIdx((i) => (i + d + STAGES_N) % STAGES_N);
    const swipe = useSwipe(
        () => go(1),
        () => go(-1),
    );
    useEffect(() => {
        const el = wrapRef.current;
        if (!el) return;
        const h = (e: WheelEvent) => {
            if (window.innerWidth < 1024) return;
            const atStart = idx === 0;
            const atEnd = idx === STAGES_N - 1;
            if ((atEnd && e.deltaY > 0) || (atStart && e.deltaY < 0)) {
                accRef.current = 0;
                return;
            }
            e.preventDefault();
            accRef.current += e.deltaY;
            if (Math.abs(accRef.current) > 60) {
                const d = accRef.current > 0 ? 1 : -1;
                accRef.current = 0;
                setIdx((i) => Math.min(STAGES_N - 1, Math.max(0, i + d)));
            }
        };
        el.addEventListener("wheel", h, { passive: false });
        return () => el.removeEventListener("wheel", h);
    }, [idx]);
    const st = STAGES[idx];
    const textFirst = idx % 2 === 0;
    const align = textFirst ? "text-left lg:text-right" : "text-left";
    const row = textFirst ? "lg:flex-row-reverse" : "";
    return (
        <div ref={wrapRef} className="relative touch-pan-y">
            <div className="grid grid-cols-[40px_minmax(0,1fr)_40px] items-center gap-3 max-w-[640px] mx-auto mb-7 md:mb-9">
                <button
                    onClick={() => go(-1)}
                    aria-label="Предыдущий этап"
                    className="w-10 h-10 rounded-full border border-line bg-surface flex items-center justify-center text-ink-2 hover:text-accent hover:border-accent/60 transition-colors justify-self-start"
                >
                    <ChevronLeft size={19} />
                </button>
                <div className="text-center min-w-0">
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={"h" + idx}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2, ease: "easeOut" }}
                        >
                            <div className="flex items-center justify-center gap-3">
                                <span className="font-heading text-[26px] md:text-[38px] font-extrabold text-accent leading-none shrink-0">
                                    {st.num}
                                </span>
                                <span className="w-px h-8 bg-line-2 shrink-0" />
                                <h2 className="font-heading text-[clamp(22px,3vw,38px)] font-bold leading-tight text-ink">
                                    {st.title}
                                </h2>
                            </div>
                            <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-4 mt-2">
                                {st.time}
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>
                <button
                    onClick={() => go(1)}
                    aria-label="Следующий этап"
                    className="w-10 h-10 rounded-full border border-line bg-surface flex items-center justify-center text-ink-2 hover:text-accent hover:border-accent/60 transition-colors justify-self-end"
                >
                    <ChevronRight size={19} />
                </button>
            </div>

            <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                {...swipe}
                className="relative mx-auto max-w-[1080px] h-[480px] sm:h-[470px] lg:h-[400px]"
            >
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.26, ease: EASE }}
                        className="absolute inset-0 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 items-center content-center"
                    >
                        <div
                            className={`order-2 lg:order-none lg:row-start-1 ${textFirst ? "lg:col-start-1 lg:justify-self-end" : "lg:col-start-2 lg:justify-self-start"} w-full max-w-[520px] mx-auto ${align}`}
                        >
                            <p className="text-[18px] md:text-[23px] text-ink-2 leading-relaxed mb-4">
                                {st.desc}
                            </p>
                            <ul className="space-y-2.5">
                                {st.details.map((d, i) => (
                                    <li
                                        key={i}
                                        className={`flex items-start gap-3 ${row}`}
                                    >
                                        <span className="mt-[10px] h-2 w-2 rounded-full bg-accent shrink-0" />
                                        <span
                                            className={`text-[15.5px] md:text-[18px] text-ink-3 leading-relaxed ${align}`}
                                        >
                                            {d}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div
                            className={`order-1 lg:order-none lg:row-start-1 ${textFirst ? "lg:col-start-2 lg:justify-self-start" : "lg:col-start-1 lg:justify-self-end"} w-full h-[250px] md:h-[360px] flex items-center justify-center`}
                        >
                            <img
                                src={st.img}
                                alt={st.title}
                                loading="eager"
                                decoding="async"
                                className="max-h-full w-auto max-w-[380px] object-contain drop-shadow-2xl"
                            />
                        </div>
                    </motion.div>
                </AnimatePresence>
            </motion.div>

            <div className="mt-5 flex items-center justify-center gap-2">
                {STAGES.map((_, i) => (
                    <button
                        key={i}
                        aria-label={`Этап ${i + 1}`}
                        onClick={() => setIdx(i)}
                        className={`h-1.5 rounded-full transition-all ${i === idx ? "w-8 bg-accent" : "w-3 bg-line hover:bg-ink-4"}`}
                    />
                ))}
            </div>
            <div className="mt-3 text-center text-[11px] uppercase tracking-[0.14em] text-ink-4 lg:hidden">
                Свайпните, чтобы листать
            </div>
        </div>
    );
}

function useCountUp(
    target: number,
    decimals: number,
    start: boolean,
    duration = 1600,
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

const METRIC_LEFT = [
    {
        key: "filter",
        target: 70,
        decimals: 0,
        suffix: "%",
        label: "Кандидатов отсеивается",
        why: "Из 100 откликов до финала доходят около 30. ИИ-тест отсеивает тех, кто не может объяснить собственный код: 12 вопросов под стек вакансии, запись экрана и камеры. Античит фиксирует переключение вкладок, DevTools и копирование, а модератор пересматривает только помеченные тайм-коды аномалий.",
    },
    {
        key: "time",
        target: 80,
        decimals: 0,
        suffix: "%",
        label: "Экономии времени",
        why: "Тимлид тратит примерно 20 часов на первичные собеседования. Верум заменяет их готовым отчётом: балл 0–100, грейд, разбивка по пяти компетенциям и видео собеседования. Команде остаются только финальные встречи — отсюда около 80% сэкономленного времени.",
    },
];
const METRIC_RIGHT = [
    {
        key: "days",
        target: 3,
        decimals: 0,
        suffix: " дня",
        label: "До шортлиста",
        why: "Вакансия создаётся за две минуты, кандидат проходит тест за 45–60 минут, ручная модерация занимает до суток. Шортлист с баллами и контактами готов на третий день — вместо двух-трёх недель переписки и скрининга.",
    },
    {
        key: "money",
        target: 1.5,
        decimals: 1,
        suffix: " млн ₽",
        label: "Экономия в год",
        why: "Считаем часы тимлида по ставке senior-инженера плюс стоимость простоя незакрытой вакансии. При найме шести инженеров в год отказ от первичных собеседований и ускорение закрытия дают около 1.5 млн ₽ экономии.",
    },
];

function MetricStat({
    def,
    start,
    delay,
    active,
    onSelect,
}: {
    def: {
        key: string;
        target: number;
        decimals: number;
        suffix: string;
        label: string;
        why: string;
    };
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
            initial={{ opacity: 0, y: 14 }}
            animate={start ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: delay / 1000, ease: EASE }}
            className="group w-full cursor-pointer bg-transparent px-2 py-1 text-center outline-none"
        >
            <div
                className={`font-heading text-[clamp(26px,3vw,40px)] font-extrabold leading-none tabular-nums mb-2 transition-colors duration-200 ${active ? "text-accent" : "text-ink group-hover:text-accent"}`}
            >
                {text}
                {def.suffix}
            </div>
            <div className="text-[12px] md:text-[14px] font-medium text-ink-2 leading-snug">
                {def.label}
            </div>
            <div className="mt-2.5 flex items-center justify-center gap-1.5">
                <span
                    className={`flex h-[18px] w-[18px] items-center justify-center rounded-full transition-colors ${active ? "bg-accent text-white" : "bg-accent/12 text-accent group-hover:bg-accent/25"}`}
                >
                    {active ? <Minus size={11} /> : <Plus size={11} />}
                </span>
                <span
                    className={`text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${active ? "text-accent" : "text-ink-4 group-hover:text-accent"}`}
                >
                    {active ? "Свернуть" : "Подробнее"}
                </span>
            </div>
        </motion.button>
    );
}

function MetricsShowcase() {
    const ref = useRef<HTMLDivElement | null>(null);
    const inView = useInView(ref, { once: true, amount: 0.25 });
    const [sel, setSel] = useState<string | null>(null);
    const all = [...METRIC_LEFT, ...METRIC_RIGHT];
    const cur = all.find((x) => x.key === sel) || null;
    const pick = (k: string) => setSel((prev) => (prev === k ? null : k));
    return (
        <div ref={ref}>
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-8 lg:gap-14 items-center max-w-[1080px] mx-auto">
                <div className="order-2 lg:order-1 flex flex-col gap-8 items-center">
                    {METRIC_LEFT.map((d, i) => (
                        <MetricStat
                            key={d.key}
                            def={d}
                            start={inView}
                            delay={i * 120}
                            active={sel === d.key}
                            onSelect={() => pick(d.key)}
                        />
                    ))}
                </div>
                <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={inView ? { opacity: 1, scale: 1 } : {}}
                    transition={{
                        duration: 0.34,
                        delay: 0.12,
                        ease: "easeOut",
                    }}
                    className="order-1 lg:order-2 flex justify-center"
                >
                    <img
                        src="/3dModels/handShakes.png"
                        alt="Партнёрство"
                        loading="eager"
                        decoding="async"
                        className="w-full max-w-[210px] md:max-w-[240px] object-contain drop-shadow-2xl"
                    />
                </motion.div>
                <div className="order-3 flex flex-col gap-8 items-center">
                    {METRIC_RIGHT.map((d, i) => (
                        <MetricStat
                            key={d.key}
                            def={d}
                            start={inView}
                            delay={140 + i * 120}
                            active={sel === d.key}
                            onSelect={() => pick(d.key)}
                        />
                    ))}
                </div>
            </div>

            <div className="mx-auto mt-9 max-w-[760px]">
                <div className="relative overflow-hidden rounded-[18px] bg-surface/50 px-6 py-6 md:px-8 md:py-7 min-h-[150px] flex items-center justify-center">
                    <AnimatePresence mode="wait">
                        {cur ? (
                            <motion.div
                                key={cur.key}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.22, ease: "easeOut" }}
                                className="w-full text-center"
                            >
                                <div className="mb-3 flex items-center justify-center gap-3">
                                    <span className="font-heading text-[22px] md:text-[28px] font-extrabold leading-none text-ink tabular-nums">
                                        {cur.decimals
                                            ? cur.target.toFixed(cur.decimals)
                                            : cur.target}
                                        {cur.suffix}
                                    </span>
                                    <span className="text-[12px] md:text-[14px] font-semibold text-ink-3">
                                        {cur.label}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setSel(null)}
                                        aria-label="Свернуть пояснение"
                                        className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/12 text-accent transition-colors hover:bg-accent/25"
                                    >
                                        <Minus size={14} />
                                    </button>
                                </div>
                                <p className="mx-auto max-w-[620px] text-[14px] md:text-[16px] leading-relaxed text-ink-2">
                                    {cur.why}
                                </p>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="hint"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.2 }}
                                className="flex w-full flex-col items-center justify-center gap-2.5 text-center"
                            >
                                <motion.span
                                    animate={{ y: [0, -5, 0] }}
                                    transition={{
                                        duration: 2.2,
                                        repeat: Infinity,
                                        ease: "easeInOut",
                                    }}
                                    className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/12 text-accent"
                                >
                                    <MousePointerClick size={18} />
                                </motion.span>
                                <p className="text-[14px] md:text-[16px] font-medium text-ink-2">
                                    Нажмите на пункт статистики, чтобы узнать
                                    подробнее
                                </p>
                                <p className="text-[11px] uppercase tracking-[0.14em] text-ink-4">
                                    Откуда берутся эти цифры
                                </p>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}

const STEP_IMGS = [
    "/3dModels/createVacancy.png",
    "/3dModels/AItest.png",
    "/3dModels/Moderation.png",
    "/3dModels/clearShortList.png",
];
const STEP_DETAILS: string[][] = [
    [
        "Стек, грейд и вилка — заполнение за 2 минуты",
        "Короткая ссылка /v/abc123 для рассылки",
        "Вакансия сразу видна в базе кандидатов",
    ],
    [
        "12 вопросов под ваш стек и грейд",
        "Запись экрана, камеры и микрофона",
        "Античит: фокус вкладки, DevTools, копирование",
    ],
    [
        "Модератор смотрит только подозрительные секунды",
        "Тайм-коды аномалий подсвечены автоматически",
        "Решение по профилю — в течение суток",
    ],
    [
        "Балл 0–100 и грейд по каждому кандидату",
        "Топ откликов на вакансию собирается сам",
        "Контакты открываются за токены",
    ],
];
const STEPS_DATA = STEPS.map((st, i) => ({
    ...st,
    img: STEP_IMGS[i],
    num: String(parseInt(st.num, 10)),
    details: STEP_DETAILS[i],
}));
const STEPS_N = STEPS_DATA.length;

function StepsShowcase() {
    const [idx, setIdx] = useState(0);
    const wrapRef = useRef<HTMLDivElement | null>(null);
    const accRef = useRef(0);
    const go = (d: number) => setIdx((i) => (i + d + STEPS_N) % STEPS_N);
    const swipe = useSwipe(
        () => go(1),
        () => go(-1),
    );
    useEffect(() => {
        const el = wrapRef.current;
        if (!el) return;
        const h = (e: WheelEvent) => {
            if (window.innerWidth < 1024) return;
            const atStart = idx === 0;
            const atEnd = idx === STEPS_N - 1;
            if ((atEnd && e.deltaY > 0) || (atStart && e.deltaY < 0)) {
                accRef.current = 0;
                return;
            }
            e.preventDefault();
            accRef.current += e.deltaY;
            if (Math.abs(accRef.current) > 60) {
                const d = accRef.current > 0 ? 1 : -1;
                accRef.current = 0;
                setIdx((i) => Math.min(STEPS_N - 1, Math.max(0, i + d)));
            }
        };
        el.addEventListener("wheel", h, { passive: false });
        return () => el.removeEventListener("wheel", h);
    }, [idx]);
    const st = STEPS_DATA[idx];
    const textFirst = idx % 2 === 0;
    const align = textFirst ? "text-left lg:text-right" : "text-left";
    const row = textFirst ? "lg:flex-row-reverse" : "";
    return (
        <div ref={wrapRef} className="relative touch-pan-y">
            <div className="grid grid-cols-[40px_minmax(0,1fr)_40px] items-center gap-3 max-w-[640px] mx-auto mb-7 md:mb-9">
                <button
                    onClick={() => go(-1)}
                    aria-label="Предыдущий шаг"
                    className="w-10 h-10 rounded-full border border-line bg-surface flex items-center justify-center text-ink-2 hover:text-accent hover:border-accent/60 transition-colors justify-self-start"
                >
                    <ChevronLeft size={19} />
                </button>
                <div className="text-center min-w-0">
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={"h" + idx}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2, ease: "easeOut" }}
                        >
                            <div className="flex items-center justify-center gap-3">
                                <span className="font-heading text-[26px] md:text-[38px] font-extrabold text-accent leading-none shrink-0">
                                    {st.num}
                                </span>
                                <span className="w-px h-8 bg-line-2 shrink-0" />
                                <h2 className="font-heading text-[clamp(22px,3vw,38px)] font-bold leading-tight text-ink">
                                    {st.title}
                                </h2>
                            </div>
                            <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-4 mt-2">
                                Шаг {idx + 1} из {STEPS_N}
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>
                <button
                    onClick={() => go(1)}
                    aria-label="Следующий шаг"
                    className="w-10 h-10 rounded-full border border-line bg-surface flex items-center justify-center text-ink-2 hover:text-accent hover:border-accent/60 transition-colors justify-self-end"
                >
                    <ChevronRight size={19} />
                </button>
            </div>

            <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                {...swipe}
                className="relative mx-auto max-w-[1080px] h-[500px] sm:h-[490px] lg:h-[410px]"
            >
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.26, ease: EASE }}
                        className="absolute inset-0 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 items-center content-center"
                    >
                        <div
                            className={`order-2 lg:order-none lg:row-start-1 ${textFirst ? "lg:col-start-1 lg:justify-self-end" : "lg:col-start-2 lg:justify-self-start"} w-full max-w-[520px] mx-auto ${align}`}
                        >
                            <p className="text-[18px] md:text-[23px] text-ink-2 leading-relaxed mb-4">
                                {st.desc}
                            </p>
                            <ul className="space-y-2.5">
                                {st.details.map((d, i) => (
                                    <li
                                        key={i}
                                        className={`flex items-start gap-3 ${row}`}
                                    >
                                        <span className="mt-[10px] h-2 w-2 rounded-full bg-accent shrink-0" />
                                        <span
                                            className={`text-[15.5px] md:text-[18px] text-ink-3 leading-relaxed ${align}`}
                                        >
                                            {d}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div
                            className={`order-1 lg:order-none lg:row-start-1 ${textFirst ? "lg:col-start-2 lg:justify-self-start" : "lg:col-start-1 lg:justify-self-end"} w-full h-[260px] md:h-[370px] flex items-center justify-center`}
                        >
                            <img
                                src={st.img}
                                alt={st.title}
                                loading="eager"
                                decoding="async"
                                className="max-h-full w-auto max-w-[380px] object-contain drop-shadow-2xl"
                            />
                        </div>
                    </motion.div>
                </AnimatePresence>
            </motion.div>

            <div className="mt-5 flex items-center justify-center gap-2">
                {STEPS_DATA.map((_, i) => (
                    <button
                        key={i}
                        aria-label={`Шаг ${i + 1}`}
                        onClick={() => setIdx(i)}
                        className={`h-1.5 rounded-full transition-all ${i === idx ? "w-8 bg-accent" : "w-3 bg-line hover:bg-ink-4"}`}
                    />
                ))}
            </div>
            <div className="mt-3 text-center text-[11px] uppercase tracking-[0.14em] text-ink-4 lg:hidden">
                Свайпните, чтобы листать
            </div>
        </div>
    );
}

const COMP_POS = [
    { x: 50, y: 8 },
    { x: 90, y: 38 },
    { x: 74, y: 84 },
    { x: 26, y: 84 },
    { x: 10, y: 38 },
];
function useTweenW(target: number, dur = 700) {
    const [v, setV] = useState(target);
    const fromRef = useRef(target);
    useEffect(() => {
        const from = fromRef.current;
        if (from === target) return;
        const t0 = performance.now();
        let raf = 0;
        const tick = (t: number) => {
            const pr = Math.min(1, (t - t0) / dur);
            const e = 1 - Math.pow(1 - pr, 3);
            const val = from + (target - from) * e;
            fromRef.current = val;
            setV(val);
            if (pr < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, dur]);
    return v;
}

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
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="relative mx-auto aspect-square w-full max-w-[460px]">
                <svg
                    viewBox="0 0 100 100"
                    className="absolute inset-0 h-full w-full"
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
                        className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5"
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
                            className={`whitespace-nowrap text-[12.5px] font-semibold ${hover === i ? "text-ink" : "text-ink-3"}`}
                        >
                            {c.title}
                        </span>
                    </button>
                ))}
            </div>
            <div className="min-h-[220px] flex items-center">
                <AnimatePresence mode="wait" initial={false}>
                    {cur && hover !== null ? (
                        <motion.div
                            key={cur.title}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.22 }}
                            className="w-full"
                        >
                            <div className="mb-3 flex items-center gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-accent/10 text-accent">
                                    <cur.icon size={20} />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <h3 className="font-heading text-[20px] font-bold leading-tight text-ink md:text-[24px]">
                                        {cur.title}
                                    </h3>
                                    <div className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-ink-4">
                                        {cur.short}
                                    </div>
                                </div>
                                <span className="font-heading text-[32px] font-extrabold tabular-nums text-accent">
                                    {Math.round(vals[hover])}
                                </span>
                            </div>
                            <p className="text-[15px] leading-relaxed text-ink-2 md:text-[16.5px] mb-4">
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
                                className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/12 text-accent"
                            >
                                <MousePointerClick size={19} />
                            </motion.span>
                            <p className="text-[15px] md:text-[16px] font-medium text-ink-2">
                                Наведите на узел паутины, чтобы увидеть описание
                                компетенции
                            </p>
                            <p className="text-[11px] uppercase tracking-[0.14em] text-ink-4">
                                Показатели осей обновляются в реальном времени
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}

function useTween(target: number, dur = 700) {
    const [v, setV] = useState(target);
    const fromRef = useRef(target);
    useEffect(() => {
        const from = fromRef.current;
        if (from === target) return;
        const t0 = performance.now();
        let raf = 0;
        const tick = (t: number) => {
            const p = Math.min(1, (t - t0) / dur);
            const e = 1 - Math.pow(1 - p, 3);
            const val = from + (target - from) * e;
            fromRef.current = val;
            setV(val);
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, dur]);
    return v;
}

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
        <div className="p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <span className="text-[13px] font-bold uppercase tracking-[0.14em] text-ink-3">
                    Грейд кандидата
                </span>
                <div className="flex gap-1.5">
                    {(["Junior", "Middle", "Senior"] as const).map((g) => (
                        <button
                            key={g}
                            onClick={() => setGrade(g)}
                            className={`px-3 py-1.5 rounded-[10px] text-[13px] font-semibold transition-colors ${grade === g ? "bg-accent text-white" : "bg-surface-2 border border-line text-ink-3 hover:text-ink"}`}
                        >
                            {g}
                        </button>
                    ))}
                </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <div className="rounded-[10px] border border-line bg-surface-2 px-4 py-3">
                    <div className="text-[12px] text-ink-4 mb-1">
                        Через Верум
                    </div>
                    <div className="font-heading text-[18px] font-extrabold leading-none">
                        {verum.toLocaleString("ru-RU")} ₽
                    </div>
                </div>
                <div className="rounded-[10px] border border-line bg-surface-2 px-4 py-3">
                    <div className="text-[12px] text-ink-4 mb-1">
                        Обычный скрининг
                    </div>
                    <div className="font-heading text-[18px] font-extrabold leading-none text-ink-3">
                        {usual.toLocaleString("ru-RU")} ₽
                    </div>
                </div>
                <div className="rounded-[10px] border border-accent bg-accent/10 px-4 py-3">
                    <div className="text-[12px] text-accent mb-1">Экономия</div>
                    <div className="font-heading text-[18px] font-extrabold leading-none text-accent">
                        ≈{save.toLocaleString("ru-RU")} ₽
                    </div>
                </div>
            </div>
            <p className="text-[12.5px] leading-relaxed text-ink-3">
                Час тимлида = зарплата грейда / 160; токен ≈ 3 ₽; Верум ≈ 2 часа
                + контакт, обычный скрининг ≈ 20 часов и 12–17 дней.
            </p>
        </div>
    );
}

function MethodsShowcase() {
    const [idx, setIdx] = useState(0);
    const [calcOpen, setCalcOpen] = useState(false);
    const n = METHODS.length;
    const go = (d: number) => setIdx((i) => (i + d + n) % n);
    const m = METHODS[idx];
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
            <div className="relative h-[220px] md:h-[340px]">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                        key={m.img}
                        src={m.img}
                        alt={m.title}
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 16 }}
                        transition={{ duration: 0.28, ease: EASE }}
                        loading="eager"
                        decoding="async"
                        className="absolute inset-0 m-auto h-full w-auto max-w-full object-contain drop-shadow-2xl"
                    />
                </AnimatePresence>
            </div>
            <div>
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={m.title}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.26, ease: EASE }}
                    >
                        <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent mb-3">
                            {m.badge}
                        </div>
                        <h3 className="font-heading text-[24px] md:text-[30px] font-bold mb-4">
                            {m.title}
                        </h3>
                        <p className="text-[16px] md:text-[18px] leading-relaxed text-ink-2">
                            {m.desc}
                        </p>
                        {idx === 1 && (
                            <div className="mt-6 overflow-hidden rounded-[12px] border border-line bg-surface">
                                <button
                                    type="button"
                                    onClick={() => setCalcOpen((o) => !o)}
                                    aria-expanded={calcOpen}
                                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2/60 transition-colors"
                                >
                                    <span className="flex items-center gap-2 text-[13.5px] font-bold uppercase tracking-[0.14em] text-ink-2">
                                        <Banknote
                                            size={16}
                                            className="text-accent"
                                        />{" "}
                                        Справка: стоимость найма
                                    </span>
                                    <ChevronDown
                                        size={17}
                                        className={`text-ink-3 transition-transform duration-300 ${calcOpen ? "rotate-180" : ""}`}
                                    />
                                </button>
                                <AnimatePresence initial={false}>
                                    {calcOpen && (
                                        <motion.div
                                            key="calc"
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{
                                                height: "auto",
                                                opacity: 1,
                                            }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{
                                                duration: 0.35,
                                                ease: EASE,
                                            }}
                                            className="overflow-hidden"
                                        >
                                            <HireCalc />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>
                <div className="mt-8 flex items-center gap-3">
                    <button
                        onClick={() => go(-1)}
                        aria-label="Предыдущий способ"
                        className="w-11 h-11 rounded-full border border-line bg-surface flex items-center justify-center text-ink-2 hover:text-accent hover:border-accent/60 transition-colors"
                    >
                        <ChevronLeft size={19} />
                    </button>
                    <button
                        onClick={() => go(1)}
                        aria-label="Следующий способ"
                        className="w-11 h-11 rounded-full border border-line bg-surface flex items-center justify-center text-ink-2 hover:text-accent hover:border-accent/60 transition-colors"
                    >
                        <ChevronRight size={19} />
                    </button>
                    <div className="ml-2 flex gap-1.5">
                        {METHODS.map((_, i) => (
                            <button
                                key={i}
                                aria-label={`Способ ${i + 1}`}
                                onClick={() => setIdx(i)}
                                className={`h-1.5 rounded-full transition-all ${i === idx ? "w-8 bg-accent" : "w-3 bg-line hover:bg-ink-4"}`}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

const WHY_DETAILS: Record<string, string[]> = {
    "ИИ-судья": [
        "Оценивает ход мыслей, а не совпадение с эталонным ответом",
        "Фиксирует уточняющие вопросы и итерации работы с моделью",
    ],
    "4 уровня античита": [
        "Камера и микрофон пишутся всю сессию",
        "DevTools, копирование и переключение вкладок блокируются",
    ],
    "Матчинг по 7 осям": [
        "Стек, грейд, языки, вилка, GitHub, балл и soft skills",
        "Компания видит только подходящих кандидатов",
    ],
    "Ручная модерация": [
        "Человек пересматривает только помеченные тайм-коды",
        "Решение по профилю — до 24 часов",
    ],
    "Результат за 3 дня": [
        "Тест 45–60 минут, модерация до суток",
        "Шортлист с баллами и контактами — на третий день",
    ],
    "Реальные инженеры": [
        "Вайбкодеры не проходят ревью AI-кода",
        "В базе только верифицированные профили",
    ],
};
const WHY_CARD_W = 310;
const WHY_CARD_GAP = 18;
const WHY_CARD_H = 250;

function WhyShowcase() {
    const n = WHY_US.length;
    const [active, setActive] = useState(0);
    const [paused, setPaused] = useState(false);
    const boxRef = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        if (paused) return;
        const t = window.setInterval(() => setActive((a) => (a + 1) % n), 3800);
        return () => window.clearInterval(t);
    }, [paused, n]);
    useEffect(() => {
        const el = boxRef.current;
        if (!el) return;
        const h = (e: WheelEvent) => {
            const d =
                Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
            const atStart = active === 0;
            const atEnd = active === n - 1;
            if ((atEnd && d > 0) || (atStart && d < 0)) return;
            if (Math.abs(d) < 10) return;
            e.preventDefault();
            setActive((a) =>
                Math.min(n - 1, Math.max(0, a + (d > 0 ? 1 : -1))),
            );
        };
        el.addEventListener("wheel", h, { passive: false });
        return () => el.removeEventListener("wheel", h);
    }, [active, n]);
    const swipe = useSwipe(
        () => setActive((a) => Math.min(n - 1, a + 1)),
        () => setActive((a) => Math.max(0, a - 1)),
    );
    const cur = WHY_US[active];
    return (
        <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
        >
            {/* горизонтальная лента карточек */}
            <div
                {...swipe}
                ref={boxRef}
                className="relative touch-pan-y overflow-hidden py-2"
                style={{ height: WHY_CARD_H + 8 }}
            >
                <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 md:w-28 bg-gradient-to-r from-bg to-transparent" />
                <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 md:w-28 bg-gradient-to-l from-bg to-transparent" />
                {WHY_US.map((f, i) => {
                    const off = i - active;
                    const visible = Math.abs(off) <= 2;
                    const on = off === 0;
                    return (
                        <motion.button
                            key={f.title}
                            type="button"
                            onClick={() => setActive(i)}
                            className="absolute top-2 flex flex-col items-start gap-4 rounded-[14px] border border-line bg-surface p-6 text-left"
                            style={{
                                width: WHY_CARD_W,
                                height: WHY_CARD_H,
                                left: `calc(50% - ${WHY_CARD_W / 2}px)`,
                            }}
                            animate={{
                                x: off * (WHY_CARD_W + WHY_CARD_GAP),
                                opacity: visible
                                    ? on
                                        ? 1
                                        : Math.abs(off) === 1
                                          ? 0.5
                                          : 0.2
                                    : 0,
                                scale: on ? 1 : 0.94,
                            }}
                            transition={{
                                type: "spring",
                                stiffness: 260,
                                damping: 26,
                            }}
                        >
                            <span
                                className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[12px] ${on ? "bg-accent text-white" : "bg-accent/10 text-accent"}`}
                            >
                                <f.icon size={24} />
                            </span>
                            <span className="font-heading text-[19px] font-bold leading-tight text-ink">
                                {f.title}
                            </span>
                            <span className="text-[14.5px] leading-snug text-ink-3 line-clamp-3">
                                {f.desc}
                            </span>
                        </motion.button>
                    );
                })}
            </div>
            {/* стрелки + точки */}
            <div className="mt-5 flex items-center justify-center gap-3">
                <button
                    type="button"
                    onClick={() => setActive((a) => Math.max(0, a - 1))}
                    aria-label="Предыдущий блок"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-ink-2 transition-colors hover:border-accent/60 hover:text-accent"
                >
                    <ChevronLeft size={18} />
                </button>
                <div className="flex gap-1.5">
                    {WHY_US.map((_, i) => (
                        <button
                            key={i}
                            type="button"
                            aria-label={`Блок ${i + 1}`}
                            onClick={() => setActive(i)}
                            className={`h-1.5 rounded-full transition-all ${i === active ? "w-8 bg-accent" : "w-3 bg-line hover:bg-ink-4"}`}
                        />
                    ))}
                </div>
                <button
                    type="button"
                    onClick={() => setActive((a) => Math.min(n - 1, a + 1))}
                    aria-label="Следующий блок"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-ink-2 transition-colors hover:border-accent/60 hover:text-accent"
                >
                    <ChevronRight size={18} />
                </button>
            </div>
            {/* текст про активный блок — крупно, как в «Что вы получаете после теста» */}
            <div className="mt-10">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={cur.title}
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -24 }}
                        transition={{ duration: 0.28, ease: "easeOut" }}
                        className="mx-auto w-full max-w-[760px]"
                    >
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10 text-accent">
                                <cur.icon size={24} />
                            </div>
                            <h3 className="font-heading text-[24px] md:text-[28px] font-bold text-ink">
                                {cur.title}
                            </h3>
                        </div>
                        <p className="mb-5 text-[17px] md:text-[20px] text-ink-2 leading-relaxed">
                            {cur.desc}
                        </p>
                        <ul className="mb-6 space-y-2">
                            {(WHY_DETAILS[cur.title] || []).map((d) => (
                                <li
                                    key={d}
                                    className="flex items-start gap-2.5"
                                >
                                    <Check
                                        size={14}
                                        className="mt-1 shrink-0 text-accent"
                                    />
                                    <span className="text-[15px] md:text-[16px] text-ink-3">
                                        {d}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
}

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
        <div className="w-full bg-bg text-ink font-sans">
            {/* HERO: текст — нижний слой на всю ширину, кнопки — верхний слой */}
            <section className="relative overflow-hidden pt-24 pb-16 md:pt-32 md:pb-24">
                <div className="max-w-[1360px] mx-auto px-3 md:px-5 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] gap-10 lg:gap-14 items-center">
                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.7, ease: EASE }}
                            className="text-left"
                        >
                            <h1 className="font-heading font-extrabold text-[clamp(36px,5.5vw,68px)] leading-[1.1] tracking-tight text-ink mb-6">
                                Нанимайте только{" "}
                                <span className="text-accent">проверенных</span>{" "}
                                разработчиков
                            </h1>
                            <p className="text-[15px] md:text-[17px] text-ink-2 font-medium leading-relaxed mb-9 max-w-[440px]">
                                Скрининг через ИИ-интервью с античитом и записью
                                видео. Отсеиваем 70% кандидатов и экономим до
                                1.5 млн ₽ в год.
                            </p>
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-start gap-3 sm:gap-4">
                                <button
                                    onClick={goCompany}
                                    className="h-[48px] px-8 rounded-md bg-accent text-white font-heading font-semibold text-[14px] hover:bg-accent-2 transition-colors inline-flex items-center justify-center gap-2"
                                >
                                    Нанять <ArrowRight size={16} />
                                </button>
                                <button
                                    onClick={goDev}
                                    className="h-[48px] px-6 rounded-md border border-line text-ink-2 hover:text-ink hover:border-ink-3 font-medium text-[14px] transition-colors"
                                >
                                    Я разработчик
                                </button>
                            </div>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.94 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{
                                duration: 0.8,
                                delay: 0.15,
                                ease: EASE,
                            }}
                            className="relative"
                        >
                            <img
                                src="/3dModels/ladingPeople.png"
                                alt="Команда"
                                loading="eager"
                                decoding="async"
                                className="w-full max-w-[780px] mx-auto object-contain drop-shadow-2xl"
                            />
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* ROLE SELECTION */}
            <section className="pt-4 md:pt-6 pb-16 md:pb-24">
                <div className="max-w-[1120px] mx-auto px-3 md:px-5 lg:px-8">
                    <div className="text-center mb-10">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent mb-3">
                            Кто вы?
                        </div>
                        <h2 className="font-heading text-[clamp(26px,3vw,36px)] font-bold text-ink mb-3">
                            Выберите свою роль
                        </h2>
                        <p className="text-[15px] text-ink-3">
                            Мы покажем только то, что важно именно для вас.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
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
                        ].map((role) => {
                            const active = audience === role.key;
                            return (
                                <motion.div
                                    variants={fadeUp}
                                    initial="hidden"
                                    whileInView="visible"
                                    viewport={viewportConfig}
                                    key={role.key}
                                >
                                    <button
                                        onClick={() => setAudience(role.key)}
                                        className={`w-full text-left p-6 md:p-7 rounded-[14px] border-2 transition-colors duration-200 ${active ? "border-accent bg-surface" : "border-line bg-surface hover:border-accent/50"}`}
                                    >
                                        <div className="w-[72px] h-[72px] mb-3 flex items-center justify-center">
                                            <img
                                                src={role.img}
                                                alt={role.title}
                                                className="w-full h-full object-contain drop-shadow-lg"
                                            />
                                        </div>
                                        <h3 className="font-heading text-[19px] font-bold text-ink mb-2">
                                            {role.title}
                                        </h3>
                                        <p className="text-[14px] text-ink-3 mb-4">
                                            {role.desc}
                                        </p>
                                        <div
                                            className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${active ? "text-accent" : "text-ink-3"}`}
                                        >
                                            {active ? "Выбрано" : "Выбрать"}{" "}
                                            <ArrowRight size={12} />
                                        </div>
                                    </button>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            </section>

            <AnimatePresence mode="wait">
                <motion.div
                    key={audience}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                >
                    {audience === "company" ? (
                        <>
                            <SectionDivider icon={TrendingUp} />
                            <section className="pt-4 md:pt-6 pb-16 md:pb-20">
                                <div className="max-w-[1360px] mx-auto px-3 md:px-5 lg:px-8">
                                    <div className="text-center mb-10">
                                        <AccentTitle>
                                            Почему выбирают нас
                                        </AccentTitle>
                                    </div>
                                    <MetricsShowcase />
                                </div>
                            </section>
                            <SectionDivider icon={Route} />
                            <section className="pt-4 md:pt-6 pb-16 md:pb-24">
                                <div className="max-w-[1360px] mx-auto px-3 md:px-5 lg:px-8">
                                    <div className="text-center mb-16 md:mb-20">
                                        <AccentTitle>
                                            От вакансии до финалиста — 4 шага
                                        </AccentTitle>
                                    </div>
                                    <StepsShowcase />
                                </div>
                            </section>
                            <SectionDivider icon={Target} />
                            <section className="pt-4 md:pt-6 pb-16 md:pb-24">
                                <div className="max-w-[1360px] mx-auto px-3 md:px-5 lg:px-8">
                                    <div className="mb-12">
                                        <AccentTitle>
                                            5 компетенций в 100-балльной шкале
                                        </AccentTitle>
                                    </div>
                                    <CompetencyExplorer />
                                </div>
                            </section>

                            <SectionDivider icon={CircleDollarSign} />
                            <section className="pt-4 md:pt-6 pb-16 md:pb-24">
                                <div className="max-w-[1360px] mx-auto px-3 md:px-5 lg:px-8">
                                    <div className="text-center mb-10">
                                        <AccentTitle>
                                            Прозрачные цены без скрытых платежей
                                        </AccentTitle>
                                    </div>
                                    <motion.div
                                        initial="hidden"
                                        whileInView="visible"
                                        viewport={viewportConfig}
                                        variants={staggerContainer}
                                        className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5"
                                    >
                                        {PRICING.map((plan, i) => (
                                            <motion.div
                                                variants={fadeUp}
                                                key={i}
                                                className={`rounded-[14px] p-7 flex flex-col relative border ${plan.featured ? "border-2 border-accent bg-surface" : "border-line bg-surface"}`}
                                            >
                                                {plan.featured && (
                                                    <div className="absolute -top-2.5 left-6 px-2.5 py-0.5 rounded-sm bg-accent text-white text-[10px] font-bold uppercase tracking-wider">
                                                        Популярный
                                                    </div>
                                                )}
                                                <h3 className="font-heading text-[19px] font-bold text-ink mb-1.5">
                                                    {plan.name}
                                                </h3>
                                                <p className="text-[13px] text-ink-3 mb-6">
                                                    {plan.desc}
                                                </p>
                                                <div className="font-heading text-[32px] font-extrabold text-ink mb-6">
                                                    {plan.price}
                                                    <span className="text-[14px] text-ink-3 font-medium">
                                                        /мес
                                                    </span>
                                                </div>
                                                <ul className="space-y-2.5 mb-8 flex-1">
                                                    {plan.features.map(
                                                        (f, j) => (
                                                            <li
                                                                key={j}
                                                                className="flex items-start gap-2"
                                                            >
                                                                <Check
                                                                    size={14}
                                                                    className="text-accent shrink-0 mt-0.5"
                                                                />
                                                                <span className="text-[14px] text-ink-2">
                                                                    {f}
                                                                </span>
                                                            </li>
                                                        ),
                                                    )}
                                                </ul>
                                                <button
                                                    onClick={goCompany}
                                                    className={`h-[44px] rounded-md font-heading font-semibold text-[13px] transition-colors inline-flex items-center justify-center ${plan.featured ? "bg-accent text-white hover:bg-accent-2" : "bg-surface-2 border border-line text-ink hover:bg-surface-3"}`}
                                                >
                                                    Подключить
                                                </button>
                                            </motion.div>
                                        ))}
                                    </motion.div>
                                </div>
                            </section>

                            <SectionDivider icon={ExternalLink} />
                            <section className="pt-4 md:pt-6 pb-16 md:pb-24">
                                <div className="max-w-[1360px] mx-auto px-3 md:px-5 lg:px-8">
                                    <div className="text-center mb-12">
                                        <AccentTitle>
                                            Как нанимать через Верум
                                        </AccentTitle>
                                    </div>
                                    <MethodsShowcase />
                                </div>
                            </section>
                            <SectionDivider icon={ShieldCheck} />
                            <section className="pt-4 md:pt-6 pb-16 md:pb-24">
                                <div className="max-w-[1360px] mx-auto px-3 md:px-5 lg:px-8">
                                    <div className="mb-12">
                                        <AccentTitle>
                                            Технология, которая заменяет 20
                                            часов собеседований
                                        </AccentTitle>
                                    </div>
                                    <WhyShowcase />
                                </div>
                            </section>
                        </>
                    ) : (
                        <>
                            <SectionDivider icon={Timer} />
                            <section className="pt-4 md:pt-6 pb-16 md:pb-24">
                                <div className="max-w-[1360px] mx-auto px-3 md:px-5 lg:px-8">
                                    <StagesShowcase />
                                </div>
                            </section>
                            <SectionDivider icon={ClipboardCheck} />
                            <section className="pt-4 md:pt-6 pb-16 md:pb-24">
                                <div className="max-w-[1360px] mx-auto px-3 md:px-5 lg:px-8">
                                    <div className="text-center mb-10">
                                        <AccentTitle>
                                            Что вы получаете после теста
                                        </AccentTitle>
                                    </div>
                                    <ResultsWheel />
                                </div>
                            </section>
                            <SectionDivider icon={Target} />
                            <section className="pt-4 md:pt-6 pb-16 md:pb-24">
                                <div className="max-w-[1360px] mx-auto px-3 md:px-5 lg:px-8">
                                    <div className="mb-12">
                                        <AccentTitle>
                                            5 компетенций в 100-балльной шкале
                                        </AccentTitle>
                                    </div>
                                    <CompetencyExplorer />
                                </div>
                            </section>

                            <SectionDivider icon={UserCheck} />
                            <section className="pt-4 md:pt-6 pb-16 md:pb-24">
                                <div className="max-w-[1160px] mx-auto px-3 md:px-5 lg:px-8">
                                    <motion.div
                                        variants={fadeUp}
                                        initial="hidden"
                                        whileInView="visible"
                                        viewport={viewportConfig}
                                        className="bg-surface border-2 border-accent rounded-[14px] p-7 md:p-10"
                                    >
                                        <div className="grid lg:grid-cols-2 gap-8 items-center">
                                            <div>
                                                <h2 className="font-heading text-[clamp(28px,3.5vw,42px)] font-bold text-ink mb-5">
                                                    Хотите в базу проверенных
                                                    инженеров?
                                                </h2>
                                                <button
                                                    onClick={goDev}
                                                    className="h-[48px] px-6 rounded-md bg-accent text-white font-heading font-semibold text-[14px] hover:bg-accent-2 transition-colors inline-flex items-center justify-center gap-2"
                                                >
                                                    Пройти тест{" "}
                                                    <ArrowRight size={16} />
                                                </button>
                                            </div>
                                            <div className="space-y-2.5">
                                                {[
                                                    "Бесплатное прохождение теста",
                                                    "Верифицированный профиль в базе",
                                                    "Прямые контакты с компаниями",
                                                    "Никаких резюме и самопрезентаций",
                                                    "Тест всего за 45–60 минут",
                                                ].map((item, i) => (
                                                    <div
                                                        key={i}
                                                        className="flex items-start gap-2.5 bg-surface-2 border border-line rounded-lg p-3.5"
                                                    >
                                                        <Check
                                                            size={12}
                                                            className="text-accent shrink-0 mt-0.5"
                                                        />
                                                        <span className="text-[14px] text-ink-2 font-semibold">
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

            <SectionDivider icon={Sparkles} />
            <motion.section
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={viewportConfig}
                className="py-16 md:py-24"
            >
                <div className="max-w-[1040px] mx-auto px-4 md:px-8 text-center">
                    <h2 className="font-heading text-[clamp(32px,4.5vw,52px)] font-extrabold leading-[1.1] text-ink mb-8">
                        {audience === "company"
                            ? "Перестаньте тратить часы на собеседования"
                            : "Получите верифицированный профиль за 45 минут"}
                    </h2>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        {audience === "company" ? (
                            <>
                                <button
                                    onClick={goCompany}
                                    className="h-[48px] px-7 rounded-md bg-accent text-white font-heading font-semibold text-[14px] hover:bg-accent-2 transition-colors inline-flex items-center justify-center gap-2"
                                >
                                    Подключить компанию <ArrowRight size={16} />
                                </button>
                                <button
                                    onClick={() => setAudience("developer")}
                                    className="h-[48px] px-7 rounded-md bg-surface border border-line text-ink font-heading font-semibold text-[14px] hover:bg-surface-2 transition-colors inline-flex items-center justify-center gap-2"
                                >
                                    Я разработчик <ChevronRight size={16} />
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    onClick={goDev}
                                    className="h-[48px] px-7 rounded-md bg-accent text-white font-heading font-semibold text-[14px] hover:bg-accent-2 transition-colors inline-flex items-center justify-center gap-2"
                                >
                                    Пройти тест <ArrowRight size={16} />
                                </button>
                                <button
                                    onClick={() => setAudience("company")}
                                    className="h-[48px] px-7 rounded-md bg-surface border border-line text-ink font-heading font-semibold text-[14px] hover:bg-surface-2 transition-colors inline-flex items-center justify-center gap-2"
                                >
                                    Я компания <ChevronRight size={16} />
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </motion.section>
        </div>
    );
}
