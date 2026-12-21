import { useEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

// cubic-bezier(0.16, 1, 0.3, 1) ≈ expo.out — единая кривая лендинга, без bounce.
export const EASE = "expo.out";

export const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Инерционный скролл Lenis, связанный с gsap-тикером и ScrollTrigger.
export function useSmoothScroll() {
    useEffect(() => {
        if (prefersReducedMotion()) return;

        const lenis = new Lenis({
            lerp: 0.09,
            wheelMultiplier: 1,
            touchMultiplier: 1.4,
        });

        lenis.on("scroll", ScrollTrigger.update);
        const tick = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);

        // Layout сбрасывает скролл в 0 при смене маршрута — синхронизируемся.
        lenis.scrollTo(0, { immediate: true });
        ScrollTrigger.refresh();

        return () => {
            gsap.ticker.remove(tick);
            lenis.destroy();
        };
    }, []);
}

// generic-reveal через data-атрибуты внутри корня секции:
//   data-reveal="lines"  — построчное появление из-под маски (.rl > .rl-i)
//   data-reveal="rule"   — отрисовка 1px-линии scaleX 0→1
//   data-reveal="group"  — появление потомков с каскадом 90ms
//   data-reveal="fade"   — появление элемента
//   data-parallax="24"   — параллакс ±24px с привязкой к скроллу
export function revealScope(root: HTMLElement) {
    root.querySelectorAll<HTMLElement>("[data-reveal='lines']").forEach((el) => {
        const lines = el.querySelectorAll<HTMLElement>(".rl-i");
        if (!lines.length) return;
        gsap.fromTo(
            lines,
            { yPercent: 112 },
            {
                yPercent: 0,
                duration: 0.95,
                ease: EASE,
                stagger: 0.09,
                scrollTrigger: { trigger: el, start: "top 88%", once: true },
            },
        );
    });

    root.querySelectorAll<HTMLElement>("[data-reveal='rule']").forEach((el) => {
        gsap.fromTo(
            el,
            { scaleX: 0 },
            {
                scaleX: 1,
                transformOrigin: "left center",
                duration: 1.1,
                ease: EASE,
                scrollTrigger: { trigger: el, start: "top 92%", once: true },
            },
        );
    });

    root.querySelectorAll<HTMLElement>("[data-reveal='group']").forEach((el) => {
        gsap.fromTo(
            el.children,
            { autoAlpha: 0, y: 18 },
            {
                autoAlpha: 1,
                y: 0,
                duration: 0.7,
                ease: EASE,
                stagger: 0.09,
                scrollTrigger: { trigger: el, start: "top 85%", once: true },
            },
        );
    });

    root.querySelectorAll<HTMLElement>("[data-reveal='fade']").forEach((el) => {
        gsap.fromTo(
            el,
            { autoAlpha: 0, y: 16 },
            {
                autoAlpha: 1,
                y: 0,
                duration: 0.7,
                ease: EASE,
                scrollTrigger: { trigger: el, start: "top 88%", once: true },
            },
        );
    });

    root.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
        const d = Number(el.dataset.parallax) || 24;
        gsap.fromTo(
            el,
            { y: d },
            {
                y: -d,
                ease: "none",
                scrollTrigger: {
                    trigger: el,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: true,
                },
            },
        );
    });
}

// Обёртка для секций: создаёт gsap.context по ref корня и инициализирует ревилы.
// При prefers-reduced-motion контент остаётся видимым без анимаций.
export function useReveal<T extends HTMLElement>(
    ref: RefObject<T | null>,
    setup?: (ctx: gsap.Context) => void,
) {
    useEffect(() => {
        const root = ref.current;
        if (!root || prefersReducedMotion()) return;
        const ctx = gsap.context(() => {
            revealScope(root);
            setup?.(ctx);
        }, root);
        return () => ctx.revert();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
}
