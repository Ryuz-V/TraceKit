"use client";

import { useEffect, useRef, useState } from "react";
import {
  Paperclip,
  ChevronDown,
  Sparkles,
  CircleCheck,
  Circle,
  Send,
  X,
} from "lucide-react";
import { useChatStore, useMindmapStore } from "@/stores";
import { researchService } from "@/services/mockResearchService";
import { ExecutionModeSelector } from "./ExecutionModeSelector";
import { ModelSelector } from "./ModelSelector";
import type { ExecutionMode, ModelId } from "@/types";
import { cn } from "@/lib/cn";

const SUGGESTIONS = [
  "Expand this branch",
  "Find academic sources",
  "Verify this claim",
  "Compare findings",
  "Find contradictory evidence",
];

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
    } finally {
      useChatStore.getState().setBusy(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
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
          <div className="mt-6 text-center text-[12px] text-secondary">
            <Sparkles size={18} className="mx-auto mb-2 text-accent" />
            Ask the assistant to expand a branch, find academic sources, or
            verify a claim. Replies are marked
            <span className="font-medium text-secondary"> Mock response</span>.
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m) =>
              m.role === "user" ? (
                <div
                  key={m.id}
                  className="ml-8 rounded-lg bg-line/30 px-3 py-2 text-[13px] text-primary"
                >
                  {m.content}
                </div>
              ) : (
                <div key={m.id} className="space-y-1.5">
                  {m.mock && (
                    <div className="flex items-center gap-1 text-[10px] font-medium text-secondary/70">
                      <CircleCheck size={11} /> Mock response
                    </div>
                  )}
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-primary/90">
                    {m.content}
                  </p>
                  {m.toolActivity && (
                    <div className="mt-1.5 rounded-md border border-line bg-canvas/40 px-2.5 py-1.5 text-[11px]">
                      <div className="flex items-center gap-1.5 text-secondary">
                        <Circle
                          size={11}
                          className={
                            m.toolActivity.status === "done"
                              ? "text-evidence"
                              : "text-accent"
                          }
                        />
                        {m.toolActivity.title}
                      </div>
                      {m.toolActivity.detail && (
                        <div className="mt-0.5 pl-4 text-[10px] text-secondary/70">
                          {m.toolActivity.detail}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ),
            )}
            {busy && (
              <div className="text-[12px] text-secondary/70">
                Assistant is thinking…
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-3 pb-2">
        <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-secondary/60">
          Suggested follow-ups
        </div>
        <div className="space-y-0.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setText(s)}
              className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[12px] text-secondary hover:bg-line/30 hover:text-primary"
            >
              <ChevronDown size={12} />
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

      <div className="rounded-lg border border-line bg-canvas/40">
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
          placeholder="Ask the research agent…"
          className="w-full resize-none bg-transparent px-3 py-2 text-[13px] text-primary placeholder:text-secondary/60 focus:outline-none"
        />
        <div className="flex items-center gap-2 border-t border-line/60 px-2 py-1.5">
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
            className="flex items-center gap-1 rounded-md border border-dashed border-line px-2 py-1 text-[11px] text-secondary hover:bg-line/20"
          >
            <Paperclip size={11} /> Context
          </button>
          <ExecutionModeSelector value={executionMode} />
          <ModelSelector value={model} />
          <div className="flex-1" />
          <button
            onClick={send}
            disabled={busy || !text.trim()}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-md",
              busy || !text.trim()
                ? "text-secondary/50"
                : "bg-accent text-white hover:bg-accent/80",
            )}
            aria-label="Send"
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
    <span className="inline-flex items-center gap-1 rounded-md bg-accent/15 px-2 py-1 text-[11px] text-accent">
      {item.label}
      <button
        onClick={onRemove}
        className="text-accent/70 hover:text-accent"
        aria-label="Remove context"
      >
        <X size={11} />
      </button>
    </span>
  );
}

