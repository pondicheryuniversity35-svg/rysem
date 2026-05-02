// Audio utility functions using Web Audio API only

export interface AudioMetadata {
  filename: string;
  duration: number;
  sampleRate: number;
  channels: number;
  estimatedBitrate: number;
  fileSize: number;
}

export type QualityPreset = "lofi" | "standard" | "hifi";

export const QUALITY_PRESETS: Record<
  QualityPreset,
  { sampleRate: number; channels: number; label: string; description: string }
> = {
  lofi: {
    sampleRate: 22050,
    channels: 1,
    label: "Lo-fi",
    description: "22050Hz · Mono",
  },
  standard: {
    sampleRate: 44100,
    channels: 2,
    label: "Standard",
    description: "44100Hz · Stereo",
  },
  hifi: {
    sampleRate: 48000,
    channels: 2,
    label: "Hi-fi",
    description: "48000Hz · Stereo",
  },
};

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function estimateBitrate(fileSize: number, duration: number): number {
  if (duration === 0) return 0;
  return Math.round((fileSize * 8) / duration / 1000); // kbps
}

/** Decode a dataURL to an AudioBuffer */
export async function decodeAudio(
  ctx: AudioContext,
  dataUrl: string,
): Promise<AudioBuffer> {
  try {
    const base64 = dataUrl.split(",")[1];
    if (!base64) {
      throw new Error("Invalid audio data URL");
    }
    const binaryStr = atob(base64);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++)
      bytes[i] = binaryStr.charCodeAt(i);
    return await ctx.decodeAudioData(bytes.buffer);
  } catch (err) {
    console.error("[audioUtils] decodeAudio failed:", err);
    if (
      err instanceof DOMException ||
      (err instanceof Error && err.name === "EncodingError")
    ) {
      throw new Error(
        "This audio file format may not be supported by your browser. Try converting to WAV or OGG first.",
      );
    }
    throw new Error(
      `Could not decode audio file. ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
}

/** Slice an AudioBuffer between startSec and endSec */
export function sliceBuffer(
  source: AudioBuffer,
  startSec: number,
  endSec: number,
  sampleRate?: number,
): AudioBuffer {
  const clampedStart = Math.max(0, Math.min(startSec, source.duration));
  const clampedEnd = Math.max(clampedStart, Math.min(endSec, source.duration));
  if (clampedStart >= clampedEnd) {
    throw new Error(
      `Invalid trim range: start (${clampedStart.toFixed(2)}s) must be before end (${clampedEnd.toFixed(2)}s)`,
    );
  }
  const sr = sampleRate ?? source.sampleRate;
  const startFrame = Math.floor(clampedStart * source.sampleRate);
  const endFrame = Math.min(
    Math.floor(clampedEnd * source.sampleRate),
    source.length,
  );
  const frameCount = Math.max(0, endFrame - startFrame);
  const outputCtx = new OfflineAudioContext(
    source.numberOfChannels,
    frameCount,
    sr,
  );
  const newBuf = outputCtx.createBuffer(
    source.numberOfChannels,
    frameCount,
    source.sampleRate,
  );
  for (let ch = 0; ch < source.numberOfChannels; ch++) {
    const srcData = source.getChannelData(ch);
    newBuf.getChannelData(ch).set(srcData.subarray(startFrame, endFrame));
  }
  return newBuf;
}

/** Apply gain multiplier to all samples in an AudioBuffer (in-place copy) */
export function applyGain(
  source: AudioBuffer,
  gainMultiplier: number,
): AudioBuffer {
  const newBuf = new AudioBuffer({
    length: source.length,
    sampleRate: source.sampleRate,
    numberOfChannels: source.numberOfChannels,
  });
  for (let ch = 0; ch < source.numberOfChannels; ch++) {
    const src = source.getChannelData(ch);
    const dst = newBuf.getChannelData(ch);
    for (let i = 0; i < src.length; i++) {
      dst[i] = Math.max(-1, Math.min(1, src[i] * gainMultiplier));
    }
  }
  return newBuf;
}

/** Normalize audio buffer to 0 dB peak */
export function normalizeBuffer(source: AudioBuffer): AudioBuffer {
  let peak = 0;
  for (let ch = 0; ch < source.numberOfChannels; ch++) {
    const data = source.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      if (Math.abs(data[i]) > peak) peak = Math.abs(data[i]);
    }
  }
  if (peak === 0 || peak >= 1) return source;
  return applyGain(source, 1 / peak);
}

/** Resample an AudioBuffer to a new sample rate / channel count using OfflineAudioContext */
export async function resampleBuffer(
  source: AudioBuffer,
  targetSampleRate: number,
  targetChannels: number,
): Promise<AudioBuffer> {
  const duration = source.duration;
  const frameCount = Math.ceil(duration * targetSampleRate);
  const offCtx = new OfflineAudioContext(
    targetChannels,
    frameCount,
    targetSampleRate,
  );

  const srcNode = offCtx.createBufferSource();
  srcNode.buffer = source;

  // If mono requested but source is stereo, merge channels via ChannelMerger
  if (targetChannels === 1 && source.numberOfChannels > 1) {
    const merger = offCtx.createChannelMerger(1);
    srcNode.connect(merger);
    merger.connect(offCtx.destination);
  } else {
    srcNode.connect(offCtx.destination);
  }

  srcNode.start(0);
  return offCtx.startRendering();
}

/** Encode an AudioBuffer to WAV Blob */
export function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const bufferSize = 44 + dataSize;

  const arrayBuffer = new ArrayBuffer(bufferSize);
  const view = new DataView(arrayBuffer);

  function writeString(offset: number, str: string) {
    for (let i = 0; i < str.length; i++)
      view.setUint8(offset + i, str.charCodeAt(i));
  }

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = buffer.getChannelData(ch)[i];
      const int16 = Math.max(
        -32768,
        Math.min(32767, Math.round(sample * 32767)),
      );
      view.setInt16(offset, int16, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

/** Encode AudioBuffer to OGG using MediaRecorder */
export async function encodeOgg(buffer: AudioBuffer): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (typeof MediaRecorder === "undefined") {
      reject(
        new Error(
          "MediaRecorder is not supported in this browser. OGG encoding is unavailable.",
        ),
      );
      return;
    }
    const offlineCtx = new AudioContext({ sampleRate: buffer.sampleRate });
    const dest = offlineCtx.createMediaStreamDestination();
    const src = offlineCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(dest);

    const mimeType = MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")
      ? "audio/ogg;codecs=opus"
      : MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(dest.stream, { mimeType });
    } catch (err) {
      offlineCtx.close();
      reject(
        new Error(
          `Could not start OGG encoder — browser may not support this codec. (${
            err instanceof Error ? err.message : String(err)
          })`,
        ),
      );
      return;
    }

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      offlineCtx.close();
      if (chunks.length === 0) {
        reject(
          new Error(
            "OGG encoding produced no data — try exporting as WAV instead",
          ),
        );
        return;
      }
      resolve(new Blob(chunks, { type: recorder.mimeType }));
    };
    recorder.onerror = (e) => {
      offlineCtx.close();
      const detail =
        (e as Event & { error?: { message?: string } })?.error?.message ??
        "unknown error";
      reject(new Error(`OGG encoding failed: ${detail}`));
    };

    recorder.start();
    src.start(0);
    // Stop recording after audio duration + small buffer
    setTimeout(
      () => {
        if (recorder.state !== "inactive") recorder.stop();
      },
      buffer.duration * 1000 + 500,
    );
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
