import { Layout } from "@/components/layout/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import { Copy, Download, Files, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

type MatchMode = "name" | "size" | "both";

interface DetectFile {
  id: string;
  name: string;
  size: number;
  file: File;
}

interface DuplicateGroup {
  key: string;
  files: DetectFile[];
  keepIds: Set<string>;
}

function buildGroups(files: DetectFile[], mode: MatchMode): DuplicateGroup[] {
  const map = new Map<string, DetectFile[]>();
  for (const f of files) {
    const key =
      mode === "name"
        ? f.name
        : mode === "size"
          ? String(f.size)
          : `${f.name}::${f.size}`;
    const existing = map.get(key) ?? [];
    map.set(key, [...existing, f]);
  }
  return Array.from(map.entries())
    .filter(([, group]) => group.length > 1)
    .map(([key, group]) => ({
      key,
      files: group,
      keepIds: new Set([group[0].id]),
    }));
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DuplicateDetectorPage() {
  const { t } = useTranslation();
  const [files, setFiles] = useState<DetectFile[]>([]);
  const [mode, setMode] = useState<MatchMode>("both");
  const [dragging, setDragging] = useState(false);
  const [keepMap, setKeepMap] = useState<Map<string, Set<string>>>(new Map());

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    setFiles((prev) => {
      const existing = new Set(prev.map((f) => f.id));
      const newEntries = arr
        .filter((f) => !existing.has(`${f.name}-${f.size}-${f.lastModified}`))
        .map(
          (f): DetectFile => ({
            id: `${f.name}-${f.size}-${f.lastModified}`,
            name: f.name,
            size: f.size,
            file: f,
          }),
        );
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

  const groups = useMemo(() => buildGroups(files, mode), [files, mode]);

  const getKeepSet = (groupKey: string, group: DuplicateGroup) =>
    keepMap.get(groupKey) ?? group.keepIds;

  const toggleKeep = (
    groupKey: string,
    fileId: string,
    groupFiles: DetectFile[],
  ) => {
    setKeepMap((prev) => {
      const current = prev.get(groupKey) ?? new Set([groupFiles[0].id]);
      const next = new Set(current);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return new Map(prev).set(groupKey, next);
    });
  };

  const totalDupes = groups.reduce((s, g) => s + g.files.length - 1, 0);
  const savedBytes = groups.reduce((s, g) => {
    const keep = getKeepSet(g.key, g).size;
    return s + g.files[0].size * (g.files.length - keep);
  }, 0);

  const downloadUniques = async () => {
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    const dupeIds = new Set(
      groups.flatMap((g) => {
        const keep = getKeepSet(g.key, g);
        return g.files.filter((f) => !keep.has(f.id)).map((f) => f.id);
      }),
    );
    const uniqueFiles = files.filter((f) => !dupeIds.has(f.id));
    if (!uniqueFiles.length) {
      toast.error("No unique files to keep — check your selections");
      return;
    }
    for (const f of uniqueFiles) zip.file(f.name, f.file);
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "unique-files.zip";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${uniqueFiles.length} unique files downloaded`);
  };

  return (
    <Layout>
      <div
        className="flex flex-col gap-6 p-6 max-w-4xl mx-auto"
        data-ocid="duplicate-detector.page"
      >
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            {t("proTools.duplicateDetector.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("proTools.duplicateDetector.desc")}
          </p>
        </div>

        {/* Drop zone */}
        <button
          type="button"
          data-ocid="duplicate-detector.dropzone"
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onClick={handleBrowse}
          aria-label={t("proTools.duplicateDetector.dropFiles")}
          className={cn(
            "flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed cursor-pointer transition-smooth min-h-[160px] w-full",
            "bg-card/30 backdrop-blur-sm",
            dragging
              ? "border-primary bg-primary/10 scale-[1.01]"
              : "border-border/50 hover:border-primary/50 hover:bg-primary/5",
          )}
        >
          <Copy className="w-8 h-8 text-primary/70" />
          <div className="text-center">
            <p className="font-medium text-foreground">
              {t("proTools.duplicateDetector.dropFiles")}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("proTools.duplicateDetector.dropFilesDesc")}
            </p>
          </div>
        </button>

        {/* Match mode */}
        <div className="flex items-center gap-6 p-4 rounded-xl bg-card/40 border border-border/40">
          <p className="text-sm font-medium text-foreground">
            {t("proTools.duplicateDetector.matchBy")}
          </p>
          <RadioGroup
            value={mode}
            onValueChange={(v) => setMode(v as MatchMode)}
            className="flex gap-6"
            data-ocid="duplicate-detector.mode.select"
          >
            {(["name", "size", "both"] as MatchMode[]).map((m) => (
              <div key={m} className="flex items-center gap-2">
                <RadioGroupItem
                  value={m}
                  id={`mode-${m}`}
                  data-ocid={`duplicate-detector.mode.${m}`}
                />
                <Label
                  htmlFor={`mode-${m}`}
                  className="text-sm capitalize cursor-pointer"
                >
                  {m}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </div>

        {/* Stats */}
        {files.length > 0 && (
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl p-4 bg-card/40 border border-border/40">
              <p className="text-xs text-muted-foreground">
                {t("proTools.duplicateDetector.totalFiles")}
              </p>
              <p className="text-xl font-display font-bold text-foreground">
                {files.length}
              </p>
            </div>
            <div className="rounded-xl p-4 bg-card/40 border border-border/40">
              <p className="text-xs text-muted-foreground">
                {t("proTools.duplicateDetector.duplicatesFoundCount")}
              </p>
              <p
                className={cn(
                  "text-xl font-display font-bold",
                  totalDupes > 0 ? "text-destructive" : "text-foreground",
                )}
              >
                {totalDupes}
              </p>
            </div>
            <div className="rounded-xl p-4 bg-card/40 border border-border/40">
              <p className="text-xs text-muted-foreground">
                {t("proTools.duplicateDetector.sizeSavings")}
              </p>
              <p className="text-xl font-display font-bold text-primary">
                {formatSize(savedBytes)}
              </p>
            </div>
          </div>
        )}

        {/* Duplicate groups */}
        {groups.length > 0 ? (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-foreground">
              {t("proTools.duplicateDetector.duplicateGroups")}
            </h2>
            {groups.map((group, gi) => {
              const keepSet = getKeepSet(group.key, group);
              return (
                <div
                  key={group.key}
                  className="rounded-xl border border-border/40 bg-card/20 overflow-hidden"
                  data-ocid={`duplicate-detector.group.${gi + 1}`}
                >
                  <div className="flex items-center gap-3 px-4 py-3 border-b border-border/30 bg-muted/20">
                    <Badge variant="destructive" className="text-xs">
                      {t("proTools.duplicateDetector.duplicateSet")}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {group.files.length} files — {group.key}
                    </span>
                  </div>
                  <div className="divide-y divide-border/20">
                    {group.files.map((f, fi) => {
                      const keeping = keepSet.has(f.id);
                      return (
                        <div
                          key={f.id}
                          className={cn(
                            "flex items-center gap-3 px-4 py-3 transition-colors",
                            keeping ? "bg-primary/5" : "opacity-60",
                          )}
                          data-ocid={`duplicate-detector.file.${gi + 1}.${fi + 1}`}
                        >
                          <Checkbox
                            checked={keeping}
                            onCheckedChange={() =>
                              toggleKeep(group.key, f.id, group.files)
                            }
                            aria-label={`Keep ${f.name}`}
                            data-ocid={`duplicate-detector.checkbox.${gi + 1}.${fi + 1}`}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-mono text-foreground truncate">
                              {f.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatSize(f.size)}
                            </p>
                          </div>
                          {keeping ? (
                            <Badge
                              variant="secondary"
                              className="text-xs text-primary"
                            >
                              {t("proTools.duplicateDetector.keep")}
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-xs text-destructive border-destructive/40"
                            >
                              {t("proTools.duplicateDetector.remove")}
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : files.length > 0 ? (
          <div
            className="flex flex-col items-center justify-center gap-3 py-10 text-center rounded-xl border border-border/30 bg-card/10"
            data-ocid="duplicate-detector.no_dupes_state"
          >
            <Files className="w-10 h-10 text-primary/40" />
            <p className="text-sm text-muted-foreground">
              {t("proTools.duplicateDetector.noDupesWithMode")}
            </p>
          </div>
        ) : (
          <div
            className="flex flex-col items-center justify-center gap-3 py-12 text-center rounded-xl border border-border/30 bg-card/10"
            data-ocid="duplicate-detector.empty_state"
          >
            <Files className="w-10 h-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              {t("proTools.duplicateDetector.noFilesYet")}
            </p>
          </div>
        )}

        {/* Actions */}
        {files.length > 0 && (
          <div className="flex items-center justify-between gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setFiles([]);
                setKeepMap(new Map());
              }}
              className="gap-2 text-sm"
              data-ocid="duplicate-detector.clear.button"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t("proTools.duplicateDetector.clearAll")}
            </Button>
            <Button
              type="button"
              onClick={downloadUniques}
              disabled={groups.length === 0}
              className="gap-2 text-sm"
              data-ocid="duplicate-detector.download.button"
            >
              <Download className="w-4 h-4" />
              {t("proTools.duplicateDetector.downloadUnique")}
            </Button>
          </div>
        )}
      </div>
    </Layout>
  );
}
