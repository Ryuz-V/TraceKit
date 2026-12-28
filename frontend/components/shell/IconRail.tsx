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
import { Tip } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

const RAIL: { tab: RailTab; icon: typeof Quote; label: string }[] = [
  { tab: "chat", icon: MessagesSquare, label: "Partner" },
  { tab: "assistant", icon: Sliders, label: "Partner Settings" },
  { tab: "citations", icon: Quote, label: "Exhibits" },
  { tab: "properties", icon: PenLine, label: "Case Details" },
  { tab: "sources", icon: FileStack, label: "Witnesses" },
  { tab: "tags", icon: Tags, label: "Tags" },
];

export function IconRail() {
  const active = useUIStore((s) => s.activeRail);
  const toggleRail = useUIStore((s) => s.toggleRail);
  const setAssistantOpen = useUIStore((s) => s.setAssistantOpen);
  const citationCount = useMindmapStore((s) => s.citations.length);

  return (
    <div className="flex w-14 shrink-0 flex-col items-center gap-1 border-l border-line bg-surface py-2">
      {RAIL.map((item) => (
        <RailButton
          key={item.tab}
          active={active === item.tab}
          onClick={() => {
            if (
              active !== item.tab &&
              (item.tab === "chat" || item.tab === "assistant")
            ) {
              setAssistantOpen(true);
            }
            toggleRail(item.tab);
          }}
          icon={item.icon}
          label={item.label}
          badge={item.tab === "citations" ? citationCount : undefined}
        />
      ))}
    </div>
  );
}

function RailButton({
  active,
  onClick,
  icon: Icon,
  label,
  badge,
}: {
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
          "relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
          active
            ? "bg-accent/15 text-accent"
            : "text-secondary hover:bg-line/40 hover:text-primary",
        )}
      >
        <Icon size={18} />
        {badge !== undefined && badge > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-bold text-canvas">
            {badge}
          </span>
        )}
      </button>
    </Tip>
  );
}
