import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { TechLabel } from "./ui";

export interface ShowcaseItem {
    title: string;
    desc: string;
    img: string;
    meta?: string;
    icon?: LucideIcon;
}

// Sticky-шоукейс: слева нумерованные строки, справа закреплённый кадр.
// Активная строка определяется IntersectionObserver; кадр кросс-фейдится.
export function StickyShowcase({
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
                                <TechLabel className="!text-ink-4">
                                    {String(i + 1).padStart(2, "0")} /
                                </TechLabel>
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
                            <h3 className="font-heading text-[19px] font-bold leading-tight tracking-[-0.01em] text-ink md:text-[22px]">
                                {it.title}
                            </h3>
                            {it.meta && (
                                <span className="ml-auto shrink-0">
                                    <TechLabel className="!text-accent">
                                        {it.meta}
                                    </TechLabel>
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
                        <p className="max-w-[58ch] text-[14.5px] leading-[1.6] text-ink-2 md:text-[15.5px]">
                            {it.desc}
                        </p>
                    </div>
                ))}
                <div className="border-t border-line" />
            </div>

            <div className="hidden lg:block">
                <div className="sticky top-24">
                    <div className="relative mx-auto h-[440px] w-full max-w-[480px] border border-line bg-surface">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.img
                                key={cur.img}
                                src={cur.img}
                                alt={cur.title}
                                loading="eager"
                                decoding="async"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.25, ease: "easeOut" }}
                                className="absolute inset-0 m-auto h-full w-auto max-w-full object-contain p-6"
                            />
                        </AnimatePresence>
                        <div className="pointer-events-none absolute bottom-3 left-3">
                            <TechLabel>
                                {String(active + 1).padStart(2, "0")} /{" "}
                                {String(items.length).padStart(2, "0")}
                            </TechLabel>
                        </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                        <TechLabel>
                            {cur.title.toUpperCase()}
                        </TechLabel>
                        <div className="flex gap-1.5">
                            {items.map((it, i) => (
                                <button
                                    key={it.title}
                                    type="button"
                                    aria-label={it.title}
                                    onClick={() => setActive(i)}
                                    className={`h-[3px] cursor-pointer transition-colors duration-200 ${
                                        i === active
                                            ? "w-7 bg-accent"
                                            : "w-3 bg-line-2 hover:bg-ink-4"
                                    }`}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Обёртка-строка с верхней линией — базовый ритм списков лендинга.
export function LineRow({
    children,
    className = "",
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className={`border-t border-line ${className}`}>{children}</div>
    );
}
