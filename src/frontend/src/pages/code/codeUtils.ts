// ─── Language Detection ────────────────────────────────────────────────────
export type CodeLanguage =
  | "javascript"
  | "typescript"
  | "html"
  | "css"
  | "json"
  | "xml";

const EXT_TO_LANG: Record<string, CodeLanguage> = {
  js: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  html: "html",
  htm: "html",
  css: "css",
  json: "json",
  xml: "xml",
  svg: "xml",
};

export function detectLanguage(filename: string): CodeLanguage {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return EXT_TO_LANG[ext] ?? "javascript";
}

// ─── Syntax Highlight ──────────────────────────────────────────────────────
function span(cls: string, text: string) {
  return `<span class="${cls}">${text}</span>`;
}

export function highlightCode(code: string, lang: CodeLanguage): string {
  const escaped = code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  if (lang === "json") return highlightJson(escaped);
  if (lang === "html" || lang === "xml") return highlightHtml(escaped);
  if (lang === "css") return highlightCss(escaped);
  return highlightJs(escaped);
}

const JS_KEYWORDS =
  /\b(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|export|default|from|typeof|instanceof|void|delete|throw|try|catch|finally|async|await|of|in|this|null|undefined|true|false|type|interface|enum|implements|abstract|declare|as|keyof|readonly|namespace|module)\b/g;

function highlightJs(code: string): string {
  // Process in passes to avoid double-wrapping.
  // Pass 1: comments (must come first to avoid highlighting inside comments)
  // Pass 2: template literals with interpolation support
  // Pass 3: regular strings
  // Pass 4: numbers and keywords

  const segments: Array<{ type: "raw" | "done"; text: string }> = [
    { type: "raw", text: code },
  ];

  function applyReplace(pattern: RegExp, wrapper: (match: string) => string) {
    const next: typeof segments = [];
    for (const seg of segments) {
      if (seg.type === "done") {
        next.push(seg);
        continue;
      }
      let lastIndex = 0;
      let match: RegExpExecArray | null = pattern.exec(seg.text);
      while (match !== null) {
        const m = match;
        if (m.index > lastIndex) {
          next.push({ type: "raw", text: seg.text.slice(lastIndex, m.index) });
        }
        next.push({ type: "done", text: wrapper(m[0]) });
        lastIndex = m.index + m[0].length;
        if (!pattern.global) break;
        match = pattern.exec(seg.text);
      }
      if (lastIndex < seg.text.length) {
        next.push({ type: "raw", text: seg.text.slice(lastIndex) });
      }
    }
    return next;
  }

  let segs = segments;

  // Comments
  segs = applyReplace.call(null, /((\/\/[^\n]*)|(\/\*[\s\S]*?\*\/))/g, (m) =>
    span("syn-comment", m),
  );

  // Template literals — highlight ${ } interpolation parts differently
  const tplPattern = /`([\s\S]*?)`/g;
  const nextSegs: typeof segs = [];
  for (const seg of segs) {
    if (seg.type === "done") {
      nextSegs.push(seg);
      continue;
    }
    let lastIndex = 0;
    let tplMatch: RegExpExecArray | null = tplPattern.exec(seg.text);
    while (tplMatch !== null) {
      const m = tplMatch;
      if (m.index > lastIndex)
        nextSegs.push({
          type: "raw",
          text: seg.text.slice(lastIndex, m.index),
        });
      // Highlight interpolation ${...} inside template literals
      const inner = m[1].replace(/(\$\{[^}]*\})/g, (interp) =>
        span("syn-keyword", interp),
      );
      nextSegs.push({
        type: "done",
        text: span("syn-string", `\`${inner}\``),
      });
      lastIndex = m.index + m[0].length;
      tplMatch = tplPattern.exec(seg.text);
    }
    if (lastIndex < seg.text.length)
      nextSegs.push({ type: "raw", text: seg.text.slice(lastIndex) });
  }
  segs = nextSegs;

  // Double-quoted strings (already HTML-escaped as &quot;)
  const dqPattern = /(&quot;(?:[^&]|&amp;|&lt;|&gt;)*?&quot;)/g;
  segs = applyReplace.call(null, dqPattern, (m) => span("syn-string", m));

  // Single-quoted strings
  segs = applyReplace.call(null, /('(?:[^'\\]|\\.)*?')/g, (m) =>
    span("syn-string", m),
  );

  // Numbers
  segs = applyReplace.call(null, /\b(\d+\.?\d*)\b/g, (m) =>
    span("syn-number", m),
  );

  // Keywords (only in raw segments)
  const kwPattern = new RegExp(JS_KEYWORDS.source, "g");
  segs = applyReplace.call(null, kwPattern, (m) => span("syn-keyword", m));

  return segs.map((s) => s.text).join("");
}

