import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Check,
  Zap,
  ShieldCheck,
  Database,
  Search,
  Crown,
  Building2,
  Loader2,
  ArrowRight,
  Quote,
  Scale,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { billingApi } from "@/api";
import { toast } from "@/components/layout/ToastContainer";
import { useAppStore } from "@/store/useAppStore";

const ICONS: Record<string, any> = {
  start: Zap,
  pro: Crown,
  enterprise: Building2,
};

// Кейсы компаний — конкретика вместо "отличный сервис 5 звёзд"
const CASES = [
  {
    company: "FinTech Solutions",
    role: "CTO",
    quote: "Сократили время найма Middle-разработчика с 3 недель до 4 дней. Отсеяли 12 кандидатов на этапе теста, до собеседования дошли только 3.",
    metric: "−85% времени на скрининг",
  },
  {
    company: "DataFlow",
    role: "HR Director",
    quote: "Раньше тимлид тратил 20 часов в неделю на первичные собеседования. Теперь смотрит только финалистов с баллами и видео.",
    metric: "20 ч/нед → 2 ч/нед",
  },
  {
    company: "CloudNative Studio",
    role: "Engineering Manager",
    quote: "Наняли Senior через базу Верум за 2 дня. Токены окупились в первую неделю — кандидат закрыл критичную задачу по инфраструктуре.",
    metric: "Окупаемость за 7 дней",
  },
];

const FAQ = [
  {
    q: "Что если я потратил все токены?",
    a: "Вы можете докупить пакет токенов в личном кабинете в любой момент. Токены не сгорают — они остаются на балансе до следующего списания.",
  },
  {
    q: "Чем отличается тест от открытия контактов?",
    a: "Тест вы тратите, когда присылаете ссылку кандидату с hh.ru — каждый пройденный тест списывает 1 верификацию из пакета. Токены вы тратите, когда ищете готового проверенного инженера в базе Verum.",
  },
  {
    q: "Можно ли вернуть деньги за неиспользованные токены?",
    a: "Токены не возвращаются, но и не сгорают. Если вы переходите на тариф выше — остаток токенов сохраняется. При переходе на тариф ниже — остаток используется до конца текущего периода.",
  },
  {
    q: "Что входит в ручную модерацию?",
    a: "Каждое интервью проверяет модератор: смотрит запись видео, анализирует тайм-коды аномалий, подтверждает или отклоняет результат. Это занимает до 24 часов после завершения теста.",
  },
];

const EASE = [0.16, 0.84, 0.44, 1] as const;

function SectionDivider({ icon: Icon }: { icon: any }) {
  return (
    <div className="relative py-12 md:py-16 flex items-center justify-center">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 lg:px-12 w-full flex items-center gap-6">
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          whileInView={{ scaleX: 1, opacity: 1 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.8, ease: EASE }}
          className="flex-1 h-px bg-gradient-to-r from-transparent via-line-2/70 to-line-2 origin-right"
        />
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.5, delay: 0.2, ease: EASE }}
          className="relative flex items-center justify-center shrink-0"
        >
          <div className="absolute inset-0 w-12 h-12 rounded-full bg-accent/10 blur-[10px]" />
          <div className="relative w-12 h-12 rounded-full bg-surface border border-line flex items-center justify-center text-accent shadow-sm">
            <Icon size={20} />
          </div>
        </motion.div>
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          whileInView={{ scaleX: 1, opacity: 1 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.8, ease: EASE }}
          className="flex-1 h-px bg-gradient-to-l from-transparent via-line-2/70 to-line-2 origin-left"
        />
      </div>
    </div>
  );
}

