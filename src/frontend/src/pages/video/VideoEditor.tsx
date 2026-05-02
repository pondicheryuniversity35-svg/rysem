import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Camera, Download, Film, Info, Scissors } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { VideoPlayer, type VideoPlayerHandle } from "./VideoPlayer";
import {
  type VideoMetadata,
  captureFrame,
  captureThumbnailAt,
  downloadBlob,
  formatFileSize,
  formatTime,
  getVideoMetadata,
  trimVideo,
} from "./videoUtils";

interface VideoEditorProps {
  file: File;
  src: string;
  onClose: () => void;
}

export function VideoEditor({ file, src, onClose }: VideoEditorProps) {
  const playerRef = useRef<VideoPlayerHandle>(null);
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [thumbOffset, setThumbOffset] = useState(0);

  // Trim state
  const [trimStart, setTrimStart] = useState("0");
  const [trimEnd, setTrimEnd] = useState("");
  const [trimming, setTrimming] = useState(false);
  const [trimProgress, setTrimProgress] = useState(0);

  const handleMetadataLoaded = useCallback(
    (el: HTMLVideoElement) => {
      const meta = getVideoMetadata(el, file);
      setMetadata(meta);
      setTrimEnd(String(Math.floor(meta.durationSec)));
      // Auto-capture thumbnail at 1s
      captureThumbnailAt(el, Math.min(1, meta.durationSec * 0.1))
        .then(setThumbnail)
        .catch(() => {});
    },
    [file],
  );

  const handleTimeUpdate = useCallback((t: number) => {
    setThumbOffset(t);
  }, []);

  const handleCaptureThumbnail = useCallback(async () => {
    const v = playerRef.current?.videoEl;
    if (!v) return;
    try {
      const dataUrl = await captureThumbnailAt(
        v,
        playerRef.current?.currentTime ?? 0,
      );
      setThumbnail(dataUrl);
      toast.success("Thumbnail updated from current frame");
    } catch (err) {
      console.error("[VideoEditor] captureThumbnail failed:", err);
      toast.error(
        err instanceof Error ? err.message : "Failed to capture thumbnail",
      );
    }
  }, []);

  const handleExportFrame = useCallback(async () => {
    const v = playerRef.current?.videoEl;
    if (!v) return;
    try {
      const blob = await captureFrame(v);
      const ext = file.name.replace(/\.[^.]+$/, "");
      downloadBlob(
        blob,
        `${ext}_frame_${Math.floor(playerRef.current?.currentTime ?? 0)}s.png`,
      );
      toast.success("Frame exported as PNG");
    } catch (err) {
      console.error("[VideoEditor] exportFrame failed:", err);
      toast.error(err instanceof Error ? err.message : "Frame export failed");
    }
  }, [file]);

  const handleTrim = useCallback(async () => {
    const v = playerRef.current?.videoEl;
    if (!v) {
      toast.error("Video not ready");
      return;
    }
    const start = Number.parseFloat(trimStart);
    const end = Number.parseFloat(trimEnd);
    if (Number.isNaN(start) || Number.isNaN(end) || start >= end) {
      toast.error("Invalid trim range");
      return;
    }
    if (metadata && end > metadata.durationSec) {
      toast.error(
        `End time exceeds video duration (${formatTime(metadata.durationSec)})`,
      );
      return;
    }

    setTrimming(true);
    setTrimProgress(0);

    try {
      const blob = await trimVideo(
        v,
        { startTime: start, endTime: end },
        setTrimProgress,
      );
      const baseName = file.name.replace(/\.[^.]+$/, "");
      downloadBlob(
        blob,
        `${baseName}_trim_${Math.floor(start)}-${Math.floor(end)}s.webm`,
      );
      toast.success("Trim exported as WEBM");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Trim failed");
    } finally {
      setTrimming(false);
      setTrimProgress(0);
    }
  }, [file, trimStart, trimEnd, metadata]);

  const handleConvert = useCallback(async () => {
    const v = playerRef.current?.videoEl;
    if (!v || !metadata) {
      toast.error("Video not ready");
      return;
    }
    // Both conversions (mp4->webm, webm->anything) produce WEBM via MediaRecorder
    setTrimming(true);
    setTrimProgress(0);
    try {
      const blob = await trimVideo(
        v,
        { startTime: 0, endTime: metadata.durationSec },
        setTrimProgress,
      );
      const baseName = file.name.replace(/\.[^.]+$/, "");
      downloadBlob(blob, `${baseName}_converted.webm`);
      toast.success(
        "Converted to WEBM (browser limitation: MP4 encoding not supported)",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Conversion failed");
    } finally {
      setTrimming(false);
      setTrimProgress(0);
    }
  }, [file, metadata]);

  const handleWebStreamingPreset = useCallback(async () => {
    const v = playerRef.current?.videoEl;
    if (!v || !metadata) return;
    setTrimming(true);
    setTrimProgress(0);
    try {
      const blob = await trimVideo(
        v,
        { startTime: 0, endTime: metadata.durationSec },
        setTrimProgress,
      );
      downloadBlob(blob, `${file.name.replace(/\.[^.]+$/, "")}_web.webm`);
      toast.success("Exported as WEBM (Web Streaming preset)");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed");
    } finally {
      setTrimming(false);
      setTrimProgress(0);
    }
  }, [file, metadata]);

  return (
    <div className="flex flex-col gap-4 h-full" data-ocid="video.editor">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="font-display font-semibold text-foreground truncate">
            {file.name}
          </h2>
          <p className="text-xs text-muted-foreground">
            {formatFileSize(file.size)}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onClose}
          data-ocid="video.close_button"
        >
          Close
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-4 flex-1 min-h-0">
        {/* Left: Player */}
        <div className="flex flex-col gap-3">
          <VideoPlayer
            ref={playerRef}
            src={src}
            className="w-full aspect-video"
            onMetadataLoaded={handleMetadataLoaded}
            onTimeUpdate={handleTimeUpdate}
          />

          {/* Thumbnail strip */}
          {thumbnail && (
            <div className="flex items-center gap-3 p-3 rounded-xl glass-sm">
              <img
                src={thumbnail}
                alt="Video thumbnail"
                className="w-20 h-12 rounded-lg object-cover border border-border/40"
              />
              <div className="flex-1 space-y-1">
                <p className="text-xs font-medium text-foreground">Thumbnail</p>
                <p className="text-[11px] text-muted-foreground">
                  Seeked at {formatTime(thumbOffset)}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={handleCaptureThumbnail}
                data-ocid="video.capture_thumbnail_button"
                className="text-xs"
              >
                <Camera className="w-3.5 h-3.5 mr-1.5" />
                Update
              </Button>
            </div>
          )}
        </div>

        {/* Right: Tools panel */}
        <div className="flex flex-col gap-3 overflow-y-auto scrollbar-none">
          <Tabs defaultValue="trim" data-ocid="video.tools_tabs">
            <TabsList className="w-full grid grid-cols-4">
              <TabsTrigger value="trim" data-ocid="video.trim_tab">
                <Scissors className="w-3.5 h-3.5" />
              </TabsTrigger>
              <TabsTrigger value="convert" data-ocid="video.convert_tab">
                <Film className="w-3.5 h-3.5" />
              </TabsTrigger>
              <TabsTrigger value="frame" data-ocid="video.frame_tab">
                <Camera className="w-3.5 h-3.5" />
              </TabsTrigger>
              <TabsTrigger value="info" data-ocid="video.info_tab">
                <Info className="w-3.5 h-3.5" />
              </TabsTrigger>
            </TabsList>

            {/* Trim */}
            <TabsContent value="trim" className="space-y-4 pt-3">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-foreground">
                  Trim Video
                </h3>
                <p className="text-xs text-muted-foreground">
                  Set start and end time (seconds). Output will be WEBM.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="trim-start" className="text-xs">
                    Start (s)
                  </Label>
                  <Input
                    id="trim-start"
                    type="number"
                    min={0}
                    step={0.1}
                    value={trimStart}
                    onChange={(e) => setTrimStart(e.target.value)}
                    data-ocid="video.trim_start_input"
                    className="h-8 text-sm"
                    placeholder="0"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="trim-end" className="text-xs">
                    End (s)
                  </Label>
                  <Input
                    id="trim-end"
                    type="number"
                    min={0}
                    step={0.1}
                    value={trimEnd}
                    onChange={(e) => setTrimEnd(e.target.value)}
                    data-ocid="video.trim_end_input"
                    className="h-8 text-sm"
                    placeholder={
                      metadata ? String(Math.floor(metadata.durationSec)) : ""
                    }
                  />
                </div>
              </div>

              {trimming && (
                <div
                  className="space-y-1.5"
                  data-ocid="video.trim_loading_state"
                >
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Processing…</span>
                    <span>{Math.round(trimProgress)}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${trimProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <Button
                className="w-full"
                onClick={handleTrim}
                disabled={trimming}
                data-ocid="video.trim_button"
              >
                <Scissors className="w-4 h-4 mr-2" />
                {trimming ? "Trimming…" : "Export Trim"}
              </Button>

              <p className="text-[11px] text-muted-foreground/70 leading-relaxed">
                Uses MediaRecorder to capture playback between timestamps.
                Output is always WEBM.
              </p>
            </TabsContent>

            {/* Convert */}
            <TabsContent value="convert" className="space-y-4 pt-3">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-foreground">
                  Format Conversion
                </h3>
                <p className="text-xs text-muted-foreground">
                  Browser MP4 encoding is not supported — all outputs are WEBM.
                </p>
              </div>

              <div className="space-y-2">
                <div
                  className={cn(
                    "p-3 rounded-xl border border-border/40 bg-card/30 space-y-2",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">
                      Web Streaming
                    </span>
                    <Badge variant="secondary" className="text-[10px]">
                      WEBM
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Standard quality, optimised for streaming
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleWebStreamingPreset}
                    disabled={trimming || !metadata}
                    data-ocid="video.web_preset_button"
                    className="w-full"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    Export
                  </Button>
                </div>

                <div className="p-3 rounded-xl border border-border/40 bg-card/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">
                      Universal
                    </span>
                    <Badge variant="secondary" className="text-[10px]">
                      WEBM
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Full duration re-record. Browser cannot encode MP4 natively.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleConvert}
                    disabled={trimming || !metadata}
                    data-ocid="video.universal_preset_button"
                    className="w-full"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    Convert & Export
                  </Button>
                </div>
              </div>

              {trimming && (
                <div
                  className="space-y-1.5"
                  data-ocid="video.convert_loading_state"
                >
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Recording…</span>
                    <span>{Math.round(trimProgress)}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${trimProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </TabsContent>

            {/* Frame */}
            <TabsContent value="frame" className="space-y-4 pt-3">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-foreground">
                  Frame Extraction
                </h3>
                <p className="text-xs text-muted-foreground">
                  Export the current visible frame as a PNG image.
                </p>
              </div>

              {thumbnail && (
                <img
                  src={thumbnail}
                  alt="Current frame preview"
                  className="w-full rounded-xl border border-border/40 object-cover"
                />
              )}

              <div className="space-y-2">
                <Button
                  className="w-full"
                  onClick={handleExportFrame}
                  data-ocid="video.export_frame_button"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Export Current Frame
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleCaptureThumbnail}
                  data-ocid="video.set_thumbnail_button"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Set as Thumbnail
                </Button>
              </div>

              <p className="text-[11px] text-muted-foreground/70">
                Pause video at desired frame before exporting. Uses
                canvas.drawImage for pixel-perfect extraction.
              </p>
            </TabsContent>

            {/* Info */}
            <TabsContent value="info" className="space-y-3 pt-3">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-foreground">
                  File Metadata
                </h3>
              </div>
              {metadata ? (
                <div className="space-y-2" data-ocid="video.metadata_panel">
                  {[
                    { label: "File Name", value: metadata.name },
                    { label: "File Size", value: metadata.size },
                    { label: "Duration", value: metadata.duration },
                    { label: "Resolution", value: metadata.resolution },
                    { label: "Est. Framerate", value: metadata.estimatedFps },
                    {
                      label: "Format",
                      value:
                        file.name.split(".").pop()?.toUpperCase() ?? "Unknown",
                    },
                  ].map(({ label, value }) => (
                    <div
                      key={label}
                      className="flex items-start justify-between gap-2"
                    >
                      <span className="text-xs text-muted-foreground shrink-0">
                        {label}
                      </span>
                      <Separator orientation="vertical" className="h-auto" />
                      <span className="text-xs text-foreground text-right break-all">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Loading metadata…
                </p>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
