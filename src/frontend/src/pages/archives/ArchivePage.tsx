import { Layout } from "@/components/layout/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import {
  Archive,
  CloudUpload,
  FilePlus2,
  PackageOpen,
  Plus,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { ArchiveToolbar } from "./ArchiveToolbar";
import { ArchiveViewer } from "./ArchiveViewer";
import type { ZipEntry, ZipFileInput, ZipStats } from "./archiveUtils";
import {
  buildZip,
  computeStats,
  extractEntry,
  formatBytes,
  parseZip,
  triggerDownload,
} from "./archiveUtils";

// ── Tabs ──────────────────────────────────────────────────────────────────

type ActiveTab = "view" | "create";

// ── Create ZIP panel ──────────────────────────────────────────────────────

function CreateZipPanel({ t }: { t: (key: string) => string }) {
  const [files, setFiles] = useState<{ name: string; file: File }[]>([]);
  const [archiveName, setArchiveName] = useState("archive");
  const [creating, setCreating] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function addFiles(incoming: FileList | File[]) {
    const arr = Array.from(incoming);
    setFiles((prev) => {
      const existing = new Set(prev.map((f) => f.name));
      const newFiles = arr
        .filter((f) => !existing.has(f.name))
        .map((f) => ({ name: f.name, file: f }));
      return [...prev, ...newFiles];
    });
  }

  function removeFile(name: string) {
    setFiles((prev) => prev.filter((f) => f.name !== name));
  }

  async function handleCreate() {
    if (files.length === 0) {
      toast.error("Add at least one file");
      return;
    }
    setCreating(true);
    try {
      const inputs: ZipFileInput[] = await Promise.all(
        files.map(async ({ name, file }) => {
          const buf = await file.arrayBuffer();
          return { name, data: new Uint8Array(buf) };
        }),
      );
      const zip = buildZip(inputs);
      const blob = new Blob([zip.buffer as ArrayBuffer], {
        type: "application/zip",
      });
      const filename = archiveName.endsWith(".zip")
        ? archiveName
        : `${archiveName}.zip`;
      triggerDownload(blob, filename);
      toast.success(`${filename} created`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create ZIP");
    } finally {
      setCreating(false);
    }
  }

  const totalSize = files.reduce((s, f) => s + f.file.size, 0);

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Drop area */}
      <button
        type="button"
        data-ocid="archives.create_dropzone"
        data-drag={dragging ? "true" : "false"}
        className={cn(
          "relative rounded-xl border-2 border-dashed border-border/50 flex flex-col items-center justify-center gap-3 py-8 cursor-pointer transition-smooth w-full",
          "bg-card/20 backdrop-blur-sm",
          "hover:border-primary/50 hover:bg-primary/5",
          dragging && "border-primary bg-primary/10 scale-[1.01]",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        aria-label={t("archive.addFiles")}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && addFiles(e.target.files)}
        />
        <div className="w-12 h-12 rounded-xl glass flex items-center justify-center shadow-glass">
          <CloudUpload className="w-6 h-6 text-primary/80" />
        </div>
        <div className="text-center pointer-events-none select-none">
          <p className="text-sm font-medium text-foreground">
            {t("archive.dropFilesHere")}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {t("archive.allTypesSupported")}
          </p>
        </div>
      </button>

      {/* File list */}
      {files.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span>
              {files.length} {files.length !== 1 ? "files" : "file"} ·{" "}
              {formatBytes(totalSize)}
            </span>
            <button
              type="button"
              onClick={() => setFiles([])}
              className="hover:text-destructive transition-colors"
              data-ocid="archives.clear_all_button"
            >
              {t("archive.clearAll")}
            </button>
          </div>
          <ScrollArea className="max-h-52">
            <div className="flex flex-col gap-1">
              {files.map((f, idx) => (
                <div
                  key={f.name}
                  data-ocid={`archives.create_item.${idx + 1}`}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg bg-card/40 border border-border/30 group"
                >
                  <FilePlus2 className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="flex-1 text-sm text-foreground truncate min-w-0">
                    {f.name}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono shrink-0">
                    {formatBytes(f.file.size)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(f.name);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                    aria-label={`Remove ${f.name}`}
                    data-ocid={`archives.create_remove_button.${idx + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      <Separator className="opacity-30" />

      {/* Archive name + create */}
      <div className="flex gap-3 items-center">
        <div className="flex-1 relative">
          <Input
            value={archiveName}
            onChange={(e) => setArchiveName(e.target.value)}
            placeholder={t("archive.archiveNamePlaceholder")}
            className="pr-10 bg-card/40 border-border/40 focus:border-primary/50 text-sm"
            data-ocid="archives.archive_name_input"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
            .zip
          </span>
        </div>
        <Button
          onClick={handleCreate}
          disabled={creating || files.length === 0}
          data-ocid="archives.create_button"
          className="gap-2 shrink-0"
        >
          {creating ? (
            <>
              <span className="w-3.5 h-3.5 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
              {t("archive.creating")}
            </>
          ) : (
            <>
              <Archive className="w-3.5 h-3.5" />
              {t("archive.createZip")}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

// ── Archive Page ──────────────────────────────────────────────────────────

export function ArchivePage() {
  const { t } = useTranslation();
  const [entries, setEntries] = useState<ZipEntry[] | null>(null);
  const [stats, setStats] = useState<ZipStats | null>(null);
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [archiveName, setArchiveName] = useState("");
  const [loading, setLoading] = useState(false);
  const [extractingAll, setExtractingAll] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("view");
  const [dragging, setDragging] = useState(false);

  const loadZip = useCallback(async (file: File) => {
    setLoading(true);
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseZip(buf);
      const s = computeStats(parsed);
      setBuffer(buf);
      setEntries(parsed);
      setStats(s);
      setArchiveName(file.name);
      setActiveTab("view");
      toast.success(
        `Loaded ${file.name} · ${s.fileCount} file${s.fileCount !== 1 ? "s" : ""}`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to parse ZIP");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (!file) return;
      if (!file.name.toLowerCase().endsWith(".zip")) {
        toast.error("Only ZIP files are supported");
        return;
      }
      loadZip(file);
    },
    [loadZip],
  );

  const handleBrowse = useCallback(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".zip";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) loadZip(file);
    };
    input.click();
  }, [loadZip]);

  async function handleExtractAll() {
    if (!entries || !buffer) return;
    const files = entries.filter((e) => !e.isDirectory);
    if (files.length === 0) return;

    setExtractingAll(true);
    try {
      for (const entry of files) {
        try {
          const blob = await extractEntry(buffer, entry);
          const shortName = entry.name.split("/").pop() ?? entry.name;
          triggerDownload(blob, shortName);
          await new Promise((r) => setTimeout(r, 120)); // stagger downloads
        } catch {
          toast.error(`Could not extract ${entry.name}`);
        }
      }
      toast.success("All files extracted");
    } finally {
      setExtractingAll(false);
    }
  }

  function handleClose() {
    setEntries(null);
    setStats(null);
    setBuffer(null);
    setArchiveName("");
  }

  const tabs: { id: ActiveTab; labelKey: string }[] = [
    { id: "view", labelKey: "archive.viewArchive" },
    { id: "create", labelKey: "archive.createZip" },
  ];

  const hasArchive = entries !== null && stats !== null && buffer !== null;

  return (
    <Layout>
      <div className="flex flex-col h-full p-5 gap-5 overflow-hidden">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">
              {t("archive.title")}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {t("archive.desc")}
            </p>
          </div>
          <Badge
            variant="outline"
            className="gap-1.5 text-xs border-border/50 text-muted-foreground"
          >
            <PackageOpen className="w-3 h-3" />
            {t("archive.zipBrowserNative")}
          </Badge>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-lg bg-muted/30 border border-border/30 w-fit">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              data-ocid={`archives.${tab.id}_tab`}
              className={cn(
                "px-4 py-1.5 rounded-md text-sm font-medium transition-smooth",
                activeTab === tab.id
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          {activeTab === "view" ? (
            <motion.div
              key="view"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-4 flex-1 min-h-0"
            >
              {!hasArchive ? (
                /* Drop zone to load a ZIP */
                <button
                  type="button"
                  data-ocid="archives.view_dropzone"
                  data-drag={dragging ? "true" : "false"}
                  className={cn(
                    "flex-1 flex flex-col items-center justify-center gap-5 rounded-2xl border-2 border-dashed border-border/50 cursor-pointer transition-smooth relative",
                    "bg-card/20 backdrop-blur-sm",
                    "hover:border-primary/50 hover:bg-primary/5",
                    dragging && "border-primary bg-primary/10 scale-[1.005]",
                    "min-h-[320px]",
                  )}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  onClick={handleBrowse}
                  aria-label={t("archive.openZipTitle")}
                >
                  <div className="flex flex-col items-center gap-4 text-center p-8 pointer-events-none select-none">
                    <div className="w-16 h-16 rounded-2xl glass flex items-center justify-center shadow-glass">
                      <Archive className="w-8 h-8 text-primary/80" />
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xl font-display font-semibold text-foreground">
                        {t("archive.openZipTitle")}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {t("archive.openZipDesc")}
                      </p>
                      <p className="text-xs text-muted-foreground/60">
                        {t("archive.openZipPrivacy")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary/80 text-primary-foreground text-sm font-medium shadow-glass">
                      <Plus className="w-3.5 h-3.5" />
                      {t("archive.browseZipButton")}
                    </div>
                  </div>
                  {loading && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-background/60 backdrop-blur-sm">
                      <span className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                    </div>
                  )}
                </button>
              ) : (
                <div className="flex flex-col gap-4 flex-1 min-h-0 rounded-2xl bg-card/30 border border-border/40 p-5 backdrop-blur-sm">
                  <ArchiveToolbar
                    archiveName={archiveName}
                    stats={stats}
                    onExtractAll={handleExtractAll}
                    onClose={handleClose}
                    isExtracting={extractingAll}
                  />
                  <div className="flex-1 min-h-0">
                    <ArchiveViewer entries={entries} buffer={buffer} />
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="create"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="flex-1 min-h-0 rounded-2xl bg-card/30 border border-border/40 p-5 backdrop-blur-sm"
            >
              <CreateZipPanel t={t} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
