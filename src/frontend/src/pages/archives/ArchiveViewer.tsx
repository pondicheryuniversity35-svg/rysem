import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  ChevronDown,
  ChevronRight,
  Download,
  File,
  Folder,
  FolderOpen,
  Search,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { ZipEntry } from "./archiveUtils";
import {
  extractEntry,
  fileExtension,
  formatBytes,
  triggerDownload,
} from "./archiveUtils";

interface ArchiveViewerProps {
  entries: ZipEntry[];
  buffer: ArrayBuffer;
}

// ── Tree node type ────────────────────────────────────────────────────────

interface TreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  entry?: ZipEntry;
  children: Record<string, TreeNode>;
}

function buildTree(entries: ZipEntry[]): TreeNode {
  const root: TreeNode = {
    name: "",
    path: "",
    isDirectory: true,
    children: {},
  };

  for (const entry of entries) {
    const parts = entry.path.replace(/\/$/, "").split("/");
    let node = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!node.children[part]) {
        node.children[part] = {
          name: part,
          path: parts.slice(0, i + 1).join("/"),
          isDirectory: i < parts.length - 1 || entry.isDirectory,
          children: {},
        };
      }
      if (i === parts.length - 1) {
        node.children[part].entry = entry;
        node.children[part].isDirectory = entry.isDirectory;
      }
      node = node.children[part];
    }
  }

  return root;
}

// ── File icon ─────────────────────────────────────────────────────────────

function fileIconColor(ext: string): string {
  const map: Record<string, string> = {
    pdf: "text-red-400",
    jpg: "text-amber-400",
    jpeg: "text-amber-400",
    png: "text-amber-400",
    webp: "text-amber-400",
    gif: "text-amber-400",
    mp3: "text-purple-400",
    wav: "text-purple-400",
    ogg: "text-purple-400",
    mp4: "text-blue-400",
    webm: "text-blue-400",
    js: "text-yellow-400",
    ts: "text-blue-300",
    json: "text-green-400",
    xml: "text-orange-400",
    csv: "text-emerald-400",
    html: "text-orange-300",
    css: "text-sky-400",
    zip: "text-primary",
  };
  return map[ext] ?? "text-muted-foreground";
}

// ── Tree Row ──────────────────────────────────────────────────────────────

