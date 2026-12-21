import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
    Check,
    Plus,
    Minus,
    Banknote,
    Brain,
    ShieldCheck,
    Database,
    Lock,
    Zap,
    Users,
} from "lucide-react";
import { Shell, SectionHead, TechLabel, Rule } from "./ui";
import { StickyShowcase, type ShowcaseItem } from "./Showcase";
import { useReveal, prefersReducedMotion } from "@/lib/landingMotion";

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

const STEPS: ShowcaseItem[] = [
    {
        title: "Создайте вакансию",
        desc: "Стек, грейд и вилка — заполнение занимает две минуты. Кандидаты получают короткую ссылку вида /v/abc123.",
        img: "/3dModels/createVacancy.png",
    },
    {
        title: "Кандидат проходит ИИ-тест",
        desc: "10 вопросов под ваш стек и грейд: промпты для ИИ, ревью кода и стресс-тест. Вся сессия пишется на видео.",
        img: "/3dModels/AItest.png",
    },
    {
        title: "Ручная модерация",
        desc: "Модератор открывает видео и смотрит только те секунды, которые античит или ИИ-судья отметили как подозрительные.",
        img: "/3dModels/Moderation.png",
    },
    {
        title: "Вы получаете шортлист",
        desc: "Профили с баллами 0–100, грейдами и контактными данными, отсортированные под вашу вакансию.",
        img: "/3dModels/clearShortList.png",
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

// ── Метрики ───────────────────────────────────────────────────────────────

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

function useSectionInView(ref: React.RefObject<HTMLElement | null>) {
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (prefersReducedMotion()) {
            setInView(true);
            return;
        }
        const st = ScrollTrigger.create({
            trigger: el,
            start: "top 75%",
            once: true,
            onEnter: () => setInView(true),
        });
        return () => st.kill();
    }, [ref]);
    return inView;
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
            className="group flex w-full cursor-pointer flex-col items-start gap-1 border-t border-line bg-transparent py-5 pr-5 text-left"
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
                className={`mt-1.5 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
                    active ? "text-accent" : "text-ink-4 group-hover:text-ink-3"
                }`}
            >
                {active ? <Minus size={12} /> : <Plus size={12} />}
                {active ? "Свернуть" : "Откуда цифра"}
            </span>
        </button>
    );
}

export function MetricsSection() {
    const root = useRef<HTMLElement | null>(null);
    useReveal(root);
    const gridRef = useRef<HTMLDivElement | null>(null);
    const inView = useSectionInView(gridRef);
    const [sel, setSel] = useState<string | null>(null);
    const cur = METRICS.find((x) => x.key === sel) || null;

    return (
        <section ref={root} className="border-b border-line py-16 md:py-24">
            <Shell>
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
                    <div
                        data-parallax="20"
                        className="order-last lg:order-first"
                    >
                        <div className="relative mx-auto h-[340px] w-full max-w-[420px] border border-line bg-surface md:h-[400px]">
                            <img
                                src="/3dModels/handShakes.png"
                                alt="Партнёрство и доверие"
                                loading="lazy"
                                decoding="async"
                                className="absolute inset-0 m-auto h-full w-auto max-w-full object-contain p-6"
                            />
                            <div className="pointer-events-none absolute bottom-3 left-3">
                                <TechLabel>Кадр 02 / Партнёрство</TechLabel>
                            </div>
                        </div>
                    </div>

                    <div className="min-w-0">
                        <SectionHead
                            index="02 / Метрики"
                            titleLines={["Сколько экономит Верум"]}
                            sub="Нажмите на метрику — покажем, откуда берётся цифра."
                        />
                        <div
                            ref={gridRef}
                            data-reveal="group"
                            className="grid grid-cols-1 sm:grid-cols-2"
                        >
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
                                            ease: "easeOut",
                                        }}
                                        className="rounded-none border border-line bg-surface-2 px-5 py-4"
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
                                        <p className="mt-2 max-w-[80ch] text-[14px] leading-[1.6] text-ink-2 md:text-[15px]">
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
            </Shell>
        </section>
    );
}

