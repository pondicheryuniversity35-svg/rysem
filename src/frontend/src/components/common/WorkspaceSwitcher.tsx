import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { Briefcase, Check, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface WorkspaceEntry {
  id: string;
  name: string;
}

// Workspaces stored in localStorage directly (separate from main Zustand store)
function getWorkspaces(): WorkspaceEntry[] {
  try {
    return JSON.parse(
      localStorage.getItem("rysem-workspaces") ?? "[]",
    ) as WorkspaceEntry[];
  } catch {
    return [];
  }
}
function saveWorkspaces(ws: WorkspaceEntry[]) {
  localStorage.setItem("rysem-workspaces", JSON.stringify(ws));
}

interface WorkspaceSwitcherProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function WorkspaceSwitcher({
  open,
  onOpenChange,
}: WorkspaceSwitcherProps) {
  const { workspaceName, setWorkspaceName, clearOpenFiles } = useAppStore();
  const [workspaces, setWorkspaces] = useState<WorkspaceEntry[]>(() => {
    const saved = getWorkspaces();
    // Ensure current workspace is in the list
    if (!saved.find((w) => w.name === workspaceName)) {
      const withCurrent = [{ id: "ws-initial", name: workspaceName }, ...saved];
      saveWorkspaces(withCurrent);
      return withCurrent;
    }
    return saved;
  });
  const [newName, setNewName] = useState("");

  const handleCreate = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (workspaces.find((w) => w.name === trimmed)) {
      toast.error("A workspace with that name already exists");
      return;
    }
    const entry: WorkspaceEntry = { id: `ws-${Date.now()}`, name: trimmed };
    const updated = [...workspaces, entry];
    saveWorkspaces(updated);
    setWorkspaces(updated);
    setNewName("");
    toast.success(`Workspace "${trimmed}" created`);
  };

  const handleSwitch = (ws: WorkspaceEntry) => {
    if (ws.name === workspaceName) return;
    clearOpenFiles();
    setWorkspaceName(ws.name);
    toast.success(`Switched to "${ws.name}"`);
  };

  const handleDelete = (ws: WorkspaceEntry) => {
    if (workspaces.length <= 1) {
      toast.error("You must have at least one workspace");
      return;
    }
    const updated = workspaces.filter((w) => w.id !== ws.id);
    saveWorkspaces(updated);
    setWorkspaces(updated);
    if (ws.name === workspaceName) {
      const next = updated[0];
      clearOpenFiles();
      setWorkspaceName(next.name);
    }
    toast.success(`Workspace "${ws.name}" deleted`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-sm glass border-white/20"
        data-ocid="workspace-switcher.dialog"
      >
        <DialogHeader>
          <DialogTitle className="text-base font-display font-semibold flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-primary" />
            Workspaces
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          {/* Workspace list */}
          <div className="space-y-1.5">
            {workspaces.map((ws, i) => {
              const isActive = ws.name === workspaceName;
              return (
                <div
                  key={ws.id}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-smooth",
                    isActive
                      ? "bg-primary/10 border-primary/30 text-primary"
                      : "bg-card/30 border-border/40 text-foreground hover:bg-white/5",
                  )}
                  data-ocid={`workspace-switcher.item.${i + 1}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSwitch(ws)}
                    className="flex items-center gap-2 flex-1 min-w-0 text-left"
                    data-ocid={`workspace-switcher.switch.${i + 1}`}
                  >
                    {isActive && (
                      <Check className="w-3.5 h-3.5 flex-shrink-0" />
                    )}
                    <span className="text-sm font-medium truncate">
                      {ws.name}
                    </span>
                    {isActive && (
                      <Badge
                        variant="secondary"
                        className="text-xs ml-auto shrink-0"
                      >
                        Active
                      </Badge>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ws)}
                    disabled={workspaces.length <= 1}
                    className="p-1 rounded text-muted-foreground hover:text-destructive transition-colors disabled:opacity-30"
                    aria-label={`Delete workspace ${ws.name}`}
                    data-ocid={`workspace-switcher.delete_button.${i + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Create new */}
          <div className="flex gap-2 pt-1">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New workspace name…"
              className="bg-background/50 text-sm"
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              data-ocid="workspace-switcher.name.input"
            />
            <Button
              type="button"
              size="sm"
              onClick={handleCreate}
              disabled={!newName.trim()}
              className="shrink-0 gap-1"
              data-ocid="workspace-switcher.create.button"
            >
              <Plus className="w-3.5 h-3.5" />
              Create
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
