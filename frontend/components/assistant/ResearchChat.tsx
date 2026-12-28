"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Paperclip,
  Send,
  X,
  FileText,
  Image as ImageIcon,
} from "lucide-react";
import { useChatStore } from "@/stores";
import { researchService } from "@/services/apiResearchService";
import type { ChatAttachment, Message, Project } from "@/types";
import { ExampleCards, ResearchCards } from "@/components/home/ResearchCards";
import { PinCard, ThreadBoard } from "@/components/home/ThreadBoard";
import { cn } from "@/lib/cn";

const EXAMPLES = [
  "What is distributed tracing?",
  "Why do AI agents need observability?",
  "Compare SQL and NoSQL databases",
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

const MAX_TEXT_CHARS = 100_000;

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

export function ResearchChat({
  projects,
  onStart,
}: {
  projects: Project[];
  onStart: (question: string) => string;
}) {
  const messages = useChatStore((s) => s.messages);
  const busy = useChatStore((s) =>
    Boolean(s.activeProjectId && s.busyByProject[s.activeProjectId]),
  );
  const context = useChatStore((s) => s.context);
  const executionMode = useChatStore((s) => s.executionMode);
  const model = useChatStore((s) => s.model);
  const activeProjectId = useChatStore((s) => s.activeProjectId);
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [fileError, setFileError] = useState("");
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
    // Files the agent cannot read make the model invent their contents.
    const readable = parsed.filter((a) => a.kind === "image" || a.textContent);
    const rejected = parsed.filter((a) => !readable.includes(a));
    setAttachments((prev) => [...prev, ...readable]);
    setFileError(
      rejected.length > 0
        ? `Can't read ${rejected.map((a) => a.name).join(", ")}. Attach a text file instead, such as .txt, .md or .csv.`
        : "",
    );
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const send = async (question = text) => {
    const trimmed = question.trim();
    if ((!trimmed && attachments.length === 0) || busy) return;

    const outgoingAttachments = attachments;
    // Earlier documents go along so follow-up questions can search them too.
    const earlierDocuments = messages
      .flatMap((m) => m.attachments ?? [])
      .filter((a) => a.textContent);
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
    const projectId = activeProjectId ?? onStart(outgoingText);
    const conversationId = `conv-${projectId}`;
    const st = useChatStore.getState();
    st.appendUser(userMsg);
    st.setBusy(projectId, true);
    setText("");
    setAttachments([]);
    setFileError("");
    try {
      const { assistant } = await researchService.sendChat({
        projectId,
        conversationId,
        text: outgoingText,
        context,
        attachments: [...earlierDocuments, ...outgoingAttachments],
        executionMode,
        model,
      });
      useChatStore.getState().appendAssistant(projectId, assistant);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to reach backend API.";
      useChatStore.getState().appendAssistant(projectId, {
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
      useChatStore.getState().setBusy(projectId, false);
    }
  };

  const composer = (
    <Composer
      text={text}
      setText={setText}
      send={() => void send()}
      busy={busy}
      context={context}
      attachments={attachments}
      fileError={fileError}
      onAddFiles={handleAddFiles}
      onRemoveAttachment={handleRemoveAttachment}
    />
  );

  const goHome = () => useChatStore.getState().setActiveProjectChat(null);

  if (!activeProjectId) {
    return (
      <div className="flex min-w-0 flex-1 flex-col">
        <BoardHeader
          onOpenCase={() => document.getElementById("question")?.focus()}
        >
          <span>EVIDENCE BOARD</span>
        </BoardHeader>
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <ThreadBoard className="mx-auto grid max-w-6xl grid-cols-1 gap-x-16 gap-y-12 px-6 py-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
            <PinCard
              id="ask"
              className="-rotate-[0.5deg] self-start pt-6 lg:mt-14"
            >
              <h1 className="font-typewriter px-4 text-[24px] leading-tight">
                What do you want to research?
              </h1>
              {composer}
            </PinCard>
            <section>
              <h2 className="font-typewriter mb-6 text-[17px] text-primary">
                {projects.length > 0 ? "Your research" : "Or start with one of these"}
              </h2>
              {projects.length > 0 ? (
                <ResearchCards projects={projects} />
              ) : (
                <ExampleCards questions={EXAMPLES} onPick={(q) => void send(q)} />
              )}
            </section>
          </ThreadBoard>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <BoardHeader onOpenCase={goHome}>
        <button
          type="button"
          onClick={goHome}
          className="inline-flex shrink-0 items-center gap-1.5 hover:text-primary"
        >
          <ArrowLeft size={15} /> All research
        </button>
        <span className="hidden truncate sm:block">
          Case: {projects.find((p) => p.id === activeProjectId)?.name}
        </span>
      </BoardHeader>
      <div ref={scrollRef} className="flex-1 overflow-y-auto overflow-x-hidden">
        <MessageBoard messages={messages} busy={busy} />
      </div>
      <div className="paper mx-auto mb-4 w-[calc(100%-2rem)] max-w-3xl">
        {composer}
      </div>
    </div>
  );
}

function BoardHeader({
  onOpenCase,
  children,
}: {
  onOpenCase: () => void;
  children: React.ReactNode;
}) {
  return (
    <header className="font-typewriter flex items-center gap-5 border-b border-line bg-overlay px-5 py-2.5 text-[14px] text-secondary">
      {children}
      <button
        type="button"
        onClick={onOpenCase}
        className="ml-auto shrink-0 rounded-[3px] bg-[#b8322a] px-3 pb-1 pt-1.5 text-[#f4ead6] hover:bg-[#a32a22]"
      >
        + Open Case
      </button>
    </header>
  );
}

/** Questions on the left, each tied to its answer on the right. */
function MessageBoard({
  messages,
  busy,
}: {
  messages: Message[];
  busy: boolean;
}) {
  return (
    <ThreadBoard className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-x-16 gap-y-10 px-6 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      {messages.map((m, i) =>
        m.role === "user" ? (
          <PinCard
            key={m.id}
            id={m.id}
            from={messages.slice(0, i).reverse().find((p) => p.role === "user")?.id}
            className="-rotate-1 space-y-3 p-4 pt-5 md:col-start-1"
          >
            {m.content && (
              <div className="font-typewriter whitespace-pre-wrap break-words text-[17px] leading-snug">
                {m.content}
              </div>
            )}
            {m.attachments?.map((att) =>
              att.kind === "image" && att.dataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={att.id}
                  src={att.dataUrl}
                  alt={att.name}
                  className="h-28 w-28 rotate-2 border-4 border-[#f4efe4] object-cover shadow-md"
                />
              ) : (
                <div key={att.id}>
                  <span className="exhibit">EXHIBIT · {att.name}</span>
                </div>
              ),
            )}
          </PinCard>
        ) : (
          <PinCard
            key={m.id}
            id={m.id}
            from={messages[i - 1]?.id}
            className="space-y-3 p-5 pt-6 md:col-start-2"
          >
            {m.briefing && (
              <div className="font-typewriter space-y-2 border-b border-line pb-3 leading-snug">
                <h3 className="text-[20px]">Detective&apos;s report</h3>
                <p className="text-[15px] text-secondary">{m.briefing}</p>
              </div>
            )}
            <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
              {m.content}
            </p>
            {m.passages && m.passages.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-typewriter text-[15px]">The clues</h3>
                {m.passages.map((p, n) => (
                  <details key={n} className="border-l-2 border-accent pl-3">
                    <summary className="cursor-pointer text-[13px]">
                      <span className="exhibit">
                        EXHIBIT {n + 1} · {p.source}
                      </span>{" "}
                      <span className="text-secondary">
                        {p.text.slice(0, 90)}…
                      </span>
                    </summary>
                    <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-secondary">
                      {p.text}
                    </p>
                  </details>
                ))}
              </div>
            )}
            {(m.mock || m.toolActivity) && (
              <div className="flex flex-wrap items-center gap-3">
                {m.mock && <span className="stamp">MOCK</span>}
                {m.toolActivity && (
                  <span
                    className={cn(
                      "stamp",
                      m.toolActivity.status === "done" && "text-verified",
                      m.toolActivity.status === "error" && "text-disputed",
                    )}
                  >
                    {formatToolTitle(m.toolActivity.title)}
                  </span>
                )}
                {m.toolActivity?.detail && (
                  <span className="exhibit">{m.toolActivity.detail}</span>
                )}
              </div>
            )}
          </PinCard>
        ),
      )}
      {busy && (
        <PinCard
          id="working"
          from={messages[messages.length - 1]?.id}
          className="p-5 pt-6 md:col-start-2"
        >
          <div role="status" className="font-typewriter text-[15px]">
            Following the clues, partner…
          </div>
        </PinCard>
      )}
    </ThreadBoard>
  );
}

function Composer({
  text,
  setText,
  send,
  busy,
  context,
  attachments,
  fileError,
  onAddFiles,
  onRemoveAttachment,
}: {
  text: string;
  setText: (v: string) => void;
  send: () => void;
  busy: boolean;
  context: import("@/types").AgentContextItem[];
  attachments: ChatAttachment[];
  fileError: string;
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveAttachment: (id: string) => void;
}) {
  const removeContext = useChatStore((s) => s.removeContext);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canSend = !busy && (Boolean(text.trim()) || attachments.length > 0);

  return (
    <div className="p-3">
      {fileError && (
        <p role="alert" className="mb-2 text-[13px] text-disputed">
          {fileError}
        </p>
      )}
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
        accept="image/*,.txt,.md,.csv,.tsv,.json,.py,.ts,.tsx,.js,.jsx,.html,.css,.xml,.yaml,.yml,.log"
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
          placeholder="Ask a research question…"
          id="question"
          aria-label="Research question"
          autoFocus
          className="w-full resize-none bg-transparent px-3 py-2 text-[14px] text-primary placeholder:text-muted focus:outline-none"
        />
        <div className="flex items-center gap-1.5 border-t border-line/70 px-2 py-1.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            title="Attach images or files"
            className="flex items-center gap-1.5 rounded-md border border-dashed border-line px-2 py-1 text-[12px] text-secondary transition-colors hover:border-accent/50 hover:bg-line/30 hover:text-primary disabled:opacity-40"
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
            aria-label="Send question"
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
    <span className="inline-flex items-center gap-1 rounded-sm border-l-2 border-accent bg-accent/[0.12] px-2 py-1 text-[12px] text-accent">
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
    <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-overlay px-2 py-1 text-[12px] text-primary">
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
      <span className="text-[12px] text-muted">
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
