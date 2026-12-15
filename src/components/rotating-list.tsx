"use client";
import { Children, useEffect, useState, type ReactNode } from "react";

// Ad rows refresh on their own: new random order on every visit, then rotate every `intervalMs`.
export function RotatingList({ children, intervalMs = 30000, className, label }: { children: ReactNode; intervalMs?: number; className?: string; label?: string }) {
  const items = Children.toArray(children);
  const [order, setOrder] = useState<number[]>(() => items.map((_, i) => i));
  useEffect(() => {
    const n = items.length;
    const shuffle = () => {
      const a = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    setOrder(shuffle());
    const t = setInterval(() => {
      if (document.hidden) return;
      setOrder((prev) => (prev.length ? [...prev.slice(1), prev[0]] : prev));
    }, intervalMs);
    return () => clearInterval(t);
  }, [items.length, intervalMs]);
  return (
    <ul className={className} aria-label={label}>
      {order.map((i) => items[i])}
    </ul>
  );
}
