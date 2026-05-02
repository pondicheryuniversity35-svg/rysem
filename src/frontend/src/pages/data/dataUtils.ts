// ─── Types ────────────────────────────────────────────────────────────────────

export type DataFormat = "json" | "csv" | "tsv" | "xml" | "xls" | "xlsx";
export type ExportTarget = "json" | "csv" | "tsv" | "xml";

export interface ColumnStats {
  name: string;
  nullCount: number;
  uniqueCount: number;
}

export interface ParsedData {
  rows: Record<string, string>[];
  columns: string[];
  stats: {
    rowCount: number;
    colCount: number;
    columnStats: ColumnStats[];
  };
}

export interface ParseError {
  message: string;
}

// ─── CSV / TSV Parsing ────────────────────────────────────────────────────────

export function parseCsvOrTsv(text: string, separator = ","): ParsedData {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) {
    return {
      rows: [],
      columns: [],
      stats: { rowCount: 0, colCount: 0, columnStats: [] },
    };
  }

  const parseRow = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === separator && !inQuotes) {
        result.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current);
    return result;
  };

  const columns = parseRow(lines[0]);
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const vals = parseRow(lines[i]);
    const row: Record<string, string> = {};
    for (let j = 0; j < columns.length; j++) {
      row[columns[j]] = vals[j] ?? "";
    }
    rows.push(row);
  }

  const columnStats: ColumnStats[] = columns.map((col) => {
    const vals = rows.map((r) => r[col]);
    const nullCount = vals.filter(
      (v) => v === "" || v === null || v === undefined,
    ).length;
    const uniqueCount = new Set(vals).size;
    return { name: col, nullCount, uniqueCount };
  });

  return {
    rows,
    columns,
    stats: { rowCount: rows.length, colCount: columns.length, columnStats },
  };
}

// ─── JSON Parsing ─────────────────────────────────────────────────────────────

export function validateJson(text: string): { valid: boolean; error?: string } {
  try {
    JSON.parse(text);
    return { valid: true };
  } catch (e) {
    return { valid: false, error: (e as Error).message };
  }
}

