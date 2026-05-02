import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { Download, FileText, Trash2, Upload } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

interface RenameFile {
  id: string;
  originalName: string;
  file: File;
}

/** Strip filesystem-reserved characters from a filename segment */
function sanitizeSegment(segment: string): string {
  // Remove/replace: : * ? / \ | < > and control characters
  // biome-ignore lint/suspicious/noControlCharactersInRegex: intentionally stripping ASCII control chars 0-31
  return segment.replace(/[:*?/\\|<>]/g, "_").replace(/[\u0000-\u001f]/g, "");
}

function buildNewName(
  original: string,
  prefix: string,
  suffix: string,
  findStr: string,
  replaceStr: string,
  useSeq: boolean,
  index: number,
): string {
  const dotIdx = original.lastIndexOf(".");
  const base = dotIdx !== -1 ? original.slice(0, dotIdx) : original;
  const ext = dotIdx !== -1 ? original.slice(dotIdx) : "";

  let name = base;
  if (findStr) name = name.replaceAll(findStr, replaceStr);
  const seqPart = useSeq ? `${String(index + 1).padStart(2, "0")}_` : "";
  // Sanitize each user-supplied part and the combined result
  const rawName = `${seqPart}${sanitizeSegment(prefix)}${sanitizeSegment(name)}${sanitizeSegment(suffix)}`;
  return `${rawName || "_"}${ext}`;
}

