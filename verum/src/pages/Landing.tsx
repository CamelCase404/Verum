import { useRef, useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "@/components/layout/ToastContainer";
import { Hero, StackStrip } from "@/components/landing/Hero";
import { RolePicker } from "@/components/landing/RolePicker";
import {
    MetricsSection,
    StepsSection,
    PricingSection,
    MethodsSection,
    WhySection,
} from "@/components/landing/CompanySections";
import { CompetenciesSection } from "@/components/landing/Competencies";
import {
    StagesSection,
    DevResultsSection,
    DevCtaSection,
} from "@/components/landing/DevSections";
import {
    Shell,
    MaskLines,
    Rule,
    BtnPrimary,
    BtnSecondary,
    TechLabel,
} from "@/components/landing/ui";
import {
    useSmoothScroll,
    useReveal,
    prefersReducedMotion,
} from "@/lib/landingMotion";

const PRELOAD = [
    "/3dModels/handShakes.png",
    "/3dModels/createVacancy.png",
    "/3dModels/AItest.png",
    "/3dModels/Moderation.png",
    "/3dModels/clearShortList.png",
    "/3dModels/ai_logo.png",
    "/3dModels/frontend.png",
    "/3dModels/steamLaptop.png",
    "/3dModels/economist.png",
    "/3dModels/laptop_dev.png",
    "/3dModels/Integration.png",
    "/3dModels/bdVacancy.png",
];
if (typeof window !== "undefined") {
    PRELOAD.forEach((src) => {
        const im = new Image();
        im.decoding = "async";
        im.src = src;
    });
}

// ── Финальный CTA, адаптитивный под выбранную роль ────────────────────────

function FinalCta({
    audience,
    setAudience,
    goCompany,
    goDev,
}: {
    audience: "company" | "developer";
    setAudience: (a: "company" | "developer") => void;
    goCompany: () => void;
    goDev: () => void;
}) {
    const root = useRef<HTMLElement | null>(null);
    useReveal(root);
    return (
        <section ref={root} className="py-20 md:py-28">
            <Shell className="max-w-[980px] text-center">
                <div className="mb-6 flex justify-center">
                    <TechLabel>
                        {audience === "company" ? "08" : "06"} / Финал
                    </TechLabel>
                </div>
                <MaskLines
                    lines={
                        audience === "company"
                            ? ["Перестаньте тратить часы", "на собеседования"]
                            : [
                                  "Получите верифицированный",
                                  "профиль за 45 минут",
                              ]
                    }
                    className="font-heading text-[clamp(30px,4.6vw,58px)] font-extrabold leading-[1.05] tracking-[-0.025em] text-ink [text-wrap:balance]"
                />
                <div className="mx-auto mt-10 max-w-[560px]">
                    <Rule />
                </div>
                <div
                    data-reveal="fade"
                    className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
                >
                    {audience === "company" ? (
                        <>
                            <BtnPrimary onClick={goCompany}>
                                Подключить компанию <ArrowRight size={16} />
                            </BtnPrimary>
                            <BtnSecondary
                                onClick={() => setAudience("developer")}
                            >
                                Я разработчик
                            </BtnSecondary>
                        </>
                    ) : (
                        <>
                            <BtnPrimary onClick={goDev}>
                                Пройти тест <ArrowRight size={16} />
                            </BtnPrimary>
                            <BtnSecondary
                                onClick={() => setAudience("company")}
                            >
                                Я компания
                            </BtnSecondary>
                        </>
                    )}
                </div>
            </Shell>
        </section>
    );
}

// ── Landing ───────────────────────────────────────────────────────────────

export function Landing() {
    const navigate = useNavigate();
    const user = useAppStore((s) => s.user);
    const [audience, setAudience] = useState<"company" | "developer">(
        "company",
    );

    // Инерционный скролл Lenis, связанный с GSAP ScrollTrigger.
    useSmoothScroll();

    // Смена аудитории меняет высоту страницы — пересчитываем триггеры.
    useEffect(() => {
        const t = window.setTimeout(() => ScrollTrigger.refresh(), 250);
        return () => window.clearTimeout(t);
    }, [audience]);

    const goCompany = () => {
        if (!user) navigate("/register?role=company");
        else if (user?.role === "company") navigate("/dashboard");
        else toast("Для найма нужен аккаунт компании");
    };
    const goDev = () => {
        if (!user) navigate("/register?role=developer");
        else if (user?.role === "developer") navigate("/dashboard");
        else toast("Для теста нужен аккаунт разработчика");
    };

    return (
        <div className="landing w-full bg-bg text-ink font-sans">
            <Hero goCompany={goCompany} goDev={goDev} />
            <StackStrip />
            <RolePicker audience={audience} setAudience={setAudience} />

            <AnimatePresence mode="wait" initial={false}>
                <motion.div
                    key={audience}
                    initial={
                        prefersReducedMotion() ? undefined : { opacity: 0 }
                    }
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                >
                    {audience === "company" ? (
                        <>
                            <MetricsSection />
                            <StepsSection />
                            <CompetenciesSection index="04 / Компетенции" />
                            <PricingSection goCompany={goCompany} />
                            <MethodsSection />
                            <WhySection />
                        </>
                    ) : (
                        <>
                            <StagesSection />
                            <CompetenciesSection index="03 / Компетенции" />
                            <DevResultsSection />
                            <DevCtaSection goDev={goDev} />
                        </>
                    )}
                    <FinalCta
                        audience={audience}
                        setAudience={setAudience}
                        goCompany={goCompany}
                        goDev={goDev}
                    />
                </motion.div>
            </AnimatePresence>
        </div>
    );
}
