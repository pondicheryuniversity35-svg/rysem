import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowDownUp,
  ChevronDown,
  Copy,
  Download,
  FileJson,
  Minimize2,
  RotateCcw,
  Sparkles,
  Trash2,
  WrapText,
} from "lucide-react";
import type { DataFormat } from "./dataUtils";

export type ExportTarget = "json" | "csv" | "tsv" | "xml";

interface DataToolbarProps {
  format: DataFormat;
  rowCount: number;
  colCount: number;
  isDirty: boolean;
  canUndo: boolean;
  viewMode?: "table" | "tree" | "raw";
  onViewModeChange?: (mode: "table" | "tree" | "raw") => void;
  onPrettyPrint?: () => void;
  onMinify?: () => void;
  onExport: (target: ExportTarget) => void;
  onRemoveDuplicates?: () => void;
  onReset?: () => void;
  onCopy?: () => void;
  onFormatXml?: () => void;
  onMinifyXml?: () => void;
  onConvertXmlToJson?: () => void;
  sortColumn?: string;
  sortDir?: "asc" | "desc" | "none";
  columns?: string[];
  onSortChange?: (col: string, dir: "asc" | "desc") => void;
  filterColumn?: string;
  filterValue?: string;
  onFilterColumnChange?: (col: string) => void;
  onFilterValueChange?: (val: string) => void;
}

const FORMAT_LABEL: Record<DataFormat, string> = {
  json: "JSON",
  csv: "CSV",
  tsv: "TSV",
  xml: "XML",
  xls: "XLS",
  xlsx: "XLSX",
};

const EXPORT_OPTIONS: Record<
  DataFormat,
  { label: string; target: ExportTarget }[]
> = {
  json: [
    { label: "Export as CSV", target: "csv" },
    { label: "Export as TSV", target: "tsv" },
    { label: "Export as XML", target: "xml" },
  ],
  csv: [
    { label: "Export as JSON", target: "json" },
    { label: "Export as TSV", target: "tsv" },
    { label: "Export as XML", target: "xml" },
  ],
  tsv: [
    { label: "Export as CSV", target: "csv" },
    { label: "Export as JSON", target: "json" },
  ],
  xml: [
    { label: "Export as JSON", target: "json" },
    { label: "Export as CSV", target: "csv" },
  ],
  xls: [
    { label: "Export as JSON", target: "json" },
    { label: "Export as CSV", target: "csv" },
  ],
  xlsx: [
    { label: "Export as JSON", target: "json" },
    { label: "Export as CSV", target: "csv" },
  ],
};