function highlightJson(code: string): string {
  return code
    .replace(/(&quot;(?:[^&]|&amp;)*?&quot;)\s*:/g, `${span("syn-key", "$1")}:`)
    .replace(
      /:\s*(&quot;(?:[^&]|&amp;)*?&quot;)/g,
      `: ${span("syn-string", "$1")}`,
    )
    .replace(/:\s*(-?\d+\.?\d*)/g, `: ${span("syn-number", "$1")}`)
    .replace(/\b(true|false|null)\b/g, span("syn-keyword", "$1"));
}

function highlightHtml(code: string): string {
  return code
    .replace(/(&lt;!--[\s\S]*?--&gt;)/g, span("syn-comment", "$1"))
    .replace(/(&lt;!DOCTYPE[^&]*?&gt;)/gi, span("syn-keyword", "$1"))
    .replace(/(&lt;\/[\w-]+&gt;)/g, span("syn-tag", "$1"))
    .replace(
      /(&lt;[\w-]+)([^&]*?)(\/?\s*&gt;)/g,
      `${span("syn-tag", "$1")}$2${span("syn-tag", "$3")}`,
    )
    .replace(/(=\s*&quot;[^&]*?&quot;)/g, span("syn-string", "$1"));
}

function highlightCss(code: string): string {
  return code
    .replace(/(\/\*[\s\S]*?\*\/)/g, span("syn-comment", "$1"))
    .replace(/(@[\w-]+)/g, span("syn-keyword", "$1"))
    .replace(/([\w-]+)\s*:/g, `${span("syn-property", "$1")}:`)
    .replace(/:\s*([^;{}]+);/g, `: ${span("syn-string", "$1")};`)
    .replace(/^([.#\w:[\]-]+)\s*\{/gm, `${span("syn-tag", "$1")} {`);
}

// ─── Formatting ───────────────────────────────────────────────────────────
export function formatCode(
  code: string,
  lang: CodeLanguage,
  tabSize: number,
): string {
  const indent = " ".repeat(tabSize);
  try {
    if (lang === "json") {
      return JSON.stringify(JSON.parse(code), null, indent);
    }
    if (lang === "html" || lang === "xml") {
      return formatHtml(code, indent);
    }
    if (lang === "css") {
      return formatCss(code, indent);
    }
    return formatJs(code, indent);
  } catch (err) {
    console.error("[codeUtils] formatCode failed:", err);
    throw new Error(
      `Format failed for ${lang.toUpperCase()}: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
}

function formatHtml(html: string, indent: string): string {
  const voids = new Set([
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
  ]);
  let result = "";
  let depth = 0;
  const parts = html.split(/(<[^>]+>)/g);
  for (const part of parts) {
    if (!part.trim()) continue;
    if (part.startsWith("</")) {
      depth = Math.max(0, depth - 1);
      result += `${indent.repeat(depth)}${part}\n`;
    } else if (part.startsWith("<") && !part.startsWith("<!")) {
      const tag = (part.match(/<([\w-]+)/) ?? [])[1] ?? "";
      result += `${indent.repeat(depth)}${part}\n`;
      if (!voids.has(tag.toLowerCase()) && !part.endsWith("/>")) depth++;
    } else {
      const text = part.trim();
      if (text) result += `${indent.repeat(depth)}${text}\n`;
    }
  }
  return result.trimEnd();
}

function formatCss(css: string, indent: string): string {
  return css
    .replace(/\s*\{\s*/g, ` {\n${indent}`)
    .replace(/;\s*/g, `;\n${indent}`)
    .replace(/\s*\}\s*/g, "\n}\n\n")
    .replace(new RegExp(`${indent}$`, "gm"), "")
    .trim();
}

function formatJs(js: string, indent: string): string {
  let depth = 0;
  let result = "";
  let inString = false;
  let stringChar = "";
  const lines = js.split("\n");
  for (let line of lines) {
    line = line.trim();
    if (!line) {
      result += "\n";
      continue;
    }
    if (!inString) {
      const closes = (
        line.match(/[}\])](?=(?:[^"'`]|"[^"]*"|'[^']*'|`[^`]*`)*$)/g) ?? []
      ).length;
      const opens = (
        line.match(/[{[({](?=(?:[^"'`]|"[^"]*"|'[^']*'|`[^`]*`)*$)/g) ?? []
      ).length;
      if (closes > opens) depth = Math.max(0, depth - (closes - opens));
      result += `${indent.repeat(depth)}${line}\n`;
      if (opens > closes) depth += opens - closes;
    } else {
      result += `${line}\n`;
    }
    for (const ch of line) {
      if (!inString && (ch === '"' || ch === "'" || ch === "`")) {
        inString = true;
        stringChar = ch;
      } else if (inString && ch === stringChar) {
        inString = false;
      }
    }
  }
  return result.trimEnd();
}

// ─── Minification ─────────────────────────────────────────────────────────
export function minifyCode(code: string, lang: CodeLanguage): string {
  try {
    if (lang === "json") {
      return JSON.stringify(JSON.parse(code));
    }
    if (lang === "html") return minifyHtml(code);
    if (lang === "css") return minifyCss(code);
    if (lang === "javascript" || lang === "typescript") return minifyJs(code);
    if (lang === "xml") return minifyXml(code);
    return code;
  } catch (err) {
    console.error("[codeUtils] minifyCode failed:", err);
    throw new Error(
      `Minify failed for ${lang.toUpperCase()}: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
}

function minifyHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/>\s+</g, "><")
    .trim();
}

function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s*([{}:;,>~+])\s*/g, "$1")
    .trim();
}

function minifyJs(js: string): string {
  return js
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\n/g, " ")
    .trim();
}

function minifyXml(xml: string): string {
  return xml
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/>\s+</g, "><")
    .trim();
}

// ─── TypeScript to JS ─────────────────────────────────────────────────────
export function transpileTs(ts: string): { code: string; warnings: string[] } {
  try {
    const warnings = [
      "Basic TS transpile — complex generics may need manual review.",
    ];
    let code = ts;
    code = code.replace(/^interface\s+\w+[^{]*\{[^}]*\}/gm, "");
    code = code.replace(/^type\s+\w+\s*=.+;?$/gm, "");
    code = code.replace(/\bas\s+[\w<>\[\]|&, .]+/g, "");
    code = code.replace(/<[A-Z][\w, ]*>\s*(?=\()/g, "");
    code = code.replace(/:\s*[\w<>\[\]|&, .]+(?=\s*[=,)\n;{])/g, "");
    code = code.replace(
      /\b(public|private|protected|readonly|abstract|override)\s+/g,
      "",
    );
    code = code.replace(/\bdeclare\s+/g, "");
    code = code.replace(
      /\benum\s+(\w+)\s*\{([^}]*)\}/g,
      (_, name: string, body: string) => {
        const members = body
          .split(",")
          .map((m: string) => m.trim())
          .filter(Boolean);
        const entries = members.map((m: string, i: number) => {
          const eqIdx = m.indexOf("=");
          const key = eqIdx >= 0 ? m.slice(0, eqIdx).trim() : m;
          const val = eqIdx >= 0 ? m.slice(eqIdx + 1).trim() : i;
          return `  ${key}: ${val}`;
        });
        return `const ${name} = {\n${entries.join(",\n")}\n};`;
      },
    );
    return { code: code.trim(), warnings };
  } catch (err) {
    console.error("[codeUtils] transpileTs failed:", err);
    throw new Error(
      `TypeScript transpilation error: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
}

// ─── JSON Validation ──────────────────────────────────────────────────────
export interface ValidationResult {
  valid: boolean;
  message: string;
  line?: number;
  col?: number;
}

export function validateJson(code: string): ValidationResult {
  try {
    JSON.parse(code);
    return { valid: true, message: "Valid JSON ✓" };
  } catch (e) {
    if (e instanceof SyntaxError) {
      const posMatch = e.message.match(/position (\d+)/);
      if (posMatch) {
        const pos = Number.parseInt(posMatch[1]);
        const before = code.slice(0, pos);
        const line = before.split("\n").length;
        const col = before.length - before.lastIndexOf("\n");
        return { valid: false, message: e.message, line, col };
      }
      return { valid: false, message: e.message };
    }
    return { valid: false, message: "Unknown JSON error" };
  }
}

// ─── XML Validation ───────────────────────────────────────────────────────
export function validateXml(code: string): ValidationResult {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(code, "application/xml");
    const err = doc.querySelector("parsererror");
    if (err) {
      const text = err.textContent ?? "XML parse error";
      const lineMatch = text.match(/line\s+(\d+)/i);
      const line = lineMatch ? Number.parseInt(lineMatch[1]) : undefined;
      return { valid: false, message: text.split("\n")[0].trim(), line };
    }
    return { valid: true, message: "Valid XML ✓" };
  } catch {
    return { valid: false, message: "XML validation failed" };
  }
}

// ─── CSS Auto-Prefix ──────────────────────────────────────────────────────
export function autoprefixCss(css: string): string {
  const prefixMap: Record<string, string[]> = {
    transform: ["-webkit-transform"],
    animation: ["-webkit-animation"],
    transition: ["-webkit-transition"],
    "animation-name": ["-webkit-animation-name"],
    "animation-duration": ["-webkit-animation-duration"],
    "animation-timing-function": ["-webkit-animation-timing-function"],
    flex: ["-webkit-flex"],
    "flex-direction": ["-webkit-flex-direction"],
    "flex-wrap": ["-webkit-flex-wrap"],
    "align-items": ["-webkit-align-items"],
    "justify-content": ["-webkit-justify-content"],
    "user-select": [
      "-webkit-user-select",
      "-moz-user-select",
      "-ms-user-select",
    ],
    appearance: ["-webkit-appearance", "-moz-appearance"],
    "backface-visibility": ["-webkit-backface-visibility"],
    "clip-path": ["-webkit-clip-path"],
    filter: ["-webkit-filter"],
    "background-clip": ["-webkit-background-clip"],
  };

  const lines = css.split("\n");
  const result: string[] = [];
  for (const line of lines) {
    const propMatch = line.match(/^(\s*)([\w-]+)\s*:\s*(.+);?\s*$/);
    if (propMatch) {
      const [, lineIndent, prop, val] = propMatch;
      const prefixes = prefixMap[prop.toLowerCase()];
      if (prefixes) {
        for (const prefix of prefixes) {
          if (!css.includes(`${prefix}:`)) {
            result.push(`${lineIndent}${prefix}: ${val};`);
          }
        }
      }
    }
    result.push(line);
  }
  return result.join("\n");
}

// ─── Stats ────────────────────────────────────────────────────────────────
export interface CodeStats {
  chars: number;
  words: number;
  lines: number;
}

export function getCodeStats(code: string): CodeStats {
  const lines = code.split("\n").length;
  const words = code.trim() ? code.trim().split(/\s+/).length : 0;
  const chars = code.length;
  return { chars, words, lines };
}

// ─── Find / Replace ───────────────────────────────────────────────────────
export function replaceAll(
  code: string,
  find: string,
  replace: string,
  caseSensitive = false,
): string {
  if (!find) return code;
  const flags = caseSensitive ? "g" : "gi";
  return code.replace(
    new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), flags),
    replace,
  );
}
