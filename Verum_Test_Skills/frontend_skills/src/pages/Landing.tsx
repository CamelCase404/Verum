import { useEffect, useMemo, useState, type ReactNode } from "react";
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
} from "lucide-react";
import { api, ApiError } from "../api";
import { getIcon } from "../icons";
import { motion } from "framer-motion";
import ProfileExample from "../components/ProfileExample";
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
        <div className="mb-3 flex flex-col items-center gap-1.5">
            <span className="text-center text-xs font-bold uppercase tracking-[0.12em] text-muted sm:text-sm">
                {children}
            </span>
            {right}
        </div>
    );
}

const VALID_LEVELS: string[] = ["junior", "middle", "senior"];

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
    const [tab, setTab] = useState<"settings" | "profile">("settings");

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
        <div className="min-h-screen bg-page text-ink">
            <div className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-12">
                <div className="mb-6 flex items-center justify-between gap-3 sm:mb-8">
                    <a
                        href="https://verumskills.ru"
                        className="inline-flex min-h-11 min-w-0 items-center gap-2 text-base text-ink-2 transition-colors hover:text-accent sm:min-h-0"
                    >
                        <ArrowLeft size={16} className="shrink-0" />{" "}
                        <span className="truncate">Вернуться на сайт</span>
                    </a>
                    <button
                        onClick={toggleTheme}
                        title="Переключить тему"
                        aria-label="Переключить тему"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-line bg-surface text-ink-2 transition-colors hover:border-accent hover:text-accent sm:h-9 sm:w-9"
                    >
                        {theme === "dark" ? (
                            <Moon size={17} />
                        ) : (
                            <Sun size={17} />
                        )}
                    </button>
                </div>

                <div className="mb-6 border-b border-line pb-5 sm:mb-8">
                    <h1 className="text-2xl font-bold leading-tight tracking-tight md:text-3xl">
                        Проверка знаний
                    </h1>
                    <p className="mt-1.5 text-base leading-relaxed text-muted">
                        {tab === "profile"
                            ? "Пример того, как выглядит профиль после интервью."
                            : jobLoading
                              ? "Проверяем привязку к вакансии…"
                              : isJobLocked
                                ? "Параметры зафиксированы под требования вакансии."
                                : "Выберите уровень, стек и языки — вопросы соберутся под них."}
                    </p>
                </div>

                <div
                    role="tablist"
                    aria-label="Разделы страницы"
                    className="mb-6 flex gap-6 border-b border-line sm:mb-8"
                >
                    {(
                        [
                            ["settings", "Настройка интервью"],
                            ["profile", "Пример профиля"],
                        ] as const
                    ).map(([id, title]) => (
                        <button
                            key={id}
                            role="tab"
                            aria-selected={tab === id}
                            onClick={() => setTab(id)}
                            className={`-mb-px min-h-11 border-b-2 px-1 text-sm font-semibold transition-colors sm:min-h-0 sm:pb-3 sm:text-base ${
                                tab === id
                                    ? "border-accent text-accent"
                                    : "border-transparent text-muted hover:text-ink"
                            }`}
                        >
                            {title}
                        </button>
                    ))}
                </div>

                {tab === "settings" && (
                    <>
                        <div className="mb-6 flex items-start gap-3 border-l-2 border-accent pl-4 sm:mb-8">
                            <ShieldAlert
                                className="mt-0.5 shrink-0 text-accent"
                                size={19}
                            />
                            <div className="min-w-0">
                                <div className="text-base font-semibold sm:text-base">
                                    Запись анализируется
                                </div>
                                <p className="mt-1 text-sm leading-relaxed text-muted sm:text-base">
                                    Аудио и видео с камеры записываются и
                                    передаются ревьюеру. Ответы оценивает ИИ,
                                    финальное решение принимает человек.
                                </p>
                            </div>
                        </div>

                        {activeSession && (
                            <div className="mb-6 flex flex-col gap-3 border-y border-line py-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 items-start gap-3">
                                    <AlertTriangle
                                        className="mt-0.5 shrink-0 text-warn"
                                        size={18}
                                    />
                                    <div className="min-w-0">
                                        <div className="text-base font-semibold sm:text-base">
                                            Найдено незавершённое интервью
                                        </div>
                                        <div className="text-sm leading-relaxed text-muted sm:text-sm">
                                            Продолжить нельзя — сессия прервана.
                                            Начните заново.
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={onAbandon}
                                    className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded border border-line bg-surface px-4 text-sm font-semibold transition-colors hover:border-accent hover:text-accent sm:h-9"
                                >
                                    <RotateCcw size={14} /> Сбросить
                                </button>
                            </div>
                        )}

                        {catalogError && (
                            <div className="mb-6 flex flex-col gap-2 border-y border-line py-4 text-sm sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:text-base">
                                <span className="min-w-0 break-words text-warn">
                                    Ошибка загрузки: {catalogError}
                                </span>
                                <button
                                    onClick={load}
                                    className="inline-flex min-h-11 shrink-0 items-center text-left font-semibold text-accent hover:underline sm:min-h-0"
                                >
                                    Повторить
                                </button>
                            </div>
                        )}

                        {jobError && (
                            <div className="mb-6 flex items-start gap-3 border-y border-line py-4 sm:mb-8">
                                <AlertTriangle
                                    className="mt-0.5 shrink-0 text-warn"
                                    size={18}
                                />
                                <p className="min-w-0 break-words text-sm leading-relaxed text-warn sm:text-base">
                                    {jobError}
                                </p>
                            </div>
                        )}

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
                                <span className="text-base text-ink-2">
                                    Загружаем параметры вакансии…
                                </span>
                            </div>
                        ) : isJobLocked ? (
                            <div>
                                <Label
                                    right={
                                        <span className="inline-flex items-center gap-1.5 text-xs text-muted sm:text-sm">
                                            <Lock size={13} /> зафиксировано
                                        </span>
                                    }
                                >
                                    Собеседование по вакансии
                                </Label>
                                {company &&
                                    (company.name || company.avatar) && (
                                        <div className="mb-4 flex items-center gap-3">
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded border border-line bg-accent text-white">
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
                                                <div className="text-xs uppercase tracking-wide text-muted">
                                                    Компания
                                                </div>
                                                <div className="truncate text-base font-semibold">
                                                    {company.name || "—"}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                <div className="divide-y divide-line border-y border-line">
                                    <div className="flex items-baseline justify-between gap-4 py-3.5">
                                        <span className="shrink-0 text-sm text-muted sm:text-base">
                                            Уровень
                                        </span>
                                        <span className="min-w-0 text-right text-base font-semibold capitalize sm:text-base">
                                            {levelId}
                                        </span>
                                    </div>
                                    <div className="flex items-baseline justify-between gap-4 py-3.5">
                                        <span className="shrink-0 text-sm text-muted sm:text-base">
                                            Стек
                                        </span>
                                        <span className="min-w-0 break-words text-right text-base font-semibold sm:text-base">
                                            {stack?.name || stackId || "—"}
                                        </span>
                                    </div>
                                    <div className="flex items-baseline justify-between gap-4 py-3.5">
                                        <span className="shrink-0 text-sm text-muted sm:text-base">
                                            Языки
                                        </span>
                                        <span className="min-w-0 break-words text-right text-base font-semibold sm:text-base">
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
                                            <span className="shrink-0 text-sm text-muted sm:text-base">
                                                Библиотеки
                                            </span>
                                            <span className="min-w-0 break-words text-right text-base font-semibold sm:text-base">
                                                {libraryId
                                                    .split(",")
                                                    .filter(Boolean)
                                                    .map(
                                                        (id) =>
                                                            libPool.find(
                                                                (l) =>
                                                                    l.id === id,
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
                                    <div className="grid grid-cols-3 gap-1 rounded border border-line bg-surface p-1">
                                        {catalog?.levels.map((l) => {
                                            const on = l.id === levelId;
                                            return (
                                                <button
                                                    key={l.id}
                                                    onClick={() =>
                                                        setLevelId(
                                                            l.id as LevelId,
                                                        )
                                                    }
                                                    className={`min-h-11 rounded-sm px-2 py-2.5 text-sm font-semibold transition-colors sm:min-h-0 sm:px-4 sm:text-base ${on ? "bg-accent text-white" : "text-ink-3 hover:text-ink"}`}
                                                >
                                                    {l.name}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {activeLevel?.description && (
                                        <p className="mt-2.5 text-center text-sm leading-relaxed text-muted sm:text-base">
                                            {activeLevel.description}
                                        </p>
                                    )}
                                </section>

                                <section className="mt-7 border-t border-line pt-6 sm:mt-8">
                                    <Label>Стек</Label>
                                    <div className="flex flex-wrap justify-center gap-2">
                                        {catalog?.stacks.map((s) => {
                                            const on = s.id === stackId;
                                            const Icon = getIcon(s.icon);
                                            return (
                                                <button
                                                    key={s.id}
                                                    onClick={() => {
                                                        setStackId(s.id);
                                                        setLanguageIds([]);
                                                        setLibraryId("");
                                                    }}
                                                    className={`inline-flex min-h-11 items-center gap-2 rounded border px-3 py-2 text-sm font-semibold transition-colors sm:min-h-0 sm:px-4 sm:py-2.5 sm:text-base ${on ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2 hover:border-accent hover:text-accent"}`}
                                                >
                                                    <Icon
                                                        size={16}
                                                        className="shrink-0"
                                                    />{" "}
                                                    <span className="truncate">
                                                        {s.name}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </section>

                                {stack && (
                                    <motion.section
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.25 }}
                                        className="mt-7 border-t border-line pt-6 sm:mt-8"
                                    >
                                        <Label
                                            right={
                                                <span className="text-xs tabular-nums text-muted sm:text-sm">
                                                    {languageIds.length} /{" "}
                                                    {maxLangs}
                                                </span>
                                            }
                                        >
                                            Языки
                                        </Label>
                                        <div className="flex flex-wrap justify-center gap-2">
                                            {stack.languages.map((lang) => {
                                                const on = languageIds.includes(
                                                    lang.id,
                                                );
                                                const disabled =
                                                    !on &&
                                                    maxLangs > 1 &&
                                                    languageIds.length >=
                                                        maxLangs;
                                                const Icon = getIcon(lang.icon);
                                                return (
                                                    <button
                                                        key={lang.id}
                                                        onClick={() =>
                                                            toggleLanguage(
                                                                lang.id,
                                                            )
                                                        }
                                                        disabled={disabled}
                                                        className={`inline-flex min-h-11 items-center gap-2 rounded border px-3 py-2 text-sm font-semibold transition-colors sm:min-h-0 sm:px-4 sm:py-2.5 sm:text-base ${on ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2 hover:border-accent hover:text-accent"} ${disabled ? "cursor-not-allowed opacity-40" : ""}`}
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
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </motion.section>
                                )}

                                {stack &&
                                    languageIds.length > 0 &&
                                    hasLibraries && (
                                        <motion.section
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.25 }}
                                            className="mt-7 border-t border-line pt-6 sm:mt-8"
                                        >
                                            <Label
                                                right={
                                                    <span className="text-xs text-muted sm:text-sm">
                                                        до 3
                                                        {!libRequired
                                                            ? " · необязательно"
                                                            : ""}
                                                    </span>
                                                }
                                            >
                                                Библиотека / фреймворк
                                            </Label>
                                            <div className="flex flex-wrap justify-center gap-2">
                                                {libPool.map((lib) => {
                                                    const on = libraryId
                                                        .split(",")
                                                        .includes(lib.id);
                                                    return (
                                                        <button
                                                            key={lib.id}
                                                            onClick={() =>
                                                                toggleLib(
                                                                    lib.id,
                                                                )
                                                            }
                                                            className={`inline-flex min-h-11 items-center gap-2 rounded border px-3 py-2 text-sm font-semibold transition-colors sm:min-h-0 sm:px-4 sm:py-2.5 sm:text-base ${on ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2 hover:border-accent hover:text-accent"}`}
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
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </motion.section>
                                    )}
                            </div>
                        )}

                        <div className="mt-8 border-t border-line pt-6 text-center sm:mt-10">
                            <button
                                disabled={!canStart}
                                onClick={start}
                                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded bg-accent px-6 text-lg font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-40 sm:w-auto sm:px-10"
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
                            </button>
                            {error && (
                                <p className="mt-3 break-words text-sm text-warn sm:text-base">
                                    {error}
                                </p>
                            )}
                        </div>
                    </>
                )}

                {tab === "profile" && <ProfileExample />}
            </div>
        </div>
    );
}
