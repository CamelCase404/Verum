import { useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import type { StartPayload } from "../App";

interface Props { payload: StartPayload; onConfirm: () => void; onCancel: () => void; }

export default function Consent({ payload, onConfirm, onCancel }: Props) {
  const [checked, setChecked] = useState(false);
  return (
    <div className="min-h-screen bg-page text-ink">
      <div className="mx-auto max-w-[760px] px-4 py-8 md:px-8 md:py-12">
        <div className="mb-8 border-b border-line pb-5">
          <h1 className="flex items-center gap-2.5 text-[26px] font-bold tracking-tight md:text-[30px]">
            <ShieldCheck className="text-accent" size={24} /> Согласие на запись
          </h1>
          <p className="mt-1 text-[15px] text-muted">Прочитайте условия перед началом собеседования.</p>
        </div>

        <p className="text-[15.5px] leading-relaxed text-ink-2">
          Для оценки компетенций мы записываем аудио и видео интервью. Запись хранится приватно, доступ к ней
          имеет только уполномоченный ревьюер. Транскрипт и отчёт формируются автоматически с помощью ИИ,
          финальное решение принимает человек.
        </p>

        <div className="mt-8 divide-y divide-line border-y border-line">
          {[
            { l: "Уровень", v: payload.level },
            { l: "Стек", v: payload.stackId },
            { l: "Языки", v: payload.languageId },
            { l: "Interview ID", v: payload.interviewId, mono: true },
          ].map((r) => (
            <div key={r.l} className="flex items-baseline justify-between gap-4 py-3.5">
              <span className="text-[14.5px] text-muted">{r.l}</span>
              <span className={`text-right text-[15px] font-semibold ${r.mono ? "font-mono text-[13.5px]" : ""}`}>{r.v}</span>
            </div>
          ))}
        </div>

        <label className="mt-8 flex cursor-pointer select-none items-start gap-3">
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)}
            className="mt-1 h-4 w-4 accent-accent" />
          <span className="text-[14.5px] leading-relaxed text-ink-2">
            Я согласен(а) на запись аудио и видео, обработку транскрипта и автоматическую оценку с помощью ИИ.
            Я понимаю, что могу прервать интервью в любой момент. Транскрипт собеседования может быть показан
            компаниям при просмотре моего профиля.
          </span>
        </label>

        <div className="mt-8 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row">
          <button disabled={!checked} onClick={onConfirm}
            className="h-11 flex-1 rounded-[10px] bg-accent text-[15.5px] font-semibold text-white transition-colors hover:brightness-110 disabled:opacity-40">
            Подтвердить и начать
          </button>
          <button onClick={onCancel}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] border border-line bg-surface px-6 text-[15.5px] font-semibold text-ink-2 transition-colors hover:border-accent hover:text-ink">
            <X size={16} /> Отмена
          </button>
        </div>
      </div>
    </div>
  );
}
