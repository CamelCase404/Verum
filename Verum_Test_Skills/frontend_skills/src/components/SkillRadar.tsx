import { motion } from "framer-motion";

export interface SkillData {
    skill: string;
    score: number;
    verdict: "strong" | "ok" | "weak";
}

export const SKILL_LABELS: Record<string, string> = {
    architecture: "Архитектура",
    code_understanding: "Понимание кода",
    prompting: "Работа с ИИ",
    adaptability: "Адаптивность",
    soft_skills: "Soft Skills",
};

export function SkillRadar({ skills }: { skills: SkillData[] }) {
    if (!skills || skills.length === 0) return null;

    const size = 300;
    const center = size / 2;
    const radius = size / 2 - 40; // отступ для подписей
    const count = skills.length;

    // Переносим длинную метку на две строки, балансируя длину линий
    const wrapLabel = (label: string): string[] => {
        const words = label.split(" ");
        if (words.length < 2) return [label];
        let best = 1; // индекс разрыва с минимальной максимальной длиной строки
        let bestMax = Infinity;
        for (let cut = 1; cut < words.length; cut++) {
            const line1 = words.slice(0, cut).join(" ").length;
            const line2 = words.slice(cut).join(" ").length;
            const maxLen = Math.max(line1, line2);
            if (maxLen < bestMax) {
                bestMax = maxLen;
                best = cut;
            }
        }
        return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
    };

    // Вычисляем координаты для точки на оси
    const getPoint = (index: number, value: number) => {
        const angle = (Math.PI * 2 * index) / count - Math.PI / 2; // начинаем сверху
        const r = (value / 100) * radius;
        return {
            x: center + r * Math.cos(angle),
            y: center + r * Math.sin(angle),
        };
    };

    // Строим полигон (соединяем точки)
    const points = skills
        .map((s, i) => {
            const { x, y } = getPoint(i, s.score);
            return `${x},${y}`;
        })
        .join(" ");

    // Оси (линии от центра)
    const axes = skills.map((_, i) => getPoint(i, 100));

    // Сетка (концентрические многоугольники)
    const gridLevels = [20, 40, 60, 80, 100];

    return (
        <div className="flex flex-col items-center">
            {/* viewBox с запасом под подписи осей — на 360px ничего не обрезается */}
            <svg
                viewBox="-70 -30 440 365"
                className="h-auto w-full max-w-[360px]"
                role="img"
                aria-label="Диаграмма навыков"
            >
                {/* 1. Сетка */}
                {gridLevels.map((level) => (
                    <polygon
                        key={level}
                        points={skills
                            .map((_, i) => {
                                const { x, y } = getPoint(i, level);
                                return `${x},${y}`;
                            })
                            .join(" ")}
                        fill="none"
                        stroke="var(--line, #e5e7eb)"
                        strokeWidth={1}
                        opacity={0.5}
                    />
                ))}

                {/* 2. Оси */}
                {axes.map((p, i) => (
                    <line
                        key={i}
                        x1={center}
                        y1={center}
                        x2={p.x}
                        y2={p.y}
                        stroke="var(--line, #e5e7eb)"
                        strokeWidth={1}
                        opacity={0.5}
                    />
                ))}

                {/* 3. Заливка (Полигон) */}
                <motion.polygon
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    points={points}
                    fill="var(--accent, #10b981)"
                    fillOpacity={0.2}
                    stroke="var(--accent, #10b981)"
                    strokeWidth={2}
                    style={{ transformOrigin: `${center}px ${center}px` }}
                />

                {/* 4. Точки на вершинах */}
                {skills.map((s, i) => {
                    const { x, y } = getPoint(i, s.score);
                    return (
                        <motion.circle
                            key={i}
                            initial={{ r: 0 }}
                            animate={{ r: 4 }}
                            transition={{ duration: 0.4, delay: 0.6 + i * 0.1 }}
                            cx={x}
                            cy={y}
                            fill="var(--accent, #10b981)"
                        />
                    );
                })}

                {/* 5. Подписи осей (длинные переносятся на две строки) */}
                {skills.map((s, i) => {
                    const { x, y } = getPoint(i, 118); // Чуть дальше 100%
                    const lines = wrapLabel(SKILL_LABELS[s.skill] || s.skill);
                    return (
                        <text
                            key={i}
                            x={x}
                            y={lines.length > 1 ? y - 7 : y}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            className="text-[13px] font-semibold fill-ink-2"
                        >
                            {lines.map((line, li) => (
                                <tspan key={li} x={x} dy={li === 0 ? 0 : 14}>
                                    {line}
                                </tspan>
                            ))}
                        </text>
                    );
                })}
            </svg>
        </div>
    );
}
