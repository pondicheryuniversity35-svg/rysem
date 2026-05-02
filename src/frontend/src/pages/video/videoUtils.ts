/** Video utilities — all browser-native, no external libraries */

export interface VideoMetadata {
  name: string;
  size: string;
  duration: string;
  durationSec: number;
  resolution: string;
  estimatedFps: string;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0)
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatTime(seconds: number): string {
  return formatDuration(seconds);
}

export function getVideoMetadata(
  videoEl: HTMLVideoElement,
  file: File,
): VideoMetadata {
  return {
    name: file.name,
    size: formatFileSize(file.size),
    duration: formatDuration(videoEl.duration),
    durationSec: videoEl.duration,
    resolution: `${videoEl.videoWidth} × ${videoEl.videoHeight}`,
    estimatedFps: "~30 fps",
  };
}

/** Capture a frame from video element at current time as PNG blob */
export function captureFrame(videoEl: HTMLVideoElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoEl.videoWidth || 640;
      canvas.height = videoEl.videoHeight || 360;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return reject(
          new Error(
            "Canvas context unavailable — browser may be low on resources",
          ),
        );
      }
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else
          reject(
            new Error(
              "Frame capture failed — the canvas may be empty or cross-origin restricted",
            ),
          );
      }, "image/png");
    } catch (err) {
      console.error("[videoUtils] captureFrame failed:", err);
      reject(
        new Error(
          `Could not capture frame. ${
            err instanceof Error ? err.message : String(err)
          }`,
        ),
      );
    }
  });
}

/** Capture thumbnail at a specific time offset */
/** Capture thumbnail at a specific time offset — with 5s seek timeout */
export function captureThumbnailAt(
  videoEl: HTMLVideoElement,
  timeSec: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      videoEl.removeEventListener("seeked", onSeeked);
    };

    const onSeeked = () => {
      if (settled) return;
      settled = true;
      cleanup();
      const canvas = document.createElement("canvas");
      canvas.width = videoEl.videoWidth || 320;
      canvas.height = videoEl.videoHeight || 180;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas context unavailable"));
        return;
      }
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };

    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error("Video seek timed out - try a different timestamp"));
    }, 5000);

    videoEl.addEventListener("seeked", onSeeked);
    videoEl.currentTime = Math.max(0, Math.min(timeSec, videoEl.duration));

    // If already at the right time (within 0.05s), seeked may not fire
    if (Math.abs(videoEl.currentTime - timeSec) < 0.05) {
      clearTimeout(timeout);
      onSeeked();
    }
  });
}

export interface TrimOptions {
  startTime: number;
  endTime: number;
}

/**
 * Trim video using MediaRecorder — records HTMLVideoElement playback between
 * start and end timestamps. Produces a WEBM blob.
 */
export async function trimVideo(
  videoEl: HTMLVideoElement,
  opts: TrimOptions,
  onProgress?: (pct: number) => void,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const { startTime, endTime } = opts;
    if (startTime >= endTime) {
      reject(new Error("Start time must be before end time"));
      return;
    }
    const duration = endTime - startTime;
    const chunks: Blob[] = [];

    // Check MediaRecorder availability first
    if (typeof MediaRecorder === "undefined") {
      reject(
        new Error(
          "Video trimming is not supported in this browser — MediaRecorder API is unavailable",
        ),
      );
      return;
    }

    // Capture stream from video element
    const stream =
      (
        videoEl as HTMLVideoElement & {
          captureStream?: (fps?: number) => MediaStream;
          mozCaptureStream?: (fps?: number) => MediaStream;
        }
      ).captureStream?.(30) ??
      (
        videoEl as HTMLVideoElement & {
          captureStream?: (fps?: number) => MediaStream;
          mozCaptureStream?: (fps?: number) => MediaStream;
        }
      ).mozCaptureStream?.(30);

    if (!stream) {
      reject(
        new Error(
          "Video capture not supported in this browser (captureStream API unavailable). Try using a Chromium-based browser.",
        ),
      );
      return;
    }

    // Check for supported codec
    const preferredMime = "video/webm;codecs=vp9";
    const fallbackMime = "video/webm;codecs=vp8";
    const baseMime = "video/webm";
    const mimeType = MediaRecorder.isTypeSupported(preferredMime)
      ? preferredMime
      : MediaRecorder.isTypeSupported(fallbackMime)
        ? fallbackMime
        : baseMime;

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType });
    } catch (err) {
      reject(
        new Error(
          `Browser does not support this video codec for recording. ${
            err instanceof Error ? err.message : String(err)
          }`,
        ),
      );
      return;
    }

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      if (chunks.length === 0) {
        reject(
          new Error(
            "No video data was captured — the trim may have failed silently",
          ),
        );
        return;
      }
      const blob = new Blob(chunks, { type: mimeType });
      resolve(blob);
    };

    recorder.onerror = (e) => {
      const detail =
        (e as Event & { error?: { message?: string } })?.error?.message ??
        "unknown error";
      reject(new Error(`Video recording failed: ${detail}`));
    };

    videoEl.currentTime = startTime;

    const onSeeked = () => {
      videoEl.removeEventListener("seeked", onSeekedWrapped);
      videoEl
        .play()
        .then(() => {
          recorder.start(100);

          const interval = setInterval(() => {
            const elapsed = videoEl.currentTime - startTime;
            onProgress?.(Math.min((elapsed / duration) * 100, 99));
          }, 300);

          const stop = () => {
            clearInterval(interval);
            videoEl.pause();
            recorder.stop();
            videoEl.removeEventListener("timeupdate", checkEnd);
            onProgress?.(100);
          };

          const checkEnd = () => {
            if (videoEl.currentTime >= endTime) stop();
          };

          videoEl.addEventListener("timeupdate", checkEnd);
          setTimeout(stop, (duration + 0.5) * 1000);
        })
        .catch((err) => {
          reject(
            new Error(
              `Could not play video for trimming. ${
                err instanceof Error ? err.message : String(err)
              }`,
            ),
          );
        });
    };

    // Wrap seeked listener in Promise.race with a 5-second timeout
    let seekSettled = false;
    const seekTimeout = setTimeout(() => {
      if (seekSettled) return;
      seekSettled = true;
      videoEl.removeEventListener("seeked", onSeeked);
      reject(new Error("Video seek timed out - try a different timestamp"));
    }, 5000);

    const onSeekedWrapped = () => {
      if (seekSettled) return;
      seekSettled = true;
      clearTimeout(seekTimeout);
      onSeeked();
    };

    videoEl.addEventListener("seeked", onSeekedWrapped);
    videoEl.currentTime = startTime;
  });
}

/** Download a blob as a file */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
