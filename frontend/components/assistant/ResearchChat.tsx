"use client";

import { useEffect, useRef, useState } from "react";
import {
  Paperclip,
  ChevronRight,
  Fingerprint,
  CircleCheck,
  Circle,
  Send,
  X,
} from "lucide-react";
import { useChatStore, useMindmapStore } from "@/stores";
import { researchService } from "@/services/apiResearchService";
import { ExecutionModeSelector } from "./ExecutionModeSelector";
import { ModelSelector } from "./ModelSelector";
import type { ExecutionMode, ModelId } from "@/types";
import { cn } from "@/lib/cn";

const SUGGESTIONS = [
  "Follow this lead",
  "Find expert witnesses",
  "Cross-examine this claim",
  "Compare clues",
  "Find conflicting testimony",
];

function formatToolTitle(title: string): string {
  if (title === "Applying mindmap edits") return "Updating the case board";
  return title;
}

export function ResearchChat() {
  const messages = useChatStore((s) => s.messages);
  const busy = useChatStore((s) => s.busy);
  const context = useChatStore((s) => s.context);
  const executionMode = useChatStore((s) => s.executionMode);
  const model = useChatStore((s) => s.model);
  const projectId = useMindmapStore((s) => s.projectId);
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  const send = async () => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: "user" as const,
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    const st = useChatStore.getState();
    st.appendUser(userMsg);
    st.setBusy(true);
    setText("");
    try {
      const { assistant } = await researchService.sendChat({
        projectId,
        conversationId: "conv-1",
        text: trimmed,
        context,
        executionMode,
        model,
      });
      useChatStore.getState().appendAssistant(assistant);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to reach backend API.";
      useChatStore.getState().appendAssistant({
        id: `msg-err-${Date.now()}`,
        role: "assistant",
        content: `Gagal menghubungi backend FastAPI/Ollama: ${msg}`,
        createdAt: new Date().toISOString(),
        toolActivity: {
          title: "Connection error",
          status: "error",
        },
      });
    } finally {
      useChatStore.getState().setBusy(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <MessageList
        messages={messages}
        busy={busy}
        scrollRef={scrollRef}
        setText={setText}
      />
      <Composer
        text={text}
        setText={setText}
        send={send}
        busy={busy}
        context={context}
        executionMode={executionMode}
        model={model}
      />
    </div>
  );
}

function MessageList({
  messages,
  busy,
  scrollRef,
  setText,
}: {
  messages: import("@/types").Message[];
  busy: boolean;
  scrollRef: React.RefObject<HTMLDivElement>;
  setText: (v: string) => void;
}) {
  return (
    <>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3">
        {messages.length === 0 ? (
          <div className="mt-6 px-3 text-center text-[12px] leading-relaxed text-secondary">
            <Fingerprint size={18} className="mx-auto mb-2 text-accent" />
            Brief your partner: follow a lead, find expert witnesses, or
            cross-examine a claim. Replies are marked{" "}
            <span className="font-medium text-primary">Mock response</span>.
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m) =>
              m.role === "user" ? (
                <div
                  key={m.id}
                  className="ml-8 rounded-lg border border-line/70 bg-overlay px-3 py-2 text-[13px] text-primary"
                >
                  {m.content}
                </div>
              ) : (
                <div key={m.id} className="space-y-1.5">
                  {m.mock && (
                    <div className="flex items-center gap-1 font-mono text-[10px] font-bold text-muted">
                      <CircleCheck size={11} className="text-accent" /> Mock response
                    </div>
                  )}
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-primary/90">
                    {m.content}
                  </p>
                  {m.toolActivity && (
                    <div className="mt-1.5 rounded-md border border-line bg-overlay/70 px-2.5 py-1.5 text-[11px]">
                      <div className="flex items-center gap-1.5 text-secondary">
                        <Circle
                          size={10}
                          className={
                            m.toolActivity.status === "done"
                              ? "fill-verified text-verified"
                              : m.toolActivity.status === "error"
                                ? "fill-disputed text-disputed"
                                : "fill-accent text-accent"
                          }
                        />
                        <span className="font-medium text-primary">
                          {formatToolTitle(m.toolActivity.title)}
                        </span>
                      </div>
                      {m.toolActivity.detail && (
                        <div className="mt-0.5 pl-4 font-mono text-[10px] text-muted">
                          {m.toolActivity.detail}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ),
            )}
            {busy && (
              <div className="font-mono text-[11px] text-muted">
                Partner is reviewing the case…
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-3 pb-2">
        <div className="mb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
          NEXT LEADS
        </div>
        <div className="space-y-0.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setText(s)}
              className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[12px] text-secondary transition-colors hover:bg-overlay hover:text-primary"
            >
              <ChevronRight size={12} className="text-muted" />
              {s}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function Composer({
  text,
  setText,
  send,
  busy,
  context,
  executionMode,
  model,
}: {
  text: string;
  setText: (v: string) => void;
  send: () => void;
  busy: boolean;
  context: import("@/types").AgentContextItem[];
  executionMode: ExecutionMode;
  model: ModelId;
}) {
  const addContext = useChatStore((s) => s.addContext);
  const removeContext = useChatStore((s) => s.removeContext);
  const nodes = useMindmapStore((s) => s.nodes);
  const selectedNodeId = useMindmapStore((s) => s.selectedNodeId);

  return (
    <div className="border-t border-line p-3">
      {context.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {context.map((c) => (
            <ContextChip
              key={c.id}
              item={c}
              onRemove={() => removeContext(c.id)}
            />
          ))}
        </div>
      )}

      <div className="rounded-lg border border-line bg-overlay">
        <textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Brief your partner…"
          className="w-full resize-none bg-transparent px-3 py-2 text-[13px] text-primary placeholder:text-muted focus:outline-none"
        />
        <div className="flex items-center gap-1.5 border-t border-line/70 px-2 py-1.5">
          <button
            type="button"
            onClick={() => {
              if (selectedNodeId) {
                const n = nodes.find((x) => x.id === selectedNodeId);
                if (n)
                  addContext({
                    id: `ctx-${n.id}`,
                    label: n.title,
                    kind: "node",
                    refId: n.id,
                  });
              }
            }}
            title={
              selectedNodeId
                ? "Pin selected lead to Case Notes"
                : "Select a node first to pin to Case Notes"
            }
            className="flex items-center gap-1 rounded-md border border-dashed border-line px-2 py-1 text-[11px] text-secondary transition-colors hover:border-accent/50 hover:bg-line/30 hover:text-primary"
          >
            <Paperclip size={11} /> Case Notes
          </button>
          <ExecutionModeSelector value={executionMode} />
          <ModelSelector value={model} />
          <div className="flex-1" />
          <button
            type="button"
            onClick={send}
            disabled={busy || !text.trim()}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-md transition-colors",
              busy || !text.trim()
                ? "text-muted/60"
                : "bg-accent text-canvas hover:bg-accent/85",
            )}
            aria-label="Send brief"
          >
            <Send size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

function ContextChip({
  item,
  onRemove,
}: {
  item: import("@/types").AgentContextItem;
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
