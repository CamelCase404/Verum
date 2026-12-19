import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, RotateCcw, Loader2, Check, ShieldAlert, Sun, Moon, ArrowLeft, Lock } from "lucide-react";
import { api, ApiError } from "../api";
import { getIcon } from "../icons";
import { motion } from "framer-motion";
import type { CatalogResponse, LevelApi, LevelId, StackOption, SessionState } from "../types";
import type { StartPayload } from "../App";

interface Props {
  activeSession: SessionState | null;
  onStarted: (payload: StartPayload) => void;
  onAbandon: () => void;
}

const LEVEL_TO_API: Record<LevelId, LevelApi> = { junior: "Junior", middle: "Middle", senior: "Senior" };

const STACK_MAP: Record<string, string> = {
  "mobile (ios)": "mobile", "mobile (android)": "mobile", frontend: "frontend", backend: "backend",
  gamedev: "gamedev", "devops / sre": "devops", "data / ml": "data", fullstack: "fullstack",
  analytics: "analytics", "data analyst": "analytics", analyst: "analytics",
};

const LANG_MAP: Record<string, string> = {
  ts: "ts", js: "js", python: "python", java: "java", go: "go", csharp: "csharp", cplusplus: "cpp",
  cpp: "cpp", php: "php", ruby: "ruby", rust: "rust", swift: "swift", kotlin: "kotlin", dart: "dart",
  gdscript: "gdscript", node: "node", r: "r", docker: "docker", k8s: "k8s", kubernetes: "k8s",
  terraform: "terraform", ansible: "ansible", bash: "bash", react: "react", vue: "vue",
  angular: "angular", svelte: "svelte", next: "next", fastapi: "fastapi", django: "django",
  flask: "flask", express: "express", nestjs: "nestjs", gin: "gin", fiber: "fiber", spring: "spring",
  aspnet: "aspnet", laravel: "laravel", symfony: "symfony", unity: "unity", unreal: "unreal",
  godot: "godot", typescript: "ts", javascript: "js", html: "html", css: "css", "node.js": "node",
  "c#": "csharp", "next.js": "next", "objective-c": "objc", objc: "objc", swiftui: "swiftui",
  uikit: "uikit", combine: "combine", "jetpack compose": "compose", compose: "compose",
  coroutines: "coroutines", "unity (c#)": "unity", "unreal (c++)": "unreal",
  "godot (gdscript)": "gdscript", "gdscript (godot)": "gdscript", pandas: "pandas",
  pytorch: "pytorch", tensorflow: "tensorflow", sql: "sql", postgres: "postgres",
  clickhouse: "clickhouse", numpy: "numpy", dax: "powerbi",
};

function Label({ children, right }: { children: any; right?: any }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <span className="text-[13.5px] font-bold uppercase tracking-[0.12em] text-muted">{children}</span>
      {right}
    </div>
  );
}

