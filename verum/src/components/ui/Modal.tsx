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

  useLayoutEffect(() => {
    const scrollY = window.scrollY;
    const orig = {
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
      overflow: document.body.style.overflow,
      paddingRight: document.body.style.paddingRight,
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
      document.body.style.position = orig.position;
      document.body.style.top = orig.top;
      document.body.style.width = orig.width;
      document.body.style.overflow = orig.overflow;
      document.body.style.paddingRight = orig.paddingRight;
      document.documentElement.style.overflow = orig.htmlOverflow;
      requestAnimationFrame(() => window.scrollTo({ top: scrollY, left: 0, behavior: "instant" as ScrollBehavior }));
    };
  }, []);

  /* Колесо/тач: фон не скроллится; внутри модалки скроллится только скроллируемая зона */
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
      const t = e.target as HTMLElement;
      if (!panelRef.current || !panelRef.current.contains(t)) { e.preventDefault(); return; }
      const sc = findScrollable(t);
      if (!sc) { e.preventDefault(); return; }
      const atTop = sc.scrollTop <= 0 && e.deltaY < 0;
      const atBottom = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1 && e.deltaY > 0;
      if (atTop || atBottom) e.preventDefault();
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!findScrollable(e.target as HTMLElement)) e.preventDefault();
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
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        ref={panelRef}
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 0.84, 0.44, 1] }}
        className={cn(
          "bg-surface border border-line rounded-[14px] w-full relative my-auto shadow-2xl",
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
