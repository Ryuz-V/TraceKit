"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

export function WorkspaceSelector() {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("Default Workspace");

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between rounded-md border border-line bg-canvas/40 px-2.5 py-2 text-[12px] text-secondary hover:bg-line/20"
      >
        <span className="truncate text-primary">{selected}</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          className="shrink-0"
        >
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <ul className="absolute z-30 mt-1 w-full overflow-hidden rounded-md border border-line bg-overlay shadow-xl">
            {["Default Workspace", "Team Research", "Personal"].map((ws) => (
              <li key={ws}>
                <button
                  type="button"
                  onClick={() => {
                    setSelected(ws);
                    setOpen(false);
                  }}
                  className={cn(
                    "block w-full px-2.5 py-2 text-left text-[12px] hover:bg-line/30",
                    ws === selected ? "text-primary" : "text-secondary",
                  )}
                >
                  {ws}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

