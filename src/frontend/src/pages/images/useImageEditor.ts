import { useCallback, useEffect, useRef, useState } from "react";
import {
  type ConvertOptions,
  type CropRect,
  DEFAULT_EDIT_STATE,
  type EditState,
  type ImageDimensions,
  type ImageFormat,
  applyEditsAndExport,
  estimateSizeFromDataUrl,
  hasTransparency,
  loadImage,
} from "./imageUtils";

export interface SmartSuggestion {
  message: string;
  format: ImageFormat;
}

interface UseImageEditorReturn {
  editState: EditState;
  zoom: number;
  dimensions: ImageDimensions;
  suggestions: SmartSuggestion[];
  history: EditState[];
  historyIndex: number;
  canUndo: boolean;
  canRedo: boolean;
  isExporting: boolean;

  // Edit actions
  setBrightness: (v: number) => void;
  setContrast: (v: number) => void;
  setSaturation: (v: number) => void;
  rotateRight: () => void;
  rotateLeft: () => void;
  flipHorizontal: () => void;
  flipVertical: () => void;
  setCropRect: (r: CropRect | null) => void;
  setResize: (dims: { width: number; height: number } | null) => void;
  resetEdits: () => void;
  undo: () => void;
  redo: () => void;

  // Zoom
  zoomIn: () => void;
  zoomOut: () => void;
  fitToCanvas: () => void;

  // Export
  exportImage: (
    opts: ConvertOptions,
    outputName: string,
  ) => Promise<string | null>;
}

const ZOOM_STEPS = [0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const MAX_HISTORY = 50;

export function useImageEditor(dataUrl: string | null): UseImageEditorReturn {
  const [editState, setEditStateRaw] = useState<EditState>(DEFAULT_EDIT_STATE);
  const [history, setHistory] = useState<EditState[]>([DEFAULT_EDIT_STATE]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [dimensions, setDimensions] = useState<ImageDimensions>({
    width: 0,
    height: 0,
  });
  const [suggestions, setSuggestions] = useState<SmartSuggestion[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Load image metadata and compute suggestions
  useEffect(() => {
    if (!dataUrl) {
      setDimensions({ width: 0, height: 0 });
      setSuggestions([]);
      return;
    }
    loadImage(dataUrl)
      .then((img) => {
        setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      })
      .catch((err) => {
        console.error("[useImageEditor] loadImage metadata failed:", err);
      });
    hasTransparency(dataUrl)
      .then((transparent) => {
        const size = estimateSizeFromDataUrl(dataUrl);
        const next: SmartSuggestion[] = [];
        if (transparent) {
          next.push({
            message: "Image has transparency — PNG or WEBP recommended",
            format: "webp",
          });
        }
        if (size > 2 * 1024 * 1024) {
          next.push({
            message:
              "Image is large (>2 MB) — WEBP will reduce size significantly",
            format: "webp",
          });
        }
        setSuggestions(next);
      })
      .catch(() => {});
  }, [dataUrl]);

  const pushHistory = useCallback(
    (next: EditState) => {
      setHistory((h) => {
        const trimmed = h.slice(0, historyIndex + 1);
        const updated = [...trimmed, next].slice(-MAX_HISTORY);
        return updated;
      });
      setHistoryIndex((i) => Math.min(i + 1, MAX_HISTORY - 1));
    },
    [historyIndex],
  );

  const setEditState = useCallback(
    (next: EditState) => {
      setEditStateRaw(next);
      pushHistory(next);
    },
    [pushHistory],
  );

  const undo = useCallback(() => {
    if (historyIndex <= 0) return;
    const prev = history[historyIndex - 1];
    setHistoryIndex((i) => i - 1);
    setEditStateRaw(prev);
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const next = history[historyIndex + 1];
    setHistoryIndex((i) => i + 1);
    setEditStateRaw(next);
  }, [history, historyIndex]);

  const setBrightness = useCallback(
    (v: number) => setEditState({ ...editState, brightness: v }),
    [editState, setEditState],
  );
  const setContrast = useCallback(
    (v: number) => setEditState({ ...editState, contrast: v }),
    [editState, setEditState],
  );
  const setSaturation = useCallback(
    (v: number) => setEditState({ ...editState, saturation: v }),
    [editState, setEditState],
  );
  const rotateRight = useCallback(
    () =>
      setEditState({ ...editState, rotation: (editState.rotation + 90) % 360 }),
    [editState, setEditState],
  );
  const rotateLeft = useCallback(
    () =>
      setEditState({
        ...editState,
        rotation: (editState.rotation + 270) % 360,
      }),
    [editState, setEditState],
  );
  const flipHorizontal = useCallback(
    () => setEditState({ ...editState, flipH: !editState.flipH }),
    [editState, setEditState],
  );
  const flipVertical = useCallback(
    () => setEditState({ ...editState, flipV: !editState.flipV }),
    [editState, setEditState],
  );
  const setCropRect = useCallback(
    (r: CropRect | null) => setEditState({ ...editState, cropRect: r }),
    [editState, setEditState],
  );
  const setResize = useCallback(
    (dims: { width: number; height: number } | null) =>
      setEditState({ ...editState, resize: dims }),
    [editState, setEditState],
  );
  const resetEdits = useCallback(() => {
    const fresh = DEFAULT_EDIT_STATE;
    setEditStateRaw(fresh);
    setHistory([fresh]);
    setHistoryIndex(0);
  }, []);

  const zoomIn = useCallback(() => {
    setZoom((z) => {
      const i = ZOOM_STEPS.findIndex((s) => s > z);
      return i === -1 ? ZOOM_STEPS[ZOOM_STEPS.length - 1] : ZOOM_STEPS[i];
    });
  }, []);
  const zoomOut = useCallback(() => {
    setZoom((z) => {
      const i = [...ZOOM_STEPS].reverse().findIndex((s) => s < z);
      return i === -1 ? ZOOM_STEPS[0] : [...ZOOM_STEPS].reverse()[i];
    });
  }, []);
  const fitToCanvas = useCallback(() => setZoom(1), []);

  const exportImage = useCallback(
    async (
      opts: ConvertOptions,
      _outputName: string,
    ): Promise<string | null> => {
      if (!dataUrl) return null;
      setIsExporting(true);
      try {
        const result = await applyEditsAndExport(dataUrl, editState, opts);
        return result;
      } catch (err) {
        console.error("[useImageEditor] exportImage failed:", err);
        throw err; // re-throw so callers can show the specific error
      } finally {
        setIsExporting(false);
      }
    },
    [dataUrl, editState],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if (ctrl && (e.key === "y" || (e.key === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
      if (ctrl && e.key === "=") {
        e.preventDefault();
        zoomIn();
      }
      if (ctrl && e.key === "-") {
        e.preventDefault();
        zoomOut();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [undo, redo, zoomIn, zoomOut]);

  return {
    editState,
    zoom,
    dimensions,
    suggestions,
    history,
    historyIndex,
    canUndo: historyIndex > 0,
    canRedo: historyIndex < history.length - 1,
    isExporting,
    setBrightness,
    setContrast,
    setSaturation,
    rotateRight,
    rotateLeft,
    flipHorizontal,
    flipVertical,
    setCropRect,
    setResize,
    resetEdits,
    undo,
    redo,
    zoomIn,
    zoomOut,
    fitToCanvas,
    exportImage,
    _containerRef: containerRef,
  } as UseImageEditorReturn & {
    _containerRef: React.RefObject<HTMLDivElement | null>;
  };
}
