import { useLayoutEffect, useEffect } from "react";

/* Полная блокировка прокрутки фона под модалкой:
   - body fixed + html overflow hidden (без прыжка позиции);
   - wheel/touchmove гасятся вне скроллируемых зон модалки, внутри — скролл с зажимом на границах. */
export function useModalScrollLock() {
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
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (sbw > 0) document.body.style.paddingRight = `${sbw}px`;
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

  useEffect(() => {
    const findScrollable = (start: HTMLElement | null): HTMLElement | null => {
      let el = start;
      while (el && el !== document.body) {
        const st = window.getComputedStyle(el);
        if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
        el = el.parentElement;
      }
      return null;
    };
    const onWheel = (e: WheelEvent) => {
      const sc = findScrollable(e.target as HTMLElement);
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
}
