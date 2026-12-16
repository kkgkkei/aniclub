"use client";
import { Children, cloneElement, isValidElement, useEffect, useRef, useState, type ReactNode } from "react";

const SPEED_PX_PER_S = 32;
const RESUME_AFTER_MS = 3000;

// Ad rows: new random order on every visit, then a slow continuous horizontal scroll that loops seamlessly.
// Pauses while touched / hovered / focused / manually swiped, and resumes a few seconds later.
// No auto scroll when prefers-reduced-motion is set.
export function RotatingList({ children, className, label }: { children: ReactNode; intervalMs?: number; className?: string; label?: string }) {
  const items = Children.toArray(children);
  const count = items.length;
  const [order, setOrder] = useState<number[]>(() => items.map((_, i) => i));
  // Copies of the list after the first one (at least 1), enough that the row can scroll a whole set.
  const [copies, setCopies] = useState(1);
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const a = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    queueMicrotask(() => setOrder(a));
  }, [count]);

  useEffect(() => {
    const el = ref.current;
    if (!el || count < 2) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let last = 0;
    let pos = el.scrollLeft;
    let pausedUntil = 0;
    let holding = false;
    let hovering = false;
    let focused = false;
    let loopWidth = 0;

    const measure = () => {
      const first = el.children[0] as HTMLElement | undefined;
      const dup = el.children[count] as HTMLElement | undefined;
      loopWidth = first && dup ? dup.offsetLeft - first.offsetLeft : 0;
      // Need scrollWidth - clientWidth >= loopWidth, i.e. enough copies to fill the viewport plus one set.
      if (loopWidth > 0) {
        const needed = Math.max(1, Math.ceil((el.clientWidth + 1) / loopWidth));
        if (needed > copies) queueMicrotask(() => setCopies(needed));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    const pause = (ms = RESUME_AFTER_MS) => {
      pausedUntil = Math.max(pausedUntil, performance.now() + ms);
    };
    const onPointerDown = () => {
      holding = true;
    };
    const onPointerUp = () => {
      holding = false;
      pause();
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") hovering = true;
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        hovering = false;
        pause();
      }
      if (holding) onPointerUp();
    };
    const onFocusIn = (e: FocusEvent) => {
      // Only keyboard focus pauses; a tap/click also focuses the link but should resume after the pause.
      const t = e.target as HTMLElement | null;
      let visible = true;
      try {
        visible = Boolean(t?.matches(":focus-visible"));
      } catch {
        visible = true;
      }
      focused = visible;
    };
    const onFocusOut = () => {
      focused = false;
      pause();
    };
    const onWheel = () => pause();

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("touchstart", onPointerDown, { passive: true });
    el.addEventListener("touchend", onPointerUp, { passive: true });
    el.addEventListener("focusin", onFocusIn);
    el.addEventListener("focusout", onFocusOut);
    el.addEventListener("wheel", onWheel, { passive: true });

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (motion.matches || document.hidden || holding || hovering || focused || now < pausedUntil) {
        pos = el.scrollLeft;
        return;
      }
      if (!loopWidth || el.scrollWidth <= el.clientWidth + 1) return;
      pos += (SPEED_PX_PER_S * dt) / 1000;
      if (pos >= loopWidth) pos -= loopWidth;
      el.scrollLeft = pos;
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("touchstart", onPointerDown);
      el.removeEventListener("touchend", onPointerUp);
      el.removeEventListener("focusin", onFocusIn);
      el.removeEventListener("focusout", onFocusOut);
      el.removeEventListener("wheel", onWheel);
    };
  }, [count, order, copies]);

  const hideFromKeyboard = (node: ReactNode): ReactNode => {
    if (!isValidElement(node)) return node;
    const el = node as React.ReactElement<{ children?: ReactNode; tabIndex?: number }>;
    const kids = el.props.children !== undefined ? Children.map(el.props.children, hideFromKeyboard) : el.props.children;
    const isFocusable = typeof el.type === "string" && ["a", "button", "input"].includes(el.type);
    return cloneElement(el, isFocusable ? { tabIndex: -1, children: kids } : { children: kids });
  };

  return (
    <ul ref={ref} className={className} aria-label={label}>
      {order.map((i) => items[i])}
      {count > 1
        ? Array.from({ length: copies }, (_, c) =>
            order.map((i) => {
              const item = items[i];
              if (!isValidElement(item)) return item;
              const el = item as React.ReactElement<{ children?: ReactNode }>;
              return cloneElement(el, {
                key: "dup-" + c + "-" + i,
                "aria-hidden": true,
                children: Children.map(el.props.children, hideFromKeyboard),
              } as Partial<typeof el.props>);
            }),
          )
        : null}
    </ul>
  );
}
