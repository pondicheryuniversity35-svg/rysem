import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import type { ExportPreset } from "@/types";
import {
  AlertCircle,
  Check,
  Download,
  Edit2,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { BatchItemEditorModal } from "./BatchItemEditorModal";
import { ImageToolbar } from "./ImageToolbar";
import type { EditState, ImageFormat } from "./imageUtils";
import {
  DEFAULT_EDIT_STATE,
  IMAGE_FORMATS,
  downloadDataUrl,
  estimateSizeFromDataUrl,
  formatBytes,
  stripExtension,
} from "./imageUtils";
import type { SmartSuggestion } from "./useImageEditor";
import { useImageEditor } from "./useImageEditor";

interface BatchItem {
  id: string;
  name: string;
  dataUrl: string;
  targetFormat: ImageFormat;
  quality: number;
  done: boolean;
  outputUrl?: string;
  editState: EditState;
}

interface ImageEditorProps {
  dataUrl: string;
  fileName: string;
  onClose?: () => void;
}

const DEFAULT_PRESETS: ExportPreset[] = [
  {
    id: "web",
    name: "Web Optimized",
    category: "images",
    format: "webp",
    options: { quality: 0.8 },
  },
  {
    id: "print",
    name: "Print Ready",
    category: "images",
    format: "png",
    options: { quality: 1 },
  },
  {
    id: "icon",
    name: "Icon",
    category: "images",
    format: "ico",
    options: { quality: 1, maxSize: 256 },
  },
  {
    id: "thumb",
    name: "Thumbnail",
    category: "images",
    format: "jpg",
    options: { quality: 0.75, width: 320 },
  },
];

function SuggestionBanner({
  suggestions,
  onDismiss,
}: { suggestions: SmartSuggestion[]; onDismiss: () => void }) {
  if (!suggestions.length) return null;
  return (
    <div
      data-ocid="image.suggestion_banner"
      className="flex items-start gap-3 px-4 py-3 rounded-xl bg-primary/10 border border-primary/25 text-sm"
    >
      <AlertCircle className="w-4 h-4 text-primary mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0 space-y-0.5">
        {suggestions.map((s) => (
          <p key={s.message} className="text-foreground/80">
            {s.message}
          </p>
        ))}
      </div>
      <button
        type="button"
        aria-label="Dismiss suggestions"
        onClick={onDismiss}
        className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  onChange,
  ocid,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  ocid: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs text-muted-foreground">{label}</Label>
        <span className="text-xs font-mono text-muted-foreground">
          {value > 0 ? `+${value}` : value}
        </span>
      </div>
      <Slider
        data-ocid={ocid}
        min={min}
        max={max}
        step={1}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        className="w-full"
      />
    </div>
  );
}

interface BatchItemRowProps {
  item: BatchItem;
  index: number;
  onEdit: (item: BatchItem) => void;
  onRemove: (id: string) => void;
  onFormatChange: (id: string, fmt: ImageFormat) => void;
}

const BatchItemRow = memo(function BatchItemRow({
  item,
  index,
  onEdit,
  onRemove,
  onFormatChange,
}: BatchItemRowProps) {
  const hasEdits =
    JSON.stringify(item.editState) !== JSON.stringify(DEFAULT_EDIT_STATE);
  return (
    <div
      data-ocid={`image.batch.item.${index + 1}`}
      className="p-2.5 rounded-lg bg-card/40 border border-border/40 space-y-2"
    >
      <div className="flex items-center gap-2.5">
        <div className="w-[80px] h-[80px] flex-shrink-0 rounded-md overflow-hidden bg-muted/40 border border-border/30 flex items-center justify-center">
          <img
            src={item.dataUrl}
            alt={item.name}
            style={{ objectFit: "contain", width: "100%", height: "100%" }}
            className="block"
          />
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <p className="text-xs text-foreground truncate min-w-0 font-medium">
            {item.name}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-ocid={`image.batch.edit_button.${index + 1}`}
              title="Edit this image"
              onClick={() => onEdit(item)}
              className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 transition-smooth"
            >
              <Edit2 className="w-3 h-3" />
              Edit
            </button>
            {item.done && (
              <span className="flex items-center gap-0.5 text-[10px] text-[var(--color-success)]">
                <Check className="w-3 h-3" /> Done
              </span>
            )}
          </div>
          {hasEdits && (
            <span className="text-[9px] text-primary/70 font-medium">
              ✦ Edits applied
            </span>
          )}
        </div>
        <button
          type="button"
          data-ocid={`image.batch.remove_button.${index + 1}`}
          onClick={() => onRemove(item.id)}
          className="text-muted-foreground hover:text-destructive transition-colors self-start"
          aria-label="Remove from batch"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        {IMAGE_FORMATS.map((f) => (
          <button
            type="button"
            key={f.value}
            data-ocid={`image.batch.format.${f.value}.${index + 1}`}
            onClick={() => onFormatChange(item.id, f.value)}
            className={cn(
              "px-1.5 py-0.5 rounded text-[10px] font-medium border transition-smooth",
              item.targetFormat === f.value
                ? "bg-primary/20 border-primary/50 text-primary"
                : "border-border/40 text-muted-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
});

export function ImageEditor({ dataUrl, fileName, onClose }: ImageEditorProps) {
  const {
    editState,
    zoom,
    dimensions,
    suggestions,
    canUndo,
    canRedo,
    isExporting,
    setBrightness,
    setContrast,
    setSaturation,
    rotateRight,
    rotateLeft,
    flipHorizontal,
    flipVertical,
    setResize,
    resetEdits,
    undo,
    redo,
    zoomIn,
    zoomOut,
    fitToCanvas,
    exportImage,
  } = useImageEditor(dataUrl);

  const { exportPresets, addPreset, removePreset } = useAppStore();
  const [targetFormat, setTargetFormat] = useState<ImageFormat>("webp");
  const [quality, setQuality] = useState(0.85);
  const [resizeW, setResizeW] = useState(dimensions.width || 0);
  const [resizeH, setResizeH] = useState(dimensions.height || 0);
  const [lockAspect, setLockAspect] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [newPresetName, setNewPresetName] = useState("");
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [batchProcessing, setBatchProcessing] = useState(false);
  const [editingBatchItem, setEditingBatchItem] = useState<BatchItem | null>(
    null,
  );
  const canvasAreaRef = useRef<HTMLDivElement>(null);

  // Combine default + user presets
  const allPresets = [
    ...DEFAULT_PRESETS,
    ...exportPresets.filter((p) => p.category === "images"),
  ];

  useEffect(() => {
    setResizeW(dimensions.width);
    setResizeH(dimensions.height);
  }, [dimensions]);

  const handleResizeW = useCallback(
    (val: number) => {
      if (!val) return;
      setResizeW(val);
      if (lockAspect && dimensions.width) {
        setResizeH(Math.round(val * (dimensions.height / dimensions.width)));
      }
    },
    [lockAspect, dimensions],
  );
  const handleResizeH = useCallback(
    (val: number) => {
      if (!val) return;
      setResizeH(val);
      if (lockAspect && dimensions.height) {
        setResizeW(Math.round(val * (dimensions.width / dimensions.height)));
      }
    },
    [lockAspect, dimensions],
  );

  const applyResize = useCallback(() => {
    if (resizeW && resizeH) setResize({ width: resizeW, height: resizeH });
  }, [resizeW, resizeH, setResize]);

  const handleExport = useCallback(async () => {
    try {
      const result = await exportImage(
        { format: targetFormat, quality },
        stripExtension(fileName),
      );
      if (result) {
        downloadDataUrl(result, `${stripExtension(fileName)}.${targetFormat}`);
        const size = estimateSizeFromDataUrl(result);
        toast.success(
          `Exported as ${targetFormat.toUpperCase()} · ${formatBytes(size)}`,
        );
      }
    } catch (err) {
      console.error("[ImageEditor] handleExport failed:", err);
      toast.error(
        err instanceof Error
          ? err.message
          : "Export failed — please check the image and try again",
      );
    }
  }, [exportImage, targetFormat, quality, fileName]);

  const applyPreset = useCallback(
    async (preset: ExportPreset) => {
      try {
        const fmt = preset.format as ImageFormat;
        const q = (preset.options.quality as number) ?? 0.9;
        const result = await exportImage(
          { format: fmt, quality: q },
          stripExtension(fileName),
        );
        if (result) {
          downloadDataUrl(result, `${stripExtension(fileName)}.${fmt}`);
          toast.success(`Exported with "${preset.name}" preset`);
        }
      } catch (err) {
        console.error("[ImageEditor] applyPreset failed:", err);
        toast.error(
          err instanceof Error ? err.message : "Preset export failed",
        );
      }
    },
    [exportImage, fileName],
  );

  const handleSavePreset = useCallback(() => {
    if (!newPresetName.trim()) return;
    const fmt = IMAGE_FORMATS.find((f) => f.value === targetFormat)!;
    addPreset({
      id: `custom-${Date.now()}`,
      name: newPresetName.trim(),
      category: "images",
      format: targetFormat,
      options: { quality, lossy: fmt.lossy },
    });
    setNewPresetName("");
    toast.success("Preset saved");
  }, [newPresetName, targetFormat, quality, addPreset]);

  // Batch: add files
  const handleBatchAdd = useCallback(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = "image/*,.svg";
    input.onchange = async (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (!files) return;
      for (const file of Array.from(files)) {
        const url = await new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result as string);
          r.onerror = rej;
          r.readAsDataURL(file);
        });
        setBatchItems((prev) => [
          ...prev,
          {
            id: `${file.name}-${file.lastModified}`,
            name: file.name,
            dataUrl: url,
            targetFormat: "webp",
            quality: 0.85,
            done: false,
            editState: DEFAULT_EDIT_STATE,
          },
        ]);
      }
    };
    input.click();
  }, []);

  const handleBatchConvertAll = useCallback(async () => {
    setBatchProcessing(true);
    const { applyEditsAndExport } = await import("./imageUtils");
    const updated = [...batchItems];
    let failCount = 0;
    for (let i = 0; i < updated.length; i++) {
      const item = updated[i];
      try {
        const out = await applyEditsAndExport(item.dataUrl, item.editState, {
          format: item.targetFormat,
          quality: item.quality,
        });
        const { downloadDataUrl: dl } = await import("./imageUtils");
        dl(out, `${stripExtension(item.name)}.${item.targetFormat}`);
        updated[i] = { ...item, done: true, outputUrl: out };
      } catch (err) {
        console.error(`[ImageEditor] batch item ${item.name} failed:`, err);
        failCount++;
        const msg = err instanceof Error ? err.message : "Unknown error";
        toast.error(`× ${item.name}: ${msg}`);
        updated[i] = { ...item, done: false };
      }
      await new Promise((r) => setTimeout(r, 80));
    }
    setBatchItems(updated);
    setBatchProcessing(false);
    const successCount = updated.length - failCount;
    if (successCount > 0) {
      toast.success(
        `Converted ${successCount} file(s)${
          failCount > 0 ? ` · ${failCount} failed` : ""
        }`,
      );
    } else {
      toast.error(`All ${failCount} file(s) failed to convert`);
    }
  }, [batchItems]);

  const isLossy =
    IMAGE_FORMATS.find((f) => f.value === targetFormat)?.lossy ?? false;

  // CSS filter for live preview
  const b = 1 + editState.brightness / 100;
  const c = 1 + editState.contrast / 100;
  const s = 1 + editState.saturation / 100;
  const cssFilter = `brightness(${b}) contrast(${c}) saturate(${s})`;
  const cssTransform = `
    rotate(${editState.rotation}deg)
    scaleX(${editState.flipH ? -1 : 1})
    scaleY(${editState.flipV ? -1 : 1})
    scale(${zoom})
  `;

  return (
    <div className="flex flex-col h-full" data-ocid="image.editor">
      {/* Top toolbar strip */}
      <div className="flex items-center gap-3 px-4 py-2 border-b border-border/50 bg-card/30 backdrop-blur-sm">
        <ImageToolbar
          zoom={zoom}
          canUndo={canUndo}
          canRedo={canRedo}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          onFitToCanvas={fitToCanvas}
          onRotateLeft={rotateLeft}
          onRotateRight={rotateRight}
          onFlipH={flipHorizontal}
          onFlipV={flipVertical}
          onUndo={undo}
          onRedo={redo}
        />
        <div className="flex-1" />
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
          <span>
            {dimensions.width}×{dimensions.height}
          </span>
        </div>
        <Button
          size="sm"
          data-ocid="image.export_button"
          onClick={handleExport}
          disabled={isExporting}
          className="gap-1.5 h-8 text-xs"
        >
          {isExporting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" />
          )}
          Export
        </Button>
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onClose}
            data-ocid="image.close_button"
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Canvas area */}
        <div
          ref={canvasAreaRef}
          data-ocid="image.canvas_target"
          className="flex-1 min-w-0 overflow-auto flex items-center justify-center bg-muted/20"
        >
          <div className="p-8">
            <img
              src={dataUrl}
              alt={fileName}
              draggable={false}
              style={{
                filter: cssFilter,
                transform: cssTransform,
                transformOrigin: "center",
                transition:
                  "transform 0.2s cubic-bezier(0.4,0,0.2,1), filter 0.2s",
                maxWidth: "none",
                display: "block",
                userSelect: "none",
              }}
              className="rounded-sm shadow-glass-elevated"
            />
          </div>
        </div>

        {/* Right panel */}
        <div className="w-72 flex-shrink-0 flex flex-col border-l border-border/50 bg-card/20 backdrop-blur-sm overflow-y-auto scrollbar-none">
          <div className="p-3 space-y-3">
            {showSuggestions && suggestions.length > 0 && (
              <SuggestionBanner
                suggestions={suggestions}
                onDismiss={() => setShowSuggestions(false)}
              />
            )}

            <Tabs defaultValue="convert" data-ocid="image.panel.tabs">
              <TabsList className="w-full h-8 bg-card/50 p-0.5">
                <TabsTrigger
                  value="convert"
                  className="flex-1 text-xs h-7"
                  data-ocid="image.convert.tab"
                >
                  Convert
                </TabsTrigger>
                <TabsTrigger
                  value="edit"
                  className="flex-1 text-xs h-7"
                  data-ocid="image.edit.tab"
                >
                  Edit
                </TabsTrigger>
                <TabsTrigger
                  value="presets"
                  className="flex-1 text-xs h-7"
                  data-ocid="image.presets.tab"
                >
                  Presets
                </TabsTrigger>
                <TabsTrigger
                  value="batch"
                  className="flex-1 text-xs h-7"
                  data-ocid="image.batch.tab"
                >
                  Batch
                </TabsTrigger>
              </TabsList>

              {/* CONVERT TAB */}
              <TabsContent value="convert" className="mt-3 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Output Format
                  </Label>
                  <div
                    className="grid grid-cols-3 gap-1.5"
                    data-ocid="image.format.select"
                  >
                    {IMAGE_FORMATS.map((f) => (
                      <button
                        type="button"
                        key={f.value}
                        data-ocid={`image.format.${f.value}`}
                        onClick={() => setTargetFormat(f.value)}
                        className={cn(
                          "py-1.5 rounded-lg text-xs font-medium border transition-smooth",
                          targetFormat === f.value
                            ? "bg-primary/20 border-primary/50 text-primary"
                            : "bg-card/50 border-border/50 text-muted-foreground hover:border-primary/30 hover:text-foreground",
                        )}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {isLossy && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs text-muted-foreground">
                        Quality
                      </Label>
                      <span className="text-xs font-mono text-muted-foreground">
                        {Math.round(quality * 100)}%
                      </span>
                    </div>
                    <Slider
                      data-ocid="image.quality.select"
                      min={10}
                      max={100}
                      step={5}
                      value={[Math.round(quality * 100)]}
                      onValueChange={([v]) => setQuality(v / 100)}
                    />
                  </div>
                )}

                <Button
                  className="w-full gap-2 h-9"
                  data-ocid="image.download_button"
                  onClick={handleExport}
                  disabled={isExporting}
                >
                  {isExporting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  Download as {targetFormat.toUpperCase()}
                </Button>
              </TabsContent>

              {/* EDIT TAB */}
              <TabsContent value="edit" className="mt-3 space-y-4">
                {/* Adjustments */}
                <div className="space-y-3">
                  <p className="text-xs font-medium text-foreground/60 uppercase tracking-wider">
                    Adjustments
                  </p>
                  <SliderRow
                    label="Brightness"
                    value={editState.brightness}
                    min={-100}
                    max={100}
                    onChange={setBrightness}
                    ocid="image.brightness.select"
                  />
                  <SliderRow
                    label="Contrast"
                    value={editState.contrast}
                    min={-100}
                    max={100}
                    onChange={setContrast}
                    ocid="image.contrast.select"
                  />
                  <SliderRow
                    label="Saturation"
                    value={editState.saturation}
                    min={-100}
                    max={100}
                    onChange={setSaturation}
                    ocid="image.saturation.select"
                  />
                </div>

                <Separator className="bg-border/30" />

                {/* Resize */}
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-foreground/60 uppercase tracking-wider">
                    Resize
                  </p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs text-muted-foreground">
                        Width
                      </Label>
                      <Input
                        data-ocid="image.resize_w.input"
                        type="number"
                        value={resizeW || ""}
                        onChange={(e) => handleResizeW(Number(e.target.value))}
                        className="h-7 text-xs bg-input/50"
                      />
                    </div>
                    <button
                      type="button"
                      data-ocid="image.lock_aspect.toggle"
                      onClick={() => setLockAspect((v) => !v)}
                      className={cn(
                        "mt-5 p-1.5 rounded border text-xs transition-smooth",
                        lockAspect
                          ? "bg-primary/20 border-primary/50 text-primary"
                          : "border-border/50 text-muted-foreground hover:border-primary/30",
                      )}
                      title="Lock aspect ratio"
                      aria-label="Lock aspect ratio"
                    >
                      {lockAspect ? "🔒" : "🔓"}
                    </button>
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs text-muted-foreground">
                        Height
                      </Label>
                      <Input
                        data-ocid="image.resize_h.input"
                        type="number"
                        value={resizeH || ""}
                        onChange={(e) => handleResizeH(Number(e.target.value))}
                        className="h-7 text-xs bg-input/50"
                      />
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full h-7 text-xs"
                    data-ocid="image.apply_resize.button"
                    onClick={applyResize}
                  >
                    Apply Resize
                  </Button>
                </div>

                <Separator className="bg-border/30" />

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full h-7 text-xs text-muted-foreground"
                  data-ocid="image.reset_button"
                  onClick={resetEdits}
                >
                  Reset All Edits
                </Button>
              </TabsContent>

              {/* PRESETS TAB */}
              <TabsContent value="presets" className="mt-3 space-y-3">
                <p className="text-xs text-muted-foreground">
                  Click a preset to export immediately.
                </p>
                <div className="space-y-2" data-ocid="image.presets.list">
                  {allPresets.map((p, i) => (
                    <div
                      key={p.id}
                      data-ocid={`image.preset.item.${i + 1}`}
                      className="flex items-center gap-2 p-2.5 rounded-lg bg-card/40 border border-border/40 hover:border-primary/30 transition-smooth group"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">
                          {p.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {p.format.toUpperCase()}
                          {p.options.quality
                            ? ` · ${Math.round((p.options.quality as number) * 100)}%`
                            : ""}
                        </p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-smooth"
                        data-ocid={`image.apply_preset.button.${i + 1}`}
                        onClick={() => applyPreset(p)}
                        title="Apply preset"
                      >
                        <Download className="w-3 h-3" />
                      </Button>
                      {!DEFAULT_PRESETS.find((d) => d.id === p.id) && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive transition-smooth"
                          data-ocid={`image.delete_preset.button.${i + 1}`}
                          onClick={() => removePreset(p.id)}
                          title="Delete preset"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                <Separator className="bg-border/30" />

                <div className="space-y-2">
                  <p className="text-xs font-medium text-foreground/60 uppercase tracking-wider">
                    Save Current Settings
                  </p>
                  <div className="flex gap-2">
                    <Input
                      data-ocid="image.preset_name.input"
                      placeholder="Preset name..."
                      value={newPresetName}
                      onChange={(e) => setNewPresetName(e.target.value)}
                      className="flex-1 h-7 text-xs bg-input/50"
                      onKeyDown={(e) => e.key === "Enter" && handleSavePreset()}
                    />
                    <Button
                      size="icon"
                      className="h-7 w-7"
                      data-ocid="image.save_preset.button"
                      onClick={handleSavePreset}
                      disabled={!newPresetName.trim()}
                      title="Save preset"
                    >
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </TabsContent>

              {/* BATCH TAB */}
              <TabsContent value="batch" className="mt-3 space-y-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full h-8 text-xs gap-1.5"
                  data-ocid="image.batch.upload_button"
                  onClick={handleBatchAdd}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Images
                </Button>

                {batchItems.length === 0 ? (
                  <div
                    data-ocid="image.batch.empty_state"
                    className="text-center py-6 text-xs text-muted-foreground"
                  >
                    Add multiple images for batch conversion
                  </div>
                ) : (
                  <div className="space-y-2" data-ocid="image.batch.list">
                    {batchItems.map((item, i) => (
                      <BatchItemRow
                        key={item.id}
                        item={item}
                        index={i}
                        onEdit={setEditingBatchItem}
                        onRemove={(id) =>
                          setBatchItems((prev) =>
                            prev.filter((b) => b.id !== id),
                          )
                        }
                        onFormatChange={(id, fmt) =>
                          setBatchItems((prev) =>
                            prev.map((b) =>
                              b.id === id ? { ...b, targetFormat: fmt } : b,
                            ),
                          )
                        }
                      />
                    ))}

                    <Button
                      className="w-full h-8 text-xs gap-1.5 mt-1"
                      data-ocid="image.batch.convert_all_button"
                      onClick={handleBatchConvertAll}
                      disabled={batchProcessing}
                    >
                      {batchProcessing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      Convert All ({batchItems.length})
                    </Button>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Per-item batch editor modal */}
      {editingBatchItem && (
        <BatchItemEditorModal
          dataUrl={editingBatchItem.dataUrl}
          name={editingBatchItem.name}
          initialEditState={editingBatchItem.editState}
          onApply={(savedEditState) => {
            setBatchItems((prev) =>
              prev.map((b) =>
                b.id === editingBatchItem.id
                  ? { ...b, editState: savedEditState }
                  : b,
              ),
            );
            setEditingBatchItem(null);
            toast.success(`Edits applied to "${editingBatchItem.name}"`);
          }}
          onCancel={() => setEditingBatchItem(null)}
        />
      )}
    </div>
  );
}
