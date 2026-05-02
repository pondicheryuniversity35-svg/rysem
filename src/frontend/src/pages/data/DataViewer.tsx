import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { FileEntry } from "@/types";
import { motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { DataToolbar } from "./DataToolbar";
import {
  type DataFormat,
  type ExportTarget,
  type ParsedData,
  csvToJson,
  csvToTsv,
  downloadText,
  formatXml,
  highlightXml,
  jsonToCsv,
  jsonToXml,
  minifyJson,
  minifyXml,
  parseCsvOrTsv,
  prettyJson,
  removeDuplicateRows,
  tsvToCsv,
  validateJson,
  xmlToJson,
} from "./dataUtils";

// ─── JSON Editor ─────────────────────────────────────────────────────────────

interface JsonNodeProps {
  data: unknown;
  depth?: number;
}

function JsonNode({ data, depth = 0 }: JsonNodeProps) {
  const [collapsed, setCollapsed] = useState(depth > 2);

  if (data === null) return <span className="text-chart-4">null</span>;
  if (typeof data === "boolean")
    return <span className="text-chart-2">{String(data)}</span>;
  if (typeof data === "number")
    return <span className="text-chart-5">{data}</span>;
  if (typeof data === "string")
    return <span className="text-chart-3">"{data}"</span>;

  if (Array.isArray(data)) {
    const isShort =
      data.length <= 3 && data.every((d) => typeof d !== "object");
    if (isShort) {
      return (
        <span>
          [
          {data.map((item, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: index is position-stable for JSON array display
            <span key={i}>
              <JsonNode data={item} depth={depth + 1} />
              {i < data.length - 1 && (
                <span className="text-muted-foreground">, </span>
              )}
            </span>
          ))}
          ]
        </span>
      );
    }
    return (
      <span>
        <button
          type="button"
          className="text-primary hover:underline cursor-pointer"
          onClick={() => setCollapsed((c) => !c)}
        >
          {collapsed ? "▶" : "▼"}
        </button>
        {" ["}
        {collapsed ? (
          <span className="text-muted-foreground"> {data.length} items… </span>
        ) : (
          <div className="ml-4">
            {data.map((item, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: positional index is stable for display
              <div key={i}>
                <JsonNode data={item} depth={depth + 1} />
                {i < data.length - 1 && (
                  <span className="text-muted-foreground">,</span>
                )}
              </div>
            ))}
          </div>
        )}
        {"]"}
      </span>
    );
  }

  if (typeof data === "object") {
    const entries = Object.entries(data as Record<string, unknown>);
    return (
      <span>
        <button
          type="button"
          className="text-primary hover:underline cursor-pointer"
          onClick={() => setCollapsed((c) => !c)}
        >
          {collapsed ? "▶" : "▼"}
        </button>
        {" {"}
        {collapsed ? (
          <span className="text-muted-foreground">
            {" "}
            {entries.length} keys…{" "}
          </span>
        ) : (
          <div className="ml-4">
            {entries.map(([k, v], i) => (
              <div key={k}>
                <span className="text-chart-1">"{k}"</span>
                <span className="text-muted-foreground">: </span>
                <JsonNode data={v} depth={depth + 1} />
                {i < entries.length - 1 && (
                  <span className="text-muted-foreground">,</span>
                )}
              </div>
            ))}
          </div>
        )}
        {"}"}
      </span>
    );
  }

  return <span>{String(data)}</span>;
}

// ─── Pagination Controls ─────────────────────────────────────────────────────

const PAGE_SIZE_OPTIONS = [100, 250, 500] as const;
type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];

interface PaginationProps {
  totalRows: number;
  page: number;
  pageSize: PageSize;
  onPageChange: (p: number) => void;
  onPageSizeChange: (ps: PageSize) => void;
}

