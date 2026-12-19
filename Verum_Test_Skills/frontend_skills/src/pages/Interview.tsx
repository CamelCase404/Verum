import { useEffect, useRef, useState } from "react";
import {
  ArrowRight, Loader2, CheckCircle2, RotateCcw, LogOut, AlertTriangle, Clock,
  ShieldX, Camera, CameraOff, SkipForward, ExternalLink,
} from "lucide-react";
import { api, ApiError } from "../api";
import { CodeBlock } from "../components/CodeBlock";
import type { StartPayload, Msg } from "../App";
import type { LevelId } from "../types";

interface Props {
  payload: StartPayload;
  seedMessages: Msg[];
  onFinished: (interviewId: string, level: LevelId) => void;
  onAbort: () => void;
}

const TOTAL_STAGES = 3;
const TOTAL_QUESTIONS = 10;

/* Античит включён постоянно. Потеря фокуса или скрытие вкладки дольше 250 мс
   прерывает интервью и списывает попытку; копирование, выделение и перетаскивание
   заблокированы. Отключить можно только правкой этого флага в коде. */
const DISABLE_ANTICHEAT = false;


export default function Interview({ payload, seedMessages, onFinished, onAbort }: Props) {
  const [msgs, setMsgs] = useState<Msg[]>(seedMessages);
  const [currentStage, setCurrentStage] = useState<number>(payload.stage);
  const [currentStageName, setCurrentStageName] = useState<string>(payload.stageName);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSkipModal, setShowSkipModal] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const interviewStartTime = useRef<number>(Date.now());
  const [, setAnswerSeconds] = useState(0);
  const questionStartTime = useRef<number>(Date.now());
  const scroller = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLTextAreaElement>(null);
  const isFailingRef = useRef(false);
  const suppressFocusRef = useRef(false);
  const isRejectedRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    console.info("[anticheat]", DISABLE_ANTICHEAT ? "ВЫКЛЮЧЕН" : "ВКЛЮЧЁН — потеря фокуса >250 мс прерывает интервью");
  }, []);

  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;
    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 15, max: 20 } },
          audio: true,
        });
        if (!active) { stream.getTracks().forEach((t) => t.stop()); return; }
        setMediaStream(stream);
        const recorder = new MediaRecorder(stream, {
          mimeType: "video/webm;codecs=vp8,opus",
          videoBitsPerSecond: 600_000,
          audioBitsPerSecond: 64_000,
        });
        recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
        recorder.start(1000);
        setMediaRecorder(recorder);
        setIsCameraReady(true);
      } catch (err: any) {
        if (!active) return;
        setCameraError(err.message || "Нет доступа к камере или микрофону.");
      }
    };
    startCamera();
    return () => { active = false; if (stream) stream.getTracks().forEach((t) => t.stop()); };
  }, []);

  const blockCopy = (e: React.ClipboardEvent | React.DragEvent) => { if (DISABLE_ANTICHEAT) return; e.preventDefault(); };
  const blockSelect = (e: React.SyntheticEvent) => {
    if (DISABLE_ANTICHEAT) return;
    const target = e.target as HTMLElement;
    if (target && target.tagName === "TEXTAREA") return;
    e.preventDefault();
  };

  useEffect(() => {
    if (DISABLE_ANTICHEAT || finished || failed || !isCameraReady) return;
    let timer: number | null = null;
    const fail = () => {
      if (isFailingRef.current) return;
      isFailingRef.current = true;
      setFailed(true);
      api.answer(payload.interviewId, "___TAB_SWITCH_FAIL___", 0).catch(() => {});
    };
    const startTimer = () => { if (timer != null || suppressFocusRef.current) return; timer = window.setTimeout(fail, 250); };
    const stopTimer = () => { if (timer != null) { window.clearTimeout(timer); timer = null; } };
    const onVisibility = () => { document.hidden ? startTimer() : stopTimer(); };
    const onBlur = () => startTimer();
    const onFocus = () => stopTimer();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      stopTimer();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, [finished, failed, isCameraReady, payload.interviewId]);

  useEffect(() => {
    if (videoRef.current && mediaStream) {
      videoRef.current.srcObject = mediaStream;
      videoRef.current.play().catch(() => {});
    }
  }, [mediaStream]);

  useEffect(() => {
    if (finished || failed || !isCameraReady) return;
    const timer = window.setInterval(() => setTotalSeconds(Math.floor((Date.now() - interviewStartTime.current) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [finished, failed, isCameraReady]);

  useEffect(() => {
    if (finished || busy || failed || !isCameraReady || showSkipModal) return;
    questionStartTime.current = Date.now();
    setAnswerSeconds(0);
    const timer = window.setInterval(() => setAnswerSeconds(Math.floor((Date.now() - questionStartTime.current) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [msgs.length, finished, failed, isCameraReady, showSkipModal]);

  useEffect(() => {
    const el = answerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [answer, currentStage, finished]);

  const scrollDown = () => {
    setTimeout(() => { if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight; }, 100);
  };

  const send = async (isSkip = false) => {
    const text = isSkip ? "___SKIP___" : answer.trim();
    if ((!text && !isSkip) || busy || finished || failed) return;
    setBusy(true);
    setError(null);
    setShowSkipModal(false);
    if (!isSkip) {
      setMsgs((m) => [...m, { role: "user", text }]);
      setAnswer("");
      scrollDown();
    } else {
      setMsgs((m) => [...m, { role: "user", text: "[Вопрос пропущен]" }]);
    }
    const spent = Math.floor((Date.now() - questionStartTime.current) / 1000);
    const prevStage = currentStage;
    try {
      const res = await api.answer(payload.interviewId, text, isSkip ? 0 : spent);
      setCurrentStage(res.stage);
      setCurrentStageName(res.stage_name);
      setAnsweredCount((c) => c + 1);

      if (res.rejected) {
        isRejectedRef.current = true;
        setFinished(true);
        setMsgs((m) => [...m, { role: "ai", text: `❌ Интервью прервано: ${res.reject_reason}` }]);
        if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
        setTimeout(() => onFinished(payload.interviewId, payload.level), 2000);
        return;
      }

      if (res.finished) {
        setFinished(true);
        setMsgs((m) => [...m, { role: "ai", text: "Интервью завершено. Готовим видео…" }]);
        if (mediaRecorder && mediaRecorder.state !== "inactive") {
          await new Promise<void>((resolve) => {
            const rec = mediaRecorder;
            const to = window.setTimeout(() => resolve(), 5000);
            rec.addEventListener("stop", () => { window.clearTimeout(to); resolve(); }, { once: true });
            rec.stop();
          });
        }
        const blob = new Blob(chunksRef.current, { type: "video/webm" });
        if (!isRejectedRef.current && blob.size > 0) {
          const formData = new FormData();
          formData.append("file", blob, "interview.webm");
          const apiBase = import.meta.env.VITE_API_URL || "https://api.verumskills.ru";
          const uploadUrl = `${apiBase}/api/media/upload?interview_id=${encodeURIComponent(payload.interviewId)}`;
          const token = localStorage.getItem("verum_token");
          const doUpload = () => fetch(uploadUrl, {
            method: "POST", body: formData,
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          setMsgs((m) => [...m, { role: "ai", text: "Загружаю видео на сервер… Не закрывайте вкладку." }]);
          try {
            const r = await doUpload();
            if (!r.ok) await doUpload();
          } catch (e) { console.error("[video] upload error", e); }
        }
        onFinished(payload.interviewId, payload.level);
        return;
      }

      if (res.question) {
        const newMsg: Msg = { role: "ai", text: res.question, stageName: res.stage_name };
        if (res.code_snippet) {
          newMsg.text = res.question + "\n\n__CODE__" + res.code_snippet.replace(/^```[a-zA-Z]*\n/, "").replace(/\n```$/, "");
        } else if (typeof res.question === "string" && /\n\s*Код:\s*\n/.test(res.question)) {
          const p = res.question.split(/\n\s*Код:\s*\n/);
          if (p.length >= 2 && p[1].trim()) newMsg.text = p[0] + "\n\n__CODE__" + p[1];
        } else if (typeof res.question === "string" && /```/.test(res.question)) {
          const m = res.question.match(/```[a-zA-Z0-9+#.-]*\n([\s\S]*?)```/);
          if (m && m[1].trim()) {
            const b = res.question.slice(0, m.index).trim();
            newMsg.text = (b ? b + "\n\n" : "") + "__CODE__" + m[1].trim();
          }
        }
        if (res.stage !== prevStage) {
          const stageTitle = res.stage === 1 ? "Этап 2: Ревью ИИ-кода" : res.stage === 2 ? "Этап 3: Стресс-тест" : "";
          if (stageTitle) setMsgs((m) => [...m, { role: "ai", text: `Переход на ${stageTitle}` }, newMsg]);
          else setMsgs((m) => [...m, newMsg]);
        } else setMsgs((m) => [...m, newMsg]);
        scrollDown();
      }
    } catch (e) {
      if (!isSkip) { setMsgs((m) => m.slice(0, -1)); setAnswer(text); }
      setError(e instanceof ApiError ? e.message : String(e));
    } finally { setBusy(false); }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && window.innerWidth >= 640) { e.preventDefault(); void send(false); }
  };

  const globalProgress = Math.min(100, Math.round((answeredCount / TOTAL_QUESTIONS) * 100));
  const totalM = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const totalS = String(totalSeconds % 60).padStart(2, "0");

  if (!isCameraReady && !cameraError)
    return (
      <div className="min-h-screen bg-page text-ink">
        <div className="mx-auto max-w-[760px] px-4 py-20 text-center">
          <Loader2 className="mx-auto animate-spin text-accent" size={30} />
          <p className="mt-4 text-[15px] text-muted">Подключение камеры…</p>
          <button onClick={() => { window.location.href = "https://verumskills.ru"; }}
            className="mt-6 inline-flex items-center gap-1.5 text-[14.5px] text-muted transition-colors hover:text-accent">
            <ExternalLink size={14} /> Вернуться в профиль
          </button>
        </div>
      </div>
    );

  if (cameraError)
    return (
      <div className="min-h-screen bg-page text-ink">
        <div className="mx-auto max-w-[760px] px-4 py-20 text-center">
          <CameraOff size={38} className="mx-auto mb-4 text-warn" />
          <p className="break-words text-[15px] text-ink-2 sm:text-[15.5px]">{cameraError}</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button onClick={() => window.location.reload()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-accent px-6 text-[15px] font-semibold text-white transition-colors hover:brightness-110">
              <RotateCcw size={16} /> Попробовать снова
            </button>
            <button onClick={() => { window.location.href = "https://verumskills.ru"; }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] border border-line bg-surface px-6 text-[15px] font-semibold transition-colors hover:border-accent">
              <ExternalLink size={16} /> Вернуться в профиль
            </button>
          </div>
        </div>
      </div>
    );

  if (failed)
    return (
      <div className="min-h-screen bg-page text-ink">
        <div className="mx-auto max-w-[760px] px-4 py-20 text-center">
          <ShieldX size={38} className="mx-auto text-warn" />
          <h1 className="mt-4 text-[21px] font-bold sm:text-[22px]">Интервью прервано</h1>
          <p className="mt-2 text-[14.5px] text-muted sm:text-[15px]">Обнаружено нарушение правил прохождения интервью.</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button onClick={() => { window.location.href = "https://verumskills.ru"; }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-accent px-6 text-[15px] font-semibold text-white transition-colors hover:brightness-110">
              <ExternalLink size={16} /> Вернуться в профиль
            </button>
            <button onClick={() => onFinished(payload.interviewId, payload.level)}
              className="h-11 rounded-[10px] border border-line bg-surface px-6 text-[15px] font-semibold transition-colors hover:border-accent">
              Посмотреть результат
            </button>
          </div>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-page text-ink"
      onCopy={DISABLE_ANTICHEAT ? undefined : blockCopy}
      onCut={DISABLE_ANTICHEAT ? undefined : blockCopy}
      onPaste={DISABLE_ANTICHEAT ? undefined : blockCopy}
      onSelect={DISABLE_ANTICHEAT ? undefined : blockSelect}
      onDragStart={DISABLE_ANTICHEAT ? undefined : blockCopy}>
      <div className={`mx-auto w-full max-w-[900px] px-4 py-5 sm:px-6 sm:py-6 md:px-8 md:py-10 ${DISABLE_ANTICHEAT ? "" : "select-none"}`}>

        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-[21px] font-bold tracking-tight sm:text-[24px] md:text-[28px]">Интервью</h1>
            <p className="mt-0.5 truncate text-[13px] text-muted sm:text-[14.5px]">{payload.level} · {payload.stackId} · {payload.languageId}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {DISABLE_ANTICHEAT && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border border-line bg-surface-2 px-2.5 py-1 text-[12.5px] font-semibold text-warn sm:text-[13px]">
                <ShieldX size={13} /> античит выключен
              </span>
            )}
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[14.5px] font-semibold tabular-nums sm:text-[15px]">
              <Clock size={16} className="text-accent" /> {totalM}:{totalS}
            </span>
            <button onClick={async () => {
              suppressFocusRef.current = true;
              const ok = window.confirm("Вы уверены? Попытка будет засчитана как использованная.");
              suppressFocusRef.current = false;
              if (!ok) return;
              if (isFailingRef.current) { onAbort(); return; }
              isFailingRef.current = true;
              try { await api.answer(payload.interviewId, "___TAB_SWITCH_FAIL___", 0); } catch { /* noop */ }
              onAbort();
            }} className="inline-flex shrink-0 items-center gap-1.5 text-[14px] text-muted transition-colors hover:text-warn sm:text-[14.5px]">
              <LogOut size={15} /> Выйти
            </button>
          </div>
        </div>

        <div className="mb-4 flex items-center gap-3 sm:gap-4">
          <div className="h-[56px] w-[100px] shrink-0 overflow-hidden rounded-[10px] border border-line bg-black sm:h-[68px] sm:w-[120px]">
            <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" style={{ transform: "rotateY(180deg)" }} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[14px] font-semibold sm:text-[14.5px]">
              <Camera size={15} className="shrink-0 text-accent" /> Запись идёт
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[12.5px] text-muted sm:mt-2 sm:text-[13.5px]">
              <span className="min-w-0 truncate">Этап {currentStage + 1}/{TOTAL_STAGES} — {currentStageName}</span>
              <span className="shrink-0 tabular-nums">{globalProgress}%</span>
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${globalProgress}%` }} />
            </div>
          </div>
        </div>

        <div ref={scroller} className="verum-scroll h-[44dvh] min-h-[220px] space-y-3 overflow-y-auto border-y border-line py-4 pr-1 sm:h-[48vh] md:h-[54vh]">
          {msgs.map((m, i) => {
            const hasCode = m.text.includes("__CODE__");
            const [textPart, codePart] = hasCode ? m.text.split("__CODE__") : [m.text, ""];
            return (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`min-w-0 max-w-[90%] rounded-[12px] px-3.5 py-2.5 text-[14.5px] leading-relaxed sm:max-w-[88%] sm:px-4 sm:text-[15px] ${m.role === "user" ? "bg-accent text-white" : "border border-line bg-surface text-ink"}`}>
                  {m.stageName && <div className="mb-1 text-[12.5px] uppercase tracking-wide opacity-70 sm:text-[13.5px]">{m.stageName}</div>}
                  {hasCode ? (
                    <>
                      <div className="mb-3 whitespace-pre-wrap break-words">{textPart}</div>
                      <CodeBlock code={codePart} />
                    </>
                  ) : <div className="whitespace-pre-wrap break-words">{m.text}</div>}
                </div>
              </div>
            );
          })}
          {busy && (
            <div className="flex items-center gap-2 text-[13.5px] text-muted sm:text-[14px]">
              <Loader2 className="animate-spin" size={15} /> ИИ оценивает ответ…
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 border-l-2 border-warn pl-3 text-[14px] text-warn sm:text-[14.5px]">
            <AlertTriangle size={15} className="mt-0.5 shrink-0" /> <span className="min-w-0 break-words">{error}</span>
          </div>
        )}

        {!finished ? (
          <div className="mt-4 sm:mt-5">
            <div className="flex items-end gap-2 sm:gap-3">
              <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} onKeyDown={onKeyDown}
                onPaste={(e) => e.stopPropagation()} onCopy={(e) => e.stopPropagation()} onCut={(e) => e.stopPropagation()}
                placeholder="Ваш ответ…"
                ref={answerRef} rows={1}
                className="min-w-0 flex-1 resize-none overflow-y-auto rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-[15px] text-ink outline-none transition-colors placeholder:text-muted focus:border-accent" />
              <button onClick={() => send(false)} disabled={busy || !answer.trim()} aria-label="Отправить"
                className="flex h-[46px] w-[54px] shrink-0 items-center justify-center rounded-[10px] bg-accent text-white transition-colors hover:brightness-110 disabled:opacity-40">
                {busy ? <RotateCcw size={17} className="animate-spin" /> : <ArrowRight size={17} />}
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="hidden text-[13px] text-muted sm:inline">Enter — отправить, Shift+Enter — перенос</span>
              <button onClick={() => setShowSkipModal(true)} disabled={busy} title="Пропуск сильно снизит итоговый балл"
                className="ml-auto inline-flex shrink-0 items-center gap-1.5 text-[13.5px] text-muted transition-colors hover:text-warn sm:text-[14px]">
                <SkipForward size={14} /> Пропустить вопрос
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2 text-[15px] font-semibold text-accent sm:mt-5 sm:text-[15.5px]">
            <CheckCircle2 size={18} /> Интервью завершено
          </div>
        )}
      </div>

      {showSkipModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-[12px] border border-line bg-card p-6">
            <AlertTriangle className="mx-auto mb-3 text-warn" size={30} />
            <h3 className="mb-2 text-center text-[18px] font-bold sm:text-[19px]">Пропустить вопрос?</h3>
            <p className="mb-6 text-center text-[14px] leading-relaxed text-muted sm:text-[14.5px]">
              Пропуск зафиксируется как отсутствие ответа и <span className="font-semibold text-warn">сильно снизит</span> итоговую оценку.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowSkipModal(false)}
                className="flex-1 rounded-[10px] border border-line py-2.5 text-[15px] font-semibold transition-colors hover:bg-surface-2">Отмена</button>
              <button onClick={() => send(true)}
                className="flex-1 rounded-[10px] bg-ink py-2.5 text-[15px] font-semibold text-page transition-opacity hover:opacity-90">Пропустить</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
