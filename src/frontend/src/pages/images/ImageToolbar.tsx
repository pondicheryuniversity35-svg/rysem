import { Button } from "@/components/ui/button";
import {
  FlipHorizontal,
  FlipVertical,
  Maximize2,
  Redo2,
  RotateCcw,
  RotateCw,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

interface ImageToolbarProps {
  zoom: number;
  canUndo: boolean;
  canRedo: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitToCanvas: () => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onFlipH: () => void;
  onFlipV: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

interface ToolbarButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  ocid: string;
}

function ToolbarButton({
  icon,
  label,
  onClick,
  disabled,
  ocid,
}: ToolbarButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      data-ocid={ocid}
      className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-white/10 disabled:opacity-30"
    >
      {icon}
    </Button>
  );
}

function Divider() {
  return <div className="w-px h-5 bg-border/50" aria-hidden />;
}

export function ImageToolbar({
  zoom,
  canUndo,
  canRedo,
  onZoomIn,
  onZoomOut,
  onFitToCanvas,
  onRotateLeft,
  onRotateRight,
  onFlipH,
  onFlipV,
  onUndo,
  onRedo,
}: ImageToolbarProps) {
  return (
    <div
      data-ocid="image.toolbar"
      className="flex items-center gap-1 px-3 py-1.5 rounded-xl glass shadow-glass border border-white/10"
    >
      {/* Undo / Redo */}
      <ToolbarButton
        icon={<Undo2 className="w-3.5 h-3.5" />}
        label="Undo (Ctrl+Z)"
        onClick={onUndo}
        disabled={!canUndo}
        ocid="image.undo_button"
      />
      <ToolbarButton
        icon={<Redo2 className="w-3.5 h-3.5" />}
        label="Redo (Ctrl+Y)"
        onClick={onRedo}
        disabled={!canRedo}
        ocid="image.redo_button"
      />

      <Divider />

      {/* Zoom */}
      <ToolbarButton
        icon={<ZoomOut className="w-3.5 h-3.5" />}
        label="Zoom Out"
        onClick={onZoomOut}
        ocid="image.zoom_out_button"
      />
      <span className="text-xs font-mono text-muted-foreground min-w-[42px] text-center select-none">
        {Math.round(zoom * 100)}%
      </span>
      <ToolbarButton
        icon={<ZoomIn className="w-3.5 h-3.5" />}
        label="Zoom In"
        onClick={onZoomIn}
        ocid="image.zoom_in_button"
      />
      <ToolbarButton
        icon={<Maximize2 className="w-3.5 h-3.5" />}
        label="Fit to Canvas"
        onClick={onFitToCanvas}
        ocid="image.fit_button"
      />

      <Divider />

      {/* Rotate & Flip */}
      <ToolbarButton
        icon={<RotateCcw className="w-3.5 h-3.5" />}
        label="Rotate Left 90°"
        onClick={onRotateLeft}
        ocid="image.rotate_left_button"
      />
      <ToolbarButton
        icon={<RotateCw className="w-3.5 h-3.5" />}
        label="Rotate Right 90°"
        onClick={onRotateRight}
        ocid="image.rotate_right_button"
      />
      <ToolbarButton
        icon={<FlipHorizontal className="w-3.5 h-3.5" />}
        label="Flip Horizontal"
        onClick={onFlipH}
        ocid="image.flip_h_button"
      />
      <ToolbarButton
        icon={<FlipVertical className="w-3.5 h-3.5" />}
        label="Flip Vertical"
        onClick={onFlipV}
        ocid="image.flip_v_button"
      />
    </div>
  );
}
