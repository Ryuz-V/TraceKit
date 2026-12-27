"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** Lays out PinCards and draws red thread from each card to its `from` card. */
export function ThreadBoard({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState("");

  const measure = useCallback(() => {
    const board = ref.current;
    if (!board) return;
    const origin = board.getBoundingClientRect();
    const pins = new Map<string, { x: number; y: number }>();
    const cards = [...board.querySelectorAll<HTMLElement>("[data-card]")];
    for (const card of cards) {
      const pin = card.querySelector(".pin")!.getBoundingClientRect();
      pins.set(card.dataset.card!, {
        x: Math.round(pin.left + pin.width / 2 - origin.left),
        y: Math.round(pin.top + pin.height / 2 - origin.top),
      });
    }
    setPath(
      cards
        .map((card) => {
          const a = pins.get(card.dataset.from ?? "");
          const b = pins.get(card.dataset.card!)!;
          if (!a) return "";
          return `M${a.x},${a.y} Q${(a.x + b.x) / 2},${(a.y + b.y) / 2 + 28} ${b.x},${b.y}`;
        })
        .join(" "),
    );
  }, []);

  useLayoutEffect(measure);
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [measure]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <svg
        aria-hidden="true"
        className="thread pointer-events-none absolute inset-0 h-full w-full"
      >
        <path d={path} />
      </svg>
      {children}
    </div>
  );
}

export function PinCard({
  id,
  from,
  className,
  children,
}: {
  id: string;
  from?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div data-card={id} data-from={from} className={cn("paper relative", className)}>
      <span aria-hidden="true" className="pin" />
      {children}
    </div>
  );
}
