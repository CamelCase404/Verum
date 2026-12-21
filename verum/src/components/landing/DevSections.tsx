import { useRef } from "react";
import {
    Gauge,
    Star,
    Layers,
    MessageSquare,
    Clock,
    ShieldCheck,
    Bot,
    Code2,
    Flame,
    Check,
    ArrowRight,
    type LucideIcon,
} from "lucide-react";
import {
    Shell,
    SectionHead,
    TechLabel,
    BtnPrimary,
} from "./ui";
import { StickyShowcase, type ShowcaseItem } from "./Showcase";
import { useReveal } from "@/lib/landingMotion";

// ── Данные ────────────────────────────────────────────────────────────────

const DEV_STAGES: ShowcaseItem[] = [
    {
        icon: Bot,
        title: "Промпты для ИИ",
        meta: "5 вопросов",
        desc: "Пишете техническое задание для ИИ-копилота: ставите задачу, фиксируете ограничения и критерии приёмки.",
        img: "/3dModels/ai_logo.png",
    },
    {
        icon: Code2,
        title: "Ревью ИИ-кода",
        meta: "3 вопроса",
        desc: "Находите скрытый дефект в реальном коде — с живым API библиотеки, а не из вакуума.",
        img: "/3dModels/frontend.png",
    },
    {
        icon: Flame,
        title: "Стресс-тест",
        meta: "2 вопроса",
        desc: "Диагностируете аварию прода по сырым логам и разбираете вредный совет, который дал ИИ.",
        img: "/3dModels/steamLaptop.png",
    },
];

const DEV_RESULTS: { icon: LucideIcon; title: string; desc: string }[] = [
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

const DEV_CTA_ITEMS = [
    "Бесплатное прохождение теста",
    "Верифицированный профиль в базе",
    "Прямые контакты с компаниями",
    "Никаких резюме и самопрезентаций",
];

// ── Три этапа теста ───────────────────────────────────────────────────────

export function StagesSection() {
    const root = useRef<HTMLElement | null>(null);
    useReveal(root);
    return (
        <section ref={root} className="border-b border-line py-16 md:py-24">
            <Shell>
                <SectionHead
                    index="02 / Этапы"
                    titleLines={["10 вопросов, три этапа,", "45–60 минут"]}
                    sub="Тест под ваш стек и грейд: вопросы генерирует ИИ под актуальный стек, с записью видео и античитом."
                />
                <StickyShowcase items={DEV_STAGES} numbered />
            </Shell>
        </section>
    );
}

// ── Результаты для разработчика ───────────────────────────────────────────

export function DevResultsSection() {
    const root = useRef<HTMLElement | null>(null);
    useReveal(root);
    return (
        <section ref={root} className="border-b border-line py-16 md:py-24">
            <Shell>
                <SectionHead
                    index="04 / Результат"
                    titleLines={["Что вы получаете после теста"]}
                    sub="Профиль с баллами остаётся в базе: компании находят вас сами."
                />
                <div
                    data-reveal="group"
                    className="grid grid-cols-1 gap-x-12 sm:grid-cols-2 lg:grid-cols-3"
                >
                    {DEV_RESULTS.map((r, i) => (
                        <div
                            key={r.title}
                            className="flex items-start gap-3.5 border-t border-line py-6"
                        >
                            <span className="mt-0.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-4">
                                {String(i + 1).padStart(2, "0")} /
                            </span>
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] border border-line bg-surface-2 text-ink-2">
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
                        </div>
                    ))}
                </div>
            </Shell>
        </section>
    );
}

// ── CTA-полоса для разработчика ───────────────────────────────────────────

export function DevCtaSection({ goDev }: { goDev: () => void }) {
    const root = useRef<HTMLElement | null>(null);
    useReveal(root);
    return (
        <section ref={root} className="border-b border-line bg-surface-2/50 py-16 md:py-24">
            <Shell>
                <div
                    data-reveal="fade"
                    className="border border-line bg-surface"
                >
                    <div className="grid grid-cols-1 items-center gap-8 p-6 md:p-10 lg:grid-cols-2">
                        <div className="min-w-0">
                            <TechLabel>05 / Вход в базу</TechLabel>
                            <h2 className="mt-3 max-w-[20ch] font-heading text-[clamp(26px,3.2vw,40px)] font-extrabold leading-[1.08] tracking-[-0.02em] text-ink [text-wrap:balance]">
                                Хотите в базу проверенных инженеров?
                            </h2>
                            <div className="mt-6">
                                <BtnPrimary onClick={goDev}>
                                    Пройти тест <ArrowRight size={16} />
                                </BtnPrimary>
                            </div>
                        </div>
                        <div
                            data-reveal="group"
                            className="grid grid-cols-1 gap-x-8 sm:grid-cols-2"
                        >
                            {DEV_CTA_ITEMS.map((item) => (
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
                </div>
            </Shell>
        </section>
    );
}
