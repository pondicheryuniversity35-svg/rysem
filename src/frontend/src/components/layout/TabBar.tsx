import { createActor } from "@/backend";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import type { FileCategory } from "@/types";
import { useActor, useInternetIdentity } from "@caffeineai/core-infrastructure";
import {
  Archive,
  Code2,
  Database,
  FileText,
  Home,
  Image,
  Music,
  Plus,
  Video,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";

const CATEGORY_ICONS: Record<string, React.FC<{ className?: string }>> = {
  images: Image,
  documents: FileText,
  data: Database,
  audio: Music,
  video: Video,
  archives: Archive,
  code: Code2,
  home: Home,
};

interface TabBarProps {
  onAddFile?: () => void;
}

export function TabBar({ onAddFile }: TabBarProps) {
  const { t } = useTranslation();
  const { tabs, activeFileId, setActiveFile, closeTab, workspaceName } =
    useAppStore();
  const { actor, isFetching } = useActor(createActor);
  const { identity } = useInternetIdentity();
  const workspaceSyncedRef = useRef(false);

  const isLoggedIn = !!identity && !isFetching && !!actor;

  // On login: ensure backend has a workspace record for the current workspace
  useEffect(() => {
    if (!isLoggedIn || workspaceSyncedRef.current) return;
    workspaceSyncedRef.current = true;
    (async () => {
      try {
        const existing = await actor.listWorkspaces();
        if (existing.length === 0) {
          await actor.addWorkspace(workspaceName || "My Workspace");
        }
      } catch (err) {
        console.warn("[TabBar] workspace sync failed:", err);
      }
    })();
  }, [isLoggedIn, actor, workspaceName]);

  // Reset on logout
  useEffect(() => {
    if (!identity) workspaceSyncedRef.current = false;
  }, [identity]);

  if (tabs.length === 0) return null;

  return (
    <div
      className="flex items-center gap-0 overflow-x-auto scrollbar-none border-b border-border/40 bg-card/40 backdrop-blur-sm flex-shrink-0"
      data-ocid="tabbar"
    >
      {tabs.map((tab, idx) => {
        const isActive = tab.fileId === activeFileId;
        const Icon = CATEGORY_ICONS[tab.category ?? "home"] ?? Home;
        return (
          <button
            key={tab.fileId}
            type="button"
            data-ocid={`tabbar.tab.${idx + 1}`}
            className={cn(
              "flex items-center gap-2 px-4 py-3 text-sm min-w-0 max-w-[200px] cursor-pointer group border-r border-border/30 transition-smooth select-none flex-shrink-0",
              isActive
                ? "bg-background/60 text-foreground border-b-2 border-b-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-white/5",
            )}
            onClick={() => setActiveFile(tab.fileId)}
            onKeyDown={(e) => e.key === "Enter" && setActiveFile(tab.fileId)}
          >
            <Icon className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate min-w-0 text-xs font-medium">
              {tab.title}
            </span>
            {tab.closeable && (
              <button
                type="button"
                className="flex-shrink-0 opacity-0 group-hover:opacity-100 hover:text-destructive transition-smooth ml-auto"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.fileId);
                }}
                aria-label={t("tabs.closeTab")}
                data-ocid={`tabbar.close.${idx + 1}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </button>
        );
      })}

      {onAddFile && (
        <button
          type="button"
          onClick={onAddFile}
          className="flex-shrink-0 flex items-center justify-center w-10 h-full text-muted-foreground hover:text-foreground hover:bg-white/5 transition-smooth"
          aria-label={t("tabs.addFile")}
          data-ocid="tabbar.add.button"
        >
          <Plus className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
