import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { authApi, chatApi } from "@/api";
import {
  Target, ArrowLeft, Github, ShieldCheck, Star, GitFork, GitCommit,
  Image as ImageIcon, Globe, Briefcase, AlertCircle, MessageSquare,
  Brain, CheckCircle2, XCircle, Sparkles, ExternalLink, Building2,
} from "lucide-react";
import { ViewJobModal } from "@/components/modals/ViewJobModal";
import { Modal } from "@/components/ui/Modal";
import { HireConfirmModal } from "@/components/modals/HireConfirmModal";
import { useAppStore } from "@/store/useAppStore";
import { SkillRadar } from "@/components/SkillRadar";

const LANG_COLORS = ["bg-[#3178c6]", "bg-[#e34c26]", "bg-[#178600]", "bg-[#3572A5]", "bg-[#f1e05a]", "bg-[#89e051]"];

function SectionHead({ icon: Icon, title, right }: { icon?: any; title: string; right?: any }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 mb-6">
      <h3 className="flex items-center gap-2.5 font-heading text-[15px] font-bold uppercase tracking-[0.14em] text-ink-2">
        {Icon && <Icon size={17} className="text-accent" />}{title}
      </h3>
      {right}
    </div>
  );
}

export function PublicProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showAllRepos, setShowAllRepos] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [isHireOpen, setIsHireOpen] = useState(false);
  const currentUser = useAppStore((s) => s.user);

  useEffect(() => {
    if (!id || !id.trim()) { setLoading(false); setUser(null); return; }
    authApi.getPublicUser(id as string)
      .then((res) => { setUser(res.data); setLoading(false); })
      .catch(() => { setLoading(false); setUser(null); });
  }, [id]);

  const formatSalaryText = (val: string) => {
    if (!val) return "";
    if (val.toLowerCase().includes("договоренности")) return val;
    const n = val.match(/\d+/g);
    if (n && n.length >= 2) return `${parseInt(n[0]).toLocaleString("ru-RU")} — ${parseInt(n[1]).toLocaleString("ru-RU")} ₽`;
    if (n && n.length === 1) return `${parseInt(n[0]).toLocaleString("ru-RU")} ₽`;
    return val;
  };

  if (loading) return <div className="p-10 text-center text-ink-3">Загрузка профиля…</div>;
  if (!user) return <div className="p-10 text-center text-ink-3">Пользователь не найден</div>;

  const initials = user?.full_name?.substring(0, 2).toUpperCase() || "??";
  const skills = user?.skills;
  const isTested = !!skills && skills.final_grade && skills.final_grade !== "Reject";
  const githubData = user?.github_stats;
  const isCompany = user.role === "company";

  const calculateSalary = () => {
    if (!skills || skills.final_grade === "Reject") return 0;
    const base: Record<string, number> = { Junior: 60000, Middle: 150000, Senior: 250000 };
    const testSalary = (base[skills.final_grade] || 0) * (0.8 + ((skills.total_score_100 || 0) / 100) * 0.5);
    return Math.round(testSalary + Math.min((githubData?.total_stars || 0) * 1000, 30000));
  };
  const estimatedSalary = calculateSalary();
  const estimatedCasePrice = Math.round((skills?.total_score_100 || 50) * 500 + 10000);
  const displaySalary = user.expected_salary || estimatedSalary;
  const displayCasePrice = user.project_rate || estimatedCasePrice;

  const handleStartChat = async () => {
    if (!currentUser) { window.location.href = "/login"; return; }
    if (currentUser.role !== "company") { alert("Чат с разработчиком может открыть только компания."); return; }
    if (user.is_unlocked) {
      try { const res = await chatApi.startChat(user.id); window.location.href = `/messages?chat=${res.data.conversation_id}`; }
      catch (e) { console.error(e); }
    } else setIsHireOpen(true);
  };

  return (
    <div className="w-full min-h-screen bg-bg text-ink">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-6 md:py-10">
        <button onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-2 text-[14px] text-ink-3 hover:text-accent transition-colors">
          <ArrowLeft size={16} /> Назад
        </button>

        <div className="mb-8 border-b border-line pb-5">
          <h1 className="font-heading text-[26px] md:text-[32px] font-bold tracking-tight">{user.full_name}</h1>
          <p className="text-[14.5px] text-ink-3 mt-1">{isCompany ? "Профиль компании" : "Профиль разработчика"}</p>
        </div>

        {/* ШАПКА ПРОФИЛЯ */}
        <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-10 lg:gap-14 items-start">
          <div>
            <div className="w-[96px] h-[96px] rounded-full overflow-hidden bg-accent flex items-center justify-center font-bold text-white text-[28px]">
              {user.avatar_url ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" /> : isCompany ? <Building2 size={34} /> : initials}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <h2 className="font-heading text-[22px] font-bold break-words">{user.full_name}</h2>
              {isTested && <span className="px-2.5 py-1 rounded-[8px] bg-accent/15 text-accent text-[13.5px] font-bold">{skills.final_grade}</span>}
            </div>
            {user.github_username && (
              <a href={`https://github.com/${user.github_username}`} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-2 text-[13.5px] text-ink-4 hover:text-accent transition-colors">
                <Github size={13} /> @{user.github_username}
              </a>
            )}
            {user.website && (
              <a href={user.website} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-2 text-[14px] font-semibold text-accent hover:underline">
                <Globe size={14} /> Сайт <ExternalLink size={12} />
              </a>
            )}
            {!isCompany && (
              <button
                    onClick={handleStartChat}
                    className={`mt-5 h-10 px-5 rounded-[10px] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors ${
                        user.is_unlocked
                            ? "border border-line bg-surface text-ink-2 hover:text-accent hover:border-accent/50"
                            : "bg-accent text-white hover:bg-accent-2"
                    }`}
                >
                    <MessageSquare size={15} />
                    {user.is_unlocked ? "Перейти в чат" : "Написать сообщение"}
                </button>
            )}
          </div>

          <div>
            <div className="text-[13.5px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-3">{isCompany ? "О компании" : "О себе"}</div>
            <p className="text-[16px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
              {user.bio || (isCompany ? "Компания пока не добавила описание." : "Разработчик пока не добавил описание.")}
            </p>

            {!isCompany && isTested && (
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-6">
                <div>
                  <div className="text-[13.5px] text-ink-4 mb-1">Уровень</div>
                  <div className="text-[18px] font-semibold text-accent">{skills.final_grade}</div>
                </div>
                <div>
                  <div className="text-[13.5px] text-ink-4 mb-1">Опыт</div>
                  <div className="text-[18px] font-semibold">{user.experience_years || 0} лет</div>
                </div>
                <div>
                  <div className="text-[13.5px] text-ink-4 mb-1">Зарплата (найм)</div>
                  <div className="text-[18px] font-semibold">~{displaySalary.toLocaleString("ru-RU")} ₽</div>
                  <div className="text-[13px] text-ink-4 mt-0.5">системная ~{estimatedSalary.toLocaleString("ru-RU")} ₽</div>
                </div>
                <div>
                  <div className="text-[13.5px] text-ink-4 mb-1">Стоимость кейса</div>
                  <div className="text-[18px] font-semibold">~{displayCasePrice.toLocaleString("ru-RU")} ₽</div>
                  <div className="text-[13px] text-ink-4 mt-0.5">системная ~{estimatedCasePrice.toLocaleString("ru-RU")} ₽</div>
                </div>
                <div>
                  <div className="text-[13.5px] text-ink-4 mb-1">Стек</div>
                  <div className="text-[18px] font-semibold capitalize">{skills.stack_id || "—"}</div>
                </div>
                {skills.language_id && (
                  <div>
                    <div className="text-[13.5px] text-ink-4 mb-1.5">Языки</div>
                    <div className="flex flex-wrap gap-2">
                      {skills.language_id.split(",").map((l: string) => (
                        <span key={l} className="rounded-[8px] px-2.5 py-1 bg-surface-2 border border-line text-[13.5px] font-semibold uppercase text-ink-2">{l.trim()}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* МЭТЧИНГ ДЛЯ HR */}
        {user.match_details?.length > 0 && currentUser?.role === "company" && (
          <div className="mt-12">
            <SectionHead icon={Target} title="Совпадение с вашей вакансией" />
            <div className="grid sm:grid-cols-2 gap-x-12 gap-y-6">
              {user.match_details.map((m: any, i: number) => (
                <div key={i}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3">
                    <span className="text-[14.5px] font-semibold">{m.name}</span>
                    <span className="text-[14px] font-bold tabular-nums">{m.score}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${m.score}%` }} transition={{ duration: 1, delay: i * 0.08, ease: "easeOut" }}
                      className={`h-full ${m.score >= 80 ? "bg-accent" : "bg-ink-4"}`} />
                  </div>
                  {m.score < 100 && <div className="mt-1.5 text-[13px] text-ink-4">{m.desc}</div>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* НАВЫКИ */}
        {!isCompany && (
          <div className="mt-12">
            <SectionHead icon={ShieldCheck} title="Навыки и ИИ-анализ" />
            {isTested ? (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] gap-8 lg:gap-14 items-center">
                  <div className="flex justify-center"><SkillRadar skills={skills.skill_comments || []} /></div>
                  <div className="divide-y divide-line border-y border-line">
                    {(skills.skill_comments || []).map((sc: any, i: number) => (
                      <div key={i} className="py-3.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-[14.5px] font-semibold capitalize">{sc.skill.replace("_", " ")}</span>
                          <span className={`text-[14px] font-bold tabular-nums ${sc.verdict === "strong" ? "text-accent" : "text-ink-4"}`}>{sc.score}/100</span>
                        </div>
                        <p className="text-[13.5px] text-ink-3 leading-relaxed mt-1">{sc.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {skills.summary && (
                  <div className="mt-10">
                    <SectionHead icon={Brain} title="Вердикт ИИ" />
                    <p className="text-[15.5px] leading-relaxed text-ink-2">{skills.summary}</p>
                    {skills.ai_resume && skills.ai_resume.trim() !== (skills.summary || "").trim() && (
                      <blockquote className="mt-5 border-l-2 border-accent pl-4">
                        <div className="mb-1.5 flex items-center gap-1.5 text-[13.5px] font-bold uppercase tracking-[0.16em] text-accent"><Sparkles size={13} />ИИ-резюме</div>
                        <p className="text-[14.5px] leading-relaxed text-ink-2">{skills.ai_resume}</p>
                      </blockquote>
                    )}
                  </div>
                )}

                {(skills.strengths?.length > 0 || skills.gaps?.length > 0) && (
                  <div className="mt-10 grid sm:grid-cols-2 gap-10">
                    <div>
                      <div className="mb-3 flex items-center gap-2 text-[13.5px] font-bold uppercase tracking-[0.14em] text-accent"><CheckCircle2 size={15} />Сильные стороны</div>
                      <ul className="list-disc pl-5 space-y-2 text-[15px] text-ink-2">{skills.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                    </div>
                    <div>
                      <div className="mb-3 flex items-center gap-2 text-[13.5px] font-bold uppercase tracking-[0.14em] text-warn"><XCircle size={15} />Зоны роста</div>
                      <ul className="list-disc pl-5 space-y-2 text-[15px] text-ink-2">{skills.gaps?.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-[14.5px] text-ink-3">Пользователь ещё не проходил собеседование — навыки не подтверждены.</p>
            )}
          </div>
        )}

        {/* ВАКАНСИИ КОМПАНИИ */}
        {isCompany && (
          <div className="mt-12">
            <SectionHead icon={Briefcase} title="Вакансии компании" />
            {user.job_postings?.length > 0 ? (
              <div className="divide-y divide-line border-t border-line">
                {user.job_postings.map((job: any) => (
                  <div key={job.id} onClick={() => setSelectedJob(job)} className="group flex items-start justify-between gap-4 py-4 cursor-pointer">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-[15.5px] group-hover:text-accent transition-colors">{job.title}</div>
                      <p className="text-[13.5px] text-ink-3 line-clamp-1 mt-1">{job.description}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-[13.5px] text-ink-4">
                        {job.stack && <span>{job.stack}</span>}
                        {job.level && <span>· {job.level}</span>}
                        {job.format && <span>· {job.format}</span>}
                      </div>
                    </div>
                    {job.salary && <span className="shrink-0 font-bold text-[14.5px] text-accent whitespace-nowrap">{formatSalaryText(job.salary)}</span>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[14.5px] text-ink-3">У компании пока нет активных вакансий.</p>
            )}
          </div>
        )}

        {/* ИСТОРИЯ СОБЕСЕДОВАНИЯ */}
        {skills?.chat_history?.length > 0 && <ChatHistoryBlock messages={skills.chat_history} />}

        {/* ПОРТФОЛИО */}
        {user.projects?.length > 0 && (
          <div className="mt-12">
            <SectionHead icon={ImageIcon} title="Портфолио" />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {user.projects.map((proj: any) => (
                <div key={proj.id} onClick={() => setSelectedProject(proj)}
                  className="group cursor-pointer overflow-hidden rounded-[12px] border border-line bg-surface hover:border-accent/40 transition-colors">
                  <div className="aspect-video bg-surface-2 overflow-hidden">
                    {proj.cover ? <img src={proj.cover} alt={proj.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                      : <div className="w-full h-full flex items-center justify-center text-ink-4"><ImageIcon size={22} /></div>}
                  </div>
                  <div className="p-3.5">
                    <h4 className="font-semibold text-[14.5px] group-hover:text-accent transition-colors truncate">{proj.title}</h4>
                    <p className="text-[13.5px] text-ink-3 line-clamp-2 mt-1">{proj.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GITHUB */}
        {githubData && (
          <div className="mt-12">
            <SectionHead icon={Github} title="GitHub" right={<span className="text-[13.5px] text-ink-4">@{githubData.username}</span>} />
            <div className="grid grid-cols-3 gap-10 mb-8">
              {[{ v: githubData.public_repos, l: "репозиториев" }, { v: githubData.total_stars, l: "звёзд" }, { v: githubData.followers, l: "подписчиков" }].map((x) => (
                <div key={x.l}>
                  <div className="font-heading text-[28px] font-extrabold leading-none">{x.v}</div>
                  <div className="text-[13px] text-ink-4 mt-1">{x.l}</div>
                </div>
              ))}
            </div>
            {githubData.languages?.length > 0 && (
              <>
                <div className="text-[13px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-2">Языки</div>
                <div className="mb-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
                  {githubData.languages.map((lang: any, i: number) => (
                    <div key={lang.name} className={LANG_COLORS[i % LANG_COLORS.length]} style={{ flexGrow: lang.percent, flexBasis: 0 }} title={`${lang.name}: ${lang.percent}%`} />
                  ))}
                </div>
                <div className="mb-10 flex flex-wrap gap-x-5 gap-y-2">
                  {githubData.languages.map((lang: any, i: number) => (
                    <span key={lang.name} className="inline-flex items-center gap-2 text-[13.5px] text-ink-3">
                      <span className={`h-2.5 w-2.5 rounded-full ${LANG_COLORS[i % LANG_COLORS.length]}`} />
                      <span className="font-semibold text-ink-2">{lang.name}</span>{lang.percent}%
                    </span>
                  ))}
                </div>
              </>
            )}
            <div className="text-[13px] font-bold uppercase tracking-[0.16em] text-ink-4 mb-2">Репозитории</div>
            <div className="divide-y divide-line border-y border-line">
              {githubData.projects?.slice(0, showAllRepos ? undefined : 4).map((p: any) => (
                <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className="group flex items-center justify-between gap-4 py-3.5">
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold text-accent truncate group-hover:underline">{p.name}</span>
                    <span className="block text-[13px] text-ink-4 truncate">{p.description || "Без описания"}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-4 text-[13px] text-ink-4">
                    <span className="flex items-center gap-1.5"><Star size={13} />{p.stars}</span>
                    <span className="flex items-center gap-1.5"><GitFork size={13} />{p.forks}</span>
                    <span className="flex items-center gap-1.5"><GitCommit size={13} />{p.commits || 0}</span>
                  </span>
                </a>
              ))}
            </div>
            {githubData.projects?.length > 4 && (
              <button onClick={() => setShowAllRepos(!showAllRepos)} className="mt-3 text-[14px] font-semibold text-ink-3 hover:text-accent transition-colors">
                {showAllRepos ? "Скрыть" : `Показать все (${githubData.projects.length})`}
              </button>
            )}
          </div>
        )}
      </div>

      {selectedJob && <ViewJobModal job={selectedJob} companyName={user.full_name} onClose={() => setSelectedJob(null)} />}
      {isHireOpen && (
        <HireConfirmModal
          candidate={{ ...user, token_cost: user.skills?.final_grade === "Senior" ? 350 : user.skills?.final_grade === "Middle" ? 200 : 100 }}
          onClose={() => setIsHireOpen(false)} onConfirm={() => setIsHireOpen(false)} loading={false} />
      )}
      {selectedProject && (
        <Modal onClose={() => setSelectedProject(null)} size="lg">
          <div className="flex max-h-[85vh] flex-col">
            <div className="border-b border-line p-5">
              <h2 className="pr-8 font-heading text-[19px] font-bold">{selectedProject.title}</h2>
            </div>
            <div className="space-y-6 overflow-y-auto p-6">
              <p className="text-[14.5px] leading-relaxed text-ink-2 whitespace-pre-line [overflow-wrap:anywhere]">{selectedProject.description}</p>
              {selectedProject.cover && (
                <div className="overflow-hidden rounded-[12px] border border-line bg-surface-2">
                  <img src={selectedProject.cover} alt="" className="max-h-[400px] w-full object-contain" />
                </div>
              )}
              {selectedProject.images?.length > 1 && (
                <div>
                  <h3 className="mb-3 text-[14px] font-semibold">Дополнительные фото</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {selectedProject.images.slice(1).map((img: string, i: number) => (
                      <a key={i} href={img} target="_blank" rel="noreferrer" className="aspect-video overflow-hidden rounded-[10px] border border-line hover:opacity-80 transition-opacity">
                        <img src={img} alt="" className="w-full h-full object-cover" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ChatHistoryBlock({ messages }: { messages: Array<{ role: string; content: string }> }) {
  const [open, setOpen] = useState(false);
  if (!messages?.length) return null;
  return (
    <div className="mt-12">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between gap-3 border-b border-line pb-3 text-left">
        <span className="flex items-center gap-2.5 font-heading text-[15px] font-bold uppercase tracking-[0.14em] text-ink-2">
          <MessageSquare size={17} className="text-accent" />История собеседования
          <span className="text-[13px] font-normal normal-case tracking-normal text-ink-4">({messages.length} сообщ.)</span>
        </span>
        <span className="text-[13.5px] font-semibold text-accent">{open ? "Свернуть ▲" : "Развернуть ▼"}</span>
      </button>
      {open && (
        <div className="mt-5 max-h-[460px] space-y-2.5 overflow-y-auto pr-2">
          {messages.map((m, i) => {
            const isUser = m.role === "user";
            const codeMatch = m.content.match(/\n\nКод:\n([\s\S]*)$/);
            const textPart = codeMatch ? m.content.slice(0, codeMatch.index) : m.content;
            const codePart = codeMatch ? codeMatch[1] : "";
            return (
              <div key={i} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-[12px] px-3.5 py-2.5 text-[13.5px] leading-relaxed ${isUser ? "bg-accent text-white" : "bg-surface-2 border border-line text-ink-2"}`}>
                  <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{textPart}</div>
                  {codePart && <pre className="mt-2 overflow-x-auto rounded-[10px] bg-[#1e1e1e] p-2.5 text-[13px] font-mono whitespace-pre text-[#d4d4d4]"><code>{codePart}</code></pre>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