export function BatchRenamePage() {
  const { t } = useTranslation();
  const [files, setFiles] = useState<RenameFile[]>([]);
  const [prefix, setPrefix] = useState("");
  const [suffix, setSuffix] = useState("");
  const [findStr, setFindStr] = useState("");
  const [replaceStr, setReplaceStr] = useState("");
  const [useSeq, setUseSeq] = useState(false);
  const [dragging, setDragging] = useState(false);

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    setFiles((prev) => {
      const existing = new Set(prev.map((f) => f.id));
      const newEntries: RenameFile[] = arr
        .filter((f) => !existing.has(`${f.name}-${f.size}-${f.lastModified}`))
        .map((f) => ({
          id: `${f.name}-${f.size}-${f.lastModified}`,
          originalName: f.name,
          file: f,
        }));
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
    input.onchange = (e) => {
      const f = (e.target as HTMLInputElement).files;
      if (f) addFiles(f);
    };
    input.click();
  };

  const removeFile = (id: string) =>
    setFiles((prev) => prev.filter((f) => f.id !== id));

  const downloadAll = async () => {
    if (!files.length) return;
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    files.forEach((entry, i) => {
      const newName = buildNewName(
        entry.originalName,
        prefix,
        suffix,
        findStr,
        replaceStr,
        useSeq,
        i,
      );
      zip.file(newName, entry.file);
    });
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "renamed-files.zip";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${files.length} files renamed and downloaded`);
  };

  return (
    <Layout>
      <div
        className="flex flex-col gap-6 p-6 max-w-5xl mx-auto"
        data-ocid="batch-rename.page"
      >
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            {t("proTools.batchRename.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("proTools.batchRename.desc")}
          </p>
        </div>

        {/* Drop zone */}
        <button
          type="button"
          data-ocid="batch-rename.dropzone"
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          className={cn(
            "relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed cursor-pointer transition-smooth min-h-[180px] w-full",
            "bg-card/30 backdrop-blur-sm",
            dragging
              ? "border-primary bg-primary/10 scale-[1.01]"
              : "border-border/50 hover:border-primary/50 hover:bg-primary/5",
          )}
          onClick={handleBrowse}
          aria-label={t("proTools.batchRename.dropFiles")}
        >
          <Upload className="w-8 h-8 text-primary/70" />
          <div className="text-center">
            <p className="font-medium text-foreground">
              {t("proTools.batchRename.dropFiles")}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("proTools.batchRename.orClickBrowse")}
            </p>
          </div>
        </button>

        {/* Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-card/40 border border-border/40">
          <div className="space-y-1.5">
            <Label
              htmlFor="br-prefix"
              className="text-xs text-muted-foreground"
            >
              {t("proTools.batchRename.prefix")}
            </Label>
            <Input
              id="br-prefix"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="e.g. project_"
              className="bg-background/50"
              data-ocid="batch-rename.prefix.input"
            />
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="br-suffix"
              className="text-xs text-muted-foreground"
            >
              {t("proTools.batchRename.suffix")}
            </Label>
            <Input
              id="br-suffix"
              value={suffix}
              onChange={(e) => setSuffix(e.target.value)}
              placeholder="e.g. _v2"
              className="bg-background/50"
              data-ocid="batch-rename.suffix.input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="br-find" className="text-xs text-muted-foreground">
              {t("proTools.batchRename.find")}
            </Label>
            <Input
              id="br-find"
              value={findStr}
              onChange={(e) => setFindStr(e.target.value)}
              placeholder="text to find"
              className="bg-background/50"
              data-ocid="batch-rename.find.input"
            />
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="br-replace"
              className="text-xs text-muted-foreground"
            >
              {t("proTools.batchRename.replaceWith")}
            </Label>
            <Input
              id="br-replace"
              value={replaceStr}
              onChange={(e) => setReplaceStr(e.target.value)}
              placeholder="replacement"
              className="bg-background/50"
              data-ocid="batch-rename.replace.input"
            />
          </div>
          <div className="flex items-center gap-3 col-span-full">
            <Switch
              checked={useSeq}
              onCheckedChange={setUseSeq}
              id="br-seq"
              data-ocid="batch-rename.sequence.switch"
            />
            <Label htmlFor="br-seq" className="text-sm cursor-pointer">
              {t("proTools.batchRename.sequenceLabel")}
            </Label>
          </div>
        </div>

        {/* File table */}
        {files.length > 0 ? (
          <div className="rounded-xl border border-border/40 overflow-hidden bg-card/20">
            <Table>
              <TableHeader>
                <TableRow className="border-border/40 hover:bg-transparent">
                  <TableHead className="text-xs text-muted-foreground">
                    #
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground">
                    {t("proTools.batchRename.originalName")}
                  </TableHead>
                  <TableHead className="text-xs text-muted-foreground">
                    {t("proTools.batchRename.newNamePreview")}
                  </TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {files.map((entry, i) => {
                  const newName = buildNewName(
                    entry.originalName,
                    prefix,
                    suffix,
                    findStr,
                    replaceStr,
                    useSeq,
                    i,
                  );
                  const changed = newName !== entry.originalName;
                  return (
                    <TableRow
                      key={entry.id}
                      className="border-border/30 hover:bg-white/3"
                      data-ocid={`batch-rename.item.${i + 1}`}
                    >
                      <TableCell className="text-xs text-muted-foreground w-10">
                        {i + 1}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-foreground max-w-[200px] truncate">
                        {entry.originalName}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "font-mono text-xs max-w-[240px] truncate",
                          changed
                            ? "text-primary font-semibold"
                            : "text-muted-foreground",
                        )}
                      >
                        {newName}
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => removeFile(entry.id)}
                          className="p-1 rounded text-muted-foreground hover:text-destructive transition-colors"
                          aria-label="Remove file"
                          data-ocid={`batch-rename.delete_button.${i + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div
            className="flex flex-col items-center justify-center gap-3 py-12 text-center rounded-xl border border-border/30 bg-card/10"
            data-ocid="batch-rename.empty_state"
          >
            <FileText className="w-10 h-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              {t("proTools.batchRename.noFilesYet")}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {files.length}{" "}
            {files.length !== 1
              ? t("proTools.batchRename.filesReady_other").replace(
                  "{{count}}",
                  String(files.length),
                )
              : t("proTools.batchRename.filesReady_one").replace(
                  "{{count}}",
                  "1",
                )}
          </p>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFiles([])}
              disabled={!files.length}
              data-ocid="batch-rename.clear.button"
              className="text-sm"
            >
              {t("proTools.batchRename.clearAll")}
            </Button>
            <Button
              type="button"
              onClick={downloadAll}
              disabled={!files.length}
              data-ocid="batch-rename.download.button"
              className="gap-2 text-sm"
            >
              <Download className="w-4 h-4" />
              {t("proTools.batchRename.downloadZip")}
            </Button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
