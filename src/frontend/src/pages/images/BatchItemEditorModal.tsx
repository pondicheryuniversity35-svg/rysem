import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  FlipHorizontal,
  FlipVertical,
  Loader2,
  RotateCcw,
  RotateCw,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { EditState } from "./imageUtils";
import { DEFAULT_EDIT_STATE } from "./imageUtils";
import { useImageEditor } from "./useImageEditor";

interface BatchItemEditorModalProps {
  dataUrl: string;
  name: string;
  initialEditState: EditState;
  onApply: (editState: EditState) => void;
  onCancel: () => void;
}

function SliderField({
  label,
  value,
  min,
  max,
  ocid,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  ocid: string;
  onChange: (v: number) => void;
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

export function BatchItemEditorModal({
  dataUrl,
  name,
  initialEditState,
  onApply,
  onCancel,
}: BatchItemEditorModalProps) {
  const {
    editState,
    zoom,
    dimensions,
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
  } = useImageEditor(dataUrl);

  const [resizeW, setResizeW] = useState(0);
  const [resizeH, setResizeH] = useState(0);
  const [lockAspect, setLockAspect] = useState(true);

  // Sync dimensions once loaded
  useEffect(() => {
    setResizeW(dimensions.width);
    setResizeH(dimensions.height);
  }, [dimensions]);

  // Apply the initialEditState on mount — we need a one-time sync
  // Since useImageEditor starts at DEFAULT_EDIT_STATE, we patch it if needed
  const [synced, setSynced] = useState(false);
  useEffect(() => {
    if (synced) return;
    if (dimensions.width === 0) return;
    // Only patch if the initial state differs from default
    if (
      JSON.stringify(initialEditState) !== JSON.stringify(DEFAULT_EDIT_STATE)
    ) {
      setBrightness(initialEditState.brightness);
      setContrast(initialEditState.contrast);
      setSaturation(initialEditState.saturation);
      if (initialEditState.resize) setResize(initialEditState.resize);
    }
    setSynced(true);
  }, [
    dimensions.width,
    synced,
    initialEditState,
    setBrightness,
    setContrast,
    setSaturation,
    setResize,
  ]);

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

  // CSS filter/transform for live preview
  const b = 1 + editState.brightness / 100;
  const c = 1 + editState.contrast / 100;
  const s = 1 + editState.saturation / 100;
  const cssFilter = `brightness(${b}) contrast(${c}) saturate(${s})`;
  const cssTransform = `rotate(${editState.rotation}deg) scaleX(${editState.flipH ? -1 : 1}) scaleY(${editState.flipV ? -1 : 1}) scale(${zoom})`;

  return (
    <div
      data-ocid="batch.item_editor.dialog"
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{
        backgroundColor: "rgba(0,0,0,0.75)",
        backdropFilter: "blur(8px)",
      }}
    >
      <div
        className="relative w-full max-w-4xl mx-4 rounded-2xl border border-white/15 shadow-glass-elevated flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        style={{
          maxHeight: "90vh",
          background: "oklch(0.145 0.008 291 / 0.92)",
          backdropFilter: "blur(24px)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border/40 bg-card/30">
          <div>
            <p className="text-sm font-semibold text-foreground truncate max-w-xs">
              {name}
            </p>
            <p className="text-xs text-muted-foreground">
              {dimensions.width > 0
                ? `${dimensions.width} × ${dimensions.height}`
                : "Loading…"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              data-ocid="batch.item_editor.cancel_button"
              onClick={onCancel}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="h-8 text-xs gap-1.5"
              data-ocid="batch.item_editor.confirm_button"
              onClick={() => onApply(editState)}
              disabled={isExporting}
            >
              {isExporting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Apply Edits
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              data-ocid="batch.item_editor.close_button"
              onClick={onCancel}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Preview area */}
          <div className="flex-1 min-w-0 overflow-auto flex items-center justify-center bg-muted/15">
            <div className="p-8 flex items-center justify-center">
              <img
                src={dataUrl}
                alt={name}
                draggable={false}
                style={{
                  filter: cssFilter,
                  transform: cssTransform,
                  transformOrigin: "center",
                  transition:
                    "transform 0.2s cubic-bezier(0.4,0,0.2,1), filter 0.2s",
                  maxWidth: "100%",
                  maxHeight: "55vh",
                  objectFit: "contain",
                  display: "block",
                  userSelect: "none",
                }}
                className="rounded-lg shadow-glass-elevated"
              />
            </div>
          </div>

          {/* Controls panel */}
          <div className="w-64 flex-shrink-0 overflow-y-auto scrollbar-none border-l border-border/40 bg-card/20 backdrop-blur-sm">
            <div className="p-4 space-y-4">
              {/* Rotation & Flip */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-foreground/60 uppercase tracking-wider">
                  Transform
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    data-ocid="batch.item_editor.rotate_left"
                    onClick={rotateLeft}
                    title="Rotate left"
                    className="p-2 rounded-lg bg-card/50 border border-border/40 hover:border-primary/40 hover:text-primary transition-smooth flex items-center justify-center"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    data-ocid="batch.item_editor.rotate_right"
                    onClick={rotateRight}
                    title="Rotate right"
                    className="p-2 rounded-lg bg-card/50 border border-border/40 hover:border-primary/40 hover:text-primary transition-smooth flex items-center justify-center"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    data-ocid="batch.item_editor.flip_h"
                    onClick={flipHorizontal}
                    title="Flip horizontal"
                    className={cn(
                      "p-2 rounded-lg border transition-smooth flex items-center justify-center",
                      editState.flipH
                        ? "bg-primary/20 border-primary/50 text-primary"
                        : "bg-card/50 border-border/40 hover:border-primary/40 hover:text-primary",
                    )}
                  >
                    <FlipHorizontal className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    data-ocid="batch.item_editor.flip_v"
                    onClick={flipVertical}
                    title="Flip vertical"
                    className={cn(
                      "p-2 rounded-lg border transition-smooth flex items-center justify-center",
                      editState.flipV
                        ? "bg-primary/20 border-primary/50 text-primary"
                        : "bg-card/50 border-border/40 hover:border-primary/40 hover:text-primary",
                    )}
                  >
                    <FlipVertical className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <Separator className="bg-border/30" />

              {/* Adjustments */}
              <div className="space-y-3">
                <p className="text-xs font-medium text-foreground/60 uppercase tracking-wider">
                  Adjustments
                </p>
                <SliderField
                  label="Brightness"
                  value={editState.brightness}
                  min={-100}
                  max={100}
                  ocid="batch.item_editor.brightness"
                  onChange={setBrightness}
                />
                <SliderField
                  label="Contrast"
                  value={editState.contrast}
                  min={-100}
                  max={100}
                  ocid="batch.item_editor.contrast"
                  onChange={setContrast}
                />
                <SliderField
                  label="Saturation"
                  value={editState.saturation}
                  min={-100}
                  max={100}
                  ocid="batch.item_editor.saturation"
                  onChange={setSaturation}
                />
              </div>

              <Separator className="bg-border/30" />

              {/* Resize */}
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-foreground/60 uppercase tracking-wider">
                  Resize
                </p>
                <div className="flex items-end gap-2">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs text-muted-foreground">W</Label>
                    <Input
                      data-ocid="batch.item_editor.resize_w"
                      type="number"
                      value={resizeW || ""}
                      onChange={(e) => handleResizeW(Number(e.target.value))}
                      className="h-7 text-xs bg-input/50"
                    />
                  </div>
                  <button
                    type="button"
                    data-ocid="batch.item_editor.lock_aspect"
                    onClick={() => setLockAspect((v) => !v)}
                    title="Lock aspect ratio"
                    className={cn(
                      "mb-0.5 p-1 rounded border text-xs transition-smooth",
                      lockAspect
                        ? "bg-primary/20 border-primary/50 text-primary"
                        : "border-border/50 text-muted-foreground",
                    )}
                  >
                    {lockAspect ? "🔒" : "🔓"}
                  </button>
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs text-muted-foreground">H</Label>
                    <Input
                      data-ocid="batch.item_editor.resize_h"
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
                  data-ocid="batch.item_editor.apply_resize"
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
                data-ocid="batch.item_editor.reset_button"
                onClick={resetEdits}
              >
                Reset
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
