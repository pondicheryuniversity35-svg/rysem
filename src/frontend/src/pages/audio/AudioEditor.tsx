import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { FileEntry } from "@/types";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Music2,
  Scissors,
  Sliders,
  Wand2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AudioPlayer } from "./AudioPlayer";
import {
  QUALITY_PRESETS,
  type QualityPreset,
  applyGain,
  decodeAudio,
  downloadBlob,
  encodeOgg,
  encodeWav,
  estimateBitrate,
  formatFileSize,
  formatTime,
  normalizeBuffer,
  resampleBuffer,
  sliceBuffer,
} from "./audioUtils";

interface AudioEditorProps {
  files: FileEntry[];
  activeFile: FileEntry;
}

type ExportFormat = "wav" | "ogg";

interface ProcessingState {
  loading: boolean;
  success: boolean;
  error: string | null;
}

function MetadataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-border/30 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xs font-mono text-foreground">{value}</span>
    </div>
  );
}

export function AudioEditor({ files, activeFile }: AudioEditorProps) {
  const ctxRef = useRef<AudioContext | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);

  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [gainDb, setGainDb] = useState(0);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("wav");
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>("standard");
  const [processing, setProcessing] = useState<ProcessingState>({
    loading: false,
    success: false,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    async function decode() {
      setIsDecoding(true);
      setAudioBuffer(null);
      try {
        if (!ctxRef.current || ctxRef.current.state === "closed") {
          ctxRef.current = new AudioContext();
        }
        const buf = await decodeAudio(ctxRef.current, activeFile.dataUrl);
        if (!cancelled) {
          setAudioBuffer(buf);
          setTrimStart(0);
          setTrimEnd(buf.duration);
        }
      } catch (err) {
        console.error("[AudioEditor] decode failed:", err);
        if (!cancelled) {
          const msg =
            err instanceof Error ? err.message : "Failed to decode audio file";
          toast.error(msg);
        }
      } finally {
        if (!cancelled) setIsDecoding(false);
      }
    }
    decode();
    return () => {
      cancelled = true;
    };
  }, [activeFile]);

  const metadata = audioBuffer
    ? {
        duration: audioBuffer.duration,
        sampleRate: audioBuffer.sampleRate,
        channels: audioBuffer.numberOfChannels,
        estimatedBitrate: estimateBitrate(
          activeFile.size,
          audioBuffer.duration,
        ),
        fileSize: activeFile.size,
      }
    : null;

  const runExport = useCallback(
    async (operationFn: (buf: AudioBuffer) => Promise<AudioBuffer | null>) => {
      if (!audioBuffer) return;
      setProcessing({ loading: true, success: false, error: null });
      try {
        const preset = QUALITY_PRESETS[qualityPreset];
        let buf = (await operationFn(audioBuffer)) ?? audioBuffer;
        buf = await resampleBuffer(buf, preset.sampleRate, preset.channels);

        let blob: Blob;
        let ext: string;
        if (exportFormat === "ogg") {
          blob = await encodeOgg(buf);
          ext = "ogg";
        } else {
          blob = encodeWav(buf);
          ext = "wav";
        }
        const baseName = activeFile.name.replace(/\.[^.]+$/, "");
        downloadBlob(blob, `${baseName}_exported.${ext}`);
        setProcessing({ loading: false, success: true, error: null });
        toast.success("Export complete!");
        setTimeout(
          () => setProcessing((p) => ({ ...p, success: false })),
          3000,
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Export failed";
        setProcessing({ loading: false, success: false, error: msg });
        toast.error(msg);
      }
    },
    [audioBuffer, activeFile, exportFormat, qualityPreset],
  );

  const handleTrim = useCallback(() => {
    runExport(async (buf) => sliceBuffer(buf, trimStart, trimEnd));
  }, [runExport, trimStart, trimEnd]);

  const handleVolumeBoost = useCallback(() => {
    const multiplier = 10 ** (gainDb / 20);
    runExport(async (buf) => applyGain(buf, multiplier));
  }, [runExport, gainDb]);

  const handleNormalize = useCallback(() => {
    runExport(async (buf) => normalizeBuffer(buf));
  }, [runExport]);

  const handleConvert = useCallback(() => {
    runExport(async (buf) => buf);
  }, [runExport]);

  const handleBatchExport = useCallback(async () => {
    if (files.length === 0) return;
    setProcessing({ loading: true, success: false, error: null });
    try {
      const audioCtx = new AudioContext();
      const preset = QUALITY_PRESETS[qualityPreset];

      for (const file of files) {
        const buf = await decodeAudio(audioCtx, file.dataUrl);
        const resampled = await resampleBuffer(
          buf,
          preset.sampleRate,
          preset.channels,
        );
        const baseName = file.name.replace(/\.[^.]+$/, "");
        if (exportFormat === "ogg") {
          downloadBlob(await encodeOgg(resampled), `${baseName}.ogg`);
        } else {
          downloadBlob(encodeWav(resampled), `${baseName}.wav`);
        }
        await new Promise<void>((r) => setTimeout(r, 200));
      }

      await audioCtx.close();
      setProcessing({ loading: false, success: true, error: null });
      toast.success(`${files.length} files exported`);
      setTimeout(() => setProcessing((p) => ({ ...p, success: false })), 3000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Batch export failed";
      setProcessing({ loading: false, success: false, error: msg });
      toast.error(msg);
    }
  }, [files, exportFormat, qualityPreset]);

  return (
    <div className="flex flex-col h-full gap-4 p-4" data-ocid="audio.editor">
      <AudioPlayer
        src={activeFile.dataUrl}
        filename={activeFile.name}
        audioBuffer={audioBuffer}
        trimStart={trimStart}
        trimEnd={audioBuffer ? trimEnd : undefined}
      />

      {isDecoding && (
        <div
          className="flex items-center gap-2 text-sm text-muted-foreground"
          data-ocid="audio.loading_state"
        >
          <Loader2 className="w-4 h-4 animate-spin" />
          Decoding audio…
        </div>
      )}

      {audioBuffer && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1 min-h-0">
          <div className="lg:col-span-2 flex flex-col gap-3">
            <Tabs defaultValue="trim" data-ocid="audio.tools_tabs">
              <TabsList className="glass">
                <TabsTrigger value="trim" data-ocid="audio.trim_tab">
                  <Scissors className="w-3.5 h-3.5 mr-1.5" />
                  Trim
                </TabsTrigger>
                <TabsTrigger value="volume" data-ocid="audio.volume_tab">
                  <Sliders className="w-3.5 h-3.5 mr-1.5" />
                  Volume
                </TabsTrigger>
                <TabsTrigger value="convert" data-ocid="audio.convert_tab">
                  <Wand2 className="w-3.5 h-3.5 mr-1.5" />
                  Convert
                </TabsTrigger>
              </TabsList>

              <TabsContent value="trim" className="mt-3 space-y-4">
                <div className="rounded-xl bg-card/40 border border-border/40 p-4 space-y-3">
                  <p className="text-sm font-medium">Trim Range</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Start (seconds)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={audioBuffer.duration}
                        step={0.1}
                        value={trimStart}
                        onChange={(e) =>
                          setTrimStart(Number.parseFloat(e.target.value) || 0)
                        }
                        className="h-9 font-mono text-sm"
                        data-ocid="audio.trim_start_input"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">End (seconds)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={audioBuffer.duration}
                        step={0.1}
                        value={trimEnd}
                        onChange={(e) =>
                          setTrimEnd(
                            Number.parseFloat(e.target.value) ||
                              audioBuffer.duration,
                          )
                        }
                        className="h-9 font-mono text-sm"
                        data-ocid="audio.trim_end_input"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Preview: {formatTime(trimStart)} → {formatTime(trimEnd)} (
                    {formatTime(Math.max(0, trimEnd - trimStart))} selected)
                  </p>
                  <Button
                    onClick={handleTrim}
                    disabled={processing.loading}
                    className="w-full"
                    data-ocid="audio.trim_export_button"
                  >
                    {processing.loading ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Scissors className="w-4 h-4 mr-2" />
                    )}
                    Trim &amp; Export
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="volume" className="mt-3 space-y-4">
                <div className="rounded-xl bg-card/40 border border-border/40 p-4 space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <Label className="text-xs">Volume Boost</Label>
                      <span className="text-xs font-mono text-primary">
                        {gainDb > 0 ? "+" : ""}
                        {gainDb} dB
                      </span>
                    </div>
                    <Input
                      type="range"
                      min={-24}
                      max={24}
                      step={1}
                      value={gainDb}
                      onChange={(e) =>
                        setGainDb(Number.parseInt(e.target.value))
                      }
                      className="accent-primary h-2"
                      data-ocid="audio.gain_slider"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>-24 dB</span>
                      <span>0 dB</span>
                      <span>+24 dB</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleVolumeBoost}
                      disabled={processing.loading}
                      className="flex-1"
                      data-ocid="audio.gain_export_button"
                    >
                      {processing.loading ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Sliders className="w-4 h-4 mr-2" />
                      )}
                      Apply &amp; Export
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={handleNormalize}
                      disabled={processing.loading}
                      data-ocid="audio.normalize_button"
                    >
                      <Wand2 className="w-4 h-4 mr-1.5" />
                      Normalize
                    </Button>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="convert" className="mt-3 space-y-4">
                <div className="rounded-xl bg-card/40 border border-border/40 p-4 space-y-4">
                  <div className="space-y-2">
                    <Label className="text-xs">Export Format</Label>
                    <div className="flex gap-2">
                      {(["wav", "ogg"] as ExportFormat[]).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setExportFormat(fmt)}
                          className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                            exportFormat === fmt
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-muted/30 border-border/50 text-muted-foreground hover:border-primary/50"
                          }`}
                          data-ocid={`audio.format_${fmt}_button`}
                        >
                          .{fmt.toUpperCase()}
                        </button>
                      ))}
                    </div>
                    {exportFormat === "wav" && (
                      <p className="text-xs text-muted-foreground/70 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Browser MP3 encoding not supported — exporting as WAV
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs">Quality Preset</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        Object.entries(QUALITY_PRESETS) as [
                          QualityPreset,
                          (typeof QUALITY_PRESETS)[QualityPreset],
                        ][]
                      ).map(([key, preset]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setQualityPreset(key)}
                          className={`py-2 px-3 rounded-lg border text-left transition-colors ${
                            qualityPreset === key
                              ? "bg-primary/20 border-primary text-foreground"
                              : "bg-muted/20 border-border/50 text-muted-foreground hover:border-primary/40"
                          }`}
                          data-ocid={`audio.quality_${key}_button`}
                        >
                          <div className="text-xs font-medium">
                            {preset.label}
                          </div>
                          <div className="text-xs opacity-60">
                            {preset.description}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    onClick={handleConvert}
                    disabled={processing.loading}
                    className="w-full"
                    data-ocid="audio.convert_button"
                  >
                    {processing.loading ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4 mr-2" />
                    )}
                    Convert &amp; Download
                  </Button>
                </div>
              </TabsContent>
            </Tabs>

            {processing.success && (
              <div
                className="flex items-center gap-2 text-sm text-[var(--color-success)] bg-[oklch(from_var(--color-success)_l_c_h_/_0.1)] border border-[oklch(from_var(--color-success)_l_c_h_/_0.2)] rounded-lg px-3 py-2"
                data-ocid="audio.success_state"
              >
                <CheckCircle2 className="w-4 h-4" />
                Export complete!
              </div>
            )}
            {processing.error && (
              <div
                className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2"
                data-ocid="audio.error_state"
              >
                <AlertCircle className="w-4 h-4" />
                {processing.error}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {metadata && (
              <div className="rounded-xl bg-card/40 border border-border/40 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Music2 className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">File Info</span>
                </div>
                <MetadataRow
                  label="Duration"
                  value={formatTime(metadata.duration)}
                />
                <MetadataRow
                  label="Sample Rate"
                  value={`${metadata.sampleRate.toLocaleString()} Hz`}
                />
                <MetadataRow
                  label="Channels"
                  value={metadata.channels === 1 ? "Mono" : "Stereo"}
                />
                <MetadataRow
                  label="Est. Bitrate"
                  value={`${metadata.estimatedBitrate} kbps`}
                />
                <MetadataRow
                  label="File Size"
                  value={formatFileSize(metadata.fileSize)}
                />
              </div>
            )}

            <Separator />

            <div className="rounded-xl bg-card/40 border border-border/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Batch Export</span>
                <Badge variant="secondary" className="font-mono text-xs">
                  {files.length} file{files.length !== 1 ? "s" : ""}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Convert all loaded audio files to {exportFormat.toUpperCase()}{" "}
                and download individually.
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={handleBatchExport}
                disabled={processing.loading || files.length < 2}
                data-ocid="audio.batch_export_button"
              >
                {processing.loading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 mr-2" />
                )}
                Export All Files
              </Button>
              {files.length < 2 && (
                <p className="text-xs text-muted-foreground/60">
                  Load 2+ files to enable batch export
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
