"use client";

import { Zap, User, Blend } from "lucide-react";
import { useChatStore } from "@/stores";
import type { ExecutionMode } from "@/types";
import { cn } from "@/lib/cn";

const MODES: { id: ExecutionMode; label: string; icon: typeof Zap }[] = [
  { id: "autonomous", label: "Autonomous", icon: Zap },
  { id: "human-assisted", label: "Human-Assisted", icon: User },
  { id: "hybrid", label: "Hybrid", icon: Blend },
];

export function ExecutionModeSelector({ value }: { value: ExecutionMode }) {
  const setMode = useChatStore((s) => s.setMode);
  const current = MODES.find((m) => m.id === value) ?? MODES[0];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          const idx = MODES.findIndex((m) => m.id === value);
          setMode(MODES[(idx + 1) % MODES.length].id);
        }}
        className={cn(
          "flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-secondary hover:bg-line/30 hover:text-primary",
        )}
        title="Cycle execution mode"
      >
        <current.icon size={11} />
        {current.label}
      </button>
    </div>
  );
}
