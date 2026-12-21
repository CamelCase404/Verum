import { useRef } from "react";
import { Building2, User } from "lucide-react";
import { Shell, SectionHead, TechLabel } from "./ui";
import { useReveal } from "@/lib/landingMotion";

const ROLES = [
    {
        key: "company" as const,
        icon: Building2,
        title: "Ищу разработчика",
        desc: "Быстро находить проверенных инженеров и не тратить 20 часов тимлида на первичные собеседования.",
        img: "/3dModels/economist.png",
    },
    {
        key: "developer" as const,
        icon: User,
        title: "Ищу работу",
        desc: "Попасть в базу верифицированных инженеров и получать предложения напрямую — без резюме.",
        img: "/3dModels/laptop_dev.png",
    },
];

export function RolePicker({
    audience,
    setAudience,
}: {
    audience: "company" | "developer";
    setAudience: (a: "company" | "developer") => void;
}) {
    const root = useRef<HTMLElement | null>(null);
    useReveal(root);

    return (
        <section ref={root} className="border-b border-line py-16 md:py-24">
            <Shell>
                <SectionHead
                    index="01 / Аудитория"
                    titleLines={["Кому это нужно"]}
                />
                <div
                    data-reveal="group"
                    className="grid grid-cols-1 divide-y divide-line border border-line bg-surface md:grid-cols-2 md:divide-x md:divide-y-0"
                >
                    {ROLES.map((role) => {
                        const active = audience === role.key;
                        return (
                            <button
                                key={role.key}
                                onClick={() => setAudience(role.key)}
                                aria-pressed={active}
                                className={`group relative flex cursor-pointer items-center gap-5 p-6 text-left transition-colors duration-200 md:p-8 ${
                                    active
                                        ? "bg-accent-soft"
                                        : "bg-surface hover:bg-surface-2"
                                }`}
                            >
                                {/* Верхняя метка-индикатор выбора */}
                                <span
                                    className={`absolute left-0 top-0 h-[3px] w-full transition-colors duration-200 ${
                                        active ? "bg-accent" : "bg-transparent"
                                    }`}
                                    aria-hidden
                                />
                                <img
                                    src={role.img}
                                    alt=""
                                    aria-hidden
                                    loading="lazy"
                                    decoding="async"
                                    className="hidden h-[120px] w-[120px] shrink-0 object-contain sm:block"
                                />
                                <span className="min-w-0">
                                    <span className="mb-2 flex items-center gap-2">
                                        <role.icon
                                            size={17}
                                            className={
                                                active
                                                    ? "text-accent"
                                                    : "text-ink-3"
                                            }
                                        />
                                        <span className="font-heading text-[18px] font-bold text-ink">
                                            {role.title}
                                        </span>
                                    </span>
                                    <span className="block max-w-[46ch] text-[14px] leading-[1.55] text-ink-3">
                                        {role.desc}
                                    </span>
                                    <span className="mt-3 block">
                                        <TechLabel
                                            className={
                                                active ? "!text-accent" : ""
                                            }
                                        >
                                            {active ? "Выбрано" : "Выбрать"}
                                        </TechLabel>
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </Shell>
        </section>
    );
}
