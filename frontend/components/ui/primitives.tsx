"use client";

import * as Tooltip from "@radix-ui/react-tooltip";
import { cn } from "@/lib/cn";

export function TooltipProvider({ children }: { children: React.ReactNode }) {
  return <Tooltip.Provider>{children}</Tooltip.Provider>;
}

export function Tip({
  content,
  children,
}: {
  content: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Tooltip.Root delayDuration={300}>
      <Tooltip.Trigger asChild>
        {children}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          sideOffset={6}
          className="z-50 select-none rounded-md border border-line bg-overlay px-2 py-1 text-xs text-primary shadow-lg"
        >
          {content}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

type Variant = "default" | "accent" | "ghost" | "danger";

export function IconBtn({
  icon,
  label,
  onClick,
  active,
  disabled,
  variant = "ghost",
  badge,
  className,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  variant?: Variant;
  badge?: string | number;
  className?: string;
}) {
  const styles: Record<Variant, string> = {
    default: "bg-transparent hover:bg-line/40 text-primary",
    accent: "bg-accent hover:bg-accent/85 text-canvas font-semibold",
    ghost: "bg-transparent hover:bg-line/40 text-secondary hover:text-primary",
    danger: "bg-transparent hover:bg-disputed/20 text-secondary hover:text-disputed",
  };
  return (
    <Tip content={label}>
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
          styles[variant],
          active && "bg-line/60 text-primary",
          disabled && "opacity-40",
          className,
        )}
      >
        {icon}
        {badge !== undefined && badge !== 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-bold text-canvas">
            {badge}
          </span>
        )}
      </button>
    </Tip>
  );
}

export function Divider({ vertical = false }: { vertical?: boolean }) {
  return (
    <div
      className={cn(
        "shrink-0",
        vertical ? "h-6 w-px bg-line" : "h-px w-full bg-line",
      )}
    />
  );
}
