"use client";

import { X } from "lucide-react";
import { useChatStore } from "@/stores";
import type { AgentContextItem } from "@/types";

export function AgentContextChips() {
  const context = useChatStore((s) => s.context);
  const removeContext = useChatStore((s) => s.removeContext);

  if (context.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {context.map((item) => (
        <ContextChip
          key={item.id}
          item={item}
          onRemove={() => removeContext(item.id)}
        />
      ))}
    </div>
  );
}

function ContextChip({
  item,
  onRemove,
}: {
  item: AgentContextItem;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-sm border-l-2 border-accent bg-accent/[0.12] px-2 py-1 text-[11px] text-accent">
      {item.label}
      <button
        type="button"
        onClick={onRemove}
        className="text-accent/70 hover:text-accent"
        aria-label="Remove from Case Notes"
      >
        <X size={11} />
      </button>
    </span>
  );
}
