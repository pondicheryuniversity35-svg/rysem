import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import type { FileCategory, FileEntry } from "@/types";
import { CATEGORY_EXTENSIONS } from "@/types";
import { CloudUpload, Upload } from "lucide-react";
import { useCallback } from "react";
import { toast } from "sonner";

interface DropZoneProps {
  category?: FileCategory;
  className?: string;
}

function detectCategory(ext: string): FileCategory {
  for (const [cat, exts] of Object.entries(CATEGORY_EXTENSIONS) as [
    FileCategory,
    string[],
  ][]) {
    if (exts.includes(ext.toLowerCase())) return cat;
  }
  return "code";
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function DropZone({ category, className }: DropZoneProps) {
  const { t } = useTranslation();
  const { addFile } = useAppStore();

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files);
      for (const file of fileArray) {
        try {
          const ext = file.name.split(".").pop() ?? "";
          const detectedCat = category ?? detectCategory(ext);
          const dataUrl = await readFileAsDataURL(file);
          const entry: FileEntry = {
            id: `${file.name}-${file.lastModified}-${file.size}`,
            name: file.name,
            size: file.size,
            format: ext.toLowerCase(),
            category: detectedCat,
            dataUrl,
            lastModified: file.lastModified,
            metadata: { type: file.type },
          };
          addFile(entry);
          toast.success(`${file.name} loaded`);
        } catch {
          toast.error(`Failed to load ${file.name}`);
        }
      }
    },
    [addFile, category],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setAttribute("data-drag", "false");
      processFiles(e.dataTransfer.files);
    },
    [processFiles],
  );

  const handleDragOver = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setAttribute("data-drag", "true");
  };

  const handleDragLeave = (e: React.DragEvent<HTMLButtonElement>) => {
    e.currentTarget.setAttribute("data-drag", "false");
  };

  const handleClick = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    if (category) {
      const exts = CATEGORY_EXTENSIONS[category];
      input.accept = exts.map((e) => `.${e}`).join(",");
    }
    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files) processFiles(files);
    };
    input.click();
  };

  return (
    <button
      type="button"
      data-ocid="dropzone"
      data-drag="false"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={handleClick}
      className={cn(
        "group relative flex flex-col items-center justify-center gap-5 rounded-2xl border-2 border-dashed border-border/50 cursor-pointer w-full",
        "bg-card/20 backdrop-blur-sm transition-smooth",
        "hover:border-primary/50 hover:bg-primary/5",
        "[&[data-drag=true]]:border-primary [&[data-drag=true]]:bg-primary/10 [&[data-drag=true]]:scale-[1.01]",
        "min-h-[320px]",
        className,
      )}
      aria-label="Drop files or click to browse"
    >
      <div className="flex flex-col items-center gap-4 text-center p-8 pointer-events-none select-none">
        <div className="w-16 h-16 rounded-2xl glass flex items-center justify-center shadow-glass group-hover:shadow-glass-elevated transition-smooth">
          <CloudUpload className="w-8 h-8 text-primary/80 group-hover:text-primary transition-colors" />
        </div>
        <div className="space-y-1.5">
          <p className="text-xl font-display font-semibold text-foreground">
            {t("dropzone.title")}
          </p>
          <p className="text-sm text-muted-foreground">
            {t("dropzone.subtitle")}
          </p>
          <p className="text-xs text-muted-foreground/60">
            {t("dropzone.hint")}
          </p>
        </div>
        <div className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary/80 text-primary-foreground text-sm font-medium shadow-glass transition-smooth group-hover:bg-primary">
          <Upload className="w-3.5 h-3.5" />
          <span>Browse Files</span>
        </div>
      </div>
    </button>
  );
}
