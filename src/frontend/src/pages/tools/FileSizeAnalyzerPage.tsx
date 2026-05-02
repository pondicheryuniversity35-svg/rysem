import { Layout } from "@/components/layout/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import type { FileCategory } from "@/types";
import { CATEGORY_EXTENSIONS } from "@/types";
import { ArrowUpDown, Download, HardDrive, Upload } from "lucide-react";
import { useCallback, useState } from "react";

interface SizeFile {
  id: string;
  name: string;
  format: string;
  category: FileCategory;
  size: number;
}

type SortKey = "name" | "size" | "category";

function detectCategory(ext: string): FileCategory {
  for (const [cat, exts] of Object.entries(CATEGORY_EXTENSIONS) as [
    FileCategory,
    string[],
  ][]) {
    if (exts.includes(ext.toLowerCase())) return cat;
  }
  return "code";
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const CATEGORY_COLORS: Record<FileCategory, string> = {
  images: "bg-chart-1",
  documents: "bg-chart-2",
  data: "bg-chart-3",
  audio: "bg-chart-4",
  video: "bg-chart-5",
  archives: "bg-primary",
  code: "bg-accent",
};

export function FileSizeAnalyzerPage() {
  const { t } = useTranslation();
  const [files, setFiles] = useState<SizeFile[]>([]);
  const [sortKey, setSortKey] = useState<SortKey>("size");
  const [sortAsc, setSortAsc] = useState(false);
  const [dragging, setDragging] = useState(false);

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    setFiles((prev) => {
      const existing = new Set(prev.map((f) => f.id));
      const newEntries: SizeFile[] = arr
        .filter((f) => !existing.has(`${f.name}-${f.size}`))
        .map((f) => {
          const ext = f.name.split(".").pop() ?? "";
          return {
            id: `${f.name}-${f.size}`,
            name: f.name,
            format: ext.toLowerCase(),
            category: detectCategory(ext),
            size: f.size,
          };
        });
      return [...prev, ...newEntries];
    });
  }, []);

  const handleDrop = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const handleBrowse = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.onchange = (ev) => {
      const f = (ev.target as HTMLInputElement).files;
      if (f) addFiles(f);
    };
    input.click();
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((a) => !a);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const totalSize = files.reduce((s, f) => s + f.size, 0);

  const sorted = [...files].sort((a, b) => {
    let diff = 0;
    if (sortKey === "name") diff = a.name.localeCompare(b.name);
    else if (sortKey === "category")
      diff = a.category.localeCompare(b.category);
    else diff = a.size - b.size;
    return sortAsc ? diff : -diff;
  });

  // Category totals
  const catTotals = files.reduce<Record<string, number>>((acc, f) => {
    acc[f.category] = (acc[f.category] ?? 0) + f.size;
    return acc;
  }, {});

  const exportCsv = () => {
    const header =
      "Filename,Format,Category,Size (bytes),Size (human),Percentage\n";
    const rows = sorted
      .map((f) => {
        const pct = totalSize ? ((f.size / totalSize) * 100).toFixed(1) : "0";
        return `"${f.name}","${f.format}","${f.category}",${f.size},"${formatSize(f.size)}",${pct}%`;
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "file-size-analysis.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Layout>
      <div
        className="flex flex-col gap-6 p-6 max-w-5xl mx-auto"
        data-ocid="size-analyzer.page"
      >
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            {t("proTools.sizeAnalyzer.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("proTools.sizeAnalyzer.desc")}
          </p>
        </div>

        {/* Drop zone */}
        <button
          type="button"
          data-ocid="size-analyzer.dropzone"
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onClick={handleBrowse}
          aria-label={t("proTools.sizeAnalyzer.dropFiles")}
          className={cn(
            "flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed cursor-pointer transition-smooth min-h-[160px] w-full",
            "bg-card/30 backdrop-blur-sm",
            dragging
              ? "border-primary bg-primary/10 scale-[1.01]"
              : "border-border/50 hover:border-primary/50 hover:bg-primary/5",
          )}
        >
          <HardDrive className="w-8 h-8 text-primary/70" />
          <div className="text-center">
            <p className="font-medium text-foreground">
              {t("proTools.sizeAnalyzer.dropFiles")}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("proTools.sizeAnalyzer.dropFilesDesc")}
            </p>
          </div>
        </button>

        {files.length > 0 && (
          <>
            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl p-4 bg-card/40 border border-border/40 space-y-1">
                <p className="text-xs text-muted-foreground">
                  {t("proTools.sizeAnalyzer.totalFiles")}
                </p>
                <p className="text-xl font-display font-bold text-foreground">
                  {files.length}
                </p>
              </div>
              <div className="rounded-xl p-4 bg-card/40 border border-border/40 space-y-1">
                <p className="text-xs text-muted-foreground">
                  {t("proTools.sizeAnalyzer.totalSize")}
                </p>
                <p className="text-xl font-display font-bold text-foreground">
                  {formatSize(totalSize)}
                </p>
              </div>
              <div className="rounded-xl p-4 bg-card/40 border border-border/40 space-y-1">
                <p className="text-xs text-muted-foreground">
                  {t("proTools.sizeAnalyzer.largestFile")}
                </p>
                <p className="text-xl font-display font-bold text-foreground">
                  {formatSize(Math.max(...files.map((f) => f.size)))}
                </p>
              </div>
              <div className="rounded-xl p-4 bg-card/40 border border-border/40 space-y-1">
                <p className="text-xs text-muted-foreground">
                  {t("proTools.sizeAnalyzer.categories")}
                </p>
                <p className="text-xl font-display font-bold text-foreground">
                  {Object.keys(catTotals).length}
                </p>
              </div>
            </div>

            {/* Bar chart by category */}
            <div className="rounded-xl border border-border/40 bg-card/20 p-5 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                {t("proTools.sizeAnalyzer.sizeByCategory")}
              </h2>
              {Object.entries(catTotals)
                .sort(([, a], [, b]) => b - a)
                .map(([cat, sz]) => {
                  const pct = totalSize ? (sz / totalSize) * 100 : 0;
                  const barColor =
                    CATEGORY_COLORS[cat as FileCategory] ?? "bg-primary";
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span className="capitalize">{cat}</span>
                        <span>
                          {formatSize(sz)} · {pct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-500",
                            barColor,
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Table */}
            <div className="rounded-xl border border-border/40 overflow-hidden bg-card/20">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border/30">
                <p className="text-xs font-medium text-muted-foreground">
                  {sorted.length}{" "}
                  {t("proTools.sizeAnalyzer.filename").toLowerCase()}s
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={exportCsv}
                  className="gap-1.5 text-xs"
                  data-ocid="size-analyzer.export.button"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t("proTools.sizeAnalyzer.exportCsv")}
                </Button>
              </div>
              <Table>
                <TableHeader>
                  <TableRow className="border-border/30 hover:bg-transparent">
                    <TableHead>
                      <button
                        type="button"
                        onClick={() => toggleSort("name")}
                        className="flex items-center gap-1 text-xs hover:text-foreground transition-colors"
                      >
                        {t("proTools.sizeAnalyzer.filename")}{" "}
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      {t("proTools.sizeAnalyzer.format")}
                    </TableHead>
                    <TableHead>
                      <button
                        type="button"
                        onClick={() => toggleSort("category")}
                        className="flex items-center gap-1 text-xs hover:text-foreground transition-colors"
                      >
                        {t("proTools.sizeAnalyzer.category")}{" "}
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </TableHead>
                    <TableHead className="text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("size")}
                        className="flex items-center gap-1 text-xs hover:text-foreground transition-colors ml-auto"
                      >
                        {t("proTools.sizeAnalyzer.size")}{" "}
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </TableHead>
                    <TableHead className="text-right text-xs text-muted-foreground">
                      {t("proTools.sizeAnalyzer.percentOfTotal")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sorted.map((f, i) => {
                    const pct = totalSize
                      ? ((f.size / totalSize) * 100).toFixed(1)
                      : "0.0";
                    return (
                      <TableRow
                        key={f.id}
                        className="border-border/20 hover:bg-white/3"
                        data-ocid={`size-analyzer.item.${i + 1}`}
                      >
                        <TableCell className="font-mono text-xs text-foreground max-w-[220px] truncate">
                          {f.name}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className="text-xs uppercase font-mono"
                          >
                            {f.format}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground capitalize">
                          {f.category}
                        </TableCell>
                        <TableCell className="text-right text-xs font-mono text-foreground">
                          {formatSize(f.size)}
                        </TableCell>
                        <TableCell className="text-right text-xs text-muted-foreground">
                          {pct}%
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {/* Category totals */}
                  {Object.entries(catTotals).map(([cat, sz]) => (
                    <TableRow
                      key={`total-${cat}`}
                      className="border-border/20 bg-muted/20 font-semibold"
                    >
                      <TableCell
                        className="text-xs text-foreground capitalize"
                        colSpan={3}
                      >
                        {cat} — {t("proTools.sizeAnalyzer.total")}
                      </TableCell>
                      <TableCell className="text-right text-xs font-mono text-primary">
                        {formatSize(sz)}
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {totalSize
                          ? ((sz / totalSize) * 100).toFixed(1)
                          : "0.0"}
                        %
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}

        {files.length === 0 && (
          <div
            className="flex flex-col items-center justify-center gap-3 py-12 text-center rounded-xl border border-border/30 bg-card/10"
            data-ocid="size-analyzer.empty_state"
          >
            <Upload className="w-10 h-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              {t("proTools.sizeAnalyzer.noFilesYet")}
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
