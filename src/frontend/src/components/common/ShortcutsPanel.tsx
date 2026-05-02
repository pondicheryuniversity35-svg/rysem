import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslation } from "@/hooks/useTranslation";

interface ShortcutsPanelProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: "shortcuts.openFile", combo: "Ctrl + O" },
  { key: "shortcuts.closeTab", combo: "Ctrl + W" },
  { key: "shortcuts.undo", combo: "Ctrl + Z" },
  { key: "shortcuts.showShortcuts", combo: "?" },
  { key: "shortcuts.toggleSidebar", combo: "Ctrl + B" },
];

export function ShortcutsPanel({ open, onClose }: ShortcutsPanelProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className="glass border-white/20 shadow-glass-elevated max-w-md"
        data-ocid="shortcuts.dialog"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-foreground">
            {t("shortcuts.title")}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-1 mt-2" data-ocid="shortcuts.list">
          {SHORTCUTS.map((s, i) => (
            <div
              key={s.combo}
              className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-white/5 transition-smooth"
              data-ocid={`shortcuts.item.${i + 1}`}
            >
              <span className="text-sm text-muted-foreground">{t(s.key)}</span>
              <kbd className="px-2.5 py-1 rounded-md bg-muted/80 text-foreground text-xs font-mono border border-border/60 shadow-xs">
                {s.combo}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
