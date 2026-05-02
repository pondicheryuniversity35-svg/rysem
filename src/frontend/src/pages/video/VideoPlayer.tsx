import { cn } from "@/lib/utils";
import { Maximize2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { formatTime } from "./videoUtils";

export interface VideoPlayerHandle {
  videoEl: HTMLVideoElement | null;
  currentTime: number;
  duration: number;
  seekTo: (t: number) => void;
}

interface VideoPlayerProps {
  src: string;
  className?: string;
  onMetadataLoaded?: (el: HTMLVideoElement) => void;
  onTimeUpdate?: (currentTime: number) => void;
}

const SPEEDS = [0.25, 0.5, 1, 1.25, 1.5, 2];

export const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(
  function VideoPlayer(
    { src, className, onMetadataLoaded, onTimeUpdate },
    ref,
  ) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [playing, setPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const [muted, setMuted] = useState(false);
    const [speed, setSpeed] = useState(1);
    const [showControls, setShowControls] = useState(true);
    const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useImperativeHandle(ref, () => ({
      get videoEl() {
        return videoRef.current;
      },
      get currentTime() {
        return videoRef.current?.currentTime ?? 0;
      },
      get duration() {
        return videoRef.current?.duration ?? 0;
      },
      seekTo(t: number) {
        if (videoRef.current) videoRef.current.currentTime = t;
      },
    }));

    const resetHideTimer = useCallback(() => {
      setShowControls(true);
      if (hideTimer.current) clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => setShowControls(false), 2500);
    }, []);

    useEffect(() => {
      return () => {
        if (hideTimer.current) clearTimeout(hideTimer.current);
      };
    }, []);

    const handleMouseMove = useCallback(
      () => resetHideTimer(),
      [resetHideTimer],
    );

    const togglePlay = useCallback(() => {
      const v = videoRef.current;
      if (!v) return;
      if (v.paused) {
        v.play();
      } else {
        v.pause();
      }
    }, []);

    const handleTimeUpdate = useCallback(() => {
      const v = videoRef.current;
      if (!v) return;
      setCurrentTime(v.currentTime);
      onTimeUpdate?.(v.currentTime);
    }, [onTimeUpdate]);

    const handleMetadata = useCallback(() => {
      const v = videoRef.current;
      if (!v) return;
      setDuration(v.duration);
      onMetadataLoaded?.(v);
    }, [onMetadataLoaded]);

    const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
      const v = videoRef.current;
      if (!v) return;
      const t = Number.parseFloat(e.target.value);
      v.currentTime = t;
      setCurrentTime(t);
    }, []);

    const handleVolumeChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const v = videoRef.current;
        if (!v) return;
        const vol = Number.parseFloat(e.target.value);
        v.volume = vol;
        setVolume(vol);
        setMuted(vol === 0);
      },
      [],
    );

    const toggleMute = useCallback(() => {
      const v = videoRef.current;
      if (!v) return;
      v.muted = !v.muted;
      setMuted(v.muted);
    }, []);

    const handleSpeedChange = useCallback(
      (e: React.ChangeEvent<HTMLSelectElement>) => {
        const v = videoRef.current;
        if (!v) return;
        const s = Number.parseFloat(e.target.value);
        v.playbackRate = s;
        setSpeed(s);
      },
      [],
    );

    const handleFullscreen = useCallback(() => {
      const v = videoRef.current;
      if (!v) return;
      if (v.requestFullscreen) v.requestFullscreen();
    }, []);

    const pct = duration > 0 ? (currentTime / duration) * 100 : 0;

    return (
      <div
        className={cn(
          "relative group bg-black rounded-xl overflow-hidden shadow-glass-elevated",
          className,
        )}
        onMouseMove={handleMouseMove}
        onMouseEnter={resetHideTimer}
      >
        {/* Video Element */}
        {/* biome-ignore lint/a11y/useMediaCaption: user-provided video files, captions not applicable */}
        <video
          ref={videoRef}
          src={src}
          className="w-full h-full object-contain cursor-pointer"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleMetadata}
          onClick={togglePlay}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Enter") togglePlay();
          }}
          preload="metadata"
          data-ocid="video.player"
          tabIndex={0}
          aria-label="Video player"
        />

        {/* Controls overlay */}
        <div
          className={cn(
            "absolute inset-0 flex flex-col justify-end transition-opacity duration-300 pointer-events-none",
            showControls ? "opacity-100" : "opacity-0 group-hover:opacity-100",
          )}
        >
          {/* Gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

          <div className="relative z-10 px-4 pb-4 pointer-events-auto space-y-2">
            {/* Timeline scrubber */}
            <div className="flex items-center gap-2 text-xs text-white/80">
              <span className="tabular-nums min-w-[42px]">
                {formatTime(currentTime)}
              </span>
              <div className="flex-1 relative h-1.5 group/bar">
                <input
                  type="range"
                  min={0}
                  max={duration || 0}
                  step={0.01}
                  value={currentTime}
                  onChange={handleSeek}
                  data-ocid="video.timeline"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  aria-label="Video timeline"
                />
                <div className="absolute inset-0 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full bg-primary transition-none"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
              <span className="tabular-nums min-w-[42px] text-right">
                {formatTime(duration)}
              </span>
            </div>

            {/* Bottom controls */}
            <div className="flex items-center gap-3">
              {/* Play/Pause */}
              <button
                type="button"
                onClick={togglePlay}
                data-ocid="video.play_button"
                aria-label={playing ? "Pause" : "Play"}
                className="w-9 h-9 rounded-full glass flex items-center justify-center hover:bg-white/20 transition-smooth"
              >
                {playing ? (
                  <Pause className="w-4 h-4 text-white" />
                ) : (
                  <Play className="w-4 h-4 text-white" />
                )}
              </button>

              {/* Volume */}
              <button
                type="button"
                onClick={toggleMute}
                data-ocid="video.mute_toggle"
                aria-label={muted ? "Unmute" : "Mute"}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/20 transition-smooth"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-white/80" />
                ) : (
                  <Volume2 className="w-4 h-4 text-white/80" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={handleVolumeChange}
                data-ocid="video.volume_slider"
                aria-label="Volume"
                className="w-20 accent-primary cursor-pointer"
              />

              {/* Spacer */}
              <div className="flex-1" />

              {/* Speed */}
              <select
                value={speed}
                onChange={handleSpeedChange}
                data-ocid="video.speed_select"
                aria-label="Playback speed"
                className="bg-black/60 text-white/90 text-xs rounded px-1.5 py-0.5 border border-white/20 cursor-pointer"
              >
                {SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>

              {/* Fullscreen */}
              <button
                type="button"
                onClick={handleFullscreen}
                data-ocid="video.fullscreen_button"
                aria-label="Fullscreen"
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/20 transition-smooth"
              >
                <Maximize2 className="w-4 h-4 text-white/80" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  },
);