export default function Landing({ activeSession, onStarted, onAbandon }: Props) {
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [levelId, setLevelId] = useState<LevelId>("middle");
  const [stackId, setStackId] = useState("");
  const [languageIds, setLanguageIds] = useState<string[]>([]);
  const [libraryId, setLibraryId] = useState("");
  const [loading, setLoading] = useState(false);
  const [isJobLocked, setIsJobLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    let jobIdFromUrl = urlParams.get("job_id");
    const pathMatch = window.location.pathname.match(/\/v\/([^/]+)/);
    if (pathMatch) jobIdFromUrl = pathMatch[1];
    if (jobIdFromUrl) localStorage.setItem("verum_test_job_id", jobIdFromUrl);

    const jobId = localStorage.getItem("verum_test_job_id");
    if (!jobIdFromUrl && !window.location.href.includes("token=")) {
      localStorage.removeItem("verum_test_job_id");
    }

    if (jobId && jobId !== "null" && jobId !== "undefined") {
      setIsJobLocked(true);
      const API = import.meta.env.VITE_API_URL || "https://api.verumskills.ru";
      const numeric = /^\d+$/.test(jobId);
      const endpoint = numeric ? `${API}/api/jobs/id/${jobId}` : `${API}/api/jobs/${jobId}`;
      fetch(endpoint)
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
        .then((data) => {
          if (data.job_id) localStorage.setItem("verum_test_job_id", String(data.job_id));
          if (data.stack) setStackId(STACK_MAP[String(data.stack).toLowerCase()] || "backend");
          if (data.level) setLevelId(String(data.level).toLowerCase() as LevelId);
          if (data.languages) {
            const valid = String(data.languages).split(",").map((l: string) => LANG_MAP[l.trim().toLowerCase()]).filter(Boolean);
            setLanguageIds(valid);
          }
          if (data.library_id) setLibraryId(data.library_id);
        })
        .catch((err) => { console.error("Ошибка загрузки вакансии:", err); setIsJobLocked(false); });
      return;
    }

    const saved = localStorage.getItem("verum.lastSettings");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.level) setLevelId(String(parsed.level).toLowerCase() as LevelId);
        if (parsed.stack) setStackId(parsed.stack);
        if (Array.isArray(parsed.langs)) setLanguageIds(parsed.langs);
        localStorage.removeItem("verum.lastSettings");
      } catch { /* noop */ }
    }
  }, []);

  const load = () => {
    setCatalogError(null);
    api.catalog().then(setCatalog).catch((e: unknown) => setCatalogError(e instanceof ApiError ? e.message : String(e)));
  };
  useEffect(() => { load(); }, []);

  const stack: StackOption | undefined = useMemo(() => catalog?.stacks.find((s) => s.id === stackId), [catalog, stackId]);
  const maxLangs = stack?.max_languages ?? 4;
  const libRequired = stack?.library_required ?? true;
  const hasLibraries = Boolean(stack && languageIds.some((id) => {
    const lang = stack.languages.find((l) => l.id === id);
    return lang && lang.libraries && lang.libraries.length > 0;
  }));
  const canStart = Boolean(stackId && languageIds.length > 0 && (!hasLibraries || !libRequired || libraryId)) && !loading;

  const toggleLanguage = (id: string) => {
    setLanguageIds((ids) => {
      if (ids.includes(id)) return ids.filter((x) => x !== id);
      if (maxLangs === 1) return [id];
      if (ids.length >= maxLangs) return ids;
      return [...ids, id];
    });
  };

  useEffect(() => {
    if (!isJobLocked || !stack || libraryId || languageIds.length === 0) return;
    const first = stack.languages.filter((l) => languageIds.includes(l.id)).flatMap((l) => l.libraries || [])[0];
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
    const allowed = new Set(stack.languages.filter((l) => languageIds.includes(l.id)).flatMap((l) => (l.libraries || []).map((x) => x.id)));
    const kept = chosen.filter((id) => allowed.has(id));
    if (kept.length !== chosen.length) setLibraryId(kept.join(","));
  }, [stack, languageIds, libraryId]);

  const start = async () => {
    if (!canStart) return;
    setLoading(true);
    setError(null);
    try {
      const savedJobId = localStorage.getItem("verum_test_job_id") || null;
      const res = await api.startInterview(LEVEL_TO_API[levelId], stackId, languageIds, libraryId, savedJobId);
      onStarted({
        interviewId: res.interview_id, level: levelId, stackId,
        languageId: languageIds.join(", "), firstQuestion: res.question,
        stage: res.stage, stageName: res.stage_name,
      });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally { setLoading(false); }
  };

  const activeLevel = catalog?.levels.find((l) => l.id === levelId);
  const libPool = (stack?.languages || []).filter((l) => languageIds.includes(l.id))
    .flatMap((l) => l.libraries || []).filter((lib, i, self) => self.findIndex((x) => x.id === lib.id) === i);

  return (
    <div className="min-h-screen bg-page text-ink">
      <div className="mx-auto max-w-[900px] px-4 py-8 md:px-8 md:py-12">
        <div className="mb-8 flex items-center justify-between gap-4">
          <a href="https://verumskills.ru" className="inline-flex items-center gap-2 text-[15px] text-ink-2 transition-colors hover:text-accent">
            <ArrowLeft size={16} /> Вернуться на сайт
          </a>
          <button onClick={toggleTheme} title="Переключить тему"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-surface text-ink-2 transition-colors hover:border-accent hover:text-accent">
            {theme === "dark" ? <Moon size={17} /> : <Sun size={17} />}
          </button>
        </div>

        <div className="mb-8 border-b border-line pb-5">
          <h1 className="text-[26px] font-bold tracking-tight md:text-[32px]">Проверка знаний</h1>
          <p className="mt-1 text-[15px] text-muted">
            {isJobLocked ? "Параметры зафиксированы под требования вакансии." : "Выберите уровень, стек и языки — вопросы соберутся под них."}
          </p>
        </div>

        <div className="mb-8 flex items-start gap-3 border-l-2 border-accent pl-4">
          <ShieldAlert className="mt-0.5 shrink-0 text-accent" size={19} />
          <div>
            <div className="text-[15px] font-semibold">Запись анализируется</div>
            <p className="mt-1 text-[14.5px] leading-relaxed text-muted">
              Аудио и видео с камеры записываются и передаются ревьюеру. Ответы оценивает ИИ, финальное решение принимает человек.
            </p>
          </div>
        </div>

        {activeSession && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-y border-line py-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 shrink-0 text-warn" size={18} />
              <div>
                <div className="text-[15px] font-semibold">Найдено незавершённое интервью</div>
                <div className="text-[14px] text-muted">Продолжить нельзя — сессия прервана. Начните заново.</div>
              </div>
            </div>
            <button onClick={onAbandon} className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[14px] font-semibold transition-colors hover:border-accent hover:text-accent">
              <RotateCcw size={14} /> Сбросить
            </button>
          </div>
        )}

        {catalogError && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-y border-line py-4 text-[14.5px]">
            <span className="text-warn">Ошибка загрузки: {catalogError}</span>
            <button onClick={load} className="font-semibold text-accent hover:underline">Повторить</button>
          </div>
        )}

        {isJobLocked ? (
          <div>
            <Label right={<span className="inline-flex items-center gap-1.5 text-[13.5px] text-muted"><Lock size={13} /> зафиксировано</span>}>
              Собеседование по вакансии
            </Label>
            <div className="divide-y divide-line border-y border-line">
              <div className="flex items-baseline justify-between gap-4 py-3.5">
                <span className="text-[14.5px] text-muted">Уровень</span>
                <span className="text-[15.5px] font-semibold capitalize">{levelId}</span>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3.5">
                <span className="text-[14.5px] text-muted">Стек</span>
                <span className="text-[15.5px] font-semibold">{stack?.name || stackId || "—"}</span>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3.5">
                <span className="text-[14.5px] text-muted">Языки</span>
                <span className="text-right text-[15.5px] font-semibold">
                  {languageIds.map((id) => stack?.languages.find((l) => l.id === id)?.name || id).join(", ") || "—"}
                </span>
              </div>
              {libraryId && (
                <div className="flex items-baseline justify-between gap-4 py-3.5">
                  <span className="text-[14.5px] text-muted">Библиотеки</span>
                  <span className="text-right text-[15.5px] font-semibold">
                    {libraryId.split(",").filter(Boolean).map((id) => libPool.find((l) => l.id === id)?.name || id).join(", ")}
                  </span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div>
            <section>
              <Label>Уровень</Label>
              <div className="flex w-full rounded-[10px] border border-line bg-surface p-1">
                {catalog?.levels.map((l) => {
                  const on = l.id === levelId;
                  return (
                    <button key={l.id} onClick={() => setLevelId(l.id as LevelId)}
                      className={`flex-1 rounded-[8px] px-4 py-2.5 text-[15px] font-semibold transition-colors ${on ? "bg-accent text-white" : "text-ink-3 hover:text-ink"}`}>
                      {l.name}
                    </button>
                  );
                })}
              </div>
              {activeLevel?.description && <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted">{activeLevel.description}</p>}
            </section>

            <section className="mt-8 border-t border-line pt-6">
              <Label>Стек</Label>
              <div className="flex flex-wrap gap-2">
                {catalog?.stacks.map((s) => {
                  const on = s.id === stackId;
                  const Icon = getIcon(s.icon);
                  return (
                    <button key={s.id} onClick={() => { setStackId(s.id); setLanguageIds([]); setLibraryId(""); }}
                      className={`inline-flex items-center gap-2 rounded-[10px] border px-4 py-2.5 text-[14.5px] font-semibold transition-colors ${on ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2 hover:border-accent hover:text-accent"}`}>
                      <Icon size={16} /> {s.name}
                    </button>
                  );
                })}
              </div>
            </section>

            {stack && (
              <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="mt-8 border-t border-line pt-6">
                <Label right={<span className="text-[13.5px] tabular-nums text-muted">{languageIds.length} / {maxLangs}</span>}>Языки</Label>
                <div className="flex flex-wrap gap-2">
                  {stack.languages.map((lang) => {
                    const on = languageIds.includes(lang.id);
                    const disabled = !on && maxLangs > 1 && languageIds.length >= maxLangs;
                    const Icon = getIcon(lang.icon);
                    return (
                      <button key={lang.id} onClick={() => toggleLanguage(lang.id)} disabled={disabled}
                        className={`inline-flex items-center gap-2 rounded-[10px] border px-4 py-2.5 text-[14.5px] font-semibold transition-colors ${on ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2 hover:border-accent hover:text-accent"} ${disabled ? "cursor-not-allowed opacity-40" : ""}`}>
                        <Icon size={15} /> {lang.name} {on && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
              </motion.section>
            )}

            {stack && languageIds.length > 0 && hasLibraries && (
              <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="mt-8 border-t border-line pt-6">
                <Label right={<span className="text-[13.5px] text-muted">до 3{!libRequired ? " · необязательно" : ""}</span>}>Библиотека / фреймворк</Label>
                <div className="flex flex-wrap gap-2">
                  {libPool.map((lib) => {
                    const on = libraryId.split(",").includes(lib.id);
                    return (
                      <button key={lib.id} onClick={() => toggleLib(lib.id)}
                        className={`inline-flex items-center gap-2 rounded-[10px] border px-4 py-2.5 text-[14.5px] font-semibold transition-colors ${on ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-2 hover:border-accent hover:text-accent"}`}>
                        {lib.name} {on && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
              </motion.section>
            )}
          </div>
        )}

        <div className="mt-10 border-t border-line pt-6">
          <button disabled={!canStart} onClick={start}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-accent text-[16px] font-semibold text-white transition-colors hover:brightness-110 disabled:opacity-40 sm:w-auto sm:px-10">
            {loading ? <><Loader2 size={18} className="animate-spin" /> Готовим интервью…</> : "Начать интервью"}
          </button>
          {error && <p className="mt-3 text-[14.5px] text-warn">{error}</p>}
        </div>
      </div>
    </div>
  );
}
