import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
    children: React.ReactNode;
    onClose: () => void;
    size?: "sm" | "md" | "lg";
}

export function Modal({ children, onClose, size = "md" }: ModalProps) {
    const panelRef = useRef<HTMLDivElement | null>(null);

    /* Лок скролла документа: body + html */
    useLayoutEffect(() => {
        const scrollY = window.scrollY;
        const original = {
            bodyPosition: document.body.style.position,
            bodyTop: document.body.style.top,
            bodyWidth: document.body.style.width,
            bodyOverflow: document.body.style.overflow,
            bodyPadding: document.body.style.paddingRight,
            htmlOverflow: document.documentElement.style.overflow,
        };
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        document.body.style.position = "fixed";
        document.body.style.top = `-${scrollY}px`;
        document.body.style.width = "100%";
        document.body.style.overflow = "hidden";
        document.documentElement.style.overflow = "hidden";
        if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
        return () => {
            document.body.style.position = original.bodyPosition;
            document.body.style.top = original.bodyTop;
            document.body.style.width = original.bodyWidth;
            document.body.style.overflow = original.bodyOverflow;
            document.body.style.paddingRight = original.bodyPadding;
            document.documentElement.style.overflow = original.htmlOverflow;
            requestAnimationFrame(() => {
                window.scrollTo({ top: scrollY, left: 0, behavior: "instant" as ScrollBehavior });
            });
        };
    }, []);

    /* Жёсткий блок колеса/тача: фон не крутится вообще; внутри модалки скроллится только панель */
    useEffect(() => {
        const findScrollable = (start: HTMLElement | null): HTMLElement | null => {
            let el = start;
            while (el) {
                const st = window.getComputedStyle(el);
                if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
                if (el === panelRef.current) break;
                el = el.parentElement;
            }
            return null;
        };
        const onWheel = (e: WheelEvent) => {
            const t = e.target as HTMLElement;
            if (!panelRef.current || !panelRef.current.contains(t)) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            const sc = findScrollable(t);
            if (!sc) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            const atTop = sc.scrollTop <= 0 && e.deltaY < 0;
            const atBottom = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1 && e.deltaY > 0;
            if (atTop || atBottom) {
                e.preventDefault();
                e.stopPropagation();
            }
        };
        const onTouchMove = (e: TouchEvent) => {
            const t = e.target as HTMLElement;
            if (!panelRef.current || !panelRef.current.contains(t)) {
                e.preventDefault();
                return;
            }
            if (!findScrollable(t)) e.preventDefault();
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            /* не даём PageUp/PageDown/стрелкам скроллить фон */
            if (!panelRef.current) return;
            const t = document.activeElement as HTMLElement | null;
            const inside = t && panelRef.current.contains(t);
            if (!inside && ["PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"].includes(e.key)) {
                e.preventDefault();
            }
        };
        window.addEventListener("wheel", onWheel, { passive: false, capture: true });
        window.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
        window.addEventListener("keydown", onKey, { capture: true });
        return () => {
            window.removeEventListener("wheel", onWheel, true);
            window.removeEventListener("touchmove", onTouchMove, true);
            window.removeEventListener("keydown", onKey, true);
        };
    }, [onClose]);

    return createPortal(
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-[3px] overflow-hidden"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <motion.div
                ref={panelRef}
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.16, 0.84, 0.44, 1] }}
                className={cn(
                    "bg-surface border border-line rounded-[14px] w-full relative my-auto max-h-[92vh] overflow-y-auto overscroll-contain shadow-2xl",
                    size === "sm" && "max-w-[420px]",
                    size === "md" && "max-w-[560px]",
                    size === "lg" && "max-w-[760px]"
                )}
            >
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-ink-3 hover:bg-black/20 hover:text-ink transition-colors z-10"
                    aria-label="Закрыть"
                >
                    <X size={20} />
                </button>
                {children}
            </motion.div>
        </div>,
        document.body
    );
}
