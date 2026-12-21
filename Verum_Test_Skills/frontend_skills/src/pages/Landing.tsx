import {
    useEffect,
    useMemo,
    useState,
    type CSSProperties,
    type ReactNode,
} from "react";
import {
    AlertTriangle,
    RotateCcw,
    Loader2,
    Check,
    ShieldAlert,
    Sun,
    Moon,
    ArrowLeft,
    Lock,
    Building2,
    ChevronDown,
    Bot,
    Code2,
    Flame,
    Sparkles,
    CheckCircle2,
    Gauge,
} from "lucide-react";
import { api, ApiError } from "../api";
import { getIcon } from "../icons";
import {
    motion,
    useMotionValue,
    useSpring,
    useTransform,
    useReducedMotion,
    type Variants,
} from "framer-motion";
import type {
    CatalogResponse,
    LevelApi,
    LevelId,
    StackOption,
    SessionState,
} from "../types";
import type { StartPayload } from "../App";

interface Props {
    activeSession: SessionState | null;
    onStarted: (payload: StartPayload) => void;
    onAbandon: () => void;
}

const LEVEL_TO_API: Record<LevelId, LevelApi> = {
    junior: "Junior",
    middle: "Middle",
    senior: "Senior",
};

const STACK_MAP: Record<string, string> = {
    "mobile (ios)": "mobile",
    "mobile (android)": "mobile",
    frontend: "frontend",
    backend: "backend",
    gamedev: "gamedev",
    "devops / sre": "devops",
    "data / ml": "data",
    fullstack: "fullstack",
    analytics: "analytics",
    "data analyst": "analytics",
    analyst: "analytics",
};

const LANG_MAP: Record<string, string> = {
    ts: "ts",
    js: "js",
    python: "python",
    java: "java",
    go: "go",
    csharp: "csharp",
    cplusplus: "cpp",
    cpp: "cpp",
    php: "php",
    ruby: "ruby",
    rust: "rust",
    swift: "swift",
    kotlin: "kotlin",
    dart: "dart",
    gdscript: "gdscript",
    node: "node",
    r: "r",
    docker: "docker",
    k8s: "k8s",
    kubernetes: "k8s",
    terraform: "terraform",
    ansible: "ansible",
    bash: "bash",
    react: "react",
    vue: "vue",
    angular: "angular",
    svelte: "svelte",
    next: "next",
    fastapi: "fastapi",
    django: "django",
    flask: "flask",
    express: "express",
    nestjs: "nestjs",
    gin: "gin",
    fiber: "fiber",
    spring: "spring",
    aspnet: "aspnet",
    laravel: "laravel",
    symfony: "symfony",
    unity: "unity",
    unreal: "unreal",
    godot: "godot",
    typescript: "ts",
    javascript: "js",
    html: "html",
    css: "css",
    "node.js": "node",
    "c#": "csharp",
    "next.js": "next",
    "objective-c": "objc",
    objc: "objc",
    swiftui: "swiftui",
    uikit: "uikit",
    combine: "combine",
    "jetpack compose": "compose",
    compose: "compose",
    coroutines: "coroutines",
    "unity (c#)": "unity",
    "unreal (c++)": "unreal",
    "godot (gdscript)": "godot",
    "gdscript (godot)": "gdscript",
    pandas: "pandas",
    pytorch: "pytorch",
    tensorflow: "tensorflow",
    sql: "sql",
    postgres: "postgres",
    clickhouse: "clickhouse",
    numpy: "numpy",
    dax: "powerbi",
};

function Label({
    children,
    right,
}: {
    children: ReactNode;
    right?: ReactNode;
}) {
    return (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-bold uppercase tracking-[0.12em] text-muted sm:text-sm">
                {children}
            </span>
            {right}
        </div>
    );
}

const VALID_LEVELS: string[] = ["junior", "middle", "senior"];

// ── Визуальные константы лендинга ─────────────────────────────────────────

// Полупрозрачная «стеклянная» поверхность на токенах темы:
// color-mix смешивает цвет токена с прозрачным, поэтому light/dark
// темы работают одинаково без дублирования палитры.
const glass = (opacity = 62): CSSProperties => ({
    background: `color-mix(in srgb, var(--surface) ${opacity}%, transparent)`,
    backdropFilter: "blur(16px)",
    WebkitBackdropFilter: "blur(16px)",
    border: "1px solid color-mix(in srgb, var(--line-2) 65%, transparent)",
});

const STAGES = [
    {
        n: "01",
        icon: Bot,
        name: "Промпты для ИИ",
        desc: "Пишете ТЗ для ИИ-копилота: как ставите задачу, фиксируете ограничения и критерии приёмки.",
        count: "5 вопросов",
    },
    {
        n: "02",
        icon: Code2,
        name: "Ревью ИИ-кода",
        desc: "Находите скрытый дефект в реальном коде — с живым API библиотеки, а не из вакуума.",
        count: "3 вопроса",
    },
    {
        n: "03",
        icon: Flame,
        name: "Стресс-тест",
        desc: "Диагностируете аварию по логам и разберёте вредный совет, который дал ИИ.",
        count: "2 вопроса",
    },
];

// Иллюстративный профиль для hero-орба (подпись под орбом честно помечает,
// что это пример, а не результат конкретного пользователя).
const ORB_SCORES = [72, 91, 84, 66, 78];

const orbPoint = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / ORB_SCORES.length - Math.PI / 2;
    const r = (v / 100) * 112;
    return [170 + r * Math.cos(a), 170 + r * Math.sin(a)];
};

const orbPoly = (vals: number[]) =>
    vals
        .map((v, i) =>
            orbPoint(i, v)
                .map((n) => n.toFixed(1))
                .join(","),
        )
        .join(" ");

