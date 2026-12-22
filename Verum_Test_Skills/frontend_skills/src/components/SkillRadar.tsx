import type { ReactNode } from "react";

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

// Иконки осей в режиме labelMode="icon": 24x24, stroke-стиль.
const SKILL_ICONS: Record<string, ReactNode> = {
    prompting: (
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    ),
    code_understanding: (
        <>
            <path d="m16 18 6-6-6-6" />
            <path d="m8 6-6 6 6 6" />
        </>
    ),
    architecture: (
        <>
            <path d="M12 2 2 7l10 5 10-5-10-5z" />
            <path d="m2 17 10 5 10-5" />
            <path d="m2 12 10 5 10-5" />
        </>
    ),
    adaptability: (
        <>
            <circle cx="12" cy="12" r="10" />
            <path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z" />
        </>
    ),
    soft_skills: (
        <>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </>
    ),
};

interface SkillRadarProps {
    skills: SkillData[];
    /** "text" — подписи словами (отчёт), "icon" — svg-иконки на осях (пример профиля). */
    labelMode?: "text" | "icon";
    maxWidth?: number;
}

export function SkillRadar({
    skills,
    labelMode = "text",
    maxWidth = 360,
}: SkillRadarProps) {
    if (!skills || skills.length === 0) return null;

    const size = 300;
    const center = size / 2;
    const radius = size / 2 - 40; // отступ для подписей
    const count = skills.length;
    const isIcon = labelMode === "icon";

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
            <svg
                viewBox={isIcon ? "-4 -4 308 308" : "-70 -30 440 365"}
                className="h-auto w-full"
                style={{ maxWidth }}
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
                <polygon
                    points={points}
                    fill="var(--accent, #10b981)"
                    fillOpacity={0.2}
                    stroke="var(--accent, #10b981)"
                    strokeWidth={2}
                />

                {/* 4. Точки на вершинах */}
                {skills.map((s, i) => {
                    const { x, y } = getPoint(i, s.score);
                    return (
                        <circle
                            key={i}
                            cx={x}
                            cy={y}
                            r={4}
                            fill="var(--accent, #10b981)"
                        />
                    );
                })}

                {/* 5. Подписи осей */}
                {isIcon
                    ? skills.map((s, i) => {
                          const { x, y } = getPoint(i, 114);
                          const icon = SKILL_ICONS[s.skill];
                          if (!icon) return null;
                          return (
                              <g
                                  key={i}
                                  transform={`translate(${x - 13}, ${y - 13}) scale(1.08)`}
                                  fill="none"
                                  stroke="var(--ink-2, #374151)"
                                  strokeWidth={1.8}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                              >
                                  {icon}
                              </g>
                          );
                      })
                    : skills.map((s, i) => {
                          const { x, y } = getPoint(i, 118); // Чуть дальше 100%
                          const lines = wrapLabel(
                              SKILL_LABELS[s.skill] || s.skill,
                          );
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
                                      <tspan
                                          key={li}
                                          x={x}
                                          dy={li === 0 ? 0 : 14}
                                      >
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
