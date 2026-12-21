export function CodeBlock({ code }: { code: string }) {
    const lines = code.split("\n");
    return (
        <div className="mt-3 flex overflow-hidden rounded-[10px] border border-line bg-[var(--code-bg)] text-[var(--code-ink)]">
            {/* Нумерация */}
            <div className="select-none border-r border-[var(--code-border)] bg-[var(--code-gutter-bg)] px-2 py-3 text-right font-mono text-[14px] text-[var(--code-gutter-ink)]">
                {lines.map((_, i) => (
                    <div key={i}>{i + 1}</div>
                ))}
            </div>
            {/* Код */}
            <pre className="verum-scroll min-w-0 flex-1 overflow-x-auto whitespace-pre p-3 font-mono text-[14px]">
                <code>{code}</code>
            </pre>
        </div>
    );
}