export function prettyJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch (err) {
    throw new Error(
      `JSON parse failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

export function minifyJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text));
  } catch (err) {
    throw new Error(
      `JSON parse failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

// ─── XML Parsing / Highlighting ──────────────────────────────────────────────

export function formatXml(xml: string): string {
  let formatted = "";
  let indent = 0;
  const pad = "  ";

  const nodes = xml
    .replace(/>\s*</g, "><")
    .split(/(<[^>]+>)/)
    .filter((s) => s.trim());

  for (const node of nodes) {
    if (/^<\//.test(node)) {
      indent--;
      formatted += `${pad.repeat(Math.max(0, indent))}${node}\n`;
    } else if (/^<[^?!][^/]*[^/]>$/.test(node) && !/\/>$/.test(node)) {
      formatted += `${pad.repeat(indent)}${node}\n`;
      indent++;
    } else {
      formatted += `${pad.repeat(indent)}${node}\n`;
    }
  }

  return formatted.trim();
}

export function minifyXml(xml: string): string {
  return xml
    .replace(/>\s+</g, "><")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function highlightXml(xml: string): string {
  return xml
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(
      /(&lt;\/?)([\w:-]+)/g,
      '<span class="text-chart-1">$1</span><span class="text-chart-2">$2</span>',
    )
    .replace(/(&gt;)/g, '<span class="text-chart-1">$1</span>')
    .replace(
      /([\w:-]+)(=)(".*?")/g,
      '<span class="text-chart-3">$1</span>$2<span class="text-chart-4">$3</span>',
    );
}

// ─── Conversion Utilities ─────────────────────────────────────────────────────

export function csvToJson(csv: string): string {
  try {
    const parsed = parseCsvOrTsv(csv, ",");
    if (parsed.rows.length === 0) {
      throw new Error("CSV appears to be empty or could not be parsed");
    }
    return JSON.stringify(parsed.rows, null, 2);
  } catch (err) {
    console.error("[dataUtils] csvToJson failed:", err);
    throw new Error(
      `CSV parse failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

export function jsonToCsv(json: string): string {
  try {
    const data = JSON.parse(json);
    const rows = Array.isArray(data) ? data : [data];
    if (rows.length === 0) return "";
    const cols = Object.keys(rows[0] as Record<string, unknown>);
    if (cols.length === 0) {
      throw new Error("JSON object has no keys to convert to CSV columns");
    }
    const header = cols.join(",");
    const body = rows.map((r) =>
      cols
        .map((c) => {
          const val = String((r as Record<string, unknown>)[c] ?? "");
          return val.includes(",") || val.includes('"')
            ? `"${val.replace(/"/g, '""')}"`
            : val;
        })
        .join(","),
    );
    return [header, ...body].join("\n");
  } catch (err) {
    console.error("[dataUtils] jsonToCsv failed:", err);
    throw new Error(
      `JSON parse failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

export function tsvToCsv(tsv: string): string {
  return tsv.replace(/\t/g, ",");
}

export function csvToTsv(csv: string): string {
  return csv.replace(/,/g, "\t");
}

export function xmlToJson(xml: string): string {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, "text/xml");
    const parseError = doc.querySelector("parsererror");
    if (parseError) {
      const errText = parseError.textContent ?? "XML parse error";
      const lineMatch = errText.match(/line (\d+)/i);
      const lineInfo = lineMatch ? ` at line ${lineMatch[1]}` : "";
      throw new Error(
        `Invalid XML${lineInfo}: ${errText.split("\n")[0].trim()}`,
      );
    }
    const result = xmlNodeToObj(doc.documentElement);
    return JSON.stringify(result, null, 2);
  } catch (err) {
    console.error("[dataUtils] xmlToJson failed:", err);
    throw new Error(
      `XML parse failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

function xmlNodeToObj(node: Element): unknown {
  if (node.childElementCount === 0) {
    const attrs = Object.fromEntries(
      Array.from(node.attributes).map((a) => [`@${a.name}`, a.value]),
    );
    const text = node.textContent?.trim() ?? "";
    if (Object.keys(attrs).length > 0) return { ...attrs, "#text": text };
    return text;
  }
  const obj: Record<string, unknown> = {};
  for (const a of Array.from(node.attributes)) {
    obj[`@${a.name}`] = a.value;
  }
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 1) {
      const el = child as Element;
      const key = el.tagName;
      const val = xmlNodeToObj(el);
      if (obj[key] !== undefined) {
        if (!Array.isArray(obj[key])) obj[key] = [obj[key]];
        (obj[key] as unknown[]).push(val);
      } else {
        obj[key] = val;
      }
    }
  }
  return obj;
}

export function jsonToXml(json: string): string {
  try {
    const data = JSON.parse(json);
    const lines: string[] = ['<?xml version="1.0" encoding="UTF-8"?>'];
    objToXml(data, "root", lines, 0);
    return lines.join("\n");
  } catch (err) {
    console.error("[dataUtils] jsonToXml failed:", err);
    throw new Error(
      `JSON parse failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

function objToXml(
  val: unknown,
  tag: string,
  lines: string[],
  depth: number,
): void {
  const indent = "  ".repeat(depth);
  if (Array.isArray(val)) {
    for (const item of val) objToXml(item, tag, lines, depth);
    return;
  }
  if (val !== null && typeof val === "object") {
    lines.push(`${indent}<${tag}>`);
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      objToXml(v, k, lines, depth + 1);
    }
    lines.push(`${indent}</${tag}>`);
  } else {
    lines.push(`${indent}<${tag}>${String(val ?? "")}</${tag}>`);
  }
}

// ─── Remove Duplicates ────────────────────────────────────────────────────────

export function removeDuplicateRows(
  rows: Record<string, string>[],
): Record<string, string>[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = JSON.stringify(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ─── Download Helper ──────────────────────────────────────────────────────────

export function downloadText(
  content: string,
  filename: string,
  mime = "text/plain",
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
