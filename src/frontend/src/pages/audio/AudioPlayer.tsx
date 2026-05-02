import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { WaveformCanvas } from "./AudioWaveform";
import { formatTime } from "./audioUtils";

interface AudioPlayerProps {
  src: string;
  filename: string;
  audioBuffer: AudioBuffer | null;
  trimStart?: number;
  trimEnd?: number;
  className?: string;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function AudioPlayer({
  src,
  filename,
  audioBuffer,
  trimStart,
  trimEnd,
  className,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);

  // Reset state whenever src changes by tracking with a key reset pattern
  const prevSrc = useRef(src);
  if (prevSrc.current !== src) {
    prevSrc.current = src;
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      await audio.play();
      setIsPlaying(true);
    }
  }, [isPlaying]);

  const handleTimeUpdate = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(audio.currentTime);
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setDuration(audio.duration || 0);
  }, []);

  const handleEnded = useCallback(() => setIsPlaying(false), []);

  const handleSeek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = time;
    setCurrentTime(time);
  }, []);

  const handleVolumeChange = useCallback((val: number[]) => {
    const audio = audioRef.current;
    const v = val[0] ?? 1;
    setVolume(v);
    if (audio) audio.volume = v;
    if (v > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = !muted;
    setMuted(next);
    audio.muted = next;
  }, [muted]);

  const handleSpeedChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const s = Number.parseFloat(e.target.value);
      setSpeed(s);
      if (audioRef.current) audioRef.current.playbackRate = s;
    },
    [],
  );

  const skipBackward = useCallback(
    () => handleSeek(Math.max(0, currentTime - 5)),
    [currentTime, handleSeek],
  );
  const skipForward = useCallback(
    () => handleSeek(Math.min(duration, currentTime + 5)),
    [currentTime, duration, handleSeek],
  );

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl bg-card/60 backdrop-blur-sm border border-border/50 p-4",
        className,
      )}
      data-ocid="audio.player"
    >
      {/* Hidden audio element */}
      <audio
        ref={audioRef}
        src={src}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        preload="auto"
      >
        <track kind="captions" srcLang="en" label="English" />
      </audio>

      {/* Filename badge */}
      <div className="flex items-center gap-2 min-w-0">
        <Badge
          variant="secondary"
          className="font-mono text-xs truncate max-w-[200px]"
        >
          {filename}
        </Badge>
      </div>

      {/* Waveform */}
      <div className="h-16 w-full rounded-xl overflow-hidden bg-muted/30 border border-border/30">
        <WaveformCanvas
          audioBuffer={audioBuffer}
          currentTime={currentTime}
          duration={duration}
          trimStart={trimStart}
          trimEnd={trimEnd}
          onSeek={handleSeek}
        />
      </div>

      {/* Timeline scrubber */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-mono text-muted-foreground w-10 text-right">
          {formatTime(currentTime)}
        </span>
        <Slider
          min={0}
          max={duration || 1}
          step={0.01}
          value={[currentTime]}
          onValueChange={(v) => handleSeek(v[0] ?? 0)}
          className="flex-1"
          aria-label="Seek"
          data-ocid="audio.seek_slider"
        />
        <span className="text-xs font-mono text-muted-foreground w-10">
          {formatTime(duration)}
        </span>
      </div>

      {/* Controls row */}
      <div className="flex items-center justify-between gap-2">
        {/* Playback */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={skipBackward}
            className="h-8 w-8"
            aria-label="Skip back 5s"
            data-ocid="audio.skip_back_button"
          >
            <SkipBack className="w-4 h-4" />
          </Button>

          <Button
            variant="default"
            size="icon"
            onClick={togglePlay}
            className="h-10 w-10 rounded-full shadow-lg"
            aria-label={isPlaying ? "Pause" : "Play"}
            data-ocid="audio.play_button"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 translate-x-0.5" />
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={skipForward}
            className="h-8 w-8"
            aria-label="Skip forward 5s"
            data-ocid="audio.skip_forward_button"
          >
            <SkipForward className="w-4 h-4" />
          </Button>
        </div>

        {/* Volume */}
        <div className="flex items-center gap-2 flex-1 max-w-[160px]">
          <button
            type="button"
            onClick={toggleMute}
            className="text-muted-foreground hover:text-foreground transition-colors"
            aria-label={muted ? "Unmute" : "Mute"}
            data-ocid="audio.mute_button"
          >
            {muted || volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <Slider
            min={0}
            max={1}
            step={0.02}
            value={[muted ? 0 : volume]}
            onValueChange={handleVolumeChange}
            className="flex-1"
            aria-label="Volume"
            data-ocid="audio.volume_slider"
          />
        </div>

        {/* Speed */}
        <select
          value={speed}
          onChange={handleSpeedChange}
          className="text-xs bg-muted border border-border rounded-lg px-2 py-1.5 text-foreground cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary"
          aria-label="Playback speed"
          data-ocid="audio.speed_select"
        >
          {SPEED_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}x
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
