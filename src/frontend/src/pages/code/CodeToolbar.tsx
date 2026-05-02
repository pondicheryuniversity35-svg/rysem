import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  AlignLeft,
  Braces,
  Check,
  ClipboardCopy,
  Code2,
  Download,
  Minimize2,
  RefreshCw,
  Search,
  WrapText,
  X,
} from "lucide-react";
import type { CodeLanguage } from "./codeUtils";

interface CodeToolbarProps {
  filename: string;
  language: CodeLanguage;
  onLanguageChange: (lang: CodeLanguage) => void;
  tabSize: 2 | 4;
  onTabSizeChange: (size: 2 | 4) => void;
  wordWrap: boolean;
  onWordWrapToggle: () => void;
  onFormat: () => void;
  onMinify: () => void;
  onAutoprefixCss?: () => void;
  onTranspileTs?: () => void;
  onValidate: () => void;
  onFind: () => void;
  onCopy: () => void;
  onDownload: () => void;
  onClose: () => void;
  copied: boolean;
}

const LANG_OPTIONS: { value: CodeLanguage; label: string }[] = [
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "json", label: "JSON" },
  { value: "xml", label: "XML" },
];

export function CodeToolbar({
  filename,
  language,
  onLanguageChange,
  tabSize,
  onTabSizeChange,
  wordWrap,
  onWordWrapToggle,
  onFormat,
  onMinify,
  onAutoprefixCss,
  onTranspileTs,
  onValidate,
  onFind,
  onCopy,
  onDownload,
  onClose,
  copied,
}: CodeToolbarProps) {
  return (
    <div className="flex flex-col border-b border-border/60 bg-card/80 backdrop-blur-sm">
      {/* Row 1: File info + controls */}
      <div className="flex items-center gap-3 px-4 py-2.5">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Code2 className="w-4 h-4 text-primary flex-shrink-0" />
          <span
            className="text-sm font-mono text-foreground truncate"
            title={filename}
          >
            {filename}
          </span>
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-muted-foreground">Lang:</span>
          <select
            data-ocid="code.language_select"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as CodeLanguage)}
            className="bg-input border border-border/60 text-foreground text-xs rounded-md px-2 py-1 outline-none focus:ring-1 focus:ring-ring transition-smooth"
          >
            {LANG_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {/* Tab size */}
        <div className="flex items-center gap-0 rounded-md border border-border/60 overflow-hidden">
          {([2, 4] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              data-ocid={`code.tab_size_${sz}`}
              onClick={() => onTabSizeChange(sz)}
              className={cn(
                "px-2.5 py-1 text-xs transition-smooth",
                tabSize === sz
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary",
              )}
            >
              {sz}
            </button>
          ))}
        </div>

        <button
          type="button"
          data-ocid="code.word_wrap_toggle"
          onClick={onWordWrapToggle}
          title="Toggle word wrap"
          className={cn(
            "p-1.5 rounded-md transition-smooth",
            wordWrap
              ? "bg-primary/20 text-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary",
          )}
        >
          <WrapText className="w-4 h-4" />
        </button>

        <Separator orientation="vertical" className="h-5" />

        <button
          type="button"
          data-ocid="code.close_button"
          onClick={onClose}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-smooth"
          title="Close file"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Row 2: Action buttons */}
      <div className="flex items-center gap-1.5 px-4 pb-2.5 flex-wrap">
        <Button
          data-ocid="code.format_button"
          variant="outline"
          size="sm"
          onClick={onFormat}
          className="h-7 text-xs gap-1.5"
        >
          <AlignLeft className="w-3 h-3" />
          Format
        </Button>

        <Button
          data-ocid="code.minify_button"
          variant="outline"
          size="sm"
          onClick={onMinify}
          className="h-7 text-xs gap-1.5"
        >
          <Minimize2 className="w-3 h-3" />
          Minify
        </Button>

        <Button
          data-ocid="code.validate_button"
          variant="outline"
          size="sm"
          onClick={onValidate}
          className="h-7 text-xs gap-1.5"
        >
          <Braces className="w-3 h-3" />
          Validate
        </Button>

        {language === "css" && onAutoprefixCss && (
          <Button
            data-ocid="code.autoprefix_button"
            variant="outline"
            size="sm"
            onClick={onAutoprefixCss}
            className="h-7 text-xs gap-1.5"
          >
            <RefreshCw className="w-3 h-3" />
            Auto-prefix
          </Button>
        )}

        {language === "typescript" && onTranspileTs && (
          <Button
            data-ocid="code.transpile_button"
            variant="outline"
            size="sm"
            onClick={onTranspileTs}
            className="h-7 text-xs gap-1.5 text-chart-2 border-chart-2/40 hover:bg-chart-2/10"
          >
            <RefreshCw className="w-3 h-3" />
            TS → JS
          </Button>
        )}

        <Separator orientation="vertical" className="h-5 mx-1" />

        <button
          type="button"
          data-ocid="code.find_button"
          onClick={onFind}
          title="Find & Replace (Ctrl+F)"
          className="flex items-center gap-1.5 px-2.5 h-7 rounded-md text-xs text-muted-foreground border border-border/60 hover:text-foreground hover:bg-secondary transition-smooth"
        >
          <Search className="w-3 h-3" />
          Find
        </button>

        <div className="flex-1" />

        <button
          type="button"
          data-ocid="code.copy_button"
          onClick={onCopy}
          title="Copy to clipboard"
          className={cn(
            "flex items-center gap-1.5 px-2.5 h-7 rounded-md text-xs border transition-smooth",
            copied
              ? "border-chart-3/40 text-chart-3 bg-chart-3/10"
              : "border-border/60 text-muted-foreground hover:text-foreground hover:bg-secondary",
          )}
        >
          {copied ? (
            <Check className="w-3 h-3" />
          ) : (
            <ClipboardCopy className="w-3 h-3" />
          )}
          {copied ? "Copied!" : "Copy"}
        </button>

        <Button
          data-ocid="code.download_button"
          size="sm"
          onClick={onDownload}
          className="h-7 text-xs gap-1.5"
        >
          <Download className="w-3 h-3" />
          Download
        </Button>
      </div>
    </div>
  );
}
