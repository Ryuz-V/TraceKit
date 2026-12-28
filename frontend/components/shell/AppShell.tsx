"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ResearchChat } from "@/components/assistant/ResearchChat";
import { useChatStore } from "@/stores";
import {
  loadWorkspace,
  saveWorkspace,
  type PersistedWorkspace,
} from "@/lib/projectStorage";
import type { Project } from "@/types";

export function AppShell() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const activeProjectId = useChatStore((s) => s.activeProjectId);
  const messagesByProject = useChatStore((s) => s.messagesByProject);
  const setActiveProjectChat = useChatStore((s) => s.setActiveProjectChat);

  // Case boards saved by earlier versions are not shown, but never dropped.
  const canvasRef = useRef<PersistedWorkspace["canvasByProject"]>({});

  useEffect(() => {
    const saved = loadWorkspace();
    canvasRef.current = saved.canvasByProject;
    useChatStore.getState().hydrateMessages(saved.messagesByProject);
    const active = saved.projects.find((p) => p.id === saved.activeProjectId);
    setActiveProjectChat(active?.id ?? null);
    setProjects(saved.projects);
    setHydrated(true);
  }, [setActiveProjectChat]);

  useEffect(() => {
    if (!hydrated) return;
    saveWorkspace({
      projects,
      activeProjectId,
      canvasByProject: canvasRef.current,
      messagesByProject,
    });
  }, [hydrated, projects, activeProjectId, messagesByProject]);

  /** Creates the history entry for a first question and returns its id. */
  const handleStart = useCallback(
    (question: string) => {
      const project: Project = {
        id: `proj-${Date.now()}`,
        name: question.slice(0, 80),
        domain: "General Research",
        lastUpdated: new Date().toISOString(),
        nodeCount: 0,
      };
      setProjects((prev) => [project, ...prev]);
      setActiveProjectChat(project.id);
      return project.id;
    },
    [setActiveProjectChat],
  );

  return (
    <div className="board flex h-screen w-full overflow-hidden text-primary">
      {hydrated && (
        <ResearchChat
          key={activeProjectId ?? "new"}
          projects={projects}
          onStart={handleStart}
        />
      )}
    </div>
  );
}
