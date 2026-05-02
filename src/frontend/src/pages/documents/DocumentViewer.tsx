import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { FileEntry } from "@/types";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { DocumentToolbar } from "./DocumentToolbar";
import {
  CONVERT_OPTIONS,
  type SlideContent,
  convertDocxToHtml,
  convertDocxToPdf,
  dataUrlToArrayBuffer,
  dataUrlToText,
  downloadBlob,
  downloadText,
  excelToDocxBlob,
  excelToTxt,
  extractDocxText,
  extractPdfText,
  extractPptxSlides,
  getDocFormat,
  getPdfPageCount,
  htmlToDocxBlob,
  htmlToPrintBlobUrl,
  htmlToTxt,
  mdToHtml,
  mergePdfs,
  parseExcelToHtml,
  pptxToDocxBlob,
  pptxToHtml,
  pptxToTxt,
  splitPdfToDataUrl,
  stripRtf,
  textToDocxBlob,
  txtToMd,
} from "./documentUtils";

interface DocumentViewerProps {
  file: FileEntry;
}

// ─── Line-numbered TXT Editor ─────────────────────────────────────────────────────
function TxtEditor({
  content,
  onChange,
}: { content: string; onChange: (v: string) => void }) {
  const lines = content.split("\n");
  return (
    <div
      className="flex h-full overflow-hidden font-mono text-sm"
      data-ocid="doc.txt_editor"
    >
      <div
        className="select-none bg-muted/30 text-muted-foreground/50 px-3 pt-4 text-right border-r border-border/30 overflow-hidden"
        aria-hidden
        style={{ minWidth: "3.5rem" }}
      >
        {lines.map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: line numbers are positional
          <div key={i} className="leading-6 text-xs">
            {i + 1}
          </div>
        ))}
      </div>
      <Textarea
        value={content}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 resize-none rounded-none border-0 bg-transparent focus-visible:ring-0 leading-6 pt-4 pb-4 text-sm font-mono overflow-auto"
        spellCheck={false}
        data-ocid="doc.txt_textarea"
      />
    </div>
  );
}

// ─── Markdown Split Pane ──────────────────────────────────────────────────────
function MdPreview({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.innerHTML = html;
  }, [html]);
  return (
    <div
      ref={ref}
      className="flex-1 overflow-auto p-4 prose prose-invert prose-sm max-w-none text-foreground"
      data-ocid="doc.md_preview"
    />
  );
}

function MdEditor({
  content,
  onChange,
  splitView,
}: {
  content: string;
  onChange: (v: string) => void;
  splitView: boolean;
}) {
  const preview = mdToHtml(content);
  return (
    <div className="flex h-full overflow-hidden" data-ocid="doc.md_editor">
      <div
        className={cn(
          "flex flex-col",
          splitView ? "w-1/2 border-r border-border/40" : "w-full",
        )}
      >
        <div className="px-3 py-1.5 border-b border-border/30 bg-muted/20 text-xs text-muted-foreground font-mono">
          Markdown
        </div>
        <Textarea
          value={content}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 resize-none rounded-none border-0 bg-transparent focus-visible:ring-0 text-sm font-mono leading-6 p-4 overflow-auto"
          spellCheck={false}
          data-ocid="doc.md_textarea"
        />
      </div>
      {splitView && (
        <div className="w-1/2 flex flex-col">
          <div className="px-3 py-1.5 border-b border-border/30 bg-muted/20 text-xs text-muted-foreground font-mono">
            Preview
          </div>
          <MdPreview html={preview} />
        </div>
      )}
    </div>
  );
}

