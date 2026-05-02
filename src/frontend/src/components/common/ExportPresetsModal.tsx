import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppStore } from "@/store/useAppStore";
import type { ExportPreset, FileCategory } from "@/types";
import { CATEGORY_LABELS } from "@/types";
import { Download, Plus, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

interface ExportPresetsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const FORMATS_BY_CATEGORY: Record<FileCategory, string[]> = {
  images: ["jpg", "png", "webp", "svg", "bmp", "gif"],
  documents: ["txt", "html", "md", "pdf"],
  data: ["json", "csv", "xml", "tsv"],
  audio: ["mp3", "wav", "ogg"],
  video: ["mp4", "webm"],
  archives: ["zip"],
  code: ["js", "ts", "html", "css", "json"],
};

function makeId() {
  return `preset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const BLANK: Omit<ExportPreset, "id"> = {
  name: "",
  category: "images",
  format: "jpg",
  options: {},
};

export function ExportPresetsModal({
  open,
  onOpenChange,
}: ExportPresetsModalProps) {
  const { exportPresets, addPreset, removePreset } = useAppStore();
  const [form, setForm] = useState<Omit<ExportPreset, "id">>(BLANK);
  const [quality, setQuality] = useState("90");
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setForm(BLANK);
    setQuality("90");
    setEditingId(null);
  };

  const handleCategoryChange = (cat: FileCategory) => {
    const formats = FORMATS_BY_CATEGORY[cat];
    setForm((f) => ({ ...f, category: cat, format: formats[0] }));
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      toast.error("Preset name is required");
      return;
    }
    if (editingId) removePreset(editingId);
    addPreset({
      ...form,
      id: editingId ?? makeId(),
      options: { quality: Number(quality) },
    });
    toast.success(editingId ? "Preset updated" : "Preset saved");
    resetForm();
  };

  const handleEdit = (p: ExportPreset) => {
    setForm({
      name: p.name,
      category: p.category,
      format: p.format,
      options: p.options,
    });
    setQuality(String(p.options.quality ?? 90));
    setEditingId(p.id);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(exportPresets, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rysem-presets.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Presets exported");
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string) as ExportPreset[];
        if (!Array.isArray(data)) throw new Error("Invalid format");
        for (const p of data) addPreset({ ...p, id: makeId() });
        toast.success(`${data.length} presets imported`);
      } catch {
        toast.error("Invalid presets JSON file");
      }
    };
    reader.readAsText(file);
    if (fileRef.current) fileRef.current.value = "";
  };

  const availableFormats = FORMATS_BY_CATEGORY[form.category];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl max-h-[85vh] overflow-y-auto glass border-white/20"
        data-ocid="export-presets.dialog"
      >
        <DialogHeader>
          <DialogTitle className="text-lg font-display font-semibold">
            Export Presets
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 pt-2">
          {/* Create / edit form */}
          <div className="rounded-xl border border-border/40 bg-card/30 p-4 space-y-4">
            <h3 className="text-sm font-semibold text-foreground">
              {editingId ? "Edit Preset" : "New Preset"}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Preset Name
                </Label>
                <Input
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="e.g. High Quality JPEG"
                  className="bg-background/50"
                  data-ocid="export-presets.name.input"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Category
                </Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => handleCategoryChange(v as FileCategory)}
                >
                  <SelectTrigger
                    className="bg-background/50"
                    data-ocid="export-presets.category.select"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="glass border-white/20">
                    {(Object.keys(CATEGORY_LABELS) as FileCategory[]).map(
                      (cat) => (
                        <SelectItem key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Output Format
                </Label>
                <Select
                  value={form.format}
                  onValueChange={(v) => setForm((f) => ({ ...f, format: v }))}
                >
                  <SelectTrigger
                    className="bg-background/50"
                    data-ocid="export-presets.format.select"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="glass border-white/20">
                    {availableFormats.map((fmt) => (
                      <SelectItem key={fmt} value={fmt}>
                        {fmt.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Quality (1–100)
                </Label>
                <Input
                  type="number"
                  min="1"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(e.target.value)}
                  className="bg-background/50"
                  data-ocid="export-presets.quality.input"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              {editingId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetForm}
                  data-ocid="export-presets.cancel.button"
                >
                  Cancel
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={handleSave}
                data-ocid="export-presets.save.button"
                className="gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {editingId ? "Update Preset" : "Save Preset"}
              </Button>
            </div>
          </div>

          {/* Saved presets list */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                Saved Presets ({exportPresets.length})
              </h3>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                  className="gap-1.5 text-xs"
                  data-ocid="export-presets.import.button"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleExportJson}
                  disabled={!exportPresets.length}
                  className="gap-1.5 text-xs"
                  data-ocid="export-presets.export.button"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleImportJson}
                  aria-label="Import presets JSON"
                />
              </div>
            </div>

            {exportPresets.length === 0 ? (
              <div
                className="flex items-center justify-center py-8 text-sm text-muted-foreground rounded-xl border border-border/30 bg-card/10"
                data-ocid="export-presets.empty_state"
              >
                No presets saved yet. Create one above.
              </div>
            ) : (
              <div className="divide-y divide-border/30 rounded-xl border border-border/40 bg-card/20 overflow-hidden">
                {exportPresets.map((p, i) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-white/3 transition-colors"
                    data-ocid={`export-presets.item.${i + 1}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {p.name}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {p.category} · {p.format.toUpperCase()} · Q
                        {p.options.quality ?? 90}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className="text-xs uppercase shrink-0"
                    >
                      {p.format}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => handleEdit(p)}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded"
                      data-ocid={`export-presets.edit_button.${i + 1}`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => removePreset(p.id)}
                      className="p-1 rounded text-muted-foreground hover:text-destructive transition-colors"
                      aria-label="Delete preset"
                      data-ocid={`export-presets.delete_button.${i + 1}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
