import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Bold,
  ChevronDown,
  Code2,
  Download,
  FileText,
  Italic,
  Merge,
  Printer,
  RefreshCw,
  Scissors,
  Underline,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { DocFormat } from "./documentUtils";

interface DocumentToolbarProps {
  format: DocFormat;
  fileName: string;
  wordCount?: number;
  currentPage?: number;
  totalPages?: number;
  zoom?: number;
  splitMode?: boolean;
  convertOptions?: Array<{ label: string; value: string }>;
  onConvert?: (target: string) => void;
  onExport?: (preset: string) => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onPrevPage?: () => void;
  onNextPage?: () => void;
  onToggleSplit?: () => void;
  onMergePdf?: () => void;
  onBold?: () => void;
  onItalic?: () => void;
  onUnderline?: () => void;
  onExportHtml?: () => void;
  onExportTxt?: () => void;
  onExportMd?: () => void;
}

export function DocumentToolbar({
  format,
  fileName,
  wordCount,
  currentPage,
  totalPages,
  zoom,
  convertOptions = [],
  onConvert,
  onExport,
  onZoomIn,
  onZoomOut,
  onPrevPage,
  onNextPage,
  onToggleSplit,
  onMergePdf,
  onBold,
  onItalic,
  onUnderline,
  onExportHtml,
  onExportTxt,
  onExportMd,
}: DocumentToolbarProps) {
  const formatColors: Record<DocFormat, string> = {
    txt: "bg-muted text-muted-foreground",
    md: "bg-primary/20 text-primary",
    html: "bg-accent/20 text-accent-foreground",
    rtf: "bg-secondary text-secondary-foreground",
    pdf: "bg-destructive/20 text-destructive-foreground",
    doc: "bg-primary/20 text-primary",
    docx: "bg-primary/20 text-primary",
    ppt: "bg-orange-500/20 text-orange-400",
    pptx: "bg-orange-500/20 text-orange-400",
    xls: "bg-emerald-500/20 text-emerald-400",
    xlsx: "bg-emerald-500/20 text-emerald-400",
    unknown: "bg-muted text-muted-foreground",
  };

  return (
    <div
      data-ocid="doc.toolbar"
      className="flex items-center gap-1.5 px-4 py-2 bg-card/60 backdrop-blur-sm border-b border-border/50 overflow-x-auto scrollbar-none flex-shrink-0"
    >
      {/* File info */}
      <Badge
        className={`text-xs font-mono uppercase shrink-0 ${formatColors[format]}`}
      >
        {format}
      </Badge>
      <span className="text-xs text-muted-foreground truncate max-w-[160px] shrink-0">
        {fileName}
      </span>
      {wordCount !== undefined && (
        <span className="text-xs text-muted-foreground/60 shrink-0">
          {wordCount.toLocaleString()} words
        </span>
      )}

      <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />

      {/* RTF text formatting */}
      {format === "rtf" && (
        <>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 shrink-0"
            onClick={onBold}
            data-ocid="doc.bold_button"
            aria-label="Bold"
          >
            <Bold className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 shrink-0"
            onClick={onItalic}
            data-ocid="doc.italic_button"
            aria-label="Italic"
          >
            <Italic className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 shrink-0"
            onClick={onUnderline}
            data-ocid="doc.underline_button"
            aria-label="Underline"
          >
            <Underline className="w-3.5 h-3.5" />
          </Button>
          <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />
        </>
      )}

      {/* MD split toggle */}
      {format === "md" && (
        <>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1.5 text-xs shrink-0"
            onClick={onToggleSplit}
            data-ocid="doc.split_toggle"
          >
            <Code2 className="w-3.5 h-3.5" />
            Split View
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1.5 text-xs shrink-0"
            onClick={onExportHtml}
            data-ocid="doc.export_html_button"
          >
            <Download className="w-3.5 h-3.5" />
            Export HTML
          </Button>
          <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />
        </>
      )}

      {/* HTML save */}
      {format === "html" && (
        <>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1.5 text-xs shrink-0"
            onClick={onExportHtml}
            data-ocid="doc.save_html_button"
          >
            <Download className="w-3.5 h-3.5" />
            Save HTML
          </Button>
          <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />
        </>
      )}

      {/* RTF export */}
      {format === "rtf" && (
        <>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1.5 text-xs shrink-0"
            onClick={onExportTxt}
            data-ocid="doc.export_txt_button"
          >
            <FileText className="w-3.5 h-3.5" />
            TXT
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1.5 text-xs shrink-0"
            onClick={onExportMd}
            data-ocid="doc.export_md_button"
          >
            <Code2 className="w-3.5 h-3.5" />
            MD
          </Button>
          <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />
        </>
      )}

      {/* PDF controls */}
      {format === "pdf" && (
        <>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 shrink-0"
            onClick={onZoomOut}
            data-ocid="doc.zoom_out_button"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </Button>
          <span className="text-xs text-muted-foreground min-w-[3rem] text-center shrink-0">
            {zoom ?? 100}%
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 shrink-0"
            onClick={onZoomIn}
            data-ocid="doc.zoom_in_button"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </Button>
          <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 shrink-0"
            onClick={onPrevPage}
            data-ocid="doc.prev_page_button"
            aria-label="Previous page"
            disabled={currentPage === 1}
          >
            <span className="text-xs">‹</span>
          </Button>
          <span className="text-xs text-muted-foreground shrink-0">
            {currentPage ?? 1} / {totalPages ?? 1}
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 shrink-0"
            onClick={onNextPage}
            data-ocid="doc.next_page_button"
            aria-label="Next page"
            disabled={currentPage === totalPages}
          >
            <span className="text-xs">›</span>
          </Button>
          <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />
          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1.5 text-xs shrink-0"
            onClick={onToggleSplit}
            data-ocid="doc.pdf_split_button"
          >
            <Scissors className="w-3.5 h-3.5" />
            Split
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1.5 text-xs shrink-0"
            onClick={onMergePdf}
            data-ocid="doc.pdf_merge_button"
          >
            <Merge className="w-3.5 h-3.5" />
            Merge
          </Button>
          <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />
        </>
      )}

      {/* Convert */}
      {convertOptions.length > 0 && onConvert && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 gap-1.5 text-xs shrink-0"
              data-ocid="doc.convert_button"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Convert
              <ChevronDown className="w-3 h-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-[180px]">
            {convertOptions.map((opt) => (
              <DropdownMenuItem
                key={opt.value}
                onClick={() => onConvert(opt.value)}
                data-ocid={`doc.convert.${opt.value}`}
              >
                {opt.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* Export presets */}
      {onExport && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 gap-1.5 text-xs shrink-0"
              data-ocid="doc.export_preset_button"
            >
              <Download className="w-3.5 h-3.5" />
              Export
              <ChevronDown className="w-3 h-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem
              onClick={() => onExport("print")}
              data-ocid="doc.preset.print"
            >
              <Printer className="w-3.5 h-3.5 mr-2" />
              Print (PDF)
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onExport("web")}
              data-ocid="doc.preset.web"
            >
              <Code2 className="w-3.5 h-3.5 mr-2" />
              Web (HTML)
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onExport("archive")}
              data-ocid="doc.preset.archive"
            >
              <FileText className="w-3.5 h-3.5 mr-2" />
              Archive (TXT)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
