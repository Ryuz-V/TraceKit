import type { KeyboardEvent } from "react";

/**
 * Returns true when the event's origin is a text entry surface (input, textarea,
 * contenteditable). Keyboard shortcuts must be disabled in that case.
 */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target) return false;
  const el = target as HTMLElement;
  if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") return true;
  if (el.isContentEditable) return true;
  return false;
}

export interface Shortcut {
  key: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
}

export function matchesShortcut(
  event: KeyboardEvent | React.KeyboardEvent,
  shortcut: Shortcut,
): boolean {
  if (event.key.toLowerCase() !== shortcut.key.toLowerCase()) return false;
  if (shortcut.ctrl && !(event.ctrlKey || event.metaKey)) return false;
  if (shortcut.meta && !event.metaKey) return false;
  if (shortcut.shift && !event.shiftKey) return false;
  return true;
}

export function describeShortcut(shortcut: Shortcut): string {
  const isMac =
    typeof navigator !== "undefined" && /Mac/.test(navigator.platform || "");
  const parts: string[] = [];
  if (shortcut.ctrl) parts.push(isMac ? "⌘" : "Ctrl");
  if (shortcut.meta) parts.push("⌘");
  if (shortcut.shift) parts.push("Shift");
  let key = shortcut.key;
  if (key === " ") key = "Space";
  if (key === "enter") key = "Enter";
  if (key === "tab") key = "Tab";
  if (key === "escape") key = "Esc";
  if (key === "backspace" || key === "delete") key = "Del";
  if (key.length === 1) key = key.toUpperCase();
  parts.push(key);
  return parts.join("+");
}
