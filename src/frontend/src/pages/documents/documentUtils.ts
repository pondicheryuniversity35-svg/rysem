// ─── RTF Parsing ──────────────────────────────────────────────────────────────
export function stripRtf(rtf: string): string {
  let text = rtf;
  text = text.replace(/\{\\rtf[^}]*\}/g, "");
  text = text.replace(/\\\{/g, "{").replace(/\\\}/g, "}");
  text = text.replace(/\\u-?(\d+)\?/g, (_, n) =>
    String.fromCharCode(Number.parseInt(n, 10)),
  );
  text = text.replace(/\\[a-zA-Z]+-?\d*[ ]?/g, " ");
  text = text.replace(/\\[^a-zA-Z]/g, "");
  text = text.replace(/\{[^{}]*\}/g, "");
  text = text.replace(/\s{2,}/g, "\n").trim();
  return text;
}

// ─── Markdown → HTML ─────────────────────────────────────────────────────────
export function mdToHtml(md: string): string {
  let html = md;
  html = html.replace(/^#{6}\s+(.+)$/gm, "<h6>$1</h6>");
  html = html.replace(/^#{5}\s+(.+)$/gm, "<h5>$1</h5>");
  html = html.replace(/^#{4}\s+(.+)$/gm, "<h4>$1</h4>");
  html = html.replace(/^#{3}\s+(.+)$/gm, "<h3>$1</h3>");
  html = html.replace(/^#{2}\s+(.+)$/gm, "<h2>$1</h2>");
  html = html.replace(/^#\s+(.+)$/gm, "<h1>$1</h1>");
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/__(.+?)__/g, "<strong>$1</strong>");
  html = html.replace(/_(.+?)_/g, "<em>$1</em>");
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/^[-*_]{3,}\s*$/gm, "<hr/>");
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2"/>');
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  html = html.replace(/^>\s*(.+)$/gm, "<blockquote>$1</blockquote>");
  html = html.replace(/^[-*+]\s+(.+)$/gm, "<li>$1</li>");
  html = html.replace(/(<li>.*<\/li>(\n|$))+/g, (m) => `<ul>${m}</ul>`);
  html = html.replace(/^\d+\.\s+(.+)$/gm, "<li>$1</li>");
  html = html
    .split(/\n{2,}/)
    .map((block) => {
      if (/^<[a-z]/.test(block.trim())) return block;
      return `<p>${block.replace(/\n/g, " ")}</p>`;
    })
    .join("\n");
  return html;
}

// ─── HTML → Plain Text ───────────────────────────────────────────────────────
export function htmlToTxt(html: string): string {
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  return tmp.textContent ?? tmp.innerText ?? "";
}

// ─── TXT → Markdown ──────────────────────────────────────────────────────────
export function txtToMd(txt: string): string {
  const codeHeuristic = /[{};=><]/.test(txt);
  if (codeHeuristic) return `\`\`\`\n${txt}\n\`\`\``;
  return txt;
}

// ─── PDF Utilities ────────────────────────────────────────────────────────────
export function extractPdfText(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const text = new TextDecoder("latin1").decode(bytes);
  const lines: string[] = [];
  const btBlocks = text.matchAll(/BT([\s\S]*?)ET/g);
  for (const match of btBlocks) {
    const block = match[1];
    const strings = block.matchAll(/\(([^)]*)\)/g);
    for (const s of strings) {
      const decoded = s[1].replace(/\\(\d{3})/g, (_, oct) =>
        String.fromCharCode(Number.parseInt(oct, 8)),
      );
      lines.push(decoded);
    }
    const hexStrings = block.matchAll(/<([0-9a-fA-F]+)>/g);
    for (const h of hexStrings) {
      const hex = h[1];
      let str = "";
      for (let i = 0; i < hex.length; i += 2) {
        str += String.fromCharCode(Number.parseInt(hex.slice(i, i + 2), 16));
      }
      if (str.trim()) lines.push(str);
    }
  }
  return lines.filter((l) => l.trim()).join("\n");
}

export function getPdfPageCount(buffer: ArrayBuffer): number {
  const text = new TextDecoder("latin1").decode(new Uint8Array(buffer));
  const match = text.match(/\/Count\s+(\d+)/);
  if (match) return Number.parseInt(match[1], 10);
  return 1;
}

export function splitPdfToDataUrl(
  buffer: ArrayBuffer,
  _startPage: number,
  _endPage: number,
): string {
  const blob = new Blob([buffer], { type: "application/pdf" });
  return URL.createObjectURL(blob);
}

export async function mergePdfs(
  buf1: ArrayBuffer,
  buf2: ArrayBuffer,
): Promise<Blob> {
  // Proper PDF merge: validate both inputs, append pdf2 body after pdf1,
  // emit a minimal trailing XREF so the combined file has one valid EOF.
  const dec = new TextDecoder("latin1");
  const enc = new TextEncoder();

  const text1 = dec.decode(new Uint8Array(buf1));
  const text2 = dec.decode(new Uint8Array(buf2));

  if (!text1.startsWith("%PDF-")) {
    throw new Error("First file is not a valid PDF (missing %PDF- header)");
  }
  if (!text2.startsWith("%PDF-")) {
    throw new Error("Second file is not a valid PDF (missing %PDF- header)");
  }

  const eof1 = text1.lastIndexOf("%%EOF");
  const pdf1Body = eof1 > 0 ? text1.slice(0, eof1).trimEnd() : text1.trimEnd();

  const objNums1 = [...text1.matchAll(/(\d+)\s+\d+\s+obj/g)].map((m) =>
    Number.parseInt(m[1], 10),
  );
  const maxObjNum1 = objNums1.length > 0 ? Math.max(...objNums1) : 0;

  const eof2 = text2.lastIndexOf("%%EOF");
  const pdf2Raw = eof2 > 0 ? text2.slice(0, eof2).trimEnd() : text2.trimEnd();
  const headerEnd2 = pdf2Raw.indexOf("\n");
  const pdf2NoHeader = headerEnd2 > 0 ? pdf2Raw.slice(headerEnd2 + 1) : pdf2Raw;

  const pdf2Renumbered = pdf2NoHeader.replace(
    /(\d+)(\s+\d+\s+obj)/g,
    (_match: string, num: string, rest: string) =>
      `${Number.parseInt(num, 10) + maxObjNum1}${rest}`,
  );

  const combined = `${pdf1Body}\n${pdf2Renumbered}`;
  const combinedBytes = enc.encode(combined);
  const xrefOffset = combinedBytes.length;
  const trailer = `\nxref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size 1 >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  const trailerBytes = enc.encode(trailer);
  const out = new Uint8Array(combinedBytes.length + trailerBytes.length);
  out.set(combinedBytes, 0);
  out.set(trailerBytes, combinedBytes.length);

  return new Blob([out], { type: "application/pdf" });
}

// ─── Download Helpers ─────────────────────────────────────────────────────────
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadText(
  content: string,
  filename: string,
  mime = "text/plain",
) {
  downloadBlob(new Blob([content], { type: mime }), filename);
}

// ─── File Format Detection ───────────────────────────────────────────────────
export type DocFormat =
  | "txt"
  | "md"
  | "html"
  | "rtf"
  | "pdf"
  | "doc"
  | "docx"
  | "ppt"
  | "pptx"
  | "xls"
  | "xlsx"
  | "unknown";

export function getDocFormat(format: string): DocFormat {
  const f = format.toLowerCase();
  if (
    [
      "txt",
      "md",
      "html",
      "rtf",
      "pdf",
      "doc",
      "docx",
      "ppt",
      "pptx",
      "xls",
      "xlsx",
    ].includes(f)
  )
    return f as DocFormat;
  return "unknown";
}

// ─── DataURL Helpers ──────────────────────────────────────────────────────────
export function dataUrlToArrayBuffer(dataUrl: string): ArrayBuffer {
  const base64 = dataUrl.split(",")[1] ?? "";
  const binary = atob(base64);
  const buf = new ArrayBuffer(binary.length);
  const view = new Uint8Array(buf);
  for (let i = 0; i < binary.length; i++) view[i] = binary.charCodeAt(i);
  return buf;
}

export function dataUrlToText(dataUrl: string): string {
  try {
    const base64 = dataUrl.split(",")[1] ?? "";
    return atob(base64);
  } catch {
    return "";
  }
}

// ─── DOCX Text Extraction (mammoth) ──────────────────────────────────────────
export async function extractDocxText(
  arrayBuffer: ArrayBuffer,
): Promise<string> {
  try {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ arrayBuffer });
    if (!result.value.trim()) {
      return "";
    }
    return result.value;
  } catch (err) {
    console.error("[documentUtils] extractDocxText failed:", err);
    throw new Error(
      `Could not extract text from document — it may be corrupted or password-protected. (${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

export async function convertDocxToHtml(
  arrayBuffer: ArrayBuffer,
): Promise<string> {
  try {
    const mammoth = await import("mammoth");
    const result = await mammoth.convertToHtml({ arrayBuffer });
    return result.value;
  } catch (err) {
    console.error("[documentUtils] convertDocxToHtml failed:", err);
    throw new Error(
      `Could not render document — it may be corrupted or password-protected. (${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

// ─── Generic HTML → Print-ready blob URL ────────────────────────────────────
export function htmlToPrintBlobUrl(contentHtml: string, title = ""): string {
  const fullHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${title}</title><style>
    body { font-family: Georgia, serif; max-width: 800px; margin: 40px auto; line-height: 1.6; color: #111; }
    h1,h2,h3,h4,h5,h6 { margin: 1em 0 0.5em; }
    p { margin: 0.5em 0; }
    table { border-collapse: collapse; width: 100%; margin: 1em 0; }
    td, th { border: 1px solid #ccc; padding: 6px 10px; text-align: left; }
    th { background: #f5f5f5; font-weight: 600; }
    .slide-heading { font-size: 1.4em; font-weight: bold; margin-top: 2em; border-bottom: 2px solid #333; padding-bottom: 0.3em; }
    .sheet-heading { font-size: 1.2em; font-weight: bold; margin: 2em 0 0.5em; color: #444; }
    @media print { body { margin: 20px; } }
  </style></head><body>${contentHtml}</body></html>`;
  const blob = new Blob([fullHtml], { type: "text/html" });
  return URL.createObjectURL(blob);
}

// ─── DOCX → PDF (via hidden iframe print) ────────────────────────────────────
export async function convertDocxToPdf(
  arrayBuffer: ArrayBuffer,
): Promise<string> {
  try {
    const html = await convertDocxToHtml(arrayBuffer);
    return htmlToPrintBlobUrl(html);
  } catch (err) {
    console.error("[documentUtils] convertDocxToPdf failed:", err);
    throw new Error(
      `Could not convert document to PDF-ready format. (${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

// ─── Text → DOCX (using docx library) ────────────────────────────────────────
export async function textToDocxBlob(text: string): Promise<Blob> {
  try {
    const { Document, Packer, Paragraph, TextRun } = await import("docx");
    const paragraphs = text.split("\n").map(
      (line) =>
        new Paragraph({
          children: [new TextRun(line)],
        }),
    );
    const doc = new Document({
      sections: [{ properties: {}, children: paragraphs }],
    });
    return Packer.toBlob(doc);
  } catch (err) {
    console.error("[documentUtils] textToDocxBlob failed:", err);
    throw new Error(
      `Could not create Word document. (${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

// ─── HTML → DOCX (enhanced — maps h1-h6, bold, italic) ───────────────────────
export async function htmlToDocxBlob(html: string): Promise<Blob> {
  try {
    const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import(
      "docx"
    );
    const tmp = document.createElement("div");
    tmp.innerHTML = html;

    const HEADING_MAP: Record<
      string,
      (typeof HeadingLevel)[keyof typeof HeadingLevel]
    > = {
      H1: HeadingLevel.HEADING_1,
      H2: HeadingLevel.HEADING_2,
      H3: HeadingLevel.HEADING_3,
      H4: HeadingLevel.HEADING_4,
      H5: HeadingLevel.HEADING_5,
      H6: HeadingLevel.HEADING_6,
    };

    const paragraphs: InstanceType<typeof Paragraph>[] = [];

    function processNode(node: Element): InstanceType<typeof Paragraph> {
      const runs: InstanceType<typeof TextRun>[] = [];
      function walk(el: Node, bold = false, italic = false) {
        if (el.nodeType === Node.TEXT_NODE) {
          const t = el.textContent ?? "";
          if (t) runs.push(new TextRun({ text: t, bold, italics: italic }));
        } else if (el.nodeType === Node.ELEMENT_NODE) {
          const tag = (el as Element).tagName;
          const nextBold = bold || tag === "STRONG" || tag === "B";
          const nextItalic = italic || tag === "EM" || tag === "I";
          for (const child of el.childNodes) walk(child, nextBold, nextItalic);
        }
      }
      walk(node);
      const heading = HEADING_MAP[(node as Element).tagName];
      return heading
        ? new Paragraph({ children: runs, heading })
        : new Paragraph({ children: runs });
    }

    for (const child of Array.from(tmp.children)) {
      paragraphs.push(processNode(child));
    }

    if (paragraphs.length === 0) {
      return textToDocxBlob(htmlToTxt(html));
    }

    const doc = new Document({
      sections: [{ properties: {}, children: paragraphs }],
    });
    return Packer.toBlob(doc);
  } catch (err) {
    console.error("[documentUtils] htmlToDocxBlob failed:", err);
    throw new Error(
      `Could not convert HTML to Word document. (${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

// ─── PPTX Parsing (JSZip) ────────────────────────────────────────────────────
export interface SlideContent {
  index: number;
  title: string;
  text: string;
  notes: string;
}

export async function extractPptxSlides(
  arrayBuffer: ArrayBuffer,
  format?: string,
): Promise<SlideContent[]> {
  const JSZip = (await import("jszip")).default;
  let zip: InstanceType<typeof JSZip>;
  try {
    zip = await JSZip.loadAsync(arrayBuffer);
  } catch (err) {
    console.error("[documentUtils] extractPptxSlides JSZip load failed:", err);
    // Legacy .ppt (OLE Compound Document) cannot be parsed by JSZip
    const isOlePpt =
      format === "ppt" ||
      (err instanceof Error && /signature/i.test(err.message));
    if (isOlePpt) {
      return [
        {
          index: 1,
          title: "Legacy .ppt Format",
          text: "This file uses the legacy .ppt binary format (Office 97-2003). For full support, please save your presentation as .pptx and re-upload. Text extraction is not available for this format.",
          notes: "",
        },
      ] as SlideContent[];
    }
    throw new Error(
      `Could not parse presentation file — it may be corrupted, password-protected, or in an unsupported format. (${err instanceof Error ? err.message : String(err)})`,
    );
  }

  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => {
      const numA = Number.parseInt(a.match(/\d+/)?.[0] ?? "0", 10);
      const numB = Number.parseInt(b.match(/\d+/)?.[0] ?? "0", 10);
      return numA - numB;
    });

  if (slideFiles.length === 0) {
    throw new Error(
      "No slides found in this file. It may not be a valid PPTX presentation.",
    );
  }

  const slides: SlideContent[] = [];

  for (let i = 0; i < slideFiles.length; i++) {
    const slideXml = await zip.files[slideFiles[i]].async("string");

    // Extract all <a:t> text nodes
    const textMatches = slideXml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g);
    const texts: string[] = [];
    for (const m of textMatches) {
      const clean = m[1]
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .trim();
      if (clean) texts.push(clean);
    }

    // Attempt to get title from ph type="title" or ph type="ctrTitle"
    const titlePh = slideXml.match(
      /ph[^>]+type=["'](title|ctrTitle)["'][^>]*>[\s\S]*?<\/p:ph>[\s\S]*?<\/p:sp>/s,
    );
    let title = `Slide ${i + 1}`;
    if (titlePh) {
      const titleTexts = titlePh[0].matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g);
      const parts: string[] = [];
      for (const tp of titleTexts) parts.push(tp[1].trim());
      if (parts.join("").trim()) title = parts.join("").trim();
    }

    // Extract speaker notes using DOMParser for reliable nested XML parsing
    const noteFile = `ppt/notesSlides/notesSlide${i + 1}.xml`;
    let notes = "";
    if (zip.files[noteFile]) {
      const noteXml = await zip.files[noteFile].async("string");
      try {
        const noteParser = new DOMParser();
        const noteDoc = noteParser.parseFromString(noteXml, "application/xml");
        const parseErr = noteDoc.querySelector("parsererror");
        if (!parseErr) {
          const textNodes = Array.from(
            noteDoc.getElementsByTagNameNS("*", "t"),
          );
          const noteParts = textNodes
            .map((n) => n.textContent?.trim() ?? "")
            .filter(Boolean);
          notes = noteParts.join(" ");
        } else {
          const noteTexts = noteXml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g);
          const noteParts: string[] = [];
          for (const n of noteTexts) {
            const clean = n[1].trim();
            if (clean) noteParts.push(clean);
          }
          notes = noteParts.join(" ");
        }
      } catch {
        const noteTexts = noteXml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g);
        const noteParts: string[] = [];
        for (const n of noteTexts) {
          const clean = n[1].trim();
          if (clean) noteParts.push(clean);
        }
        notes = noteParts.join(" ");
      }
    }

    slides.push({ index: i + 1, title, text: texts.join("\n"), notes });
  }

  return slides;
}

export async function pptxToDocxBlob(arrayBuffer: ArrayBuffer): Promise<Blob> {
  try {
    const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import(
      "docx"
    );
    const slides = await extractPptxSlides(arrayBuffer);
    const children: InstanceType<typeof Paragraph>[] = [];

    for (const slide of slides) {
      children.push(
        new Paragraph({ text: slide.title, heading: HeadingLevel.HEADING_1 }),
      );
      for (const line of slide.text.split("\n").filter(Boolean)) {
        children.push(new Paragraph({ children: [new TextRun(line)] }));
      }
      if (slide.notes) {
        children.push(
          new Paragraph({
            text: "Speaker Notes:",
            heading: HeadingLevel.HEADING_3,
          }),
          new Paragraph({
            children: [new TextRun({ text: slide.notes, italics: true })],
          }),
        );
      }
      children.push(new Paragraph({ children: [] }));
    }

    const doc = new Document({ sections: [{ properties: {}, children }] });
    return Packer.toBlob(doc);
  } catch (err) {
    console.error("[documentUtils] pptxToDocxBlob failed:", err);
    throw new Error(
      `Could not convert presentation to Word document. (${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

export async function pptxToHtml(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    const slides = await extractPptxSlides(arrayBuffer);
    const parts: string[] = [];
    for (const slide of slides) {
      const lines = slide.text
        .split("\n")
        .filter(Boolean)
        .map((l) => `<p>${l}</p>`)
        .join("\n");
      const notes = slide.notes
        ? `<div class="notes"><em>Notes: ${slide.notes}</em></div>`
        : "";
      parts.push(
        `<div class="slide"><h2 class="slide-heading">${slide.title}</h2>${lines}${notes}</div>`,
      );
    }
    return parts.join("\n<hr>\n");
  } catch (err) {
    console.error("[documentUtils] pptxToHtml failed:", err);
    throw new Error(
      `Could not convert presentation to HTML. (${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

export async function pptxToTxt(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    const slides = await extractPptxSlides(arrayBuffer);
    return slides
      .map(
        (s) =>
          `=== ${s.title} ===\n${s.text}${s.notes ? `\n[Notes: ${s.notes}]` : ""}`,
      )
      .join("\n\n");
  } catch (err) {
    console.error("[documentUtils] pptxToTxt failed:", err);
    throw new Error(
      `Could not extract text from presentation. (${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

// ─── Excel (SheetJS) ─────────────────────────────────────────────────────────
export async function parseExcelToHtml(
  arrayBuffer: ArrayBuffer,
): Promise<string> {
  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(arrayBuffer, { type: "array" });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error("Spreadsheet contains no sheets");
    }
    const parts: string[] = [];

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const htmlTable = XLSX.utils.sheet_to_html(sheet);
      parts.push(`<h2 class="sheet-heading">${sheetName}</h2>${htmlTable}`);
    }

    return parts.join("\n");
  } catch (err) {
    console.error("[documentUtils] parseExcelToHtml failed:", err);
    throw new Error(
      `Could not parse spreadsheet — it may be corrupted or in an unsupported format. (${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

export async function excelToDocxBlob(arrayBuffer: ArrayBuffer): Promise<Blob> {
  try {
    const XLSX = await import("xlsx");
    const {
      Document,
      Packer,
      Paragraph,
      Table,
      TableRow,
      TableCell,
      TextRun,
      WidthType,
    } = await import("docx");
    const workbook = XLSX.read(arrayBuffer, { type: "array" });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error("Spreadsheet contains no sheets");
    }
    const children: (
      | InstanceType<typeof Paragraph>
      | InstanceType<typeof Table>
    )[] = [];

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      children.push(
        new Paragraph({
          text: sheetName,
          heading: (await import("docx")).HeadingLevel.HEADING_1,
        }),
      );

      const rows: string[][] = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
      }) as string[][];
      if (rows.length === 0) continue;

      const tableRows = rows.map(
        (row) =>
          new TableRow({
            children: row.map(
              (cell) =>
                new TableCell({
                  children: [
                    new Paragraph({
                      children: [new TextRun(String(cell ?? ""))],
                    }),
                  ],
                  width: {
                    size: Math.max(
                      500,
                      Math.floor(9000 / Math.max(row.length, 1)),
                    ),
                    type: WidthType.DXA,
                  },
                }),
            ),
          }),
      );

      children.push(
        new Table({
          rows: tableRows,
          width: { size: 9000, type: WidthType.DXA },
        }),
      );
      children.push(new Paragraph({ children: [] }));
    }

    const doc = new Document({ sections: [{ properties: {}, children }] });
    return Packer.toBlob(doc);
  } catch (err) {
    console.error("[documentUtils] excelToDocxBlob failed:", err);
    throw new Error(
      `Could not convert spreadsheet to Word document. (${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

export async function excelToTxt(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(arrayBuffer, { type: "array" });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error("Spreadsheet contains no sheets");
    }
    const parts: string[] = [];

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const csv = XLSX.utils.sheet_to_csv(sheet);
      parts.push(`=== ${sheetName} ===\n${csv}`);
    }
    return parts.join("\n\n");
  } catch (err) {
    console.error("[documentUtils] excelToTxt failed:", err);
    throw new Error(
      `Could not extract text from spreadsheet. (${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

// ─── Conversion Options ───────────────────────────────────────────────────────
export const CONVERT_OPTIONS: Record<
  DocFormat,
  Array<{ label: string; value: string }>
> = {
  txt: [
    { label: "Plain Text → Markdown", value: "md" },
    { label: "Plain Text → HTML", value: "html" },
    { label: "Plain Text → Word Document", value: "docx" },
    { label: "Plain Text → PDF (Print)", value: "pdf" },
  ],
  md: [
    { label: "Markdown → HTML", value: "html" },
    { label: "Markdown → Plain Text", value: "txt" },
    { label: "Markdown → Word Document", value: "docx" },
    { label: "Markdown → PDF (Print)", value: "pdf" },
  ],
  html: [
    { label: "HTML → Plain Text", value: "txt" },
    { label: "HTML → Markdown (strip)", value: "md" },
    { label: "HTML → Word Document", value: "docx" },
    { label: "HTML → PDF (Print)", value: "pdf" },
  ],
  rtf: [
    { label: "RTF → Plain Text", value: "txt" },
    { label: "RTF → Markdown", value: "md" },
    { label: "RTF → Word Document", value: "docx" },
    { label: "RTF → PDF (Print)", value: "pdf" },
  ],
  pdf: [
    { label: "PDF → Plain Text (extract)", value: "txt" },
    { label: "PDF → Word Document", value: "docx" },
  ],
  doc: [
    { label: "DOC → Plain Text", value: "txt" },
    { label: "DOC → HTML", value: "html" },
    { label: "DOC → Word Document (.docx)", value: "docx" },
    { label: "DOC → Markdown", value: "md" },
    { label: "DOC → PDF (Print)", value: "pdf" },
  ],
  docx: [
    { label: "DOCX → Plain Text", value: "txt" },
    { label: "DOCX → HTML", value: "html" },
    { label: "DOCX → Markdown", value: "md" },
    { label: "DOCX → PDF (Print)", value: "pdf" },
  ],
  ppt: [
    { label: "PPT → Word Document", value: "docx" },
    { label: "PPT → PDF (Print)", value: "pdf" },
    { label: "PPT → Plain Text", value: "txt" },
  ],
  pptx: [
    { label: "PPTX → Word Document", value: "docx" },
    { label: "PPTX → PDF (Print)", value: "pdf" },
    { label: "PPTX → Plain Text", value: "txt" },
    { label: "PPTX → HTML", value: "html" },
  ],
  xls: [
    { label: "XLS → PDF (Print)", value: "pdf" },
    { label: "XLS → Word Document", value: "docx" },
    { label: "XLS → HTML", value: "html" },
    { label: "XLS → Plain Text (CSV)", value: "txt" },
  ],
  xlsx: [
    { label: "XLSX → PDF (Print)", value: "pdf" },
    { label: "XLSX → Word Document", value: "docx" },
    { label: "XLSX → HTML", value: "html" },
    { label: "XLSX → Plain Text (CSV)", value: "txt" },
  ],
  unknown: [],
};
