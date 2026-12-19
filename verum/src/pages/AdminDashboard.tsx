import { useState, useEffect } from "react";
import { ShieldCheck, PlayCircle, XCircle, CheckCircle2, LogOut, MessageSquare, ChevronDown } from "lucide-react";
import { getToken, authApi } from "@/api";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/layout/ToastContainer";
import { logoutNow } from "@/lib/logout";

const API = import.meta.env.VITE_API_URL || "https://api.verumskills.ru";

export function AdminDashboard() {
  const navigate = useNavigate();
  const [pending, setPending] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const [openChat, setOpenChat] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const fetchPending = async () => {
    try {
      const res = await fetch(`${API}/api/admin/pending`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (!res.ok) throw new Error("Ошибка доступа");
      setPending(await res.json());
    } catch (e: any) {
      toast(e.message || "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    authApi.getMe()
      .then((res) => { res.data.role !== "admin" ? navigate("/dashboard") : fetchPending(); })
      .catch(() => navigate("/login"));
  }, [navigate]);

  const act = async (id: number, action: "approve" | "reject") => {
    setBusy(id);
    try {
      const res = await fetch(`${API}/api/admin/${action}/${id}`, { method: "POST", headers: { Authorization: `Bearer ${getToken()}` } });
      if (!res.ok) throw new Error();
      toast(action === "approve" ? "Кандидат одобрен" : "Кандидат отклонён", "success");
      setPending((p) => p.filter((x) => x.id !== id));
      setActiveVideo(null);
    } catch { toast("Ошибка действия"); }
    finally { setBusy(null); }
  };

  return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="mx-auto max-w-[1100px] px-4 py-6 md:px-8 md:py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            <h1 className="flex items-center gap-2.5 font-heading text-[26px] font-bold tracking-tight md:text-[32px]">
              <ShieldCheck className="text-accent" size={26} /> Панель модератора
            </h1>
            <p className="mt-1 text-[15px] text-ink-3">{loading ? "Загрузка…" : `На проверке: ${pending.length}`}</p>
          </div>
          <button onClick={logoutNow}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-line bg-surface px-5 text-[15px] font-semibold text-ink-2 transition-colors hover:border-accent/50 hover:text-ink">
            <LogOut size={16} /> Выйти из аккаунта
          </button>
        </div>

        {loading ? (
          <div className="divide-y divide-line border-t border-line">
            {[0, 1].map((i) => (
              <div key={i} className="space-y-3 py-6">
                <div className="h-5 w-52 animate-pulse rounded bg-surface-2" />
                <div className="h-4 w-full max-w-xl animate-pulse rounded bg-surface-2" />
                <div className="h-40 w-full animate-pulse rounded-[12px] bg-surface-2" />
              </div>
            ))}
          </div>
        ) : pending.length === 0 ? (
          <div className="border-y border-line py-16 text-center">
            <CheckCircle2 size={34} className="mx-auto mb-3 text-accent opacity-70" />
            <div className="font-heading text-[18px] font-bold">Все собеседования проверены</div>
            <p className="mt-1 text-[15px] text-ink-3">Новые заявки появятся здесь автоматически.</p>
          </div>
        ) : (
          <div className="divide-y divide-line border-t border-line">
            {pending.map((p) => (
              <div key={p.id} className="py-6">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-heading text-[19px] font-bold">{p.full_name}</h3>
                    <p className="text-[14.5px] text-ink-4">{p.email}</p>
                  </div>
                  <span className="rounded-[8px] bg-accent-soft px-3 py-1 text-[14px] font-bold text-accent">{p.skills?.final_grade || "Reject"}</span>
                </div>

                <p className="mb-4 text-[15px] leading-relaxed text-ink-2">{p.skills?.summary || "Нет резюме"}</p>

                {activeVideo === String(p.id) ? (
                  p.video_url ? (
                    <video src={`${API}${p.video_url}`} controls className="aspect-video w-full rounded-[12px] bg-black" />
                  ) : (
                    <div className="flex aspect-video w-full flex-col items-center justify-center rounded-[12px] border border-line bg-surface-2 text-ink-3">
                      <XCircle size={30} className="mb-2 opacity-50" />
                      <span className="text-[15px]">Видео не загружено</span>
                    </div>
                  )
                ) : (
                  <button onClick={() => setActiveVideo(String(p.id))}
                    className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-line bg-surface py-3 text-[15px] font-semibold transition-colors hover:border-accent/50 hover:text-accent">
                    <PlayCircle size={19} /> Смотреть видео
                  </button>
                )}

                {p.chat_history?.length > 0 && (
                  <div className="mt-4">
                    <button onClick={() => setOpenChat(openChat === String(p.id) ? null : String(p.id))}
                      className="flex w-full items-center justify-between border-b border-line pb-2.5 text-left">
                      <span className="flex items-center gap-2 text-[15px] font-semibold">
                        <MessageSquare size={16} className="text-accent" /> История диалога
                        <span className="text-[13.5px] font-normal text-ink-4">({p.chat_history.length})</span>
                      </span>
                      <ChevronDown size={16} className={`text-ink-4 transition-transform ${openChat === String(p.id) ? "rotate-180" : ""}`} />
                    </button>
                    {openChat === String(p.id) && (
                      <div className="mt-3 max-h-[360px] space-y-2.5 overflow-y-auto pr-2">
                        {p.chat_history.map((m: any, i: number) => (
                          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                            <div className={`max-w-[88%] whitespace-pre-wrap break-words rounded-[12px] px-3.5 py-2.5 text-[14px] leading-relaxed [overflow-wrap:anywhere] ${m.role === "user" ? "bg-accent text-white" : "border border-line bg-surface-2 text-ink-2"}`}>
                              {m.content}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button onClick={() => act(p.id, "approve")} disabled={busy === p.id}
                    className="flex flex-1 items-center justify-center gap-2 rounded-[10px] bg-accent py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-accent-2 disabled:opacity-50">
                    <CheckCircle2 size={17} /> Одобрить
                  </button>
                  <button onClick={() => act(p.id, "reject")} disabled={busy === p.id}
                    className="flex flex-1 items-center justify-center gap-2 rounded-[10px] border border-line bg-surface py-2.5 text-[15px] font-semibold text-warn transition-colors hover:border-warn/50 disabled:opacity-50">
                    <XCircle size={17} /> Отклонить
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