function PaginationBar({
  totalRows,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalRows);
  return (
    <div
      data-ocid="data.pagination"
      className="flex items-center justify-between gap-3 px-4 py-2 border-t border-border/40 bg-card/20 flex-shrink-0 flex-wrap"
    >
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Rows per page</span>
        <Select
          value={String(pageSize)}
          onValueChange={(v) => {
            onPageSizeChange(Number(v) as PageSize);
            onPageChange(1);
          }}
        >
          <SelectTrigger
            data-ocid="data.pagination.page_size.select"
            className="h-6 w-16 text-xs bg-card/50"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZE_OPTIONS.map((s) => (
              <SelectItem key={s} value={String(s)} className="text-xs">
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <span className="text-xs text-muted-foreground">
        {start.toLocaleString()}–{end.toLocaleString()} of{" "}
        <span className="text-foreground font-medium">
          {totalRows.toLocaleString()}
        </span>{" "}
        rows
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          className="h-6 px-2 text-xs"
          data-ocid="data.pagination_prev"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          ‹ Prev
        </Button>
        <span className="text-xs font-mono text-muted-foreground px-1">
          {page} / {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="h-6 px-2 text-xs"
          data-ocid="data.pagination_next"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next ›
        </Button>
      </div>
    </div>
  );
}

function StatsPanel({ data }: { data: ParsedData }) {
  return (
    <div className="border-t border-border/40 bg-card/30 px-4 py-3">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
        <span className="text-muted-foreground">
          Rows:{" "}
          <span className="text-foreground font-medium">
            {data.stats.rowCount}
          </span>
        </span>
        <span className="text-muted-foreground">
          Columns:{" "}
          <span className="text-foreground font-medium">
            {data.stats.colCount}
          </span>
        </span>
        {data.stats.columnStats.map((cs) => (
          <span key={cs.name} className="text-muted-foreground">
            <span className="text-foreground font-mono">{cs.name}</span>:{" "}
            <span
              className={cs.nullCount > 0 ? "text-destructive" : "text-chart-3"}
            >
              {cs.nullCount} empty
            </span>{" "}
            · {cs.uniqueCount} unique
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Table Viewer ─────────────────────────────────────────────────────────────

interface TableViewerProps {
  data: ParsedData;
  sortColumn: string;
  sortDir: "asc" | "desc" | "none";
  filterColumn: string;
  filterValue: string;
  onSortChange: (col: string, dir: "asc" | "desc") => void;
  onReorderColumn: (from: number, to: number) => void;
  columnOrder: string[];
  /** Paginated rows to render. Caller owns slicing. */
  pageRows: ParsedData["rows"];
  /** 1-based row offset for display index */
  rowOffset: number;
}

function TableViewer({
  data,
  sortColumn,
  sortDir,
  filterColumn,
  filterValue,
  onSortChange,
  onReorderColumn,
  columnOrder,
  pageRows,
  rowOffset,
}: TableViewerProps) {
  const dragRef = useRef<number | null>(null);

  // When filter/sort is active we show filtered count in parent; here we only render pageRows
  const filteredRows = useMemo(() => {
    let rows = data.rows;
    if (filterColumn && filterValue) {
      const lv = filterValue.toLowerCase();
      rows = rows.filter((r) =>
        (r[filterColumn] ?? "").toLowerCase().includes(lv),
      );
    }
    if (sortColumn && sortDir !== "none") {
      rows = [...rows].sort((a, b) => {
        const av = a[sortColumn] ?? "";
        const bv = b[sortColumn] ?? "";
        const n1 = Number(av);
        const n2 = Number(bv);
        const cmp =
          !Number.isNaN(n1) && !Number.isNaN(n2)
            ? n1 - n2
            : av.localeCompare(bv);
        return sortDir === "asc" ? cmp : -cmp;
      });
    }
    return rows;
  }, [data.rows, filterColumn, filterValue, sortColumn, sortDir]);

  // Use pageRows if provided (pagination active), else show all filteredRows
  const displayRows =
    pageRows.length > 0 || rowOffset > 0 ? pageRows : filteredRows;

  const displayCols = columnOrder.length > 0 ? columnOrder : data.columns;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <ScrollArea className="flex-1" type="auto">
        <div className="min-w-max">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 z-10 bg-card/90 backdrop-blur-sm">
              <tr>
                <th className="w-8 px-2 py-2 text-muted-foreground font-mono text-right border-b border-border/30 select-none">
                  #
                </th>
                {displayCols.map((col, i) => (
                  <th
                    key={col}
                    data-ocid={`data.col_header.${i + 1}`}
                    className="px-3 py-2 text-left border-b border-border/30 font-medium whitespace-nowrap select-none hover:bg-muted/30 transition-colors"
                    draggable
                    onDragStart={() => {
                      dragRef.current = i;
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragRef.current !== null && dragRef.current !== i) {
                        onReorderColumn(dragRef.current, i);
                      }
                      dragRef.current = null;
                    }}
                    onClick={() =>
                      onSortChange(
                        col,
                        sortColumn === col && sortDir === "asc"
                          ? "desc"
                          : "asc",
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSortChange(
                          col,
                          sortColumn === col && sortDir === "asc"
                            ? "desc"
                            : "asc",
                        );
                      }
                    }}
                    // biome-ignore lint/a11y/useSemanticElements: th with sorting is an established pattern
                    role="columnheader"
                    // biome-ignore lint/a11y/noNoninteractiveTabindex: sortable header needs keyboard access
                    tabIndex={0}
                  >
                    <span className="flex items-center gap-1">
                      {col}
                      {sortColumn === col && (
                        <span className="text-primary">
                          {sortDir === "asc" ? "↑" : "↓"}
                        </span>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayRows.map((row, ri) => {
                const globalIdx = rowOffset + ri;
                const rowKey = `row-${globalIdx}`;
                return (
                  <tr
                    key={rowKey}
                    data-ocid={`data.row.${globalIdx + 1}`}
                    className="border-b border-border/20 hover:bg-muted/10 transition-colors"
                  >
                    <td className="px-2 py-1.5 text-muted-foreground/50 font-mono text-right">
                      {globalIdx + 1}
                    </td>
                    {displayCols.map((col) => (
                      <td
                        key={col}
                        className={`px-3 py-1.5 max-w-[200px] truncate ${
                          row[col] === ""
                            ? "text-muted-foreground/40 italic"
                            : ""
                        }`}
                        title={row[col]}
                      >
                        {row[col] === "" ? "—" : row[col]}
                      </td>
                    ))}
                  </tr>
                );
              })}
              {displayRows.length === 0 && (
                <tr>
                  <td
                    colSpan={displayCols.length + 1}
                    className="px-4 py-8 text-center text-muted-foreground"
                    data-ocid="data.table.empty_state"
                  >
                    No rows match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ScrollArea>
    </div>
  );
}

// ─── XML Highlighted View ─────────────────────────────────────────────────────

function XmlHighlighted({ text }: { text: string }) {
  const preRef = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (preRef.current) {
      preRef.current.innerHTML = highlightXml(text);
    }
  }, [text]);
  return (
    <ScrollArea className="flex-1">
      <pre
        ref={preRef}
        data-ocid="data.xml_viewer"
        className="p-4 text-xs font-mono leading-relaxed whitespace-pre-wrap break-words"
      />
    </ScrollArea>
  );
}

// ─── Main DataViewer ──────────────────────────────────────────────────────────

interface DataViewerProps {
  file: FileEntry;
}

type JsonViewMode = "table" | "tree" | "raw";

function base64ToText(dataUrl: string): string {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return dataUrl;
  const b64 = dataUrl.slice(comma + 1);
  try {
    return decodeURIComponent(escape(atob(b64)));
  } catch {
    return atob(b64);
  }
}

export function DataViewer({ file }: DataViewerProps) {
  const format = file.format as DataFormat;
  const originalText = useMemo(
    () => base64ToText(file.dataUrl),
    [file.dataUrl],
  );

  const [text, setText] = useState(originalText);
  const [jsonViewMode, setJsonViewMode] = useState<JsonViewMode>("raw");
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sortColumn, setSortColumn] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc" | "none">("none");
  const [filterColumn, setFilterColumn] = useState("");
  const [filterValue, setFilterValue] = useState("");
  const [columnOrder, setColumnOrder] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(500);

  const PAGINATION_THRESHOLD = 500;

  const isTable =
    format === "csv" ||
    format === "tsv" ||
    format === "xls" ||
    format === "xlsx";
  const isJson = format === "json";
  const isXml = format === "xml";

  useEffect(() => {
    setIsLoading(true);
    const t = setTimeout(() => {
      try {
        if (isTable) {
          const sep = format === "tsv" ? "\t" : ",";
          const parsed = parseCsvOrTsv(text, sep);
          setParsedData(parsed);
          setColumnOrder(parsed.columns);
          setParseError(null);
        } else if (isJson) {
          const { valid, error } = validateJson(text);
          if (!valid) {
            setParseError(error ?? "Invalid JSON");
          } else {
            setParseError(null);
            // Build table from JSON array for "table" view
            try {
              const arr = JSON.parse(text);
              if (
                Array.isArray(arr) &&
                arr.length > 0 &&
                typeof arr[0] === "object"
              ) {
                const cols = Object.keys(arr[0] as Record<string, unknown>);
                const rows = arr.map((item: Record<string, unknown>) =>
                  Object.fromEntries(
                    cols.map((c) => [c, String(item[c] ?? "")]),
                  ),
                );
                setParsedData({
                  rows,
                  columns: cols,
                  stats: {
                    rowCount: rows.length,
                    colCount: cols.length,
                    columnStats: cols.map((c) => ({
                      name: c,
                      nullCount: rows.filter((r) => r[c] === "").length,
                      uniqueCount: new Set(rows.map((r) => r[c])).size,
                    })),
                  },
                });
                setColumnOrder(cols);
              } else {
                setParsedData(null);
              }
            } catch {
              setParsedData(null);
            }
          }
        }
      } catch (e) {
        setParseError((e as Error).message);
      }
      setIsLoading(false);
    }, 80);
    return () => clearTimeout(t);
  }, [text, format, isTable, isJson]);

  // Recompute filtered+sorted rows for pagination
  const filteredSortedRows = useMemo(() => {
    if (!parsedData) return [];
    let rows = parsedData.rows;
    if (filterColumn && filterValue) {
      const lv = filterValue.toLowerCase();
      rows = rows.filter((r) =>
        (r[filterColumn] ?? "").toLowerCase().includes(lv),
      );
    }
    if (sortColumn && sortDir !== "none") {
      rows = [...rows].sort((a, b) => {
        const av = a[sortColumn] ?? "";
        const bv = b[sortColumn] ?? "";
        const n1 = Number(av);
        const n2 = Number(bv);
        const cmp =
          !Number.isNaN(n1) && !Number.isNaN(n2)
            ? n1 - n2
            : av.localeCompare(bv);
        return sortDir === "asc" ? cmp : -cmp;
      });
    }
    return rows;
  }, [parsedData, filterColumn, filterValue, sortColumn, sortDir]);

  const usePagination =
    (parsedData?.stats.rowCount ?? 0) > PAGINATION_THRESHOLD;

  const pageRows = useMemo(() => {
    if (!usePagination) return filteredSortedRows;
    const start = (page - 1) * pageSize;
    return filteredSortedRows.slice(start, start + pageSize);
  }, [filteredSortedRows, page, pageSize, usePagination]);

  const rowOffset = usePagination ? (page - 1) * pageSize : 0;

  // Reset to page 1 when filter/sort/pageSize changes
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional reset
  useEffect(() => {
    setPage(1);
  }, [filterColumn, filterValue, sortColumn, sortDir, pageSize]);

  const handleExport = useCallback(
    (target: ExportTarget) => {
      try {
        let content = "";
        let filename = file.name.replace(/\.[^.]+$/, "");
        if (target === "json") {
          if (isTable && parsedData)
            content = JSON.stringify(parsedData.rows, null, 2);
          else if (isXml) content = xmlToJson(text);
          else content = prettyJson(text);
          filename += ".json";
        } else if (target === "csv") {
          if (isTable && parsedData)
            content = [
              parsedData.columns.join(","),
              ...parsedData.rows.map((r) =>
                parsedData.columns.map((c) => r[c]).join(","),
              ),
            ].join("\n");
          else if (isJson) content = jsonToCsv(text);
          else content = tsvToCsv(text);
          filename += ".csv";
        } else if (target === "tsv") {
          if (isTable && parsedData)
            content = [
              parsedData.columns.join("\t"),
              ...parsedData.rows.map((r) =>
                parsedData.columns.map((c) => r[c]).join("\t"),
              ),
            ].join("\n");
          else content = csvToTsv(text);
          filename += ".tsv";
        } else if (target === "xml") {
          if (isJson) content = jsonToXml(text);
          else if (isTable && parsedData)
            content = jsonToXml(JSON.stringify(parsedData.rows));
          else content = text;
          filename += ".xml";
        }
        if (!content.trim()) {
          toast.warning(
            "Exported file appears to be empty \u2014 the source data may have no content",
          );
        }
        downloadText(content, filename);
        toast.success(`Exported as ${target.toUpperCase()}`);
      } catch (err) {
        console.error("[DataViewer] handleExport failed:", err);
        toast.error(
          err instanceof Error
            ? err.message
            : `Export to ${target.toUpperCase()} failed`,
        );
      }
    },
    [file.name, isTable, isXml, isJson, parsedData, text],
  );

  const handleSortChange = (col: string, dir: "asc" | "desc") => {
    setSortColumn(col);
    setSortDir(dir);
  };

  const handleReorderColumn = (from: number, to: number) => {
    setColumnOrder((prev) => {
      const cols = [...prev];
      const [moved] = cols.splice(from, 1);
      cols.splice(to, 0, moved);
      return cols;
    });
  };

  const handleRemoveDuplicates = () => {
    if (!parsedData) return;
    const deduped = removeDuplicateRows(parsedData.rows);
    const removed = parsedData.rows.length - deduped.length;
    setParsedData({
      ...parsedData,
      rows: deduped,
      stats: { ...parsedData.stats, rowCount: deduped.length },
    });
    toast.success(
      `Removed ${removed} duplicate row${removed !== 1 ? "s" : ""}`,
    );
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const rowCount = parsedData?.stats.rowCount ?? 0;
  const colCount = parsedData?.stats.colCount ?? 0;
  const isDirty = text !== originalText;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 p-6">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col h-full overflow-hidden"
    >
      <DataToolbar
        format={format}
        rowCount={rowCount}
        colCount={colCount}
        isDirty={isDirty}
        canUndo={isDirty}
        viewMode={isJson ? jsonViewMode : undefined}
        onViewModeChange={
          isJson ? (m) => setJsonViewMode(m as JsonViewMode) : undefined
        }
        onPrettyPrint={() => setText(prettyJson(text))}
        onMinify={() => setText(minifyJson(text))}
        onExport={handleExport}
        onRemoveDuplicates={isTable ? handleRemoveDuplicates : undefined}
        onReset={() => {
          setText(originalText);
          toast.info("Reset to original");
        }}
        onCopy={handleCopy}
        onFormatXml={() => setText(formatXml(text))}
        onMinifyXml={() => setText(minifyXml(text))}
        onConvertXmlToJson={() => {
          setText(xmlToJson(text));
          toast.success("Converted to JSON");
        }}
        sortColumn={sortColumn}
        sortDir={sortDir !== "none" ? sortDir : undefined}
        columns={parsedData?.columns ?? []}
        onSortChange={handleSortChange}
        filterColumn={filterColumn}
        filterValue={filterValue}
        onFilterColumnChange={setFilterColumn}
        onFilterValueChange={setFilterValue}
      />

      {/* Error Banner */}
      {parseError && (
        <div
          data-ocid="data.parse_error_state"
          className="mx-4 mt-3 px-4 py-2.5 rounded-lg bg-destructive/15 border border-destructive/30 text-xs text-destructive font-mono"
        >
          ⚠ {parseError}
        </div>
      )}

      {/* Content area */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {/* Table view (CSV/TSV/XLS) */}
        {isTable && parsedData && (
          <>
            <TableViewer
              data={parsedData}
              sortColumn={sortColumn}
              sortDir={sortDir}
              filterColumn={filterColumn}
              filterValue={filterValue}
              onSortChange={handleSortChange}
              onReorderColumn={handleReorderColumn}
              columnOrder={columnOrder}
              pageRows={usePagination ? pageRows : filteredSortedRows}
              rowOffset={rowOffset}
            />
            {usePagination && (
              <PaginationBar
                totalRows={filteredSortedRows.length}
                page={page}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
              />
            )}
            <StatsPanel data={parsedData} />
          </>
        )}

        {/* JSON views */}
        {isJson && (
          <>
            {jsonViewMode === "raw" && (
              <div className="flex-1 relative min-h-0">
                <textarea
                  data-ocid="data.json_editor"
                  className={`w-full h-full resize-none bg-transparent font-mono text-xs p-4 outline-none leading-relaxed text-foreground placeholder:text-muted-foreground/40 ${
                    parseError ? "ring-2 ring-destructive/50" : ""
                  }`}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  spellCheck={false}
                  autoComplete="off"
                />
              </div>
            )}
            {jsonViewMode === "tree" && (
              <ScrollArea className="flex-1">
                <pre className="p-4 text-xs font-mono leading-relaxed">
                  {parseError ? (
                    <span className="text-destructive">{parseError}</span>
                  ) : (
                    (() => {
                      try {
                        return <JsonNode data={JSON.parse(text)} />;
                      } catch (err) {
                        const msg =
                          err instanceof Error ? err.message : "Parse error";
                        return (
                          <span className="text-destructive">
                            JSON parse error: {msg}
                          </span>
                        );
                      }
                    })()
                  )}
                </pre>
              </ScrollArea>
            )}
            {jsonViewMode === "table" && parsedData && (
              <>
                <TableViewer
                  data={parsedData}
                  sortColumn={sortColumn}
                  sortDir={sortDir}
                  filterColumn={filterColumn}
                  filterValue={filterValue}
                  onSortChange={handleSortChange}
                  onReorderColumn={handleReorderColumn}
                  columnOrder={columnOrder}
                  pageRows={usePagination ? pageRows : filteredSortedRows}
                  rowOffset={rowOffset}
                />
                {usePagination && (
                  <PaginationBar
                    totalRows={filteredSortedRows.length}
                    page={page}
                    pageSize={pageSize}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                  />
                )}
                <StatsPanel data={parsedData} />
              </>
            )}
            {jsonViewMode === "table" && !parsedData && !parseError && (
              <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
                JSON must be an array of objects to use table view.
              </div>
            )}
          </>
        )}

        {/* XML view */}
        {isXml && <XmlHighlighted text={text} />}
      </div>

      {/* JSON Array stats at bottom */}
      {isJson && parsedData && jsonViewMode !== "table" && (
        <StatsPanel data={parsedData} />
      )}
    </motion.div>
  );
}