// ─── HTML Viewer ───────────────────────────────────────────────────────────
function HtmlViewer({
  content,
  onChange,
}: { content: string; onChange: (v: string) => void }) {
  const [editMode, setEditMode] = useState(false);
  return (
    <div className="flex flex-col h-full" data-ocid="doc.html_viewer">
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-border/30 bg-muted/20">
        <Button
          size="sm"
          variant={editMode ? "default" : "ghost"}
          className="h-6 text-xs"
          onClick={() => setEditMode(true)}
          data-ocid="doc.html_edit_toggle"
        >
          Edit
        </Button>
        <Button
          size="sm"
          variant={!editMode ? "default" : "ghost"}
          className="h-6 text-xs"
          onClick={() => setEditMode(false)}
          data-ocid="doc.html_preview_toggle"
        >
          Preview
        </Button>
      </div>
      {editMode ? (
        <Textarea
          value={content}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 resize-none rounded-none border-0 bg-transparent focus-visible:ring-0 text-sm font-mono leading-6 p-4 overflow-auto"
          spellCheck={false}
          data-ocid="doc.html_textarea"
        />
      ) : (
        <iframe
          srcDoc={content}
          className="flex-1 bg-card"
          sandbox="allow-scripts allow-same-origin"
          title="HTML Preview"
          data-ocid="doc.html_iframe"
        />
      )}
    </div>
  );
}

// ─── RTF Viewer ────────────────────────────────────────────────────────────
function RtfViewer({ rawContent }: { rawContent: string }) {
  const plainText = stripRtf(rawContent);
  const [content, setContent] = useState(plainText);
  const selRef = useRef<HTMLTextAreaElement>(null);

  function wrapSelection(before: string, after: string) {
    const el = selRef.current;
    if (!el) return;
    const { selectionStart, selectionEnd, value } = el;
    const selected = value.slice(selectionStart, selectionEnd);
    const newVal =
      value.slice(0, selectionStart) +
      before +
      selected +
      after +
      value.slice(selectionEnd);
    setContent(newVal);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(
        selectionStart + before.length,
        selectionEnd + before.length,
      );
    }, 0);
  }

  return (
    <div className="flex flex-col h-full" data-ocid="doc.rtf_viewer">
      <div className="flex items-center gap-1 px-3 py-1.5 border-b border-border/30 bg-muted/20">
        <Button
          size="icon"
          variant="ghost"
          className="h-6 w-6"
          onClick={() => wrapSelection("**", "**")}
          aria-label="Bold"
          data-ocid="doc.rtf_bold"
        >
          <span className="font-bold text-xs">B</span>
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-6 w-6"
          onClick={() => wrapSelection("*", "*")}
          aria-label="Italic"
          data-ocid="doc.rtf_italic"
        >
          <span className="italic text-xs">I</span>
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-6 w-6"
          onClick={() => wrapSelection("<u>", "</u>")}
          aria-label="Underline"
          data-ocid="doc.rtf_underline"
        >
          <span className="underline text-xs">U</span>
        </Button>
      </div>
      <Textarea
        ref={selRef}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="flex-1 resize-none rounded-none border-0 bg-transparent focus-visible:ring-0 text-sm leading-6 p-4 overflow-auto"
        data-ocid="doc.rtf_textarea"
      />
    </div>
  );
}

// ─── DOCX Viewer ──────────────────────────────────────────────────────────
function DocxViewer({
  buffer,
  fileName,
}: { buffer: ArrayBuffer; fileName: string }) {
  const [htmlContent, setHtmlContent] = useState("");
  const [rawText, setRawText] = useState("");
  const [viewMode, setViewMode] = useState<"rendered" | "text">("rendered");
  const [loading, setLoading] = useState(true);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoading(true);
    convertDocxToHtml(buffer)
      .then((html) => setHtmlContent(html))
      .catch(() => toast.error("Failed to render DOCX"))
      .finally(() => setLoading(false));
    extractDocxText(buffer)
      .then((text) => setRawText(text))
      .catch(() => {});
  }, [buffer]);

  useEffect(() => {
    if (contentRef.current && viewMode === "rendered") {
      contentRef.current.innerHTML = htmlContent;
    }
  }, [htmlContent, viewMode]);

  if (loading) {
    return (
      <div className="flex-1 p-6 space-y-3" data-ocid="doc.docx_loading">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-ocid="doc.docx_viewer">
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-border/30 bg-muted/20 flex-shrink-0">
        <span className="text-xs text-muted-foreground mr-1">{fileName}</span>
        <div className="ml-auto flex items-center gap-1">
          <Button
            size="sm"
            variant={viewMode === "rendered" ? "default" : "ghost"}
            className="h-6 text-xs"
            onClick={() => setViewMode("rendered")}
            data-ocid="doc.docx_rendered_toggle"
          >
            Rendered
          </Button>
          <Button
            size="sm"
            variant={viewMode === "text" ? "default" : "ghost"}
            className="h-6 text-xs"
            onClick={() => setViewMode("text")}
            data-ocid="doc.docx_text_toggle"
          >
            Plain Text
          </Button>
        </div>
      </div>

      {viewMode === "rendered" ? (
        <div className="flex-1 overflow-auto bg-card/30">
          <div className="max-w-3xl mx-auto p-8">
            <div
              ref={contentRef}
              className="prose prose-sm max-w-none text-foreground [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:p-2 [&_th]:border [&_th]:border-border [&_th]:p-2 [&_img]:max-w-full"
              data-ocid="doc.docx_rendered_content"
            />
          </div>
        </div>
      ) : (
        <div
          className="flex-1 overflow-auto p-4"
          data-ocid="doc.docx_text_content"
        >
          <pre className="text-sm font-mono text-foreground whitespace-pre-wrap leading-relaxed">
            {rawText || "No text content extracted"}
          </pre>
        </div>
      )}
    </div>
  );
}

