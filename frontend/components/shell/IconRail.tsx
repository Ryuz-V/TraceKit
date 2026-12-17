"use client";

import {
  MessagesSquare,
  Sliders,
  Quote,
  PenLine,
  FileStack,
  Tags,
} from "lucide-react";
import { useUIStore, type RailTab } from "@/stores/uiStore";
import { useMindmapStore } from "@/stores/mindmapStore";
import { IconBtn, Tip } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

const RAIL: { tab: RailTab; icon: typeof Quote; label: string; badge?: () => number }[] = [
  { tab: "chat", icon: MessagesSquare, label: "Chat" },
  { tab: "assistant", icon: Sliders, label: "Assistant" },
  {
    tab: "citations",
    icon: Quote,
    label: "Citations",
    badge: () => useMindmapStore.getState().citations.length,
  },
  { tab: "properties", icon: PenLine, label: "Edit / Properties" },
  { tab: "sources", icon: FileStack, label: "Sources" },
  { tab: "tags", icon: Tags, label: "Tags" },
];

export function IconRail() {
  const active = useUIStore((s) => s.activeRail);
  const toggleRail = useUIStore((s) => s.toggleRail);
  const citationCount = useMindmapStore((s) => s.citations.length);

  return (
    <div className="flex w-14 shrink-0 flex-col items-center gap-1 border-l border-line bg-surface py-2">
      {RAIL.map((item) => (
        <RailButton
          key={item.tab}
          tab={item.tab}
          active={active === item.tab}
          onClick={() => toggleRail(item.tab)}
          icon={item.icon}
          label={item.label}
          badge={item.tab === "citations" ? citationCount : undefined}
        />
      ))}
    </div>
  );
}

function RailButton({
  tab,
  active,
  onClick,
  icon: Icon,
  label,
  badge,
}: {
  tab: RailTab;
  active: boolean;
  onClick: () => void;
  icon: typeof Quote;
  label: string;
  badge?: number;
}) {
  return (
    <Tip content={label}>
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className={cn(
          "relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors",
          active
            ? "bg-accent/15 text-accent"
            : "text-secondary hover:bg-line/40 hover:text-primary",
        )}
      >
        <Icon size={18} />
        {badge !== undefined && badge > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white">
            {badge}
          </span>
        )}
      </button>
    </Tip>
  );
}
