import { DropZone } from "@/components/common/DropZone";
import { Layout } from "@/components/layout/Layout";
import { useTranslation } from "@/hooks/useTranslation";
import { useAppStore } from "@/store/useAppStore";
import { ImageIcon } from "lucide-react";
import { ImageEditor } from "./ImageEditor";

export function ImagePage() {
  const { t } = useTranslation();
  const openFiles = useAppStore((s) => s.openFiles);
  const activeFileId = useAppStore((s) => s.activeFileId);
  const removeFile = useAppStore((s) => s.removeFile);

  const imageFiles = openFiles.filter((f) => f.category === "images");
  const activeImage =
    imageFiles.find((f) => f.id === activeFileId) ?? imageFiles[0] ?? null;

  return (
    <Layout>
      <div className="h-full flex flex-col" data-ocid="image.page">
        {!activeImage ? (
          /* Empty / drop state */
          <div className="flex-1 flex flex-col items-center justify-center p-8 gap-6">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="w-14 h-14 rounded-2xl glass flex items-center justify-center shadow-glass">
                <ImageIcon className="w-7 h-7 text-primary/70" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-xl font-semibold text-foreground">
                  {t("image.title")}
                </h2>
                <p className="text-sm text-muted-foreground max-w-xs">
                  {t("image.desc")}
                </p>
              </div>
            </div>

            <DropZone
              category="images"
              className="max-w-lg w-full"
              data-ocid="image.dropzone"
            />

            {/* Supported formats badge strip */}
            <div className="flex flex-wrap gap-1.5 justify-center max-w-sm">
              {["JPG", "PNG", "WEBP", "BMP", "GIF", "SVG", "ICO", "TIFF"].map(
                (fmt) => (
                  <span
                    key={fmt}
                    className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-card/50 border border-border/40 text-muted-foreground"
                  >
                    {fmt}
                  </span>
                ),
              )}
            </div>
          </div>
        ) : (
          /* Editor state */
          <ImageEditor
            key={activeImage.id}
            dataUrl={activeImage.dataUrl}
            fileName={activeImage.name}
            onClose={() => removeFile(activeImage.id)}
          />
        )}
      </div>
    </Layout>
  );
}