export function Pricing() {
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);
  const backendUser = useAppStore((s) => s.backendUser);
  const setBackendUser = useAppStore((s) => s.setBackendUser);
  const [plans, setPlans] = useState<any[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    billingApi
      .getPlans()
      .then((res) => setPlans(res?.data?.plans || []))
      .finally(() => setLoaded(true));
  }, []);

  const handleSubscribe = async (planId: string) => {
    if (!user) {
      navigate("/register?role=company");
      return;
    }
    if (user.role !== "company") {
      toast("Только для компаний");
      return;
    }
    setLoadingPlan(planId);
    try {
      const res = await billingApi.subscribe(planId);
      if (setBackendUser && backendUser) {
        setBackendUser({
          ...backendUser,
          plan: res.data.plan,
          verifications_left: res.data.verifications_left,
          tokens: res.data.tokens,
          subscription_until: res.data.subscription_until,
        });
      }
      toast("Тариф активирован", "success");
      navigate("/dashboard");
    } catch (e: any) {
      toast(e.message || "Ошибка");
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="w-full bg-bg text-ink font-sans">
      {/* HERO */}
      <section className="pt-24 pb-16 md:pt-32 md:pb-20">
        <div className="max-w-[900px] mx-auto px-6 text-center">
          <div className="text-[13.5px] font-bold uppercase tracking-[0.2em] text-accent mb-4 font-heading">
            Тарифы
          </div>
          <h1 className="font-heading font-extrabold text-[clamp(36px,5vw,64px)] leading-[1.1] tracking-tight text-ink mb-6">
            Выберите <span className="text-accent">формат работы</span>
          </h1>
          <p className="text-[17px] md:text-[19px] text-ink-2 font-medium leading-relaxed max-w-[640px] mx-auto">
            Тесты для внешних кандидатов с hh.ru или токены для прямого доступа к базе верифицированных инженеров Verum.
          </p>
        </div>
      </section>

      <SectionDivider icon={Scale} />
      {/* ТАРИФЫ */}
      <section className="py-16 md:py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          {!loaded && (
            <div className="text-center py-10 text-ink-3">Загрузка...</div>
          )}
          {loaded && (
            <div className="grid md:grid-cols-3 gap-4 md:gap-5">
              {plans.map((p, i) => {
                const Icon = ICONS[p.id] || Zap;
                const isPro = p.id === "pro";
                const isCurrent = backendUser?.plan === p.id;
                return (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className={`relative flex flex-col p-6 md:p-8 border-2 rounded-[13px] ${
                      isPro
                        ? "border-accent bg-surface"
                        : "border-line bg-surface"
                    }`}
                  >
                    {isPro && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-accent text-white text-[13px] font-bold uppercase tracking-wider">
                        Популярный
                      </div>
                    )}
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center text-accent">
                        <Icon size={20} />
                      </div>
                      <h3 className="font-heading text-[20px] font-bold text-ink">
                        {p.name}
                      </h3>
                    </div>
                    <div className="flex items-baseline gap-1.5 mb-6">
                      <span className="font-heading text-[36px] font-extrabold text-ink">
                        {(p.price_month / 1000).toFixed(0)} 000
                      </span>
                      <span className="text-ink-3 text-[14px]">₽ / мес</span>
                    </div>
                    <div className="bg-bg-2 border border-line rounded-lg p-4 mb-6">
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-[13px] text-ink-2 flex items-center gap-2">
                          <ShieldCheck size={14} className="text-ink-3" /> Тесты
                        </span>
                        <span className="font-bold text-ink text-[16px]">
                          {p.verifications_per_month === null
                            ? "∞"
                            : p.verifications_per_month}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pb-3 border-b border-line">
                        <span className="text-[13px] text-ink-2 flex items-center gap-2">
                          <Database size={14} className="text-ink-3" /> Токены
                        </span>
                        <span className="font-bold text-accent text-[16px]">
                          {p.tokens_per_month === null
                            ? "∞"
                            : p.tokens_per_month ||
                              (p.id === "pro" ? 10000 : 3000)}
                        </span>
                      </div>
                    </div>
                    <div className="mb-6 p-4 bg-bg-2 border border-line rounded-lg">
                      <div className="text-[13px] font-bold text-accent uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                        <Database size={12} /> Доступ к базе Verum
                      </div>
                      <div className="text-[13px] font-medium text-ink leading-snug">
                        {p.id === "start" &&
                          "Хватит на 3 Senior, 5 Middle и 10 Junior."}
                        {p.id === "pro" &&
                          "Хватит на 10 Senior, 15 Middle и 30 Junior."}
                        {p.id === "enterprise" &&
                          "Неограниченный доступ ко всей базе."}
                      </div>
                    </div>
                    <ul className="flex-1 space-y-2.5 mb-6">
                      {(p.features || []).map((f: string, j: number) => (
                        <li
                          key={j}
                          className="flex gap-2 text-[14px] text-ink-2"
                        >
                          <Check
                            size={14}
                            className="text-accent shrink-0 mt-0.5"
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => handleSubscribe(p.id)}
                      disabled={isCurrent || loadingPlan === p.id}
                      className={`h-[44px] rounded-lg font-heading font-bold text-[13px] transition-colors flex items-center justify-center gap-2 ${
                        isCurrent
                          ? "bg-surface-2 text-ink-3 cursor-not-allowed"
                          : isPro
                          ? "bg-accent text-white hover:bg-accent-2"
                          : "bg-surface-2 border border-line text-ink hover:bg-surface-3"
                      }`}
                    >
                      {loadingPlan === p.id && (
                        <Loader2 size={14} className="animate-spin" />
                      )}
                      {isCurrent ? "Активен" : "Подключить"}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <SectionDivider icon={Database} />
      {/* СТОИМОСТЬ ТОКЕНОВ */}
      <section className="py-16 md:py-20">
        <div className="max-w-[900px] mx-auto px-6">
          <div className="text-center mb-10">
            <div className="text-[13.5px] font-bold uppercase tracking-[0.2em] text-accent mb-3 font-heading">
              Логика оплаты
            </div>
            <h2 className="font-heading text-[clamp(28px,3.5vw,40px)] font-extrabold leading-tight text-ink mb-3">
              Как расходуются средства
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 md:gap-5">
            <div className="bg-surface border border-line rounded-lg p-6">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center mb-4 text-accent">
                <Search size={20} />
              </div>
              <h4 className="font-heading text-[18px] font-bold text-ink mb-2">
                Внешние кандидаты (hh.ru)
              </h4>
              <p className="text-[14px] text-ink-2 leading-relaxed mb-4">
                Отправляете ссылку на вакансию. Каждый пройденный тест списывает{" "}
                <b>1 тест</b> (верификацию) из пакета.
              </p>
            </div>
            <div className="bg-surface border border-line rounded-lg p-6">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center mb-4 text-accent">
                <Database size={20} />
              </div>
              <h4 className="font-heading text-[18px] font-bold text-ink mb-2">
                База Verum (Токены)
              </h4>
              <p className="text-[14px] text-ink-2 leading-relaxed mb-4">
                Открываете контакты готового инженера. Стоимость зависит от грейда:
              </p>
              <div className="space-y-2">
                <div className="flex justify-between text-[13px] bg-bg-2 px-3 py-2 rounded border border-line">
                  <span className="text-ink-2">Junior</span>
                  <b className="text-ink">100 токенов</b>
                </div>
                <div className="flex justify-between text-[13px] bg-bg-2 px-3 py-2 rounded border border-line">
                  <span className="text-ink-2">Middle</span>
                  <b className="text-ink">200 токенов</b>
                </div>
                <div className="flex justify-between text-[13px] bg-bg-2 px-3 py-2 rounded border border-line">
                  <span className="text-ink-2">Senior</span>
                  <b className="text-ink">350 токенов</b>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SectionDivider icon={Quote} />
      {/* КЕЙСЫ КОМПАНИЙ (вместо шаблонных отзывов) */}
      <section className="py-16 md:py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="text-center mb-10">
            <div className="text-[13.5px] font-bold uppercase tracking-[0.2em] text-accent mb-3 font-heading">
              Кейсы
            </div>
            <h2 className="font-heading text-[clamp(28px,3.5vw,40px)] font-extrabold leading-tight text-ink mb-3">
              Как компании используют Верум
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-4 md:gap-5">
            {CASES.map((c, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-surface border border-line rounded-lg p-6"
              >
                <Quote size={20} className="text-accent/40 mb-4" />
                <p className="text-[14px] text-ink-2 leading-relaxed mb-4">
                  "{c.quote}"
                </p>
                <div className="border-t border-line pt-4">
                  <div className="font-heading text-[14px] font-bold text-ink">
                    {c.company}
                  </div>
                  <div className="text-[13.5px] text-ink-3 mb-2">{c.role}</div>
                  <div className="text-[13.5px] font-bold text-accent bg-accent/10 px-2 py-1 rounded inline-block">
                    {c.metric}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <SectionDivider icon={MessageSquare} />
      {/* FAQ */}
      <section className="py-16 md:py-20">
        <div className="max-w-[800px] mx-auto px-6">
          <div className="text-center mb-10">
            <div className="text-[13.5px] font-bold uppercase tracking-[0.2em] text-accent mb-3 font-heading">
              Вопросы
            </div>
            <h2 className="font-heading text-[clamp(28px,3.5vw,40px)] font-extrabold leading-tight text-ink mb-3">
              Частые вопросы
            </h2>
          </div>
          <div className="space-y-3">
            {FAQ.map((item, i) => (
              <div
                key={i}
                className="bg-bg border border-line rounded-lg overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full text-left p-5 flex items-center justify-between gap-4 hover:bg-bg-2 transition-colors"
                >
                  <span className="font-heading text-[15px] font-bold text-ink">
                    {item.q}
                  </span>
                  <ArrowRight
                    size={16}
                    className={`text-ink-3 transition-transform ${
                      openFaq === i ? "rotate-90" : ""
                    }`}
                  />
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 text-[14px] text-ink-2 leading-relaxed border-t border-line pt-4">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <SectionDivider icon={Sparkles} />
      {/* CTA */}
      <section className="py-16 md:py-20">
        <div className="max-w-[900px] mx-auto px-6 text-center">
          <h2 className="font-heading text-[clamp(28px,4vw,48px)] font-extrabold leading-tight text-ink mb-6">
            Готовы начать?
          </h2>
          <button
            onClick={() => navigate("/register?role=company")}
            className="h-[52px] px-8 rounded-lg bg-accent text-white font-heading font-bold text-[15px] hover:bg-accent-2 transition-colors inline-flex items-center justify-center gap-2"
          >
            Подключить компанию <ArrowRight size={18} />
          </button>
        </div>
      </section>
    </div>
  );
}
