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
  FileText,
  Image as ImageIcon,
} from "lucide-react";
import { useChatStore, useMindmapStore } from "@/stores";
import { researchService } from "@/services/apiResearchService";
import type { ChatAttachment, Message } from "@/types";
import { cn } from "@/lib/cn";

const SUGGESTIONS = [
  "Follow this lead",
  "Find expert witnesses",
  "Cross-examine this claim",
  "Compare clues",
  "Find conflicting testimony",
];

const TEXT_FILE_EXTENSIONS = new Set([
  "txt",
  "md",
  "csv",
  "tsv",
  "json",
  "yaml",
  "yml",
  "xml",
  "html",
  "css",
  "js",
  "jsx",
  "ts",
  "tsx",
  "py",
  "java",
  "go",
  "rs",
  "sql",
  "log",
  "env",
]);

const MAX_TEXT_CHARS = 20_000;

function formatToolTitle(title: string): string {
  if (title === "Applying mindmap edits") return "Updating the case board";
  return title;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isTextFile(file: File): boolean {
  if (file.type.startsWith("text/")) return true;
  if (
    file.type === "application/json" ||
    file.type === "application/xml" ||
    file.type === "application/javascript"
  ) {
    return true;
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return TEXT_FILE_EXTENSIONS.has(ext);
}

async function readFileAsAttachment(file: File): Promise<ChatAttachment> {
  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const isImage = file.type.startsWith("image/");

  if (isImage) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    return {
      id,
      name: file.name,
      mimeType: file.type || "image/png",
      size: file.size,
      kind: "image",
      dataUrl,
    };
  }

  let textContent: string | undefined;
  if (isTextFile(file)) {
    const raw = await file.text();
    textContent = raw.slice(0, MAX_TEXT_CHARS);
  }

  return {
    id,
    name: file.name,
    mimeType: file.type || "application/octet-stream",
    size: file.size,
    kind: "file",
    textContent,
  };
}

export function ResearchChat() {
  const messages = useChatStore((s) => s.messages);
  const busy = useChatStore((s) => s.busy);
  const context = useChatStore((s) => s.context);
  const executionMode = useChatStore((s) => s.executionMode);
  const model = useChatStore((s) => s.model);
  const conversationId = useChatStore((s) => s.activeConversationId);
  const projectId = useMindmapStore((s) => s.projectId);
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  const handleAddFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    const parsed = await Promise.all(list.map(readFileAsAttachment));
    setAttachments((prev) => [...prev, ...parsed]);
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const send = async () => {
    const trimmed = text.trim();
    if ((!trimmed && attachments.length === 0) || busy || !projectId || !conversationId) {
      return;
    }

    const outgoingAttachments = attachments;
    const outgoingText =
      trimmed ||
      `Analyze the attached ${outgoingAttachments.length === 1 ? "file" : "files"}.`;

    const userMsg: Message = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      content: trimmed,
      attachments: outgoingAttachments.length > 0 ? outgoingAttachments : undefined,
      createdAt: new Date().toISOString(),
    };
    const st = useChatStore.getState();
    st.appendUser(userMsg);
    st.setBusy(true);
    setText("");
    setAttachments([]);
    try {
      const { assistant } = await researchService.sendChat({
        projectId,
        conversationId,
        text: outgoingText,
        context,
        attachments: outgoingAttachments,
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
        hasProject={Boolean(projectId)}
        scrollRef={scrollRef}
        setText={setText}
      />
      <Composer
        text={text}
        setText={setText}
        send={send}
        busy={busy || !projectId}
        context={context}
        attachments={attachments}
        onAddFiles={handleAddFiles}
        onRemoveAttachment={handleRemoveAttachment}
      />
    </div>
  );
}

function MessageList({
  messages,
  busy,
  hasProject,
  scrollRef,
  setText,
}: {
  messages: Message[];
  busy: boolean;
  hasProject: boolean;
  scrollRef: React.RefObject<HTMLDivElement>;
  setText: (v: string) => void;
}) {
  return (
    <>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3">
        {messages.length === 0 ? (
          <div className="mt-6 px-3 text-center text-[12px] leading-relaxed text-secondary">
            <Fingerprint size={18} className="mx-auto mb-2 text-accent" />
            {hasProject
              ? "Brief your partner: ask a research question, follow a lead, or cross-examine a claim."
              : "Create a project first with + New Research to start a conversation."}
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m) =>
              m.role === "user" ? (
                <div
                  key={m.id}
                  className="ml-8 space-y-2 rounded-lg border border-line/70 bg-overlay px-3 py-2 text-[13px] text-primary"
                >
                  {m.attachments && m.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {m.attachments.map((att) =>
                        att.kind === "image" && att.dataUrl ? (
                          <div
                            key={att.id}
                            className="overflow-hidden rounded border border-line bg-canvas"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={att.dataUrl}
                              alt={att.name}
                              className="h-16 w-16 object-cover"
                            />
                          </div>
                        ) : (
                          <span
                            key={att.id}
                            className="inline-flex items-center gap-1 rounded border border-line bg-canvas/70 px-2 py-1 text-[11px] text-secondary"
                          >
                            <FileText size={11} className="text-accent" />
                            <span className="max-w-[160px] truncate">
                              {att.name}
                            </span>
                          </span>
                        ),
                      )}
                    </div>
                  )}
                  {m.content && <div>{m.content}</div>}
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
  attachments,
  onAddFiles,
  onRemoveAttachment,
}: {
  text: string;
  setText: (v: string) => void;
  send: () => void;
  busy: boolean;
  context: import("@/types").AgentContextItem[];
  attachments: ChatAttachment[];
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveAttachment: (id: string) => void;
}) {
  const removeContext = useChatStore((s) => s.removeContext);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canSend = !busy && (Boolean(text.trim()) || attachments.length > 0);

  return (
    <div className="border-t border-line p-3">
      {(context.length > 0 || attachments.length > 0) && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {context.map((c) => (
            <ContextChip
              key={c.id}
              item={c}
              onRemove={() => removeContext(c.id)}
            />
          ))}
          {attachments.map((att) => (
            <AttachmentChip
              key={att.id}
              attachment={att}
              onRemove={() => onRemoveAttachment(att.id)}
            />
          ))}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,.txt,.md,.csv,.tsv,.json,.pdf,.doc,.docx,.py,.ts,.tsx,.js,.jsx,.html,.css,.xml,.yaml,.yml,.log"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) {
            void onAddFiles(e.target.files);
          }
          e.target.value = "";
        }}
      />

      <div className="rounded-lg border border-line bg-overlay">
        <textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            const pastedFiles = Array.from(e.clipboardData.files);
            if (pastedFiles.length > 0) {
              e.preventDefault();
              void onAddFiles(pastedFiles);
            }
          }}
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
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            title="Attach images or files"
            className="flex items-center gap-1.5 rounded-md border border-dashed border-line px-2 py-1 text-[11px] text-secondary transition-colors hover:border-accent/50 hover:bg-line/30 hover:text-primary disabled:opacity-40"
          >
            <Paperclip size={11} /> Add image or files
          </button>
          <div className="flex-1" />
          <button
            type="button"
            onClick={send}
            disabled={!canSend}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-md transition-colors",
              !canSend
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
        aria-label="Remove from context"
      >
        <X size={11} />
      </button>
    </span>
  );
}

function AttachmentChip({
  attachment,
  onRemove,
}: {
  attachment: ChatAttachment;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-overlay px-2 py-1 text-[11px] text-primary">
      {attachment.kind === "image" && attachment.dataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={attachment.dataUrl}
          alt={attachment.name}
          className="h-4 w-4 rounded-sm object-cover"
        />
      ) : attachment.kind === "image" ? (
        <ImageIcon size={12} className="text-accent" />
      ) : (
        <FileText size={12} className="text-accent" />
      )}
      <span className="max-w-[140px] truncate">{attachment.name}</span>
      <span className="text-[10px] text-muted">
        {formatFileSize(attachment.size)}
      </span>
      <button
        type="button"
        onClick={onRemove}
        className="text-muted hover:text-primary"
        aria-label={`Remove ${attachment.name}`}
      >
        <X size={11} />
      </button>
    </span>
  );
}
