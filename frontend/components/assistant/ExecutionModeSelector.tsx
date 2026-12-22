"use client";

import { useState } from "react";
import { Zap, User, Blend, ChevronUp } from "lucide-react";
import { useChatStore } from "@/stores";
import type { ExecutionMode } from "@/types";
import { cn } from "@/lib/cn";

const MODES: {
  id: ExecutionMode;
  label: string;
  description: string;
  icon: typeof Zap;
}[] = [
  {
    id: "autonomous",
    label: "Autonomous",
    description: "Works the case solo and reports back.",
    icon: Zap,
  },
  {
    id: "human-assisted",
    label: "Human-Assisted",
    description: "Checks in with you at every step.",
    icon: User,
  },
  {
    id: "hybrid",
    label: "Hybrid",
    description: "Works solo, calls you when the trail goes cold.",
    icon: Blend,
  },
];

export function ExecutionModeSelector({ value }: { value: ExecutionMode }) {
  const setMode = useChatStore((s) => s.setMode);
  const [open, setOpen] = useState(false);
  const current = MODES.find((m) => m.id === value) ?? MODES[0];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-label={`Execution mode: ${current.label}`}
        title={`${current.label} — ${current.description}`}
        className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-secondary transition-colors hover:bg-line/40 hover:text-primary"
      >
        <current.icon size={11} className="text-accent" />
        <span>{current.label}</span>
        <ChevronUp size={10} className="text-muted" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
          />
          <div className="absolute bottom-full left-0 z-40 mb-1.5 w-64 rounded-lg border border-line bg-overlay p-1 shadow-xl">
            <div className="px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
              Execution Mode
            </div>
            {MODES.map((m) => {
              const active = m.id === value;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMode(m.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left transition-colors",
                    active
                      ? "bg-accent/[0.12] text-primary"
                      : "text-secondary hover:bg-line/40 hover:text-primary",
                  )}
                >
                  <m.icon
                    size={13}
                    className={cn(
                      "mt-0.5 shrink-0",
                      active ? "text-accent" : "text-muted",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={cn(
                        "text-[12px] font-medium",
                        active ? "text-accent" : "text-primary",
                      )}
                    >
                      {m.label}
                    </div>
                    <div className="text-[11px] leading-snug text-secondary">
                      {m.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