// Плавающий glass-чип поверх орба. translateZ на внешнем контейнере даёт
// настоящий Z-слой в 3D-пространстве perspective; framer анимирует только
// внутренний wrapper, чтобы не конфликтовать с transform.
function FloatChip({
    reduce,
    delay,
    z,
    className,
    children,
}: {
    reduce: boolean | null;
    delay: number;
    z: number;
    className: string;
    children: ReactNode;
}) {
    return (
        <div
            className={`absolute ${className}`}
            style={{ transform: `translateZ(${z}px)` }}
        >
            <motion.div
                animate={reduce ? undefined : { y: [0, -7, 0] }}
                transition={{
                    duration: 5.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay,
                }}
            >
                <div
                    className="flex items-center gap-2 rounded-[12px] px-3 py-2 text-[13px] font-semibold shadow-[0_18px_44px_-18px_rgba(0,0,0,0.55)]"
                    style={glass(74)}
                >
                    {children}
                </div>
            </motion.div>
        </div>
    );
}

// Hero-визуал: «3D» радар-орб — глянцевый SVG-полигон под стеклянным
// куполом с наклоняющейся от курсора перспективой (preserve-3d).
function HeroOrb({ reduce }: { reduce: boolean | null }) {
    const mx = useMotionValue(0);
    const my = useMotionValue(0);
    const rotX = useSpring(useTransform(my, [-0.5, 0.5], [9, -9]), {
        stiffness: 140,
        damping: 20,
    });
    const rotY = useSpring(useTransform(mx, [-0.5, 0.5], [-11, 11]), {
        stiffness: 140,
        damping: 20,
    });

    return (
        <div
            className="relative mx-auto w-full max-w-[440px]"
            style={{ perspective: "1100px" }}
            onPointerMove={(e) => {
                if (reduce) return;
                const r = e.currentTarget.getBoundingClientRect();
                mx.set((e.clientX - r.left) / r.width - 0.5);
                my.set((e.clientY - r.top) / r.height - 0.5);
            }}
            onPointerLeave={() => {
                mx.set(0);
                my.set(0);
            }}
        >
            <motion.div
                style={
                    reduce
                        ? undefined
                        : {
                              rotateX: rotX,
                              rotateY: rotY,
                              transformStyle: "preserve-3d",
                          }
                }
                animate={reduce ? undefined : { y: [0, -10, 0] }}
                transition={
                    reduce
                        ? undefined
                        : { duration: 7, repeat: Infinity, ease: "easeInOut" }
                }
            >
                {/* Свечение за орбом */}
                <div
                    aria-hidden
                    className="absolute inset-6 rounded-full blur-[70px]"
                    style={{
                        background:
                            "radial-gradient(circle, color-mix(in srgb, var(--accent) 30%, transparent), transparent 70%)",
                    }}
                />

                <svg viewBox="0 0 340 340" className="relative w-full">
                    <defs>
                        <radialGradient id="orbHalo" cx="50%" cy="45%" r="62%">
                            <stop
                                offset="0%"
                                stopColor="var(--accent-3)"
                                stopOpacity="0.26"
                            />
                            <stop
                                offset="55%"
                                stopColor="var(--accent-2)"
                                stopOpacity="0.1"
                            />
                            <stop
                                offset="100%"
                                stopColor="var(--accent)"
                                stopOpacity="0"
                            />
                        </radialGradient>
                        <linearGradient
                            id="orbFill"
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="1"
                        >
                            <stop offset="0%" stopColor="var(--accent-3)" />
                            <stop offset="100%" stopColor="var(--accent-2)" />
                        </linearGradient>
                        <linearGradient
                            id="orbGloss"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor="#ffffff"
                                stopOpacity="0.16"
                            />
                            <stop
                                offset="100%"
                                stopColor="#ffffff"
                                stopOpacity="0"
                            />
                        </linearGradient>
                        <filter
                            id="orbSoft"
                            x="-40%"
                            y="-40%"
                            width="180%"
                            height="180%"
                        >
                            <feGaussianBlur stdDeviation="7" />
                        </filter>
                    </defs>

                    {/* Гало и медленно вращающееся пунктирное кольцо */}
                    <circle cx="170" cy="170" r="150" fill="url(#orbHalo)" />
                    <motion.g
                        animate={reduce ? undefined : { rotate: 360 }}
                        transition={
                            reduce
                                ? undefined
                                : {
                                      duration: 90,
                                      repeat: Infinity,
                                      ease: "linear",
                                  }
                        }
                        style={{ originX: "170px", originY: "170px" }}
                    >
                        <circle
                            cx="170"
                            cy="170"
                            r="147"
                            fill="none"
                            stroke="var(--line-2)"
                            strokeOpacity="0.55"
                            strokeDasharray="2 11"
                        />
                    </motion.g>

                    {/* Сетка и оси */}
                    {[25, 50, 75, 100].map((v) => (
                        <polygon
                            key={v}
                            points={orbPoly(ORB_SCORES.map(() => v))}
                            fill="none"
                            stroke="var(--line)"
                            strokeWidth="1"
                            opacity="0.55"
                        />
                    ))}
                    {ORB_SCORES.map((_, i) => {
                        const [x, y] = orbPoint(i, 100);
                        return (
                            <line
                                key={i}
                                x1="170"
                                y1="170"
                                x2={x}
                                y2={y}
                                stroke="var(--line)"
                                strokeWidth="1"
                                opacity="0.45"
                            />
                        );
                    })}

                    {/* Полигон профиля: свеченая подложка + основной контур */}
                    <motion.polygon
                        initial={
                            reduce ? undefined : { opacity: 0, scale: 0.6 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{
                            duration: 0.9,
                            ease: "easeOut",
                            delay: 0.35,
                        }}
                        style={{ transformOrigin: "170px 170px" }}
                        points={orbPoly(ORB_SCORES)}
                        fill="url(#orbFill)"
                        opacity="0.4"
                        filter="url(#orbSoft)"
                    />
                    <motion.polygon
                        initial={
                            reduce ? undefined : { opacity: 0, scale: 0.6 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{
                            duration: 0.9,
                            ease: "easeOut",
                            delay: 0.35,
                        }}
                        style={{ transformOrigin: "170px 170px" }}
                        points={orbPoly(ORB_SCORES)}
                        fill="url(#orbFill)"
                        fillOpacity="0.3"
                        stroke="var(--accent-3)"
                        strokeWidth="2"
                        strokeLinejoin="round"
                    />

                    {/* Вершины с белым ядром — стеклянный блик */}
                    {ORB_SCORES.map((v, i) => {
                        const [x, y] = orbPoint(i, v);
                        return (
                            <g key={i}>
                                <circle
                                    cx={x}
                                    cy={y}
                                    r="4.5"
                                    fill="var(--accent-3)"
                                />
                                <circle
                                    cx={x}
                                    cy={y}
                                    r="1.8"
                                    fill="#ffffff"
                                    opacity="0.9"
                                />
                            </g>
                        );
                    })}

                    {/* Стеклянный купол: глянцевый блик сверху */}
                    <ellipse
                        cx="170"
                        cy="128"
                        rx="134"
                        ry="90"
                        fill="url(#orbGloss)"
                    />
                </svg>

                {/* Плавающие glass-чипы поверх орба (Z-слои) */}
                <FloatChip
                    reduce={reduce}
                    delay={0.4}
                    z={55}
                    className="left-0 top-8 sm:-left-7"
                >
                    <CheckCircle2
                        size={15}
                        className="shrink-0 text-accent-3"
                    />
                    <span className="whitespace-nowrap">Понимание кода</span>
                    <span className="tabular-nums text-accent-3">91</span>
                </FloatChip>
                <FloatChip
                    reduce={reduce}
                    delay={1.3}
                    z={80}
                    className="-right-1 top-1/3 sm:-right-9"
                >
                    <Sparkles size={15} className="shrink-0 text-accent-3" />
                    <span className="whitespace-nowrap">Работа с ИИ</span>
                    <span className="tabular-nums text-accent-3">84</span>
                </FloatChip>
                <FloatChip
                    reduce={reduce}
                    delay={2.1}
                    z={45}
                    className="bottom-3 left-6 sm:left-1"
                >
                    <Gauge size={15} className="shrink-0 text-accent-3" />
                    <span className="whitespace-nowrap">Грейд: Middle</span>
                </FloatChip>
            </motion.div>

            <p className="relative mt-2 text-center text-[13px] text-muted">
                Как выглядит профиль навыков после интервью
            </p>
        </div>
    );
}

// job_id из ?job_id= уже сохранён main.tsx до очистки URL, здесь только
// читаем его; путь /v/:slug — второй вход на страницу вакансии.
function readStoredJobId(): string | null {
    const pathMatch = window.location.pathname.match(/^\/v\/([^/?#]+)/);
    if (pathMatch) {
        localStorage.setItem("verum_test_job_id", pathMatch[1]);
        return pathMatch[1];
    }
    const jobId = localStorage.getItem("verum_test_job_id");
    return jobId && jobId !== "null" && jobId !== "undefined" ? jobId : null;
}

export default function Landing({
    activeSession,
    onStarted,
    onAbandon,
}: Props) {
    const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
    const [catalogError, setCatalogError] = useState<string | null>(null);
    const [levelId, setLevelId] = useState<LevelId>("middle");
    const [stackId, setStackId] = useState("");
    const [languageIds, setLanguageIds] = useState<string[]>([]);
    const [libraryId, setLibraryId] = useState("");
    const [loading, setLoading] = useState(false);
    // Инициализация из уже сохранённого job_id: до первого рендера видно
    // блокировку/загрузку, форма не мигает в разблокированном виде.
    const [isJobLocked, setIsJobLocked] = useState(
        () => readStoredJobId() !== null,
    );
    const [jobLoading, setJobLoading] = useState(
        () => readStoredJobId() !== null,
    );
    const [jobError, setJobError] = useState<string | null>(null);
    const [company, setCompany] = useState<{
        name?: string;
        avatar?: string;
    } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");
    const reduce = useReducedMotion();

    // Оркестрированная загрузка: одна волна fade/rise со stagger,
    // при prefers-reduced-motion контент появляется сразу.
    const containerV: Variants = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: { staggerChildren: 0.09, delayChildren: 0.05 },
        },
    };
    const itemV: Variants = {
        hidden: { opacity: 0, y: 22 },
        show: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.55, ease: "easeOut" },
        },
    };

    const scrollTo = (id: string) =>
        document.getElementById(id)?.scrollIntoView({
            behavior: reduce ? "auto" : "smooth",
            block: "start",
        });

    const toggleTheme = () => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem("theme", next);
    };

    useEffect(() => {
        const jobId = readStoredJobId();
        if (jobId) {
            let cancelled = false;
            const controller = new AbortController();
            const API =
                import.meta.env.VITE_API_URL || "https://api.verumskills.ru";
            const numeric = /^\d+$/.test(jobId);

            (async () => {
                try {
                    const res = await fetch(
                        numeric
                            ? `${API}/api/jobs/id/${encodeURIComponent(jobId)}`
                            : `${API}/api/jobs/${encodeURIComponent(jobId)}`,
                        {
                            signal: controller.signal,
                            headers: { Accept: "application/json" },
                        },
                    );
                    if (!res.ok)
                        throw new Error(
                            res.status === 404
                                ? "Вакансия не найдена или закрыта"
                                : `Не удалось загрузить вакансию (${res.status})`,
                        );
                    const data = await res.json();
                    // Размонтирование/отмена: привязку к вакансии не трогаем.
                    if (cancelled || controller.signal.aborted) return;

                    // Валидация до применения: неизвестный стек делает
                    // зафиксированное интервью невозможным.
                    const mappedStack =
                        STACK_MAP[String(data.stack ?? "").toLowerCase()];
                    if (!mappedStack)
                        throw new Error(
                            data.stack
                                ? `Вакансия использует неподдерживаемый стек: ${data.stack}`
                                : "В вакансии не указан стек",
                        );
                    const lvl = String(data.level ?? "").toLowerCase();
                    const validLevel = VALID_LEVELS.includes(lvl)
                        ? (lvl as LevelId)
                        : null;

                    // Нормализуем job_id по каноничному ответу сервера;
                    // существующую привязку не удаляем.
                    if (data.job_id != null && data.job_id !== "")
                        localStorage.setItem(
                            "verum_test_job_id",
                            String(data.job_id),
                        );

                    if (validLevel) setLevelId(validLevel);
                    if (data.company_name || data.company_avatar) {
                        setCompany({
                            name: data.company_name,
                            avatar: data.company_avatar,
                        });
                    }
                    setStackId(mappedStack);
                    if (data.languages) {
                        const valid = String(data.languages)
                            .split(",")
                            .map(
                                (l: string) => LANG_MAP[l.trim().toLowerCase()],
                            )
                            .filter(Boolean);
                        setLanguageIds(valid);
                    }
                    if (data.library_id) setLibraryId(data.library_id);
                    setJobLoading(false);
                } catch (err) {
                    if (cancelled || controller.signal.aborted) return;
                    console.error("Ошибка загрузки вакансии:", err);
                    // Ошибка загрузки: снимаем привязку, чтобы форма
                    // осталась редактируемой, и показываем причину.
                    localStorage.removeItem("verum_test_job_id");
                    setIsJobLocked(false);
                    setJobError(
                        err instanceof Error
                            ? err.message
                            : "Не удалось загрузить вакансию",
                    );
                    setJobLoading(false);
                }
            })();

            return () => {
                cancelled = true;
                controller.abort();
            };
        }

        const saved = localStorage.getItem("verum.lastSettings");
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (parsed.level)
                    setLevelId(String(parsed.level).toLowerCase() as LevelId);
                if (parsed.stack) setStackId(parsed.stack);
                if (Array.isArray(parsed.langs)) setLanguageIds(parsed.langs);
                localStorage.removeItem("verum.lastSettings");
            } catch {
                /* noop */
            }
        }
    }, []);

    const load = () => {
        setCatalogError(null);
        api.catalog()
            .then(setCatalog)
            .catch((e: unknown) =>
                setCatalogError(e instanceof ApiError ? e.message : String(e)),
            );
    };
    useEffect(() => {
        load();
    }, []);

    const stack: StackOption | undefined = useMemo(
        () => catalog?.stacks.find((s) => s.id === stackId),
        [catalog, stackId],
    );

    // Значения, пришедшие из вакансии, проверяем по каталогу: бэкенд может
    // прислать уровень или язык, которых нет в текущем каталоге.
    useEffect(() => {
        if (!catalog) return;
        if (levelId && !catalog.levels.some((l) => l.id === levelId))
            setLevelId("middle");
    }, [catalog, levelId]);

    // Вакансия может прислать стек, которого нет в текущем каталоге:
    // снимаем блокировку, иначе интервью нельзя ни запустить, ни настроить.
    useEffect(() => {
        if (!isJobLocked || !catalog || !stackId) return;
        if (catalog.stacks.some((s) => s.id === stackId)) return;
        localStorage.removeItem("verum_test_job_id");
        setIsJobLocked(false);
        setJobError(
            "Вакансия использует неподдерживаемый стек — выберите параметры вручную",
        );
    }, [catalog, isJobLocked, stackId]);

    useEffect(() => {
        if (!stack) return;
        setLanguageIds((ids) =>
            ids.filter((id) => stack.languages.some((l) => l.id === id)),
        );
    }, [stack]);

    const maxLangs = stack?.max_languages ?? 4;
    const libRequired = stack?.library_required ?? true;
    const hasLibraries = Boolean(
        stack &&
        languageIds.some((id) => {
            const lang = stack.languages.find((l) => l.id === id);
            return lang && lang.libraries && lang.libraries.length > 0;
        }),
    );
    const canStart =
        Boolean(
            stackId &&
            languageIds.length > 0 &&
            (!hasLibraries || !libRequired || libraryId),
        ) &&
        !loading &&
        !jobLoading;

    const toggleLanguage = (id: string) => {
        setLanguageIds((ids) => {
            if (ids.includes(id)) return ids.filter((x) => x !== id);
            if (maxLangs === 1) return [id];
            if (ids.length >= maxLangs) return ids;
            return [...ids, id];
        });
    };

    useEffect(() => {
        if (!isJobLocked || !stack || libraryId || languageIds.length === 0)
            return;
        const first = stack.languages
            .filter((l) => languageIds.includes(l.id))
            .flatMap((l) => l.libraries || [])[0];
        if (first) setLibraryId(first.id);
    }, [isJobLocked, stack, languageIds, libraryId]);

    const toggleLib = (id: string) => {
        setLibraryId((prev) => {
            const arr = prev ? prev.split(",").filter(Boolean) : [];
            if (arr.includes(id)) return arr.filter((x) => x !== id).join(",");
            if (arr.length >= 3) return prev;
            return [...arr, id].join(",");
        });
    };

    useEffect(() => {
        if (!libraryId || !stack) return;
        const chosen = libraryId.split(",").filter(Boolean);
        const allowed = new Set(
            stack.languages
                .filter((l) => languageIds.includes(l.id))
                .flatMap((l) => (l.libraries || []).map((x) => x.id)),
        );
        const kept = chosen.filter((id) => allowed.has(id));
        if (kept.length !== chosen.length) setLibraryId(kept.join(","));
    }, [stack, languageIds, libraryId]);

    const start = async () => {
        if (!canStart) return;
        setLoading(true);
        setError(null);
        try {
            const savedJobId =
                localStorage.getItem("verum_test_job_id") || null;
            const res = await api.startInterview(
                LEVEL_TO_API[levelId],
                stackId,
                languageIds,
                libraryId,
                savedJobId,
            );
            onStarted({
                interviewId: res.interview_id,
                level: levelId,
                stackId,
                languageId: languageIds.join(", "),
                firstQuestion: res.question,
                stage: res.stage,
                stageName: res.stage_name,
                levelName: activeLevel?.name,
                stackName: stack?.name,
                languageNames: languageIds
                    .map(
                        (id) =>
                            stack?.languages.find((l) => l.id === id)?.name ||
                            id,
                    )
                    .join(", "),
            });
        } catch (e) {
            setError(e instanceof ApiError ? e.message : String(e));
        } finally {
            setLoading(false);
        }
    };

    const activeLevel = catalog?.levels.find((l) => l.id === levelId);
    const libPool = (stack?.languages || [])
        .filter((l) => languageIds.includes(l.id))
        .flatMap((l) => l.libraries || [])
        .filter((lib, i, self) => self.findIndex((x) => x.id === lib.id) === i);

    return (
        <div className="relative min-h-screen overflow-x-hidden bg-page text-ink">
            {/* Фоновая среда: точечная сетка с затуханием + мягкие изумрудные орбы */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 overflow-hidden"
            >
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            "radial-gradient(var(--line-2) 1px, transparent 1px)",
                        backgroundSize: "26px 26px",
                        maskImage:
                            "radial-gradient(ellipse 90% 55% at 50% 0%, black 25%, transparent 75%)",
                        WebkitMaskImage:
                            "radial-gradient(ellipse 90% 55% at 50% 0%, black 25%, transparent 75%)",
                        opacity: 0.55,
                    }}
                />
                <motion.div
                    animate={
                        reduce ? undefined : { y: [0, 24, 0], x: [0, 14, 0] }
                    }
                    transition={
                        reduce
                            ? undefined
                            : {
                                  duration: 14,
                                  repeat: Infinity,
                                  ease: "easeInOut",
                              }
                    }
                    className="absolute -top-36 right-[-12%] h-[440px] w-[440px] rounded-full blur-[110px]"
                    style={{
                        background:
                            "radial-gradient(circle, var(--accent-soft), transparent 70%)",
                    }}
                />
                <motion.div
                    animate={
                        reduce ? undefined : { y: [0, -20, 0], x: [0, -12, 0] }
                    }
                    transition={
                        reduce
                            ? undefined
                            : {
                                  duration: 17,
                                  repeat: Infinity,
                                  ease: "easeInOut",
                                  delay: 2,
                              }
                    }
                    className="absolute left-[-16%] top-[46%] h-[400px] w-[400px] rounded-full blur-[110px]"
                    style={{
                        background:
                            "radial-gradient(circle, color-mix(in srgb, var(--accent) 20%, transparent), transparent 70%)",
                    }}
                />
            </div>

            <motion.div
                variants={containerV}
                initial={reduce ? "show" : "hidden"}
                animate="show"
                className="relative mx-auto w-full max-w-[1080px] px-4 pb-10 pt-6 sm:px-6 sm:pt-8 md:px-8"
            >
                {/* Шапка */}
                <motion.header
                    variants={itemV}
                    className="flex items-center justify-between gap-3"
                >
                    <a
                        href="https://verumskills.ru"
                        className="inline-flex min-h-11 min-w-0 items-center gap-2 text-[15px] text-ink-2 transition-colors hover:text-accent sm:min-h-0"
                    >
                        <ArrowLeft size={16} className="shrink-0" />{" "}
                        <span className="truncate">Вернуться на сайт</span>
                    </a>
                    <button
                        onClick={toggleTheme}
                        title="Переключить тему"
                        aria-label="Переключить тему"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-line bg-surface text-ink-2 transition-colors hover:border-accent hover:text-accent sm:h-9 sm:w-9"
                    >
                        {theme === "dark" ? (
                            <Moon size={17} />
                        ) : (
                            <Sun size={17} />
                        )}
                    </button>
                </motion.header>

                {/* Hero */}
                <section className="mt-10 grid items-center gap-10 sm:mt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
                    <motion.div variants={itemV}>
                        <h1 className="text-[34px] font-extrabold leading-[1.08] tracking-tight sm:text-[46px] md:text-[54px]">
                            Десять вопросов.
                            <br />
                            Три этапа.
                            <br />
                            Один честный вердикт.
                        </h1>
                        <p className="mt-5 max-w-[46ch] text-[16px] leading-relaxed text-ink-2 sm:text-[17px]">
                            ИИ-собеседование о том, как вы думаете: промпты для
                            ИИ-копилота, ревью кода и стресс-тест. Оценивает ИИ,
                            финальный грейд принимает человек.
                        </p>
                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <motion.button
                                whileHover={
                                    reduce ? undefined : { scale: 1.02 }
                                }
                                whileTap={{ scale: 0.98 }}
                                onClick={() => scrollTo("verum-config")}
                                className="inline-flex h-12 items-center gap-2 rounded-[12px] bg-accent px-7 text-[16px] font-bold text-white shadow-[0_18px_44px_-16px_var(--accent)] transition-colors hover:bg-accent-hover"
                            >
                                Настроить интервью
                                <ChevronDown size={17} />
                            </motion.button>
                            <motion.button
                                whileHover={
                                    reduce ? undefined : { scale: 1.02 }
                                }
                                whileTap={{ scale: 0.98 }}
                                onClick={() => scrollTo("verum-stages")}
                                className="inline-flex h-12 items-center rounded-[12px] px-6 text-[15px] font-semibold text-ink-2 transition-colors hover:text-accent"
                                style={glass(45)}
                            >
                                Как проходит
                            </motion.button>
                        </div>
                        <div className="mt-9 flex flex-wrap gap-x-9 gap-y-4">
                            {[
                                ["3", "этапа интервью"],
                                ["10", "вопросов с записью видео"],
                                ["Junior–Senior", "итоговый грейд"],
                            ].map(([num, caption]) => (
                                <div key={caption}>
                                    <div className="text-[21px] font-extrabold tabular-nums">
                                        {num}
                                    </div>
                                    <div className="mt-0.5 text-[13px] text-muted">
                                        {caption}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    <motion.div variants={itemV}>
                        <HeroOrb reduce={reduce} />
                    </motion.div>
                </section>

                {/* Этапы — реальная последовательность, поэтому нумерция уместна */}
                <section
                    id="verum-stages"
                    className="mt-16 scroll-mt-6 sm:mt-20"
                >
                    <motion.div variants={itemV}>
                        <Label>Как проходит интервью</Label>
                    </motion.div>
                    <div className="grid gap-4 sm:grid-cols-3">
                        {STAGES.map((s) => (
                            <motion.div
                                key={s.n}
                                variants={itemV}
                                whileHover={reduce ? undefined : { y: -6 }}
                                transition={{
                                    type: "spring",
                                    stiffness: 300,
                                    damping: 24,
                                }}
                                className="rounded-[14px] p-5"
                                style={glass(52)}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-[14px] font-bold tabular-nums text-accent">
                                        {s.n}
                                    </span>
                                    <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
                                        <s.icon size={18} />
                                    </span>
                                </div>
                                <h3 className="mt-4 text-[17px] font-bold tracking-tight">
                                    {s.name}
                                </h3>
                                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
                                    {s.desc}
                                </p>
                                <div className="mt-4 text-[13px] font-semibold text-accent">
                                    {s.count}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>

                {/* Предупреждение о записи */}
                <motion.div
                    variants={itemV}
                    className="mt-10 flex items-start gap-3 rounded-[12px] p-4"
                    style={{
                        ...glass(45),
                        borderLeft: "2px solid var(--accent)",
                    }}
                >
                    <ShieldAlert
                        className="mt-0.5 shrink-0 text-accent"
                        size={19}
                    />
                    <div className="min-w-0">
                        <div className="text-[15px] font-semibold">
                            Запись анализируется
                        </div>
                        <p className="mt-1 text-[14px] leading-relaxed text-muted sm:text-[15px]">
                            Аудио и видео с камеры записываются и передаются
                            ревьюеру. Ответы оценивает ИИ, финальное решение
                            принимает человек.
                        </p>
                    </div>
                </motion.div>

                {/* Статусы сессии/каталога/вакансии */}
                {activeSession && (
                    <motion.div
                        variants={itemV}
                        className="mt-6 flex flex-col gap-3 rounded-[12px] p-4 sm:flex-row sm:items-center sm:justify-between"
                        style={{
                            ...glass(45),
                            borderLeft: "2px solid var(--warn)",
                        }}
                    >
                        <div className="flex min-w-0 items-start gap-3">
                            <AlertTriangle
                                className="mt-0.5 shrink-0 text-warn"
                                size={18}
                            />
                            <div className="min-w-0">
                                <div className="text-[15px] font-semibold">
                                    Найдено незавершённое интервью
                                </div>
                                <div className="text-[14px] leading-relaxed text-muted">
                                    Продолжить нельзя — сессия прервана. Начните
                                    заново.
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={onAbandon}
                            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[14px] font-semibold transition-colors hover:border-accent hover:text-accent sm:h-9"
                        >
                            <RotateCcw size={14} /> Сбросить
                        </button>
                    </motion.div>
                )}

                {catalogError && (
                    <motion.div
                        variants={itemV}
                        className="mt-6 flex flex-col gap-2 rounded-[12px] p-4 text-[14px] sm:flex-row sm:items-center sm:justify-between sm:text-[15px]"
                        style={{
                            ...glass(45),
                            borderLeft: "2px solid var(--warn)",
                        }}
                    >
                        <span className="min-w-0 break-words text-warn">
                            Ошибка загрузки: {catalogError}
                        </span>
                        <button
                            onClick={load}
                            className="inline-flex min-h-11 shrink-0 items-center text-left font-semibold text-accent hover:underline sm:min-h-0"
                        >
                            Повторить
                        </button>
                    </motion.div>
                )}

                {jobError && (
                    <motion.div
                        variants={itemV}
                        className="mt-6 flex items-start gap-3 rounded-[12px] p-4"
                        style={{
                            ...glass(45),
                            borderLeft: "2px solid var(--warn)",
                        }}
                    >
                        <AlertTriangle
                            className="mt-0.5 shrink-0 text-warn"
                            size={18}
                        />
                        <p className="min-w-0 break-words text-[14px] leading-relaxed text-warn sm:text-[15px]">
                            {jobError}
                        </p>
                    </motion.div>
                )}

                {/* Карточка настройки интервью */}
                <motion.section
                    id="verum-config"
                    variants={itemV}
                    className="mt-10 scroll-mt-6 rounded-[16px] p-5 sm:mt-12 sm:p-8"
                    style={glass(68)}
                >
                    <div className="mb-6">
                        <h2 className="text-[22px] font-bold tracking-tight sm:text-[24px]">
                            Настройка интервью
                        </h2>
                        <p className="mt-1.5 text-[14px] leading-relaxed text-muted sm:text-[15px]">
                            {jobLoading
                                ? "Проверяем привязку к вакансии…"
                                : isJobLocked
                                  ? "Параметры зафиксированы под требования вакансии."
                                  : "Выберите уровень, стек и языки — вопросы соберутся под них."}
                        </p>
                    </div>

                    {jobLoading ? (
                        <div
                            role="status"
                            aria-live="polite"
                            className="flex items-center gap-3 border-y border-line py-6"
                        >
                            <Loader2
                                size={18}
                                className="animate-spin text-accent"
                            />
                            <span className="text-[15px] text-ink-2">
                                Загружаем параметры вакансии…
                            </span>
                        </div>
                    ) : isJobLocked ? (
                        <div>
                            <Label
                                right={
                                    <span className="inline-flex items-center gap-1.5 text-[13px] text-muted sm:text-sm">
                                        <Lock size={13} /> зафиксировано
                                    </span>
                                }
                            >
                                Собеседование по вакансии
                            </Label>
                            {company && (company.name || company.avatar) && (
                                <div className="mb-4 flex items-center gap-3">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-line bg-accent text-white">
                                        {company.avatar ? (
                                            <img
                                                src={company.avatar}
                                                alt=""
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <Building2 size={18} />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-[13px] uppercase tracking-wide text-muted">
                                            Компания
                                        </div>
                                        <div className="truncate text-[15px] font-semibold">
                                            {company.name || "—"}
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div className="divide-y divide-line border-y border-line">
                                <div className="flex items-baseline justify-between gap-4 py-3.5">
                                    <span className="shrink-0 text-[14px] text-muted sm:text-[15px]">
                                        Уровень
                                    </span>
                                    <span className="min-w-0 text-right text-[15px] font-semibold capitalize">
                                        {levelId}
                                    </span>
                                </div>
                                <div className="flex items-baseline justify-between gap-4 py-3.5">
                                    <span className="shrink-0 text-[14px] text-muted sm:text-[15px]">
                                        Стек
                                    </span>
                                    <span className="min-w-0 break-words text-right text-[15px] font-semibold">
                                        {stack?.name || stackId || "—"}
                                    </span>
                                </div>
                                <div className="flex items-baseline justify-between gap-4 py-3.5">
                                    <span className="shrink-0 text-[14px] text-muted sm:text-[15px]">
                                        Языки
                                    </span>
                                    <span className="min-w-0 break-words text-right text-[15px] font-semibold">
                                        {languageIds
                                            .map(
                                                (id) =>
                                                    stack?.languages.find(
                                                        (l) => l.id === id,
                                                    )?.name || id,
                                            )
                                            .join(", ") || "—"}
                                    </span>
                                </div>
                                {libraryId && (
                                    <div className="flex items-baseline justify-between gap-4 py-3.5">
                                        <span className="shrink-0 text-[14px] text-muted sm:text-[15px]">
                                            Библиотеки
                                        </span>
                                        <span className="min-w-0 break-words text-right text-[15px] font-semibold">
                                            {libraryId
                                                .split(",")
                                                .filter(Boolean)
                                                .map(
                                                    (id) =>
                                                        libPool.find(
                                                            (l) => l.id === id,
                                                        )?.name || id,
                                                )
                                                .join(", ")}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div>
                            <section>
                                <Label>Уровень</Label>
                                <div className="grid grid-cols-3 gap-1 rounded-[12px] border border-line bg-surface-2 p-1">
                                    {catalog?.levels.map((l) => {
                                        const on = l.id === levelId;
                                        return (
                                            <button
                                                key={l.id}
                                                onClick={() =>
                                                    setLevelId(l.id as LevelId)
                                                }
                                                className={`relative min-h-11 rounded-[9px] px-2 py-2.5 text-[14px] font-semibold transition-colors sm:min-h-0 sm:px-4 sm:text-[15px] ${on ? "text-white" : "text-ink-3 hover:text-ink"}`}
                                            >
                                                {on && (
                                                    <motion.span
                                                        layoutId="lvl-pill"
                                                        className="absolute inset-0 rounded-[9px] bg-accent"
                                                        transition={{
                                                            type: "spring",
                                                            stiffness: 420,
                                                            damping: 34,
                                                        }}
                                                    />
                                                )}
                                                <span className="relative z-10">
                                                    {l.name}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                                {activeLevel?.description && (
                                    <motion.p
                                        key={levelId}
                                        initial={
                                            reduce
                                                ? undefined
                                                : { opacity: 0, y: 4 }
                                        }
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.25 }}
                                        className="mt-2.5 text-[14px] leading-relaxed text-muted sm:text-[15px]"
                                    >
                                        {activeLevel.description}
                                    </motion.p>
                                )}
                            </section>

                            <section className="mt-7 border-t border-line pt-6">
                                <Label>Стек</Label>
                                <div className="flex flex-wrap gap-2">
                                    {catalog?.stacks.map((s) => {
                                        const on = s.id === stackId;
                                        const Icon = getIcon(s.icon);
                                        return (
                                            <motion.button
                                                key={s.id}
                                                whileTap={{ scale: 0.96 }}
                                                onClick={() => {
                                                    setStackId(s.id);
                                                    setLanguageIds([]);
                                                    setLibraryId("");
                                                }}
                                                className={`inline-flex min-h-11 items-center gap-2 rounded-[10px] border px-3 py-2 text-[14px] font-semibold transition-colors sm:min-h-0 sm:px-4 sm:py-2.5 sm:text-[15px] ${on ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2 hover:border-accent hover:text-accent"}`}
                                            >
                                                <Icon
                                                    size={16}
                                                    className="shrink-0"
                                                />{" "}
                                                <span className="truncate">
                                                    {s.name}
                                                </span>
                                            </motion.button>
                                        );
                                    })}
                                </div>
                            </section>

                            {stack && (
                                <motion.section
                                    initial={
                                        reduce
                                            ? undefined
                                            : { opacity: 0, y: 8 }
                                    }
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.25 }}
                                    className="mt-7 border-t border-line pt-6"
                                >
                                    <Label
                                        right={
                                            <span className="text-[13px] tabular-nums text-muted sm:text-sm">
                                                {languageIds.length} /{" "}
                                                {maxLangs}
                                            </span>
                                        }
                                    >
                                        Языки
                                    </Label>
                                    <div className="flex flex-wrap gap-2">
                                        {stack.languages.map((lang) => {
                                            const on = languageIds.includes(
                                                lang.id,
                                            );
                                            const disabled =
                                                !on &&
                                                maxLangs > 1 &&
                                                languageIds.length >= maxLangs;
                                            const Icon = getIcon(lang.icon);
                                            return (
                                                <motion.button
                                                    key={lang.id}
                                                    whileTap={
                                                        disabled
                                                            ? undefined
                                                            : { scale: 0.96 }
                                                    }
                                                    onClick={() =>
                                                        toggleLanguage(lang.id)
                                                    }
                                                    disabled={disabled}
                                                    className={`inline-flex min-h-11 items-center gap-2 rounded-[10px] border px-3 py-2 text-[14px] font-semibold transition-colors sm:min-h-0 sm:px-4 sm:py-2.5 sm:text-[15px] ${on ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2 hover:border-accent hover:text-accent"} ${disabled ? "cursor-not-allowed opacity-40" : ""}`}
                                                >
                                                    <Icon
                                                        size={15}
                                                        className="shrink-0"
                                                    />{" "}
                                                    <span className="truncate">
                                                        {lang.name}
                                                    </span>{" "}
                                                    {on && (
                                                        <Check
                                                            size={14}
                                                            className="shrink-0"
                                                        />
                                                    )}
                                                </motion.button>
                                            );
                                        })}
                                    </div>
                                </motion.section>
                            )}

                            {stack &&
                                languageIds.length > 0 &&
                                hasLibraries && (
                                    <motion.section
                                        initial={
                                            reduce
                                                ? undefined
                                                : { opacity: 0, y: 8 }
                                        }
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.25 }}
                                        className="mt-7 border-t border-line pt-6"
                                    >
                                        <Label
                                            right={
                                                <span className="text-[13px] text-muted sm:text-sm">
                                                    до 3
                                                    {!libRequired
                                                        ? " · необязательно"
                                                        : ""}
                                                </span>
                                            }
                                        >
                                            Библиотека / фреймворк
                                        </Label>
                                        <div className="flex flex-wrap gap-2">
                                            {libPool.map((lib) => {
                                                const on = libraryId
                                                    .split(",")
                                                    .includes(lib.id);
                                                return (
                                                    <motion.button
                                                        key={lib.id}
                                                        whileTap={{
                                                            scale: 0.96,
                                                        }}
                                                        onClick={() =>
                                                            toggleLib(lib.id)
                                                        }
                                                        className={`inline-flex min-h-11 items-center gap-2 rounded-[10px] border px-3 py-2 text-[14px] font-semibold transition-colors sm:min-h-0 sm:px-4 sm:py-2.5 sm:text-[15px] ${on ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2 hover:border-accent hover:text-accent"}`}
                                                    >
                                                        <span className="truncate">
                                                            {lib.name}
                                                        </span>{" "}
                                                        {on && (
                                                            <Check
                                                                size={14}
                                                                className="shrink-0"
                                                            />
                                                        )}
                                                    </motion.button>
                                                );
                                            })}
                                        </div>
                                    </motion.section>
                                )}
                        </div>
                    )}

                    <div className="mt-8 border-t border-line pt-6">
                        <motion.button
                            whileHover={
                                canStart && !reduce
                                    ? { scale: 1.015 }
                                    : undefined
                            }
                            whileTap={canStart ? { scale: 0.985 } : undefined}
                            disabled={!canStart}
                            onClick={start}
                            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-accent px-6 text-[16px] font-bold text-white shadow-[0_18px_44px_-16px_var(--accent)] transition-colors hover:bg-accent-hover disabled:opacity-40 sm:w-auto sm:px-10"
                        >
                            {loading ? (
                                <>
                                    <Loader2
                                        size={18}
                                        className="animate-spin"
                                    />{" "}
                                    Готовим интервью…
                                </>
                            ) : (
                                "Начать интервью"
                            )}
                        </motion.button>
                        {error && (
                            <p className="mt-3 break-words text-[14px] text-warn sm:text-[15px]">
                                {error}
                            </p>
                        )}
                    </div>
                </motion.section>

                <motion.footer
                    variants={itemV}
                    className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-line py-6 text-[13px] text-muted"
                >
                    <span>Verum · технический скрининг разработчиков</span>
                    <a
                        href="https://verumskills.ru"
                        className="transition-colors hover:text-accent"
                    >
                        verumskills.ru
                    </a>
                </motion.footer>
            </motion.div>
        </div>
    );
}