export function DataToolbar({
  format,
  rowCount,
  colCount,
  isDirty,
  canUndo,
  viewMode,
  onViewModeChange,
  onPrettyPrint,
  onMinify,
  onExport,
  onRemoveDuplicates,
  onReset,
  onCopy,
  onFormatXml,
  onMinifyXml,
  onConvertXmlToJson,
  sortColumn,
  sortDir,
  columns = [],
  onSortChange,
  filterColumn,
  filterValue,
  onFilterColumnChange,
  onFilterValueChange,
}: DataToolbarProps) {
  const isTable =
    format === "csv" ||
    format === "tsv" ||
    format === "xls" ||
    format === "xlsx";
  const isJson = format === "json";
  const isXml = format === "xml";

  return (
    <div
      data-ocid="data.toolbar"
      className="flex flex-wrap items-center gap-2 px-4 py-2.5 bg-card/60 border-b border-border/40 backdrop-blur-sm"
    >
      {/* Format Badge + Stats */}
      <Badge variant="secondary" className="font-mono text-xs shrink-0">
        {FORMAT_LABEL[format]}
      </Badge>
      <span className="text-xs text-muted-foreground shrink-0">
        {rowCount} rows · {colCount} cols
      </span>
      {isDirty && (
        <Badge
          variant="outline"
          className="text-xs text-chart-2 border-chart-2/40 shrink-0"
        >
          Modified
        </Badge>
      )}

      <div className="flex-1" />

      {/* JSON controls */}
      {isJson && (
        <>
          {viewMode && onViewModeChange && (
            <div
              data-ocid="data.view_mode.toggle"
              className="flex rounded-lg overflow-hidden border border-border/50"
            >
              {(["table", "tree", "raw"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  data-ocid={`data.view_mode.${m}`}
                  onClick={() => onViewModeChange(m)}
                  className={`px-3 py-1 text-xs capitalize transition-colors ${
                    viewMode === m
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            data-ocid="data.pretty_button"
            className="h-7 gap-1 text-xs"
            onClick={onPrettyPrint}
            title="Pretty Print"
          >
            <WrapText className="w-3.5 h-3.5" />
            Pretty
          </Button>
          <Button
            variant="ghost"
            size="sm"
            data-ocid="data.minify_button"
            className="h-7 gap-1 text-xs"
            onClick={onMinify}
            title="Minify"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            Minify
          </Button>
        </>
      )}

      {/* XML controls */}
      {isXml && (
        <>
          <Button
            variant="ghost"
            size="sm"
            data-ocid="data.format_xml_button"
            className="h-7 gap-1 text-xs"
            onClick={onFormatXml}
            title="Format XML"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Format
          </Button>
          <Button
            variant="ghost"
            size="sm"
            data-ocid="data.minify_xml_button"
            className="h-7 gap-1 text-xs"
            onClick={onMinifyXml}
            title="Minify XML"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            Minify
          </Button>
          <Button
            variant="ghost"
            size="sm"
            data-ocid="data.xml_to_json_button"
            className="h-7 gap-1 text-xs"
            onClick={onConvertXmlToJson}
            title="Convert to JSON"
          >
            <FileJson className="w-3.5 h-3.5" />
            To JSON
          </Button>
        </>
      )}

      {/* Table controls */}
      {isTable && columns.length > 0 && (
        <>
          {/* Sort */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                data-ocid="data.sort.dropdown"
                className="h-7 gap-1 text-xs"
              >
                <ArrowDownUp className="w-3.5 h-3.5" />
                {sortColumn ? `${sortColumn} ${sortDir}` : "Sort"}
                <ChevronDown className="w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="text-xs">Sort By</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {columns.map((col) => (
                <DropdownMenuItem
                  key={col}
                  className="text-xs flex items-center justify-between"
                >
                  <span className="truncate">{col}</span>
                  <span className="flex gap-1">
                    <button
                      type="button"
                      className={`px-1.5 py-0.5 rounded text-[10px] ${sortColumn === col && sortDir === "asc" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                      onClick={() => onSortChange?.(col, "asc")}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className={`px-1.5 py-0.5 rounded text-[10px] ${sortColumn === col && sortDir === "desc" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                      onClick={() => onSortChange?.(col, "desc")}
                    >
                      ↓
                    </button>
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Filter */}
          <div className="flex items-center gap-1.5 border border-border/50 rounded-lg px-2 py-1">
            <Select value={filterColumn} onValueChange={onFilterColumnChange}>
              <SelectTrigger
                data-ocid="data.filter.column_select"
                className="h-5 border-0 p-0 text-xs bg-transparent w-20 focus:ring-0 [&>span]:truncate"
              >
                <SelectValue placeholder="Column" />
              </SelectTrigger>
              <SelectContent>
                {columns.map((col) => (
                  <SelectItem key={col} value={col} className="text-xs">
                    {col}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <input
              data-ocid="data.filter.value_input"
              type="text"
              value={filterValue ?? ""}
              onChange={(e) => onFilterValueChange?.(e.target.value)}
              placeholder="Filter…"
              className="bg-transparent text-xs w-24 outline-none placeholder:text-muted-foreground/50"
            />
          </div>

          {/* Remove Duplicates */}
          <Button
            variant="ghost"
            size="sm"
            data-ocid="data.remove_duplicates_button"
            className="h-7 gap-1 text-xs"
            onClick={onRemoveDuplicates}
            title="Remove duplicate rows"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Dedup
          </Button>
        </>
      )}

      {/* Copy */}
      <Button
        variant="ghost"
        size="icon"
        data-ocid="data.copy_button"
        className="h-7 w-7"
        onClick={onCopy}
        title="Copy to clipboard"
      >
        <Copy className="w-3.5 h-3.5" />
      </Button>

      {/* Reset */}
      {canUndo && (
        <Button
          variant="ghost"
          size="icon"
          data-ocid="data.reset_button"
          className="h-7 w-7 text-muted-foreground"
          onClick={onReset}
          title="Reset changes"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </Button>
      )}

      {/* Export */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="sm"
            data-ocid="data.export.dropdown"
            className="h-7 gap-1 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Export
            <ChevronDown className="w-3 h-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel className="text-xs">Export As</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {EXPORT_OPTIONS[format]?.map((opt) => (
            <DropdownMenuItem
              key={opt.target}
              className="text-xs"
              data-ocid={`data.export.${opt.target}`}
              onClick={() => onExport(opt.target)}
            >
              {opt.label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Presets
          </DropdownMenuLabel>
          <DropdownMenuItem
            className="text-xs"
            data-ocid="data.export.preset_api"
            onClick={() => onExport("json")}
          >
            🔌 API Ready (JSON)
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-xs"
            data-ocid="data.export.preset_spreadsheet"
            onClick={() => onExport("csv")}
          >
            📊 Spreadsheet (CSV)
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-xs"
            data-ocid="data.export.preset_structured"
            onClick={() => onExport("xml")}
          >
            🏗️ Structured (XML)
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-xs"
            data-ocid="data.export.preset_tsv"
            onClick={() => onExport("tsv")}
          >
            📋 Tab-separated (TSV)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
