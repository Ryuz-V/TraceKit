"use client";

import { Cpu } from "lucide-react";
import { useChatStore } from "@/stores";
import type { ModelId } from "@/types";

const MODELS: { id: ModelId; label: string }[] = [
  { id: "claude-opus-5-5", label: "Claude Opus 5.5" },
  { id: "claude-sonnet-4", label: "Claude Sonnet 4" },
  { id: "gpt-5", label: "GPT-5" },
  { id: "local", label: "Local" },
];

export function ModelSelector({ value }: { value: ModelId }) {
  const setModel = useChatStore((s) => s.setModel);
  const current = MODELS.find((m) => m.id === value) ?? MODELS[0];

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        const idx = MODELS.findIndex((m) => m.id === value);
        setModel(MODELS[(idx + 1) % MODELS.length].id);
      }}
      className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-secondary hover:bg-line/30 hover:text-primary"
      title="Cycle model"
    >
      <Cpu size={11} />
      {current.label}
    </button>
  );
}
