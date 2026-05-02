import { FileUploadButton } from "@/components/common/FileUploadButton";
import { ShortcutsPanel } from "@/components/common/ShortcutsPanel";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/useAppStore";
import { Shield, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { TabBar } from "./TabBar";

const DISCLAIMER_KEY = "rysem_disclaimer_seen";

function DisclaimerBanner({ onClose }: { onClose: () => void }) {
  return (
    <AnimatePresence>
      <motion.div
        key="disclaimer"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3 }}
        data-ocid="disclaimer.banner"
        className="relative z-50 flex items-start gap-3 px-5 py-3 bg-primary/10 border-b border-primary/25 text-sm"
      >
        <Shield className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <span className="font-semibold text-foreground">Privacy first. </span>
          <span className="text-foreground/70">
            All file processing happens locally in your browser — no files are
            ever uploaded to any server, and all data stays on your device.
            Rysem never tracks, stores, or transmits your files or their
            contents.
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 flex-shrink-0 text-muted-foreground hover:text-foreground"
          onClick={onClose}
          data-ocid="disclaimer.close_button"
          aria-label="Dismiss privacy notice"
        >
          <X className="w-3.5 h-3.5" />
        </Button>
      </motion.div>
    </AnimatePresence>
  );
}

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const {
    shortcutsPanelOpen,
    setShortcutsPanelOpen,
    closeTab,
    activeFileId,
    setShortcutsPanelOpen: openShortcuts,
  } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showDisclaimer, setShowDisclaimer] = useState(
    () => !localStorage.getItem(DISCLAIMER_KEY),
  );

  const handleCloseDisclaimer = () => {
    localStorage.setItem(DISCLAIMER_KEY, "1");
    setShowDisclaimer(false);
  };

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key === "o") {
        e.preventDefault();
        fileInputRef.current?.click();
      }
      if (ctrl && e.key === "w") {
        e.preventDefault();
        if (activeFileId) closeTab(activeFileId);
      }
      if (e.key === "?") {
        openShortcuts(true);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeFileId, closeTab, openShortcuts]);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/6 rounded-full blur-3xl" />
      </div>

      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Header />
        {showDisclaimer && <DisclaimerBanner onClose={handleCloseDisclaimer} />}
        <TabBar onAddFile={() => fileInputRef.current?.click()} />
        <main className="flex-1 overflow-auto" data-ocid="main.content">
          {children}
        </main>
      </div>

      <ShortcutsPanel
        open={shortcutsPanelOpen}
        onClose={() => setShortcutsPanelOpen(false)}
      />
      <FileUploadButton ref={fileInputRef} className="hidden" />
    </div>
  );
}