// ── Четыре шага ───────────────────────────────────────────────────────────

export function StepsSection() {
    const root = useRef<HTMLElement | null>(null);
    useReveal(root);
    return (
        <section ref={root} className="border-b border-line py-16 md:py-24">
            <Shell>
                <SectionHead
                    index="03 / Процесс"
                    titleLines={["От вакансии до финалиста —", "четыре шага"]}
                    sub="Прокручивайте страницу — картинка меняется вместе с активным шагом."
                />
                <StickyShowcase items={STEPS} numbered />
            </Shell>
        </section>
    );
}

// ── Тарифы: таблица с колонками-разделителями вместо плавающих карточек ────

export function PricingSection({ goCompany }: { goCompany: () => void }) {
    const root = useRef<HTMLElement | null>(null);
    useReveal(root);
    return (
        <section ref={root} className="border-b border-line py-16 md:py-24">
            <Shell>
                <SectionHead
                    index="05 / Тарифы"
                    titleLines={["Тарифы"]}
                    sub="Оплата за тесты и токены доступа к базе. Enterprise — безлимит и выделенный менеджер."
                />
                <div
                    data-reveal="group"
                    className="grid grid-cols-1 divide-y divide-line border border-line bg-surface md:grid-cols-3 md:divide-x md:divide-y-0"
                >
                    {PRICING.map((plan) => (
                        <div
                            key={plan.name}
                            className={`relative flex flex-col p-6 md:p-8 ${
                                plan.featured ? "bg-accent-soft" : "bg-surface"
                            }`}
                        >
                            {plan.featured && (
                                <span
                                    className="absolute left-0 top-0 h-[3px] w-full bg-accent"
                                    aria-hidden
                                />
                            )}
                            <div className="mb-1 flex items-baseline justify-between gap-2">
                                <h3 className="font-heading text-[19px] font-bold text-ink">
                                    {plan.name}
                                </h3>
                                {plan.featured && (
                                    <TechLabel className="!text-accent">
                                        Популярный
                                    </TechLabel>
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
                            <Rule className="mb-5" />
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
                                className={`inline-flex h-[44px] cursor-pointer items-center justify-center rounded-[3px] font-heading text-[13.5px] font-semibold transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.96] ${
                                    plan.featured
                                        ? "bg-accent text-white hover:bg-accent-2"
                                        : "border border-line bg-surface-2 text-ink hover:border-ink-4"
                                }`}
                            >
                                Подключить
                            </button>
                        </div>
                    ))}
                </div>
            </Shell>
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
        <div className="rounded-[4px] border border-line bg-surface-2 p-4 md:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-2">
                    <Banknote size={14} className="text-ink-3" /> Стоимость
                    найма
                </span>
                <div className="flex gap-1.5">
                    {(["Junior", "Middle", "Senior"] as const).map((g) => (
                        <button
                            key={g}
                            onClick={() => setGrade(g)}
                            aria-pressed={grade === g}
                            className={`cursor-pointer rounded-[3px] px-3 py-1.5 font-mono text-[11.5px] uppercase tracking-[0.06em] transition-colors ${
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
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-[3px] border border-line bg-surface px-3.5 py-2.5">
                    <div className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-4">
                        Через Верум
                    </div>
                    <div className="font-heading text-[17px] font-extrabold leading-none tabular-nums">
                        {verum.toLocaleString("ru-RU")} ₽
                    </div>
                </div>
                <div className="rounded-[3px] border border-line bg-surface px-3.5 py-2.5">
                    <div className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-4">
                        Обычный скрининг
                    </div>
                    <div className="font-heading text-[17px] font-extrabold leading-none text-ink-3 tabular-nums">
                        {usual.toLocaleString("ru-RU")} ₽
                    </div>
                </div>
                <div className="rounded-[3px] border border-accent bg-surface px-3.5 py-2.5">
                    <div className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-accent">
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

const METHODS = [
    {
        label: "Способ 1",
        title: "Свой кандидат",
        desc: "Нашли человека сами — отправьте ссылку на тест. Он пройдёт его заново под вашу вакансию: без резюме, созвонов и лишних кругов.",
        img: "/3dModels/Integration.png",
        frameLabel: "Кадр / Интеграция",
        points: [
            "Ссылка на тест под вашу вакансию",
            "Отчёт и грейд так же, как для базы",
            "Модерация и античит включены",
        ] as string[] | undefined,
        calc: false,
    },
    {
        label: "Способ 2",
        title: "Из базы Верум",
        desc: "Алгоритм подбирает инженеров под вашу вакансию по семи осям матчинга. Вы открываете контакты только тех, кто подошёл.",
        img: "/3dModels/bdVacancy.png",
        frameLabel: "Кадр / База",
        points: undefined,
        calc: true,
    },
];

export function MethodsSection() {
    const root = useRef<HTMLElement | null>(null);
    useReveal(root);
    return (
        <section ref={root} className="border-b border-line py-16 md:py-24">
            <Shell>
                <SectionHead
                    index="06 / Способы"
                    titleLines={["Два способа закрыть вакансию"]}
                    sub="В обоих вариантах — ИИ-тест, ручная модерация и отчёт с грейдом."
                />
                <div className="space-y-14 md:space-y-20">
                    {METHODS.map((m) => (
                        <div
                            key={m.label}
                            data-reveal="fade"
                            className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-14"
                        >
                            <div className="min-w-0">
                                <TechLabel>{m.label}</TechLabel>
                                <h3 className="mt-2 font-heading text-[24px] font-extrabold leading-tight tracking-[-0.02em] text-ink md:text-[30px]">
                                    {m.title}
                                </h3>
                                <p className="mt-3 max-w-[56ch] text-[15px] leading-[1.6] text-ink-2 md:text-[16.5px]">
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
                            <div data-parallax="16" className="w-full">
                                <div className="relative mx-auto h-[260px] w-full max-w-[460px] border border-line bg-surface md:h-[320px]">
                                    <img
                                        src={m.img}
                                        alt={m.title}
                                        loading="lazy"
                                        decoding="async"
                                        className="absolute inset-0 m-auto h-full w-auto max-w-full object-contain p-5"
                                    />
                                    <div className="pointer-events-none absolute bottom-3 left-3">
                                        <TechLabel>{m.frameLabel}</TechLabel>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-16">
                    <Rule />
                    <h3 className="mb-6 mt-8 font-heading text-[18px] font-bold text-ink md:text-[20px]">
                        Матчинг по семи осям
                    </h3>
                    <div
                        data-reveal="group"
                        className="grid grid-cols-1 gap-x-10 gap-y-0 sm:grid-cols-2 lg:grid-cols-4"
                    >
                        {MATCHING_AXES.map((a, i) => (
                            <div
                                key={a.title}
                                className="border-t border-line py-4 pr-6"
                            >
                                <div className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-4">
                                    {String(i + 1).padStart(2, "0")} /
                                </div>
                                <div className="text-[14px] font-semibold text-ink">
                                    {a.title}
                                </div>
                                <div className="mt-0.5 text-[13px] leading-snug text-ink-3">
                                    {a.desc}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Shell>
        </section>
    );
}

// ── Почему Верум ──────────────────────────────────────────────────────────

export function WhySection() {
    const root = useRef<HTMLElement | null>(null);
    useReveal(root);
    return (
        <section ref={root} className="border-b border-line py-16 md:py-24">
            <Shell>
                <SectionHead
                    index="07 / Почему Верум"
                    titleLines={[
                        "Технология, которая заменяет",
                        "20 часов собеседований",
                    ]}
                />
                <div
                    data-reveal="group"
                    className="grid grid-cols-1 gap-x-12 sm:grid-cols-2"
                >
                    {WHY_US.map((f) => (
                        <div
                            key={f.title}
                            className="flex items-start gap-4 border-t border-line py-6"
                        >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] border border-line bg-surface-2 text-ink-2">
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
                        </div>
                    ))}
                </div>
            </Shell>
        </section>
    );
}
