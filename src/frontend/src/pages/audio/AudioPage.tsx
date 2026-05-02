import { DropZone } from "@/components/common/DropZone";
import { Layout } from "@/components/layout/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useTranslation } from "@/hooks/useTranslation";
import { useAppStore } from "@/store/useAppStore";
import type { FileEntry } from "@/types";
import { CATEGORY_EXTENSIONS } from "@/types";
import { Music, Plus, X } from "lucide-react";
import { useCallback, useMemo, useRef } from "react";
import { toast } from "sonner";
import { AudioEditor } from "./AudioEditor";
import { formatFileSize } from "./audioUtils";

function FileTab({
  file,
  active,
  onSelect,
  onClose,
}: {
  file: FileEntry;
  active: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors min-w-0 flex-shrink-0 ${
        active
          ? "bg-primary/20 text-foreground border border-primary/40"
          : "bg-muted/30 text-muted-foreground hover:bg-muted/60 border border-transparent"
      }`}
      data-ocid="audio.file_tab"
    >
      <Music className="w-3.5 h-3.5 flex-shrink-0" />
      <span className="truncate max-w-[120px]">{file.name}</span>
      <span className="text-xs opacity-60 flex-shrink-0">
        {formatFileSize(file.size)}
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="opacity-0 group-hover:opacity-100 hover:text-destructive ml-1 transition-opacity"
        aria-label={`Close ${file.name}`}
        data-ocid="audio.close_file_button"
      >
        <X className="w-3 h-3" />
      </button>
    </button>
  );
}

export function AudioPage() {
  const { t } = useTranslation();
  const { openFiles, activeFileId, setActiveFile, removeFile, addFile } =
    useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const audioFiles = useMemo(
    () => openFiles.filter((f) => f.category === "audio"),
    [openFiles],
  );

  const activeAudio =
    audioFiles.find((f) => f.id === activeFileId) ?? audioFiles[0] ?? null;

  const hasFiles = audioFiles.length > 0;

  const handleAddFiles = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files ?? []);
      for (const file of files) {
        const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
        if (!CATEGORY_EXTENSIONS.audio.includes(ext)) {
          toast.error(`Unsupported format: ${ext}`);
          continue;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        addFile({
          id: `${file.name}-${file.lastModified}-${file.size}`,
          name: file.name,
          size: file.size,
          format: ext,
          category: "audio",
          dataUrl,
          lastModified: file.lastModified,
        });
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [addFile],
  );

  return (
    <Layout>
      <div className="flex flex-col h-full" data-ocid="audio.page">
        {hasFiles ? (
          <>
            {/* File tabs bar */}
            <div className="flex items-center gap-2 px-4 py-2 border-b border-border/40 bg-card/30 backdrop-blur-sm overflow-hidden">
              <ScrollArea className="flex-1">
                <div className="flex items-center gap-1.5 pb-0.5">
                  {audioFiles.map((file) => (
                    <FileTab
                      key={file.id}
                      file={file}
                      active={activeAudio?.id === file.id}
                      onSelect={() => setActiveFile(file.id)}
                      onClose={() => removeFile(file.id)}
                    />
                  ))}
                </div>
              </ScrollArea>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleAddFiles}
                className="flex-shrink-0 h-8 px-2 gap-1 text-xs text-muted-foreground hover:text-foreground"
                aria-label={t("audio.addFiles")}
                data-ocid="audio.add_files_button"
              >
                <Plus className="w-3.5 h-3.5" />
                {t("audio.add")}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept={CATEGORY_EXTENSIONS.audio.map((e) => `.${e}`).join(",")}
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* Toolbar row */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-border/30">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">{t("audio.title")}</span>
                <Badge variant="secondary" className="text-xs font-mono">
                  {audioFiles.length}{" "}
                  {audioFiles.length !== 1
                    ? t("audio.filesCount_other").replace(
                        "{{count}}",
                        String(audioFiles.length),
                      )
                    : t("audio.filesCount_one").replace("{{count}}", "1")}
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  for (const f of audioFiles) removeFile(f.id);
                }}
                className="text-xs text-muted-foreground hover:text-destructive"
                data-ocid="audio.clear_all_button"
              >
                {t("audio.clearAll")}
              </Button>
            </div>

            {/* Editor */}
            {activeAudio && (
              <div className="flex-1 overflow-auto">
                <AudioEditor files={audioFiles} activeFile={activeAudio} />
              </div>
            )}
          </>
        ) : (
          <div
            className="flex-1 flex flex-col items-center justify-center p-8 gap-6"
            data-ocid="audio.empty_state"
          >
            <div className="w-20 h-20 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-glass">
              <Music className="w-10 h-10 text-primary/70" />
            </div>
            <div className="text-center space-y-1.5">
              <h2 className="text-xl font-display font-semibold">
                {t("audio.title")}
              </h2>
              <p className="text-sm text-muted-foreground max-w-xs">
                {t("audio.desc")}
              </p>
            </div>
            <DropZone category="audio" className="w-full max-w-xl" />
            <p className="text-xs text-muted-foreground/60">
              {t("audio.supportedFormats")}
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