// ─── PPTX Viewer ──────────────────────────────────────────────────────────
function PptxViewer({
  buffer,
  fileName,
  limited,
}: { buffer: ArrayBuffer; fileName: string; limited?: boolean }) {
  const [slides, setSlides] = useState<SlideContent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    extractPptxSlides(buffer, fileName.split(".").pop()?.toLowerCase())
      .then(setSlides)
      .catch(() => toast.error("Failed to parse presentation"))
      .finally(() => setLoading(false));
  }, [buffer, fileName]);

  if (loading) {
    return (
      <div className="flex-1 p-6 space-y-3" data-ocid="doc.pptx_loading">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-ocid="doc.pptx_viewer">
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-border/30 bg-muted/20 flex-shrink-0">
        <span className="text-xs text-muted-foreground">{fileName}</span>
        <span className="ml-auto text-xs text-muted-foreground">
          {slides.length} slides
        </span>
      </div>
      {limited && (
        <div
          className="mx-4 mt-3 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-400"
          data-ocid="doc.ppt_limited_notice"
        >
          ⚠️ Old .ppt format has limited support — try saving as .pptx for best
          results
        </div>
      )}
      <div
        className="flex-1 overflow-auto p-4 space-y-6"
        data-ocid="doc.pptx_slides"
      >
        {slides.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center pt-8">
            No slide content extracted
          </p>
        ) : (
          slides.map((slide) => (
            <div
              key={slide.index}
              className="rounded-xl border border-border/40 bg-card/40 p-5 shadow-sm"
              data-ocid={`doc.pptx_slide.${slide.index}`}
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs font-mono text-muted-foreground bg-muted/40 rounded px-1.5 py-0.5">
                  {slide.index}
                </span>
                <h3 className="font-display font-semibold text-sm text-foreground">
                  {slide.title}
                </h3>
              </div>
              <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono leading-relaxed">
                {slide.text || (
                  <em className="text-muted-foreground/50">No text content</em>
                )}
              </pre>
              {slide.notes && (
                <div className="mt-3 pt-3 border-t border-border/30">
                  <span className="text-xs text-muted-foreground/60 font-mono">
                    Notes:{" "}
                  </span>
                  <span className="text-xs text-muted-foreground/80 italic">
                    {slide.notes}
                  </span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Excel Viewer ──────────────────────────────────────────────────────────
function ExcelViewer({
  buffer,
  fileName,
}: { buffer: ArrayBuffer; fileName: string }) {
  const [htmlContent, setHtmlContent] = useState("");
  const [loading, setLoading] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    setLoading(true);
    parseExcelToHtml(buffer)
      .then(setHtmlContent)
      .catch(() => toast.error("Failed to parse spreadsheet"))
      .finally(() => setLoading(false));
  }, [buffer]);

  const styledHtml = htmlContent
    ? `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
      body{font-family:system-ui,sans-serif;font-size:13px;padding:12px;color:#e5e7eb;background:#0f0f12;}
      h2{font-size:14px;font-weight:600;margin:20px 0 8px;color:#c4b5fd;}
      table{width:100%;border-collapse:collapse;margin-bottom:20px;}
      th{background:#1e1b2e;color:#a78bfa;font-size:11px;font-weight:600;text-align:left;padding:6px 10px;border:1px solid #333;}
      td{border:1px solid #2a2a38;padding:5px 10px;white-space:nowrap;}
      tr:nth-child(even) td{background:#111118;}
    </style></head><body>${htmlContent}</body></html>`
    : "";

  if (loading) {
    return (
      <div className="flex-1 p-6 space-y-3" data-ocid="doc.excel_loading">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-ocid="doc.excel_viewer">
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-border/30 bg-muted/20 flex-shrink-0">
        <span className="text-xs text-muted-foreground">{fileName}</span>
        <span className="ml-auto text-xs text-primary/70">
          Spreadsheet Preview
        </span>
      </div>
      <div className="flex-1 overflow-hidden" data-ocid="doc.excel_content">
        <iframe
          ref={iframeRef}
          srcDoc={styledHtml}
          className="w-full h-full border-0"
          sandbox="allow-same-origin"
          title="Spreadsheet Preview"
          data-ocid="doc.excel_iframe"
        />
      </div>
    </div>
  );
}

// ─── PDF Viewer ───────────────────────────────────────────────────────────
function PdfViewer({
  file,
  zoom,
  showText,
  extractedText,
}: {
  file: FileEntry;
  zoom: number;
  showText: boolean;
  extractedText: string;
}) {
  return (
    <div className="flex h-full" data-ocid="doc.pdf_viewer">
      <div className="flex-1 overflow-auto flex items-start justify-center bg-muted/10 p-4">
        <div
          style={{
            transform: `scale(${zoom / 100})`,
            transformOrigin: "top center",
            width: "100%",
          }}
        >
          <object
            data={file.dataUrl}
            type="application/pdf"
            className="w-full rounded-lg border border-border/30"
            style={{ height: "calc(100vh - 200px)", minHeight: "400px" }}
            aria-label={`PDF: ${file.name}`}
            data-ocid="doc.pdf_object"
          >
            <p className="text-center text-muted-foreground p-8">
              PDF preview not supported in this browser.
              <br />
              <a
                href={file.dataUrl}
                download={file.name}
                className="text-primary underline"
              >
                Download PDF
              </a>
            </p>
          </object>
        </div>
      </div>
      {showText && (
        <div className="w-72 border-l border-border/40 flex flex-col bg-card/20 backdrop-blur-sm shrink-0">
          <div className="px-3 py-2 border-b border-border/30 text-xs text-muted-foreground font-mono">
            Extracted Text
          </div>
          <div className="flex-1 overflow-auto p-3 text-xs text-muted-foreground font-mono whitespace-pre-wrap">
            {extractedText || "No text extracted yet"}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── PDF Split Dialog ───────────────────────────────────────────────────────────
function PdfSplitPanel({
  totalPages,
  onSplit,
  onClose,
}: {
  totalPages: number;
  onSplit: (start: number, end: number) => void;
  onClose: () => void;
}) {
  const [start, setStart] = useState(1);
  const [end, setEnd] = useState(totalPages);

  return (
    <div
      className="absolute inset-0 flex items-center justify-center z-20 bg-background/60 backdrop-blur-sm"
      data-ocid="doc.split_dialog"
    >
      <div className="bg-card border border-border/50 rounded-xl p-6 shadow-glass-elevated w-72 space-y-4">
        <h3 className="font-display font-semibold text-sm">
          Split PDF — Select Page Range
        </h3>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <label
              htmlFor="pdf-split-start"
              className="text-xs text-muted-foreground mb-1 block"
            >
              Start Page
            </label>
            <input
              id="pdf-split-start"
              type="number"
              min={1}
              max={end}
              value={start}
              onChange={(e) => setStart(Math.max(1, Number(e.target.value)))}
              className="w-full h-8 px-2 rounded-md bg-input border border-border text-sm text-foreground"
              data-ocid="doc.split_start_input"
            />
          </div>
          <div className="flex-1">
            <label
              htmlFor="pdf-split-end"
              className="text-xs text-muted-foreground mb-1 block"
            >
              End Page (of {totalPages})
            </label>
            <input
              id="pdf-split-end"
              type="number"
              min={start}
              max={totalPages}
              value={end}
              onChange={(e) =>
                setEnd(Math.min(totalPages, Number(e.target.value)))
              }
              className="w-full h-8 px-2 rounded-md bg-input border border-border text-sm text-foreground"
              data-ocid="doc.split_end_input"
            />
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <Button
            size="sm"
            variant="ghost"
            onClick={onClose}
            data-ocid="doc.split_cancel_button"
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={() => onSplit(start, end)}
            data-ocid="doc.split_confirm_button"
          >
            Split &amp; Download
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Helper: open print-ready HTML in new tab / trigger download ────────────────────
function openOrDownloadPrintHtml(blobUrl: string, baseName: string) {
  if (blobUrl) {
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = `${baseName}-print-ready.html`;
    a.click();
  }
}

// ─── Main Viewer ───────────────────────────────────────────────────────────
export function DocumentViewer({ file }: DocumentViewerProps) {
  const format = getDocFormat(file.format);
  const [content, setContent] = useState("");
  const [docxBuffer, setDocxBuffer] = useState<ArrayBuffer | null>(null);
  const [pdfBuffer, setPdfBuffer] = useState<ArrayBuffer | null>(null);
  const [pptBuffer, setPptBuffer] = useState<ArrayBuffer | null>(null);
  const [excelBuffer, setExcelBuffer] = useState<ArrayBuffer | null>(null);
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [splitView, setSplitView] = useState(true);
  const [showPdfSplit, setShowPdfSplit] = useState(false);
  const [showExtractedText, setShowExtractedText] = useState(false);
  const [extractedText, setExtractedText] = useState("");
  const mergeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLoading(true);
    setDocxBuffer(null);
    setPdfBuffer(null);
    setPptBuffer(null);
    setExcelBuffer(null);
    try {
      if (format === "pdf") {
        const buf = dataUrlToArrayBuffer(file.dataUrl);
        setPdfBuffer(buf);
        setTotalPages(getPdfPageCount(buf));
        const text = extractPdfText(buf);
        setExtractedText(text);
        setShowExtractedText(text.length > 0);
      } else if (format === "doc" || format === "docx") {
        const buf = dataUrlToArrayBuffer(file.dataUrl);
        setDocxBuffer(buf);
      } else if (format === "ppt" || format === "pptx") {
        const buf = dataUrlToArrayBuffer(file.dataUrl);
        setPptBuffer(buf);
      } else if (format === "xls" || format === "xlsx") {
        const buf = dataUrlToArrayBuffer(file.dataUrl);
        setExcelBuffer(buf);
      } else {
        const text = dataUrlToText(file.dataUrl);
        setContent(text);
      }
    } catch {
      toast.error("Failed to read file");
    } finally {
      setLoading(false);
    }
  }, [file.dataUrl, format]);

  const wordCount = content.split(/\s+/).filter(Boolean).length;

  const handleConvert = useCallback(
    async (target: string) => {
      const baseName = file.name.replace(/\.[^.]+$/, "");
      try {
        // ── Buffer null checks ────────────────────────────────────────────────────────────
        if ((format === "doc" || format === "docx") && !docxBuffer) {
          toast.error("Document buffer not loaded — please re-open the file");
          return;
        }
        if ((format === "ppt" || format === "pptx") && !pptBuffer) {
          toast.error(
            "Presentation buffer not loaded — please re-open the file",
          );
          return;
        }
        if ((format === "xls" || format === "xlsx") && !excelBuffer) {
          toast.error(
            "Spreadsheet buffer not loaded — please re-open the file",
          );
          return;
        }
        if (format === "pdf" && !pdfBuffer) {
          toast.error("PDF buffer not loaded — please re-open the file");
          return;
        }

        // ── DOC/DOCX conversions ──────────────────────────────────────────────────────────
        if ((format === "doc" || format === "docx") && docxBuffer) {
          if (target === "txt") {
            const text = await extractDocxText(docxBuffer);
            if (!text.trim()) {
              toast.warning(
                "No text could be extracted from this document — it may be empty or image-based",
              );
              return;
            }
            downloadText(text, `${baseName}.txt`);
          } else if (target === "html") {
            const html = await convertDocxToHtml(docxBuffer);
            downloadText(html, `${baseName}.html`, "text/html");
          } else if (target === "md") {
            const text = await extractDocxText(docxBuffer);
            downloadText(txtToMd(text), `${baseName}.md`);
          } else if (target === "pdf") {
            const blobUrl = await convertDocxToPdf(docxBuffer);
            openOrDownloadPrintHtml(blobUrl, baseName);
          } else if (target === "docx" && format === "doc") {
            const blob = new Blob([docxBuffer], {
              type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            });
            downloadBlob(blob, `${baseName}.docx`);
          }
          toast.success(`Converted to ${target.toUpperCase()}`);
          return;
        }

        // ── PPTX / PPT conversions ────────────────────────────────────────────────────────
        if ((format === "ppt" || format === "pptx") && pptBuffer) {
          if (format === "ppt") {
            toast.warning(
              "Legacy .ppt files have limited conversion support — try saving as .pptx first for better results",
            );
          }
          if (target === "docx") {
            const blob = await pptxToDocxBlob(pptBuffer);
            downloadBlob(blob, `${baseName}.docx`);
          } else if (target === "txt") {
            const text = await pptxToTxt(pptBuffer);
            downloadText(text, `${baseName}.txt`);
          } else if (target === "html") {
            const html = await pptxToHtml(pptBuffer);
            downloadText(html, `${baseName}.html`, "text/html");
          } else if (target === "pdf") {
            const html = await pptxToHtml(pptBuffer);
            const blobUrl = htmlToPrintBlobUrl(html, baseName);
            openOrDownloadPrintHtml(blobUrl, baseName);
          }
          toast.success(`Converted to ${target.toUpperCase()}`);
          return;
        }

        // ── XLS/XLSX conversions ──────────────────────────────────────────────────────────
        if ((format === "xls" || format === "xlsx") && excelBuffer) {
          if (target === "docx") {
            const blob = await excelToDocxBlob(excelBuffer);
            downloadBlob(blob, `${baseName}.docx`);
          } else if (target === "html") {
            const html = await parseExcelToHtml(excelBuffer);
            downloadText(html, `${baseName}.html`, "text/html");
          } else if (target === "txt") {
            const text = await excelToTxt(excelBuffer);
            downloadText(text, `${baseName}.txt`);
          } else if (target === "pdf") {
            const html = await parseExcelToHtml(excelBuffer);
            const blobUrl = htmlToPrintBlobUrl(html, baseName);
            openOrDownloadPrintHtml(blobUrl, baseName);
          }
          toast.success(`Converted to ${target.toUpperCase()}`);
          return;
        }

        // ── PDF → DOCX ─────────────────────────────────────────────────────────────────
        if (format === "pdf" && target === "docx" && pdfBuffer) {
          const text = extractPdfText(pdfBuffer);
          if (!text.trim()) {
            toast.warning(
              "This PDF may contain scanned images — text extraction is not available. The output document will be empty.",
            );
          }
          const blob = await textToDocxBlob(text);
          downloadBlob(blob, `${baseName}.docx`);
          toast.success("Converted to DOCX");
          return;
        }

        // ── Text-based → DOCX ────────────────────────────────────────────────────────────
        if (target === "docx") {
          let blob: Blob;
          if (format === "html") {
            blob = await htmlToDocxBlob(content);
          } else if (format === "md") {
            blob = await htmlToDocxBlob(mdToHtml(content));
          } else {
            const plainText = format === "rtf" ? stripRtf(content) : content;
            blob = await textToDocxBlob(plainText);
          }
          downloadBlob(blob, `${baseName}.docx`);
          toast.success("Converted to DOCX");
          return;
        }

        // ── Text-based → PDF (print-ready HTML) ──────────────────────────────────────
        if (target === "pdf") {
          let html = "";
          if (format === "md") html = mdToHtml(content);
          else if (format === "html") html = content;
          else if (format === "rtf") html = `<pre>${stripRtf(content)}</pre>`;
          else html = `<pre>${content}</pre>`;
          const blobUrl = htmlToPrintBlobUrl(html, baseName);
          openOrDownloadPrintHtml(blobUrl, baseName);
          toast.success(
            "PDF ready — open the downloaded file and print to PDF",
          );
          return;
        }

        // ── Existing text-based conversions ─────────────────────────────────────────────
        let result: string | undefined;
        if (format === "txt" && target === "md") result = txtToMd(content);
        else if (format === "txt" && target === "html")
          result = `<pre>${content}</pre>`;
        else if (format === "md" && target === "html")
          result = mdToHtml(content);
        else if (format === "md" && target === "txt")
          result = content.replace(/[#*_`~\[\]!()>-]/g, "");
        else if (format === "html" && target === "txt")
          result = htmlToTxt(content);
        else if (format === "html" && target === "md")
          result = `\`\`\`html\n${htmlToTxt(content)}\n\`\`\``;
        else if (format === "rtf" && target === "txt")
          result = stripRtf(content);
        else if (format === "rtf" && target === "md")
          result = txtToMd(stripRtf(content));
        else if (format === "pdf" && target === "txt") {
          if (!extractedText.trim()) {
            toast.warning(
              "This PDF may contain scanned images — text extraction is not available for image-based PDFs.",
            );
            return;
          }
          result = extractedText;
        }

        if (result === undefined) {
          toast.warning(
            `Conversion from ${format.toUpperCase()} to ${target.toUpperCase()} is not supported in the browser`,
          );
          return;
        }
        if (result.trim().length === 0) {
          toast.warning(
            "The converted file appears to be empty — the source document may have no extractable text",
          );
        }
        const ext = target;
        downloadText(result, `${baseName}.${ext}`);
        toast.success(`Converted to ${target.toUpperCase()}`);
      } catch (err) {
        console.error("[DocumentViewer] handleConvert failed:", err);
        const msg = err instanceof Error ? err.message : String(err);
        toast.error(
          msg || "Conversion failed — please check the file and try again",
        );
      }
    },
    [
      format,
      content,
      extractedText,
      file.name,
      docxBuffer,
      pdfBuffer,
      pptBuffer,
      excelBuffer,
    ],
  );

  const handleExport = useCallback(
    (preset: string) => {
      const baseName = file.name.replace(/\.[^.]+$/, "");
      if (preset === "print") {
        window.print();
      } else if (preset === "web") {
        const html =
          format === "md"
            ? mdToHtml(content)
            : format === "html"
              ? content
              : `<pre>${content}</pre>`;
        downloadText(html, `${baseName}.html`, "text/html");
        toast.success("Exported as HTML");
      } else if (preset === "archive") {
        const txt =
          format === "html"
            ? htmlToTxt(content)
            : format === "rtf"
              ? stripRtf(content)
              : content;
        downloadText(txt, `${baseName}.txt`);
        toast.success("Exported as TXT");
      }
    },
    [format, content, file.name],
  );

  const handleMergePdf = useCallback(() => {
    if (mergeInputRef.current) mergeInputRef.current.click();
  }, []);

  const handleMergeFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (!f || !pdfBuffer) return;
      try {
        const buf2 = await f.arrayBuffer();
        const merged = await mergePdfs(pdfBuffer, buf2);
        const baseName = file.name.replace(/\.[^.]+$/, "");
        const url = URL.createObjectURL(merged);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${baseName}-merged.pdf`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("PDFs merged — downloaded");
      } catch (err) {
        console.error("[DocumentViewer] handleMergeFile failed:", err);
        toast.error(
          err instanceof Error
            ? err.message
            : "Merge failed — files may be invalid or corrupt",
        );
      }
    },
    [pdfBuffer, file.name],
  );

  const handlePdfSplit = useCallback(
    (start: number, end: number) => {
      if (!pdfBuffer) return;
      try {
        const objUrl = splitPdfToDataUrl(pdfBuffer, start, end);
        const baseName = file.name.replace(/\.[^.]+$/, "");
        const a = document.createElement("a");
        a.href = objUrl;
        a.download = `${baseName}-p${start}-${end}.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
        toast.success(`Downloading pages ${start}–${end}`);
        setShowPdfSplit(false);
      } catch {
        toast.error("Split failed");
      }
    },
    [pdfBuffer, file.name],
  );

  const handleExportHtml = useCallback(() => {
    const baseName = file.name.replace(/\.[^.]+$/, "");
    if (format === "md") {
      downloadText(mdToHtml(content), `${baseName}.html`, "text/html");
      toast.success("Exported as HTML");
    } else if (format === "html") {
      downloadText(content, `${baseName}.html`, "text/html");
      toast.success("Saved HTML");
    }
  }, [format, content, file.name]);

  const handleExportTxt = useCallback(() => {
    const baseName = file.name.replace(/\.[^.]+$/, "");
    downloadText(stripRtf(content), `${baseName}.txt`);
    toast.success("Exported as TXT");
  }, [content, file.name]);

  const handleExportMd = useCallback(() => {
    const baseName = file.name.replace(/\.[^.]+$/, "");
    downloadText(txtToMd(stripRtf(content)), `${baseName}.md`);
    toast.success("Exported as MD");
  }, [content, file.name]);

  const convertOptions = CONVERT_OPTIONS[format] ?? [];

  if (loading) {
    return (
      <div className="flex-1 p-6 space-y-3" data-ocid="doc.loading_state">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-6 w-1/2" />
      </div>
    );
  }

  const isPptFormat = format === "ppt" || format === "pptx";
  const isExcelFormat = format === "xls" || format === "xlsx";

  return (
    <div className="flex flex-col h-full relative" data-ocid="doc.viewer">
      <DocumentToolbar
        format={format}
        fileName={file.name}
        wordCount={
          format !== "pdf" &&
          format !== "doc" &&
          format !== "docx" &&
          !isPptFormat &&
          !isExcelFormat
            ? wordCount
            : undefined
        }
        currentPage={currentPage}
        totalPages={totalPages}
        zoom={zoom}
        convertOptions={convertOptions}
        onConvert={handleConvert}
        onExport={handleExport}
        onZoomIn={() => setZoom((z) => Math.min(z + 25, 200))}
        onZoomOut={() => setZoom((z) => Math.max(z - 25, 50))}
        onPrevPage={() => setCurrentPage((p) => Math.max(p - 1, 1))}
        onNextPage={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
        onToggleSplit={() => {
          if (format === "md") setSplitView((v) => !v);
          if (format === "pdf") setShowPdfSplit((v) => !v);
        }}
        onMergePdf={handleMergePdf}
        onExportHtml={handleExportHtml}
        onExportTxt={handleExportTxt}
        onExportMd={handleExportMd}
      />

      <div className="flex-1 overflow-hidden relative">
        {format === "txt" && (
          <TxtEditor content={content} onChange={setContent} />
        )}
        {format === "md" && (
          <MdEditor
            content={content}
            onChange={setContent}
            splitView={splitView}
          />
        )}
        {format === "html" && (
          <HtmlViewer content={content} onChange={setContent} />
        )}
        {format === "rtf" && <RtfViewer rawContent={content} />}
        {format === "pdf" && (
          <PdfViewer
            file={file}
            zoom={zoom}
            showText={showExtractedText}
            extractedText={extractedText}
          />
        )}
        {(format === "doc" || format === "docx") && docxBuffer && (
          <DocxViewer buffer={docxBuffer} fileName={file.name} />
        )}
        {isPptFormat && pptBuffer && (
          <PptxViewer
            buffer={pptBuffer}
            fileName={file.name}
            limited={format === "ppt"}
          />
        )}
        {isExcelFormat && excelBuffer && (
          <ExcelViewer buffer={excelBuffer} fileName={file.name} />
        )}
        {format === "unknown" && (
          <div
            className="flex-1 flex items-center justify-center text-muted-foreground p-8"
            data-ocid="doc.unsupported_state"
          >
            <p>Format not supported for preview.</p>
          </div>
        )}

        {showPdfSplit && format === "pdf" && (
          <PdfSplitPanel
            totalPages={totalPages}
            onSplit={handlePdfSplit}
            onClose={() => setShowPdfSplit(false)}
          />
        )}
      </div>

      {/* Hidden merge file input */}
      <input
        ref={mergeInputRef}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={handleMergeFile}
        aria-hidden
        data-ocid="doc.merge_input"
      />
    </div>
  );
}
