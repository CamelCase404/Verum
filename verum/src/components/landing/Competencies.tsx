import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
    Brain,
    Layers,
    Code,
    Target,
    MessageSquare,
    Check,
} from "lucide-react";
import { Shell, SectionHead } from "./ui";
import { useReveal } from "@/lib/landingMotion";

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

const COMP_POS = [
    { x: 50, y: 8 },
    { x: 90, y: 38 },
    { x: 74, y: 84 },
    { x: 26, y: 84 },
    { x: 10, y: 38 },
];

export function CompetenciesSection({ index }: { index?: string }) {
    const root = useRef<HTMLElement | null>(null);
    useReveal(root);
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
        <section ref={root} className="border-b border-line py-16 md:py-24">
            <Shell>
                <SectionHead
                    index={index ?? "03 / Компетенции"}
                    titleLines={["Пять компетенций", "в 100-балльной шкале"]}
                    sub="Наведите на узел — описание оси и то, что именно проверяет ИИ-судья. На графике пример профиля кандидата."
                />
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
                    <div
                        data-reveal="fade"
                        className="relative mx-auto aspect-square w-full max-w-[440px]"
                    >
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
                                viewport={{ once: true, amount: 0.3 }}
                                transition={{ duration: 0.7, ease: "easeOut" }}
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
                                    className={`flex h-11 w-11 items-center justify-center rounded-[3px] border transition-colors duration-200 ${
                                        hover === i
                                            ? "border-accent bg-accent text-white"
                                            : "border-line bg-surface text-ink-2"
                                    }`}
                                >
                                    <c.icon size={18} />
                                </span>
                                <span
                                    className={`whitespace-nowrap font-mono text-[11.5px] uppercase tracking-[0.06em] tabular-nums ${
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
                                        ease: "easeOut",
                                    }}
                                    className="w-full"
                                >
                                    <div className="mb-3 flex items-center gap-3">
                                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-line bg-surface-2 text-ink-2">
                                            <cur.icon size={20} />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <h3 className="font-heading text-[20px] font-bold leading-tight tracking-[-0.01em] text-ink md:text-[23px]">
                                                {cur.title}
                                            </h3>
                                            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-4">
                                                {cur.short}
                                            </div>
                                        </div>
                                        <span className="font-heading text-[30px] font-extrabold tabular-nums text-accent">
                                            {cur.score}
                                        </span>
                                    </div>
                                    <p className="mb-4 max-w-[60ch] text-[15px] leading-[1.6] text-ink-2 md:text-[16px]">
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
            </Shell>
        </section>
    );
}
