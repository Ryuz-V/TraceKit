"use client";

import { AppShell } from "@/components/shell/AppShell";
import { useKeyboardShortcuts } from "@/lib/useKeyboardShortcuts";

export default function Home() {
  return (
    <main className="relative">
      <ShortcutHost />
      <AppShell />
    </main>
  );
}

function ShortcutHost() {
  useKeyboardShortcuts();
  return null;
}