function TreeRow({
  node,
  depth,
  buffer,
  searchQuery,
}: {
  node: TreeNode;
  depth: number;
  buffer: ArrayBuffer;
  searchQuery: string;
}) {
  const [open, setOpen] = useState(depth === 0);
  const [extracting, setExtracting] = useState(false);

  const childKeys = Object.keys(node.children).sort((a, b) => {
    const aDir = node.children[a].isDirectory;
    const bDir = node.children[b].isDirectory;
    if (aDir !== bDir) return aDir ? -1 : 1;
    return a.localeCompare(b);
  });

  const matchesSearch =
    !searchQuery || node.name.toLowerCase().includes(searchQuery.toLowerCase());

  const childrenMatchSearch = useMemo(() => {
    if (!searchQuery) return true;
    const searchLower = searchQuery.toLowerCase();
    function hasMatch(n: TreeNode): boolean {
      if (n.name.toLowerCase().includes(searchLower)) return true;
      return Object.values(n.children).some(hasMatch);
    }
    return childKeys.some((k) => hasMatch(node.children[k]));
  }, [searchQuery, childKeys, node.children]);

  if (searchQuery && !matchesSearch && !childrenMatchSearch) return null;

  const forceOpen = searchQuery ? true : open;

  async function handleExtract() {
    if (!node.entry || node.isDirectory) return;
    setExtracting(true);
    try {
      const blob = await extractEntry(buffer, node.entry);
      triggerDownload(blob, node.name);
      toast.success(`Downloaded ${node.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Extraction failed");
    } finally {
      setExtracting(false);
    }
  }

  const ext = node.isDirectory ? "" : fileExtension(node.name);

  return (
    <div>
      <div
        className={cn(
          "group flex items-center gap-2 py-1.5 px-3 rounded-lg transition-colors cursor-default",
          "hover:bg-muted/40",
        )}
        style={{ paddingLeft: `${depth * 16 + 12}px` }}
        data-ocid="archives.tree_row"
      >
        {/* Expand toggle */}
        {node.isDirectory ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
            aria-label={forceOpen ? "Collapse" : "Expand"}
          >
            {forceOpen ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>
        ) : (
          <span className="w-3.5 shrink-0" />
        )}

        {/* Icon */}
        {node.isDirectory ? (
          forceOpen ? (
            <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <Folder className="w-4 h-4 text-amber-400/70 shrink-0" />
          )
        ) : (
          <File className={cn("w-4 h-4 shrink-0", fileIconColor(ext))} />
        )}

        {/* Name */}
        <span
          className={cn(
            "flex-1 text-sm truncate min-w-0",
            matchesSearch && searchQuery
              ? "text-foreground font-medium"
              : "text-foreground/80",
          )}
          title={node.name}
        >
          {node.name}
        </span>

        {/* Meta */}
        {!node.isDirectory && node.entry && (
          <div className="flex items-center gap-3 ml-2 shrink-0">
            {ext && (
              <Badge
                variant="outline"
                className="text-[10px] px-1.5 py-0 uppercase font-mono border-border/50"
              >
                {ext}
              </Badge>
            )}
            <span className="text-xs text-muted-foreground font-mono hidden sm:block">
              {formatBytes(node.entry.uncompressedSize)}
            </span>
            {node.entry.compressionMethod === 8 && (
              <span className="text-[10px] text-muted-foreground/60 font-mono hidden md:block">
                {node.entry.uncompressedSize > 0
                  ? `${Math.round((1 - node.entry.compressedSize / node.entry.uncompressedSize) * 100)}%`
                  : "—"}
              </span>
            )}
            <button
              type="button"
              onClick={handleExtract}
              disabled={extracting}
              className={cn(
                "opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-primary/20 text-primary",
                extracting && "opacity-100 cursor-wait",
              )}
              aria-label={`Download ${node.name}`}
              data-ocid="archives.file_download_button"
            >
              {extracting ? (
                <span className="w-3 h-3 rounded-full border-2 border-primary border-t-transparent animate-spin block" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* Children */}
      {node.isDirectory && childKeys.length > 0 && (
        <AnimatePresence initial={false}>
          {forceOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden"
            >
              {childKeys.map((key) => (
                <TreeRow
                  key={key}
                  node={node.children[key]}
                  depth={depth + 1}
                  buffer={buffer}
                  searchQuery={searchQuery}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}

// ── Archive Viewer ─────────────────────────────────────────────────────────

export function ArchiveViewer({ entries, buffer }: ArchiveViewerProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const tree = useMemo(() => buildTree(entries), [entries]);
  const rootKeys = Object.keys(tree.children).sort((a, b) => {
    const aDir = tree.children[a].isDirectory;
    const bDir = tree.children[b].isDirectory;
    if (aDir !== bDir) return aDir ? -1 : 1;
    return a.localeCompare(b);
  });

  const totalFiles = entries.filter((e) => !e.isDirectory).length;

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Search files…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 h-9 text-sm bg-card/40 border-border/40 focus:border-primary/50"
          data-ocid="archives.search_input"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors text-xs"
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {/* Table header */}
      <div
        className="grid text-[11px] text-muted-foreground uppercase tracking-wider px-3 pb-1 border-b border-border/30"
        style={{ gridTemplateColumns: "1fr auto" }}
      >
        <span>Name</span>
        <span className="hidden sm:block pr-16">Size</span>
      </div>

      {/* Tree */}
      <ScrollArea className="flex-1 -mx-1">
        <div className="px-1">
          {totalFiles === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
              <Folder className="w-10 h-10 opacity-30" />
              <p className="text-sm">Empty archive</p>
            </div>
          ) : rootKeys.length === 0 && searchQuery ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
              <Search className="w-8 h-8 opacity-30" />
              <p className="text-sm">No files match "{searchQuery}"</p>
            </div>
          ) : (
            rootKeys.map((key) => (
              <TreeRow
                key={key}
                node={tree.children[key]}
                depth={0}
                buffer={buffer}
                searchQuery={searchQuery}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
