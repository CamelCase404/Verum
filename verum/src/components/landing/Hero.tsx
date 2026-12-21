import { lazy, Suspense, useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowRight } from "lucide-react";
import { Shell, BtnPrimary, BtnSecondary, TechLabel } from "./ui";
import { EASE, prefersReducedMotion, useReveal } from "@/lib/landingMotion";

// three.js вынесен в отдельный чанк: 3D-сцена грузится асинхронно.
const HeroScene = lazy(() =>
    import("./HeroScene").then((m) => ({ default: m.HeroScene })),
);

const HERO_STATS = [
    { v: "70%", l: "кандидатов отсеивается" },
    { v: "3 дня", l: "до шортлиста" },
    { v: "45 мин", l: "средний тест" },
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

export function Hero({
    goCompany,
    goDev,
}: {
    goCompany: () => void;
    goDev: () => void;
}) {
    const root = useRef<HTMLElement | null>(null);

    // Одна оркестрированная входная сцена: линии заголовка → подзаголовок → CTA → метрики.
    useEffect(() => {
        const el = root.current;
        if (!el || prefersReducedMotion()) return;
        const ctx = gsap.context(() => {
            const tl = gsap.timeline({ defaults: { ease: EASE } });
            tl.fromTo(
                el.querySelectorAll(".rl-i"),
                { yPercent: 112 },
                { yPercent: 0, duration: 1.0, stagger: 0.1 },
            )
                .fromTo(
                    el.querySelector("[data-hero-sub]"),
                    { autoAlpha: 0, y: 16 },
                    { autoAlpha: 1, y: 0, duration: 0.7 },
                    "-=0.55",
                )
                .fromTo(
                    el.querySelectorAll("[data-hero-cta]"),
                    { autoAlpha: 0, y: 14 },
                    { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08 },
                    "-=0.4",
                )
                .fromTo(
                    el.querySelectorAll("[data-hero-stat]"),
                    { autoAlpha: 0, y: 14 },
                    { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.09 },
                    "-=0.35",
                )
                .fromTo(
                    el.querySelectorAll("[data-hero-frame]"),
                    { autoAlpha: 0, y: 22 },
                    { autoAlpha: 1, y: 0, duration: 0.9 },
                    "-=0.9",
                );
        }, el);
        return () => ctx.revert();
    }, []);

    return (
        <section
            ref={root}
            className="relative overflow-hidden border-b border-line"
        >
            <Shell className="grid grid-cols-1 items-center gap-12 py-14 md:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16">
                <div className="min-w-0">
                    <h1 className="font-heading text-[clamp(40px,5.6vw,76px)] font-extrabold leading-[1.03] tracking-[-0.025em] text-ink [text-wrap:balance]">
                        {[
                            "Нанимайте только",
                            "проверенных",
                            "разработчиков",
                        ].map((line, i) => (
                            <span
                                key={i}
                                className="block overflow-hidden pb-[0.06em]"
                            >
                                <span className="rl-i block will-change-transform">
                                    {line}
                                </span>
                            </span>
                        ))}
                    </h1>
                    <p
                        data-hero-sub
                        className="mt-6 max-w-[54ch] text-[16px] leading-[1.6] text-ink-2 md:text-[17.5px]"
                    >
                        ИИ-интервью с античитом и записью видео: 10 вопросов под
                        ваш стек, отчёт с грейдом и пятью компетенциями.
                        Шортлист — на третий день после старта вакансии.
                    </p>
                    <div className="mt-9 flex flex-col items-start gap-3 sm:flex-row">
                        <BtnPrimary onClick={goCompany} data-hero-cta="">
                            Нанять <ArrowRight size={16} />
                        </BtnPrimary>
                        <BtnSecondary onClick={goDev} data-hero-cta="">
                            Я разработчик
                        </BtnSecondary>
                    </div>
                    <div className="mt-12 flex max-w-[560px] items-stretch divide-x divide-line border-y border-line">
                        {HERO_STATS.map((s) => (
                            <div
                                key={s.l}
                                data-hero-stat
                                className="min-w-0 flex-1 py-4 pl-4 first:pl-0"
                            >
                                <div className="font-heading text-[24px] font-extrabold leading-none tracking-[-0.02em] text-ink tabular-nums md:text-[28px]">
                                    {s.v}
                                </div>
                                <div className="mt-2 font-mono text-[11px] uppercase leading-snug tracking-[0.08em] text-ink-3">
                                    {s.l}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Технический frame сцены: 1px-рамка, моно-метаданные, WebGL внутри. */}
                <div data-hero-frame className="relative min-w-0">
                    <div className="relative h-[340px] border border-line bg-surface md:h-[480px] lg:h-[520px]">
                        <Suspense fallback={<div className="h-full w-full" />}>
                            <HeroScene heroRef={root} />
                        </Suspense>
                        <div className="pointer-events-none absolute left-3 top-3">
                            <TechLabel>Сцена 01 / WebGL</TechLabel>
                        </div>
                        <div className="pointer-events-none absolute bottom-3 right-3">
                            <TechLabel>Верификация / R3F</TechLabel>
                        </div>
                        {/* Угловые метки рамки */}
                        <span
                            className="pointer-events-none absolute -left-px -top-px h-3 w-3 border-l-2 border-t-2 border-accent"
                            aria-hidden
                        />
                        <span
                            className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-accent"
                            aria-hidden
                        />
                    </div>
                </div>
            </Shell>
        </section>
    );
}

// ── Полоса актуального стека ──────────────────────────────────────────────

export function StackStrip() {
    const root = useRef<HTMLDivElement | null>(null);
    useReveal(root);
    return (
        <div
            ref={root}
            data-reveal="group"
            className="border-b border-line bg-surface-2/60 py-4"
        >
            <Shell className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
                <TechLabel className="normal-case tracking-[0.06em]">
                    Вопросы генерируются под актуальный стек:
                </TechLabel>
                <span className="flex flex-wrap items-center gap-1.5">
                    {STACK_STRIP.map((t) => (
                        <span
                            key={t}
                            className="rounded-none border border-line bg-surface px-2.5 py-1 text-[12.5px] font-medium text-ink-2"
                        >
                            {t}
                        </span>
                    ))}
                </span>
            </Shell>
        </div>
    );
}
