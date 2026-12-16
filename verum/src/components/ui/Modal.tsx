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
    useLayoutEffect(() => {
        const scrollY = window.scrollY;
        const originalStyle = {
            position: document.body.style.position,
            top: document.body.style.top,
            width: document.body.style.width,
            overflow: document.body.style.overflow,
            paddingRight: document.body.style.paddingRight,
        };
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        
        document.body.style.position = 'fixed';
        document.body.style.top = `-${scrollY}px`;
        document.body.style.width = '100%';
        document.body.style.overflow = 'hidden';
        if (scrollbarWidth > 0) {
            document.body.style.paddingRight = `${scrollbarWidth}px`;
        }
        
        return () => {
            document.body.style.position = originalStyle.position;
            document.body.style.top = originalStyle.top;
            document.body.style.width = originalStyle.width;
            document.body.style.overflow = originalStyle.overflow;
            document.body.style.paddingRight = originalStyle.paddingRight;
            
            // Двойной requestAnimationFrame — 100% фикс для Safari на мобилках
            requestAnimationFrame(() => {
                window.scrollTo({ top: scrollY, left: 0, behavior: 'instant' as ScrollBehavior });
                requestAnimationFrame(() => {
                    window.scrollTo({ top: scrollY, left: 0, behavior: 'instant' as ScrollBehavior });
                });
            });
        };
    }, []);

      /* Блок прокрутки фона: колесо/тач вне скроллируемых зон модалки гасятся */
  const panelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const findScrollable = (start: HTMLElement | null): HTMLElement | null => {
      let el = start;
      while (el && el !== panelRef.current) {
        const st = window.getComputedStyle(el);
        if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
        el = el.parentElement;
      }
      return null;
    };
    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement;
      if (!panelRef.current || !panelRef.current.contains(target)) { e.preventDefault(); return; }
      const sc = findScrollable(target);
      if (!sc) { e.preventDefault(); return; }
      const atTop = sc.scrollTop <= 0 && e.deltaY < 0;
      const atBottom = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1 && e.deltaY > 0;
      if (atTop || atBottom) e.preventDefault();
    };
    const onTouchMove = (e: TouchEvent) => {
      const sc = findScrollable(e.target as HTMLElement);
      if (!sc) e.preventDefault();
    };
    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
    return () => {
      window.removeEventListener("wheel", onWheel, true);
      window.removeEventListener("touchmove", onTouchMove, true);
    };
  }, []);

useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    return createPortal(
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-[3px] overflow-y-auto overscroll-contain"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.16, 0.84, 0.44, 1] }}
                className={cn(
                    "bg-surface border border-line rounded-2xl w-full relative my-auto",
                    size === "sm" && "max-w-[420px]",
                    size === "md" && "max-w-[560px]",
                    size === "lg" && "max-w-[760px]"
                )}
            >
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-ink-3 hover:bg-black/5 hover:text-ink transition-colors z-10"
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
