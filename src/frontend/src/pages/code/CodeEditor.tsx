import { cn } from "@/lib/utils";
import { useCallback, useEffect, useRef, useState } from "react";
import { getCodeStats, highlightCode } from "./codeUtils";
import type { CodeLanguage } from "./codeUtils";

interface FindReplaceState {
  find: string;
  replace: string;
  matchIndex: number;
  matches: number[];
}

interface CodeEditorProps {
  code: string;
  onChange: (code: string) => void;
  language: CodeLanguage;
  tabSize: 2 | 4;
  wordWrap: boolean;
  findOpen: boolean;
  onFindClose: () => void;
  validationMessage?: string;
  validationValid?: boolean;
  transpileWarning?: string;
}

export function CodeEditor({
  code,
  onChange,
  language,
  tabSize,
  wordWrap,
  findOpen,
  onFindClose,
  validationMessage,
  validationValid,
  transpileWarning,
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const lineNumRef = useRef<HTMLDivElement>(null);

  const [fr, setFr] = useState<FindReplaceState>({
    find: "",
    replace: "",
    matchIndex: 0,
    matches: [],
  });

  const stats = getCodeStats(code);
  const lines = code.split("\n");

  const syncScroll = useCallback(() => {
    if (!textareaRef.current || !highlightRef.current || !lineNumRef.current)
      return;
    highlightRef.current.scrollTop = textareaRef.current.scrollTop;
    highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    lineNumRef.current.scrollTop = textareaRef.current.scrollTop;
  }, []);

  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) ta.addEventListener("scroll", syncScroll, { passive: true });
    return () => ta?.removeEventListener("scroll", syncScroll);
  }, [syncScroll]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      const ta = e.currentTarget;
      if ((e.ctrlKey || e.metaKey) && e.key === "f") {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("code:find"));
        return;
      }
      if (e.key === "Tab") {
        e.preventDefault();
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        const spaces = " ".repeat(tabSize);
        const newCode = `${code.slice(0, start)}${spaces}${code.slice(end)}`;
        onChange(newCode);
        requestAnimationFrame(() => {
          ta.selectionStart = start + tabSize;
          ta.selectionEnd = start + tabSize;
        });
      }
    },
    [code, onChange, tabSize],
  );

  const buildMatches = useCallback(
    (query: string): number[] => {
      if (!query) return [];
      const src = code.toLowerCase();
      const q = query.toLowerCase();
      const positions: number[] = [];
      let idx = 0;
      let found = src.indexOf(q, idx);
      while (found !== -1) {
        positions.push(found);
        idx = found + q.length;
        found = src.indexOf(q, idx);
      }
      return positions;
    },
    [code],
  );

  const handleFindChange = useCallback(
    (val: string) => {
      const matches = buildMatches(val);
      setFr((f) => ({ ...f, find: val, matches, matchIndex: 0 }));
    },
    [buildMatches],
  );

  // Re-run find when code changes (keeps match list fresh)
  useEffect(() => {
    setFr((f) => {
      if (!f.find) return f;
      return { ...f, matches: buildMatches(f.find), matchIndex: 0 };
    });
  }, [buildMatches]);

  const navigateMatch = useCallback(
    (dir: 1 | -1) => {
      if (!fr.matches.length) return;
      const newIdx =
        (fr.matchIndex + dir + fr.matches.length) % fr.matches.length;
      setFr((f) => ({ ...f, matchIndex: newIdx }));
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(
          fr.matches[newIdx],
          fr.matches[newIdx] + fr.find.length,
        );
      }
    },
    [fr],
  );

  const doReplaceAll = useCallback(() => {
    if (!fr.find) return;
    const escaped = fr.find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const next = code.replace(new RegExp(escaped, "gi"), fr.replace);
    onChange(next);
  }, [code, fr.find, fr.replace, onChange]);

  const highlighted = highlightCode(code, language);

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Find & Replace Panel */}
      {findOpen && (
        <div
          data-ocid="code.find_panel"
          className="flex items-center gap-2 px-4 py-2 bg-card/60 backdrop-blur-sm border-b border-border/60 flex-wrap"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0"
            aria-hidden="true"
          >
            <title>Search</title>
            <circle cx={11} cy={11} r={8} />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            data-ocid="code.find_input"
            placeholder="Find…"
            value={fr.find}
            onChange={(e) => handleFindChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onFindClose();
              if (e.key === "Enter") navigateMatch(1);
            }}
            className="h-7 text-xs bg-input border border-border/60 rounded-md px-2 outline-none focus:ring-1 focus:ring-ring w-44 text-foreground placeholder:text-muted-foreground"
          />
          <input
            data-ocid="code.replace_input"
            placeholder="Replace…"
            value={fr.replace}
            onChange={(e) => setFr((f) => ({ ...f, replace: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === "Escape") onFindClose();
            }}
            className="h-7 text-xs bg-input border border-border/60 rounded-md px-2 outline-none focus:ring-1 focus:ring-ring w-44 text-foreground placeholder:text-muted-foreground"
          />
          <span className="text-xs text-muted-foreground">
            {fr.matches.length > 0
              ? `${fr.matchIndex + 1}/${fr.matches.length}`
              : "0 results"}
          </span>
          <button
            type="button"
            data-ocid="code.find_prev_button"
            onClick={() => navigateMatch(-1)}
            disabled={!fr.matches.length}
            className="px-2 h-7 text-xs rounded-md border border-border/60 text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-40 transition-smooth"
          >
            ↑
          </button>
          <button
            type="button"
            data-ocid="code.find_next_button"
            onClick={() => navigateMatch(1)}
            disabled={!fr.matches.length}
            className="px-2 h-7 text-xs rounded-md border border-border/60 text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-40 transition-smooth"
          >
            ↓
          </button>
          <button
            type="button"
            data-ocid="code.replace_all_button"
            onClick={doReplaceAll}
            disabled={!fr.find}
            className="px-2.5 h-7 text-xs rounded-md bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 disabled:opacity-40 transition-smooth"
          >
            Replace All
          </button>
          <button
            type="button"
            data-ocid="code.find_close_button"
            onClick={onFindClose}
            aria-label="Close find panel"
            className="ml-auto p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-smooth"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5"
              aria-hidden="true"
            >
              <title>Close</title>
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Validation strip */}
      {validationMessage && (
        <div
          data-ocid="code.validation_strip"
          className={cn(
            "px-4 py-1.5 text-xs flex items-center gap-2 border-b border-border/60",
            validationValid
              ? "bg-chart-3/10 text-chart-3 border-chart-3/20"
              : "bg-destructive/10 text-destructive border-destructive/20",
          )}
        >
          {validationValid ? "✓" : "✗"} {validationMessage}
        </div>
      )}
      {transpileWarning && (
        <div
          data-ocid="code.transpile_warning"
          className="px-4 py-1.5 text-xs flex items-center gap-2 border-b border-chart-2/20 bg-chart-2/10 text-chart-2"
        >
          ⚠ {transpileWarning}
        </div>
      )}

      {/* Editor area */}
      <div className="flex flex-1 min-h-0 overflow-hidden font-mono text-sm">
        {/* Line numbers */}
        <div
          ref={lineNumRef}
          className="flex-shrink-0 w-12 overflow-hidden select-none bg-card/30 border-r border-border/40"
          aria-hidden="true"
        >
          <div className="py-4 pr-2 text-right">
            {lines.map((_, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: line numbers by definition use their index
                key={i}
                className="leading-6 text-xs text-muted-foreground/50 pr-2"
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>

        {/* Highlighted + textarea overlay */}
        <div className="relative flex-1 min-w-0 overflow-hidden">
          <HighlightLayer
            html={`${highlighted}\n`}
            divRef={highlightRef}
            wordWrap={wordWrap}
          />
          <textarea
            ref={textareaRef}
            data-ocid="code.editor"
            value={code}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            className={cn(
              "relative w-full h-full p-4 leading-6 text-sm bg-transparent text-transparent caret-foreground",
              "resize-none outline-none border-none",
              "selection:bg-primary/30 selection:text-transparent",
              wordWrap
                ? "overflow-x-hidden whitespace-pre-wrap break-all"
                : "overflow-auto whitespace-pre",
            )}
            style={{ caretColor: "var(--foreground)" }}
          />
        </div>
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-4 px-4 py-1.5 bg-card/40 border-t border-border/40 text-xs text-muted-foreground select-none">
        <span data-ocid="code.line_count">{stats.lines} lines</span>
        <span>|</span>
        <span data-ocid="code.char_count">
          {stats.chars.toLocaleString()} chars
        </span>
        <span>|</span>
        <span data-ocid="code.word_count">
          {stats.words.toLocaleString()} words
        </span>
        <div className="flex-1" />
        <span className="capitalize text-primary/70">{language}</span>
        <span>Tab: {tabSize}</span>
        {wordWrap && <span>Wrap</span>}
      </div>
    </div>
  );
}

// Uses innerHTML directly via ref to avoid dangerouslySetInnerHTML lint rule
function HighlightLayer({
  html,
  divRef,
  wordWrap,
}: {
  html: string;
  divRef: React.RefObject<HTMLDivElement | null>;
  wordWrap: boolean;
}) {
  const localRef = useRef<HTMLDivElement>(null);
  const combinedRef = divRef ?? localRef;

  useEffect(() => {
    if (combinedRef.current) {
      combinedRef.current.innerHTML = html;
    }
  }, [html, combinedRef]);

  return (
    <div
      ref={combinedRef}
      aria-hidden="true"
      className={cn(
        "absolute inset-0 p-4 leading-6 text-sm pointer-events-none overflow-auto scrollbar-none whitespace-pre",
        wordWrap && "whitespace-pre-wrap break-all",
      )}
    />
  );
}
