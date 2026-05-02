import { useCallback, useEffect, useRef, useState } from "react";

interface WaveformCanvasProps {
  audioBuffer: AudioBuffer | null;
  currentTime: number;
  duration: number;
  trimStart?: number;
  trimEnd?: number;
  onSeek?: (time: number) => void;
}

export function WaveformCanvas({
  audioBuffer,
  currentTime,
  duration,
  trimStart,
  trimEnd,
  onSeek,
}: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [peaks, setPeaks] = useState<Float32Array | null>(null);

  // Build peak data from audio buffer
  useEffect(() => {
    if (!audioBuffer) {
      setPeaks(null);
      return;
    }
    const canvas = canvasRef.current;
    const width = canvas ? canvas.clientWidth || 640 : 640;
    const data = audioBuffer.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(data.length / width));
    const computed = new Float32Array(width);
    for (let i = 0; i < width; i++) {
      let sum = 0;
      for (let j = 0; j < blockSize; j++)
        sum += Math.abs(data[i * blockSize + j] ?? 0);
      computed[i] = sum / blockSize;
    }
    const max = Math.max(...Array.from(computed), 0.001);
    for (let i = 0; i < computed.length; i++) computed[i] /= max;
    setPeaks(computed);
  }, [audioBuffer]);

  // Draw waveform on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !peaks) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width, height } = canvas;
    const mid = height / 2;
    const progress = duration > 0 ? currentTime / duration : 0;
    ctx.clearRect(0, 0, width, height);

    // Trim region highlight
    if (trimStart !== undefined && trimEnd !== undefined && duration > 0) {
      const x1 = (trimStart / duration) * width;
      const x2 = (trimEnd / duration) * width;
      ctx.fillStyle = "rgba(139,92,246,0.12)";
      ctx.fillRect(x1, 0, x2 - x1, height);
      ctx.strokeStyle = "rgba(139,92,246,0.6)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x1, 0);
      ctx.lineTo(x1, height);
      ctx.moveTo(x2, 0);
      ctx.lineTo(x2, height);
      ctx.stroke();
    }

    // Bars
    for (let i = 0; i < peaks.length; i++) {
      const barH = peaks[i] * mid * 0.9;
      const played = i / peaks.length <= progress;
      ctx.fillStyle = played
        ? "rgba(139,92,246,0.9)"
        : "rgba(255,255,255,0.18)";
      ctx.fillRect(i, mid - barH, 1, barH * 2);
    }

    // Playhead
    const playX = progress * width;
    ctx.strokeStyle = "rgba(139,92,246,1)";
    ctx.lineWidth = 2;
    ctx.shadowColor = "rgba(139,92,246,0.8)";
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(playX, 0);
    ctx.lineTo(playX, height);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }, [peaks, currentTime, duration, trimStart, trimEnd]);

  // Resize canvas to match container
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const setSize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.scale(dpr, dpr);
    };
    setSize();
    const obs = new ResizeObserver(setSize);
    obs.observe(canvas);
    return () => obs.disconnect();
  }, []);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!onSeek || duration === 0) return;
      const rect = e.currentTarget.getBoundingClientRect();
      onSeek(((e.clientX - rect.left) / rect.width) * duration);
    },
    [onSeek, duration],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLCanvasElement>) => {
      if (!onSeek || duration === 0) return;
      if (e.key === "ArrowLeft") onSeek(Math.max(0, currentTime - 5));
      if (e.key === "ArrowRight") onSeek(Math.min(duration, currentTime + 5));
    },
    [onSeek, duration, currentTime],
  );

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="slider"
      aria-label="Audio waveform — click or arrow keys to seek"
      aria-valuemin={0}
      aria-valuemax={duration}
      aria-valuenow={currentTime}
      data-ocid="audio.waveform"
      className="w-full h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    />
  );
}
