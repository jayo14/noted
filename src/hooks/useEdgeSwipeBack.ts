import { useEffect, useRef } from "react";
import { haptic } from "@/lib/haptics";

/**
 * iOS-style interactive back gesture: drag from the left edge to the right.
 * The element follows the finger; releasing past the threshold goes back.
 */
export function useEdgeSwipeBack<T extends HTMLElement>(onBack: () => void, enabled = true) {
  const ref = useRef<T>(null);
  const cb = useRef(onBack);
  cb.current = onBack;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let tracking = false;
    let locked = false;

    const reset = (animate: boolean) => {
      el.style.transition = animate ? "transform 0.28s cubic-bezier(0.32, 0.72, 0, 1)" : "";
      el.style.transform = "";
    };

    const start = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t.clientX > 24) return; // only from the very left edge
      startX = t.clientX;
      startY = t.clientY;
      dx = 0;
      tracking = true;
      locked = false;
      el.style.transition = "";
    };
    const move = (e: TouchEvent) => {
      if (!tracking) return;
      const t = e.touches[0];
      dx = t.clientX - startX;
      const dy = Math.abs(t.clientY - startY);
      if (!locked) {
        if (dy > 12 && dy > dx) {
          tracking = false; // vertical scroll wins
          return;
        }
        if (dx > 8) locked = true;
      }
      if (locked) {
        e.preventDefault();
        el.style.transform = `translateX(${Math.max(0, dx)}px)`;
      }
    };
    const end = () => {
      if (!tracking) return;
      tracking = false;
      if (locked && dx > Math.min(120, window.innerWidth * 0.3)) {
        haptic("light");
        el.style.transition = "transform 0.2s ease-out";
        el.style.transform = `translateX(${window.innerWidth}px)`;
        window.setTimeout(() => {
          cb.current();
          reset(false);
        }, 180);
      } else {
        reset(true);
      }
    };

    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [enabled]);

  return ref;
}
