import type { ReactNode } from "react";

// ── Контейнер модульной сетки ─────────────────────────────────────────────

export function Shell({
    children,
    className = "",
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={`mx-auto w-full max-w-[1240px] px-5 md:px-8 ${className}`}
        >
            {children}
        </div>
    );
}

// ── Техническая моно-подпись (индексы секций, метаданные) ─────────────────

export function TechLabel({
    children,
    className = "",
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <span
            className={`font-mono text-[11px] uppercase tracking-[0.16em] text-ink-3 ${className}`}
        >
            {children}
        </span>
    );
}

// ── 1px-линия-разделитель с отрисовкой scaleX при скролле ─────────────────

export function Rule({ className = "" }: { className?: string }) {
    return (
        <div
            data-reveal="rule"
            className={`h-px w-full bg-line-2 ${className}`}
            aria-hidden
        />
    );
}

// ── Заголовок из строк под маской (построчное появление из-под clip) ──────

export function MaskLines({
    lines,
    className = "",
    as: Tag = "h2",
}: {
    lines: ReactNode[];
    className?: string;
    as?: "h1" | "h2" | "h3";
}) {
    return (
        <Tag data-reveal="lines" className={className}>
            {lines.map((line, i) => (
                <span key={i} className="block overflow-hidden pb-[0.08em]">
                    <span className="rl-i block will-change-transform">
                        {line}
                    </span>
                </span>
            ))}
        </Tag>
    );
}

// ── Заголовок секции: моно-индекс + маскированный заголовок + линия + подзаголовок ──
// Ревилы инициализирует корневой useReveal секции — здесь свой scope не создаём.

export function SectionHead({
    index,
    titleLines,
    sub,
    className = "",
}: {
    index?: string;
    titleLines: ReactNode[];
    sub?: string;
    className?: string;
}) {
    return (
        <header className={`mb-12 md:mb-16 ${className}`}>
            {index && (
                <div className="mb-4 flex items-center gap-3">
                    <TechLabel>{index}</TechLabel>
                    <div
                        data-reveal="rule"
                        className="h-px flex-1 bg-line"
                        aria-hidden
                    />
                </div>
            )}
            <MaskLines
                lines={titleLines}
                className="max-w-[760px] font-heading text-[clamp(28px,3.6vw,44px)] font-extrabold leading-[1.06] tracking-[-0.02em] text-ink [text-wrap:balance]"
            />
            {sub && (
                <p
                    data-reveal="fade"
                    className="mt-5 max-w-[62ch] text-[15.5px] leading-[1.6] text-ink-2 md:text-[16.5px]"
                >
                    {sub}
                </p>
            )}
        </header>
    );
}

// ── Кнопки: строгие прямоугольники, акцент из палитры ─────────────────────

const btnBase =
    "inline-flex h-[52px] cursor-pointer items-center justify-center gap-2 rounded-[3px] font-heading text-[14.5px] font-semibold transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.96] disabled:active:scale-100";

export function BtnPrimary({
    children,
    onClick,
    className = "",
    ...rest
}: {
    children: ReactNode;
    onClick?: () => void;
    className?: string;
} & React.ComponentPropsWithoutRef<"button">) {
    return (
        <button
            onClick={onClick}
            className={`${btnBase} bg-accent px-8 text-white hover:bg-accent-2 ${className}`}
            {...rest}
        >
            {children}
        </button>
    );
}

export function BtnSecondary({
    children,
    onClick,
    className = "",
    ...rest
}: {
    children: ReactNode;
    onClick?: () => void;
    className?: string;
} & React.ComponentPropsWithoutRef<"button">) {
    return (
        <button
            onClick={onClick}
            className={`${btnBase} border border-line bg-surface px-6 text-ink hover:border-ink-4 ${className}`}
            {...rest}
        >
            {children}
        </button>
    );
}
