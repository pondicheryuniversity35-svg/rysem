import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Archive, Download, FolderDown, Info, Trash2 } from "lucide-react";
import type { ZipStats } from "./archiveUtils";
import { formatBytes } from "./archiveUtils";

interface ArchiveToolbarProps {
  archiveName: string;
  stats: ZipStats;
  onExtractAll: () => void;
  onClose: () => void;
  isExtracting: boolean;
}

export function ArchiveToolbar({
  archiveName,
  stats,
  onExtractAll,
  onClose,
  isExtracting,
}: ArchiveToolbarProps) {
  return (
    <div className="flex flex-col gap-3">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-card/60 backdrop-blur-sm border border-border/50">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
            <Archive className="w-4.5 h-4.5 text-primary" />
          </div>
          <div className="min-w-0">
            <p
              className="text-sm font-medium text-foreground truncate font-display"
              title={archiveName}
            >
              {archiveName}
            </p>
            <p className="text-xs text-muted-foreground">
              {stats.fileCount} file{stats.fileCount !== 1 ? "s" : ""},{" "}
              {stats.folderCount} folder{stats.folderCount !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={onExtractAll}
            disabled={isExtracting || stats.fileCount === 0}
            data-ocid="archives.extract_all_button"
            className="gap-1.5 text-xs"
          >
            {isExtracting ? (
              <>
                <span className="w-3 h-3 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                Extracting…
              </>
            ) : (
              <>
                <FolderDown className="w-3.5 h-3.5" />
                Extract All
              </>
            )}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            data-ocid="archives.close_button"
            className="gap-1.5 text-xs text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Close
          </Button>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          {
            label: "Uncompressed",
            value: formatBytes(stats.totalUncompressed),
            icon: <Download className="w-3.5 h-3.5 text-chart-3" />,
          },
          {
            label: "Compressed",
            value: formatBytes(stats.totalCompressed),
            icon: <Archive className="w-3.5 h-3.5 text-primary" />,
          },
          {
            label: "Ratio",
            value: `${stats.compressionRatio.toFixed(1)}%`,
            icon: <Info className="w-3.5 h-3.5 text-chart-2" />,
          },
          {
            label: "Saved",
            value: formatBytes(
              Math.max(0, stats.totalUncompressed - stats.totalCompressed),
            ),
            icon: <Info className="w-3.5 h-3.5 text-chart-5" />,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card/40 border border-border/30"
          >
            {stat.icon}
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground leading-none mb-0.5">
                {stat.label}
              </p>
              <p className="text-sm font-medium text-foreground font-mono truncate">
                {stat.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      <Separator className="opacity-30" />
    </div>
  );
}
