import { Layout } from "@/components/layout/Layout";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/hooks/useTranslation";
import { CATEGORY_EXTENSIONS } from "@/types";
import { Film, Zap } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { VideoEditor } from "./VideoEditor";

interface LoadedVideo {
  file: File;
  src: string;
}

const MAX_VIDEO_MB = 500;

function VideoDropZone({
  onLoad,
  t,
}: {
  onLoad: (v: LoadedVideo) => void;
  t: (key: string) => string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const loadFile = useCallback(
    (file: File) => {
      const ext = (file.name.split(".").pop() ?? "").toLowerCase();
      if (!CATEGORY_EXTENSIONS.video.includes(ext)) {
        toast.error(`Unsupported format: .${ext}. Use MP4 or WEBM.`);
        return;
      }
      const sizeMB = file.size / (1024 * 1024);
      if (sizeMB > MAX_VIDEO_MB) {
        toast.error(
          `File too large (${sizeMB.toFixed(0)} MB). Max ${MAX_VIDEO_MB} MB.`,
        );
        return;
      }
      const src = URL.createObjectURL(file);
      onLoad({ file, src });
    },
    [onLoad],
  );

  const handleDrop = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) loadFile(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
  };

  return (
    <button
      type="button"
      data-ocid="video.dropzone"
      onDrop={handleDrop}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onClick={() => inputRef.current?.click()}
      className={[
        "group relative flex flex-col items-center justify-center gap-6 rounded-2xl border-2 border-dashed cursor-pointer min-h-[360px] w-full",
        "transition-smooth bg-card/20 backdrop-blur-sm",
        dragging
          ? "border-primary bg-primary/10 scale-[1.01]"
          : "border-border/50 hover:border-primary/50 hover:bg-primary/5",
      ].join(" ")}
      aria-label={t("video.dropTitle")}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".mp4,.webm,video/*"
        className="sr-only"
        onChange={handleChange}
        data-ocid="video.file_input"
      />

      <div className="flex flex-col items-center gap-5 text-center p-8 pointer-events-none select-none">
        {/* Icon cluster */}
        <div className="relative">
          <div className="w-20 h-20 rounded-2xl glass shadow-glass-elevated flex items-center justify-center group-hover:shadow-glass transition-smooth">
            <Film className="w-10 h-10 text-primary/80 group-hover:text-primary transition-colors" />
          </div>
          <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-primary flex items-center justify-center shadow-glass">
            <Zap className="w-3 h-3 text-primary-foreground" />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-2xl font-display font-bold text-foreground">
            {t("video.dropTitle")}
          </p>
          <p className="text-sm text-muted-foreground max-w-xs">
            {t("video.dropDesc")}
          </p>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {CATEGORY_EXTENSIONS.video.map((ext) => (
              <Badge
                key={ext}
                variant="secondary"
                className="text-[11px] uppercase"
              >
                .{ext}
              </Badge>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary/80 text-primary-foreground text-sm font-medium shadow-glass group-hover:bg-primary transition-smooth">
          <Film className="w-4 h-4" />
          <span>{t("video.browseButton")}</span>
        </div>
      </div>
    </button>
  );
}

export function VideoPage() {
  const { t } = useTranslation();
  const [loaded, setLoaded] = useState<LoadedVideo | null>(null);

  const handleLoad = useCallback(
    (v: LoadedVideo) => {
      // Revoke previous object URL if any
      if (loaded) {
        URL.revokeObjectURL(loaded.src);
      }
      setLoaded(v);
      toast.success(`${v.file.name} opened`);
    },
    [loaded],
  );

  const handleClose = useCallback(() => {
    if (loaded) URL.revokeObjectURL(loaded.src);
    setLoaded(null);
  }, [loaded]);

  return (
    <Layout>
      <div
        className="p-5 md:p-6 h-full flex flex-col gap-5"
        data-ocid="video.page"
      >
        {/* Page header */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl glass flex items-center justify-center shadow-glass">
            <Film className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-foreground leading-none">
              {t("video.title")}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("video.subtitle")}
            </p>
          </div>
          <div className="ml-auto" />
        </div>

        {/* Main content */}
        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none">
          {loaded ? (
            <VideoEditor
              file={loaded.file}
              src={loaded.src}
              onClose={handleClose}
            />
          ) : (
            <VideoDropZone onLoad={handleLoad} t={t} />
          )}
        </div>
      </div>
    </Layout>
  );
}
