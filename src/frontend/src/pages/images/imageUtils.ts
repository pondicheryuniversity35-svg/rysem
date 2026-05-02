export type ImageFormat =
  | "jpg"
  | "png"
  | "webp"
  | "bmp"
  | "gif"
  | "ico"
  | "svg";

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface ConvertOptions {
  format: ImageFormat;
  quality: number; // 0–1 for lossy formats
}

export interface EditState {
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  rotation: number; // 0, 90, 180, 270
  flipH: boolean;
  flipV: boolean;
  cropRect: CropRect | null;
  resize: { width: number; height: number } | null;
}

export interface CropRect {
  x: number; // 0–1 normalized
  y: number;
  w: number;
  h: number;
}

export const DEFAULT_EDIT_STATE: EditState = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  rotation: 0,
  flipH: false,
  flipV: false,
  cropRect: null,
  resize: null,
};

export const IMAGE_FORMATS: {
  value: ImageFormat;
  label: string;
  lossy: boolean;
}[] = [
  { value: "jpg", label: "JPG", lossy: true },
  { value: "png", label: "PNG", lossy: false },
  { value: "webp", label: "WEBP", lossy: true },
  { value: "bmp", label: "BMP", lossy: false },
  { value: "gif", label: "GIF", lossy: false },
  { value: "ico", label: "ICO", lossy: false },
  { value: "svg", label: "SVG", lossy: false },
];

export const MIME_MAP: Record<ImageFormat, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  bmp: "image/bmp",
  gif: "image/gif",
  ico: "image/x-icon",
  svg: "image/svg+xml",
};

/** Export canvas as an SVG with embedded base64 PNG */
export function exportCanvasAsSvg(
  canvas: HTMLCanvasElement,
  widthOverride?: number,
  heightOverride?: number,
): string {
  const w = widthOverride ?? canvas.width;
  const h = heightOverride ?? canvas.height;
  const pngDataUrl = canvas.toDataURL("image/png");
  return [
    `<?xml version="1.0" encoding="UTF-8" standalone="no"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
    `  <image xlink:href="${pngDataUrl}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>`,
    "</svg>",
  ].join("\n");
}

/** Load an image element from a dataURL */
export function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(
        new Error(
          "Could not load image — it may be corrupted or in an unsupported format",
        ),
      );
    img.src = dataUrl;
  });
}

/** Apply all edit state transforms + export to target format */
export async function applyEditsAndExport(
  dataUrl: string,
  editState: EditState,
  opts: ConvertOptions,
): Promise<string> {
  let img: HTMLImageElement;
  try {
    img = await loadImage(dataUrl);
  } catch (err) {
    console.error("[imageUtils] loadImage failed:", err);
    throw new Error(
      `Could not load image for export. ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }

  // Determine base dimensions after rotation
  const rotated = editState.rotation === 90 || editState.rotation === 270;
  let baseW = rotated ? img.naturalHeight : img.naturalWidth;
  let baseH = rotated ? img.naturalWidth : img.naturalHeight;

  // Apply crop to get logical dimensions
  let srcX = 0;
  let srcY = 0;
  let srcW = img.naturalWidth;
  let srcH = img.naturalHeight;
  if (editState.cropRect) {
    srcX = editState.cropRect.x * img.naturalWidth;
    srcY = editState.cropRect.y * img.naturalHeight;
    srcW = editState.cropRect.w * img.naturalWidth;
    srcH = editState.cropRect.h * img.naturalHeight;
    baseW = rotated ? srcH : srcW;
    baseH = rotated ? srcW : srcH;
  }

  // Resize
  const outW = editState.resize ? editState.resize.width : baseW;
  const outH = editState.resize ? editState.resize.height : baseH;

  if (outW <= 0 || outH <= 0) {
    throw new Error(`Invalid output dimensions: ${outW}×${outH}`);
  }

  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;
  try {
    canvas = document.createElement("canvas");
    canvas.width = opts.format === "ico" ? Math.min(outW, 256) : outW;
    canvas.height = opts.format === "ico" ? Math.min(outH, 256) : outH;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error(
        "Could not create canvas context — browser may have run out of resources",
      );
    }
    ctx = context;
  } catch (err) {
    console.error("[imageUtils] canvas creation failed:", err);
    throw new Error(
      `Could not create canvas for export. ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }

  try {
    // Build CSS filter string
    const b = 1 + editState.brightness / 100;
    const c = 1 + editState.contrast / 100;
    const s = 1 + editState.saturation / 100;
    ctx.filter = `brightness(${b}) contrast(${c}) saturate(${s})`;

    // Transform for rotation + flip
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((editState.rotation * Math.PI) / 180);
    ctx.scale(editState.flipH ? -1 : 1, editState.flipV ? -1 : 1);
    ctx.drawImage(
      img,
      srcX,
      srcY,
      srcW,
      srcH,
      -canvas.width / 2,
      -canvas.height / 2,
      canvas.width,
      canvas.height,
    );
    ctx.restore();
  } catch (err) {
    console.error("[imageUtils] canvas draw failed:", err);
    throw new Error(
      `Image rendering failed — the image may be too large or the browser ran out of memory. ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }

  // SVG: embed the rendered canvas PNG inside an SVG document
  if (opts.format === "svg") {
    const svgString = exportCanvasAsSvg(canvas);
    const b64 = btoa(unescape(encodeURIComponent(svgString)));
    return `data:image/svg+xml;base64,${b64}`;
  }

  const mime = opts.format === "ico" ? "image/png" : MIME_MAP[opts.format];
  const quality = IMAGE_FORMATS.find((f) => f.value === opts.format)?.lossy
    ? opts.quality
    : undefined;

  const result = canvas.toDataURL(mime, quality);
  if (!result || result === "data:,") {
    throw new Error(
      `Failed to encode image as ${opts.format.toUpperCase()} — format may not be supported in this browser`,
    );
  }
  return result;
}

/** Check if an image has transparency (alpha channel) */
export async function hasTransparency(dataUrl: string): Promise<boolean> {
  const img = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(img.naturalWidth, 64);
  canvas.height = Math.min(img.naturalHeight, 64);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return true;
  }
  return false;
}

/** Estimate file size from dataUrl */
export function estimateSizeFromDataUrl(dataUrl: string): number {
  const base64 = dataUrl.split(",")[1] ?? "";
  return Math.round((base64.length * 3) / 4);
}

/** Download a dataUrl as a file */
export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

/** Generate a real ZIP archive of multiple converted files using JSZip */
export async function downloadAllAsZip(
  items: { dataUrl: string; filename: string }[],
  zipName = "rysem-export.zip",
): Promise<void> {
  if (items.length === 0) return;

  // Single file: just download directly
  if (items.length === 1) {
    downloadDataUrl(items[0].dataUrl, items[0].filename);
    return;
  }

  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();

  for (const item of items) {
    // Convert dataUrl to binary
    const base64 = item.dataUrl.split(",")[1];
    if (base64) {
      zip.file(item.filename, base64, { base64: true });
    }
  }

  const blob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = zipName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, "");
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
