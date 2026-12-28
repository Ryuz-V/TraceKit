"use client";

import { PinCard } from "@/components/home/ThreadBoard";
import { useChatStore } from "@/stores";
import type { Message, Project } from "@/types";
import { cn } from "@/lib/cn";

const TILT = ["-rotate-1", "rotate-1", "rotate-[0.5deg]", "-rotate-[0.5deg]"];
const CARD_BUTTON =
  "flex h-full w-full flex-col p-4 pt-5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pin";
const CARD_MOTION =
  "transition-transform hover:-translate-y-1 motion-reduce:transition-none";

function cardStatus(last: Message | undefined, busy: boolean): string {
  if (busy) return "WORKING";
  if (last?.role !== "assistant") return "NO ANSWER";
  return last.toolActivity?.status === "error" ? "FAILED" : "ANSWERED";
}

/** Past questions, each tied to the question card with id "ask". */
export function ResearchCards({ projects }: { projects: Project[] }) {
  const messagesByProject = useChatStore((s) => s.messagesByProject);
  const busyByProject = useChatStore((s) => s.busyByProject);
  const open = useChatStore((s) => s.setActiveProjectChat);

  return (
    <ul className="grid grid-cols-1 gap-x-8 gap-y-9 sm:grid-cols-2">
      {projects.map((p, i) => {
        const messages = messagesByProject[p.id] ?? [];
        const answer = messages.find((m) => m.role === "assistant");
        const status = cardStatus(
          messages[messages.length - 1],
          Boolean(busyByProject[p.id]),
        );
        return (
          <li key={p.id}>
            <PinCard
              id={p.id}
              from="ask"
              className={cn("h-48", CARD_MOTION, TILT[i % TILT.length])}
            >
              <button type="button" onClick={() => open(p.id)} className={CARD_BUTTON}>
                <span className="font-typewriter line-clamp-2 break-words text-[17px] leading-snug">
                  {p.name}
                </span>
                <span className="mt-2 line-clamp-3 break-words text-[13px] leading-normal text-secondary">
                  {answer?.content}
                </span>
                <span className="mt-auto flex items-center justify-between pt-2 text-[12px]">
                  <span
                    className={cn(
                      "stamp",
                      status === "ANSWERED" && "text-verified",
                      status === "FAILED" && "text-disputed",
                    )}
                  >
                    {status}
                  </span>
                  <span className="text-secondary">
                    {new Date(p.lastUpdated).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </span>
              </button>
            </PinCard>
          </li>
        );
      })}
    </ul>
  );
}

export function ExampleCards({
  questions,
  onPick,
}: {
  questions: string[];
  onPick: (question: string) => void;
}) {
  return (
    <ul className="grid grid-cols-1 gap-x-8 gap-y-9 sm:grid-cols-2">
      {questions.map((q, i) => (
        <li key={q}>
          <PinCard
            id={q}
            from="ask"
            className={cn("h-28", CARD_MOTION, TILT[i % TILT.length])}
          >
            <button type="button" onClick={() => onPick(q)} className={CARD_BUTTON}>
              <span className="font-typewriter text-[17px] leading-snug">{q}</span>
            </button>
          </PinCard>
        </li>
      ))}
    </ul>
  );
}
