import { DropZone } from "@/components/common/DropZone";
import { Layout } from "@/components/layout/Layout";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/hooks/useTranslation";
import { useAppStore } from "@/store/useAppStore";
import type { FileEntry } from "@/types";
import { X } from "lucide-react";
import { motion } from "motion/react";
import { DataViewer } from "./DataViewer";

const DATA_FORMAT_KEYS = [
  { fmtKey: "data.fmt_csv", capKey: "data.cap_csv" },
  { fmtKey: "data.fmt_json", capKey: "data.cap_json" },
  { fmtKey: "data.fmt_xml", capKey: "data.cap_xml" },
  { fmtKey: "data.fmt_xls", capKey: "data.cap_xls" },
  { fmtKey: "data.fmt_conversions", capKey: "data.cap_conversions" },
  { fmtKey: "data.fmt_presets", capKey: "data.cap_presets" },
] as const;

const DATA_BADGE_FORMATS = ["JSON", "CSV", "TSV", "XML", "XLS", "XLSX"];

function DataFileTabs({
  files,
  activeId,
  onSelect,
  onClose,
}: {
  files: FileEntry[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
}) {
  if (files.length === 0) return null;
  return (
    <div
      data-ocid="data.file_tabs"
      className="flex items-center gap-1 px-4 py-2 bg-card/50 border-b border-border/40 overflow-x-auto scrollbar-none"
    >
      {files.map((f, i) => (
        <button
          key={f.id}
          type="button"
          data-ocid={`data.file_tab.${i + 1}`}
          onClick={() => onSelect(f.id)}
          className={`group flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-smooth max-w-[160px] ${
            activeId === f.id
              ? "bg-primary/20 text-primary border border-primary/30"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/30 border border-transparent"
          }`}
        >
          <span className="truncate">{f.name}</span>
          <Badge
            variant="outline"
            className="text-[10px] px-1 py-0 shrink-0 font-mono"
          >
            {f.format.toUpperCase()}
          </Badge>
          <button
            type="button"
            data-ocid={`data.file_tab_close.${i + 1}`}
            className="ml-0.5 shrink-0 opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity bg-transparent border-0 p-0 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onClose(f.id);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                onClose(f.id);
              }
            }}
            aria-label={`Close ${f.name}`}
          >
            <X className="w-3 h-3" />
          </button>
        </button>
      ))}
      <div className="ml-auto shrink-0">
        <DropZone
          category="data"
          className="min-h-0 border-dashed border border-border/30 bg-transparent rounded-lg px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/40 hover:text-primary transition-smooth"
        />
      </div>
    </div>
  );
}

export function DataPage() {
  const { t } = useTranslation();
  const openFiles = useAppStore((s) => s.openFiles);
  const activeFileId = useAppStore((s) => s.activeFileId);
  const setActiveFile = useAppStore((s) => s.setActiveFile);
  const removeFile = useAppStore((s) => s.removeFile);

  const dataFiles = openFiles.filter((f) => f.category === "data");
  const activeFile =
    dataFiles.find((f) => f.id === activeFileId) ?? dataFiles[0] ?? null;

  return (
    <Layout>
      <div className="flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-card/50 border-b border-border/40">
          <div>
            <h1 className="text-xl font-display font-semibold text-foreground">
              {t("data.title")}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("data.desc")}
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {DATA_BADGE_FORMATS.map((fmt) => (
              <Badge
                key={fmt}
                variant="secondary"
                className="text-[10px] font-mono px-1.5 py-0.5"
              >
                {fmt}
              </Badge>
            ))}
          </div>
        </div>

        {/* File tabs (when files are open) */}
        {dataFiles.length > 0 && (
          <DataFileTabs
            files={dataFiles}
            activeId={activeFile?.id ?? null}
            onSelect={setActiveFile}
            onClose={removeFile}
          />
        )}

        {/* Main content */}
        <div className="flex-1 overflow-hidden">
          {activeFile ? (
            <DataViewer key={activeFile.id} file={activeFile} />
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="h-full flex flex-col items-center justify-center p-8 gap-8"
              data-ocid="data.empty_state"
            >
              {/* Drop zone */}
              <div className="w-full max-w-xl">
                <DropZone category="data" className="min-h-[260px]" />
              </div>

              {/* Supported formats grid */}
              <div className="w-full max-w-xl">
                <p className="text-xs text-muted-foreground text-center mb-4 uppercase tracking-wider font-medium">
                  {t("common.supportedCapabilities")}
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {DATA_FORMAT_KEYS.map(({ fmtKey, capKey }) => (
                    <div
                      key={fmtKey}
                      className="p-3 rounded-xl bg-card/40 border border-border/30 hover:border-border/60 transition-smooth"
                    >
                      <p className="text-xs font-semibold font-mono text-primary mb-1">
                        {t(fmtKey)}
                      </p>
                      <p className="text-[11px] text-muted-foreground leading-tight">
                        {t(capKey)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Privacy note */}
              <p className="text-[11px] text-muted-foreground/60 flex items-center gap-1.5">
                <span>🔒</span>
                {t("data.localPrivacyNote")}
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </Layout>
  );
}
