import { DropZone } from "@/components/common/DropZone";
import { Layout } from "@/components/layout/Layout";
import { useTranslation } from "@/hooks/useTranslation";
import { useAppStore } from "@/store/useAppStore";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { CodeEditor } from "./CodeEditor";
import { CodeToolbar } from "./CodeToolbar";
import {
  autoprefixCss,
  detectLanguage,
  formatCode,
  minifyCode,
  transpileTs,
  validateJson,
  validateXml,
} from "./codeUtils";
import type { CodeLanguage } from "./codeUtils";

export function CodePage() {
  const { t } = useTranslation();
  const { openFiles, activeFileId, removeFile, addFile } = useAppStore();

  // Active file — prefer a code file
  const codeFiles = openFiles.filter((f) => f.category === "code");
  const activeFile =
    openFiles.find((f) => f.id === activeFileId && f.category === "code") ??
    codeFiles[0] ??
    null;

  const [code, setCode] = useState("");
  const [language, setLanguage] = useState<CodeLanguage>("javascript");
  const [tabSize, setTabSize] = useState<2 | 4>(2);
  const [wordWrap, setWordWrap] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [validationMessage, setValidationMessage] = useState<
    string | undefined
  >();
  const [validationValid, setValidationValid] = useState<boolean | undefined>();
  const [transpileWarning, setTranspileWarning] = useState<
    string | undefined
  >();

  // Capture stable references for the effect
  const fileId = activeFile?.id;
  const fileName = activeFile?.name;
  const fileDataUrl = activeFile?.dataUrl;

  // Sync code from active file
  useEffect(() => {
    if (!fileId || !fileName || !fileDataUrl) return;
    const detected = detectLanguage(fileName);
    setLanguage(detected);
    setValidationMessage(undefined);
    setTranspileWarning(undefined);
    if (fileDataUrl.startsWith("data:") && fileDataUrl.includes(",")) {
      const base64 = fileDataUrl.split(",")[1];
      try {
        setCode(atob(base64));
      } catch {
        const textMatch = fileDataUrl.match(/,(.+)$/s);
        setCode(textMatch ? decodeURIComponent(textMatch[1]) : "");
      }
    } else {
      setCode(fileDataUrl);
    }
  }, [fileId, fileName, fileDataUrl]);

  // Ctrl+F listener
  useEffect(() => {
    const handler = () => setFindOpen(true);
    window.addEventListener("code:find", handler);
    return () => window.removeEventListener("code:find", handler);
  }, []);

  const handleFormat = useCallback(() => {
    try {
      setCode((c) => formatCode(c, language, tabSize));
      setValidationMessage(undefined);
      toast.success("Code formatted");
    } catch (err) {
      console.error("[CodePage] handleFormat failed:", err);
      toast.error(err instanceof Error ? err.message : "Format failed");
    }
  }, [language, tabSize]);

  const handleMinify = useCallback(() => {
    try {
      setCode((c) => minifyCode(c, language));
      setValidationMessage(undefined);
      toast.success("Code minified");
    } catch (err) {
      console.error("[CodePage] handleMinify failed:", err);
      toast.error(err instanceof Error ? err.message : "Minify failed");
    }
  }, [language]);

  const handleValidate = useCallback(() => {
    setTranspileWarning(undefined);
    if (language === "json") {
      const result = validateJson(code);
      setValidationMessage(
        result.line
          ? `${result.message} (line ${result.line})`
          : result.message,
      );
      setValidationValid(result.valid);
    } else if (language === "xml") {
      const result = validateXml(code);
      setValidationMessage(
        result.line
          ? `${result.message} (line ${result.line})`
          : result.message,
      );
      setValidationValid(result.valid);
    } else {
      setValidationMessage("Validation only supported for JSON and XML");
      setValidationValid(false);
    }
  }, [code, language]);

  const handleAutoprefix = useCallback(() => {
    setCode((c) => autoprefixCss(c));
    toast.success("CSS vendor prefixes added");
  }, []);

  const handleTranspile = useCallback(() => {
    try {
      const { code: transpiled, warnings } = transpileTs(code);
      setCode(transpiled);
      setLanguage("javascript");
      setTranspileWarning(warnings[0]);
      toast.success("TypeScript → JavaScript");
    } catch (err) {
      console.error("[CodePage] handleTranspile failed:", err);
      toast.error(
        err instanceof Error ? err.message : "TypeScript transpilation failed",
      );
    }
  }, [code]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [code]);

  const handleDownload = useCallback(() => {
    if (!activeFile) return;
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeFile.name;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeFile, code]);

  const handleClose = useCallback(() => {
    if (!activeFile) return;
    removeFile(activeFile.id);
    setCode("");
    setValidationMessage(undefined);
    setTranspileWarning(undefined);
  }, [activeFile, removeFile]);

  if (!activeFile) {
    return (
      <Layout>
        <div data-ocid="code.page" className="h-full flex flex-col p-6 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 text-primary"
                aria-hidden="true"
              >
                <title>Code</title>
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-display font-semibold text-foreground">
                {t("code.editorTitle")}
              </h1>
              <p className="text-xs text-muted-foreground">
                {t("code.supportedFormats")}
              </p>
            </div>
          </div>

          <DropZone category="code" className="flex-1" />

          {/* Recent code files */}
          {codeFiles.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                {t("code.openFiles")}
              </p>
              <div className="flex flex-wrap gap-2">
                {codeFiles.map((f, i) => (
                  <button
                    key={f.id}
                    type="button"
                    data-ocid={`code.open_file.${i + 1}`}
                    onClick={() => addFile(f)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border/60 text-xs text-foreground hover:bg-secondary transition-smooth"
                  >
                    <span className="font-mono text-primary">
                      {f.format.toUpperCase()}
                    </span>
                    <span>{f.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div
        data-ocid="code.page"
        className="h-full flex flex-col overflow-hidden"
      >
        <CodeToolbar
          filename={activeFile.name}
          language={language}
          onLanguageChange={setLanguage}
          tabSize={tabSize}
          onTabSizeChange={setTabSize}
          wordWrap={wordWrap}
          onWordWrapToggle={() => setWordWrap((w) => !w)}
          onFormat={handleFormat}
          onMinify={handleMinify}
          onAutoprefixCss={language === "css" ? handleAutoprefix : undefined}
          onTranspileTs={
            language === "typescript" ? handleTranspile : undefined
          }
          onValidate={handleValidate}
          onFind={() => setFindOpen(true)}
          onCopy={handleCopy}
          onDownload={handleDownload}
          onClose={handleClose}
          copied={copied}
        />
        <CodeEditor
          code={code}
          onChange={setCode}
          language={language}
          tabSize={tabSize}
          wordWrap={wordWrap}
          findOpen={findOpen}
          onFindClose={() => setFindOpen(false)}
          validationMessage={validationMessage}
          validationValid={validationValid}
          transpileWarning={transpileWarning}
        />
      </div>
    </Layout>
  );
}
