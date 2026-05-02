import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import type { FileCategory, FileEntry } from "@/types";
import { CATEGORY_EXTENSIONS } from "@/types";
import { forwardRef } from "react";
import { toast } from "sonner";

interface FileUploadButtonProps {
  category?: FileCategory;
  className?: string;
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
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

export const FileUploadButton = forwardRef<
  HTMLInputElement,
  FileUploadButtonProps
>(({ category, className }, ref) => {
  const { addFile } = useAppStore();

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    for (const file of files) {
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
    // Reset input so same file can be re-selected
    e.target.value = "";
  };

  const accept = category
    ? CATEGORY_EXTENSIONS[category].map((e) => `.${e}`).join(",")
    : undefined;

  return (
    <input
      ref={ref}
      type="file"
      multiple
      accept={accept}
      onChange={handleChange}
      className={cn("hidden", className)}
      data-ocid="file.upload.input"
      aria-label="Open file"
    />
  );
});
FileUploadButton.displayName = "FileUploadButton";
