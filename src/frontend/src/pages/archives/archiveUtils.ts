// ──────────────────────────────────────────────────────────────────────────
// archiveUtils.ts — Browser-native ZIP parsing & creation (no external libs)
// ──────────────────────────────────────────────────────────────────────────

export interface ZipEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  compressedSize: number;
  uncompressedSize: number;
  compressionMethod: number; // 0 = stored, 8 = deflated
  crc32: number;
  localHeaderOffset: number;
  dataOffset: number;
}

export interface ZipStats {
  fileCount: number;
  folderCount: number;
  totalUncompressed: number;
  totalCompressed: number;
  compressionRatio: number;
}

// ── Helpers ──────────────────────────────────────────────────────────────

function readUint16LE(view: DataView, offset: number): number {
  return view.getUint16(offset, true);
}

function readUint32LE(view: DataView, offset: number): number {
  return view.getUint32(offset, true);
}

function readString(bytes: Uint8Array, offset: number, length: number): string {
  const slice = bytes.slice(offset, offset + length);
  try {
    return new TextDecoder("utf-8").decode(slice);
  } catch {
    return new TextDecoder("latin1").decode(slice);
  }
}

// ── ZIP Parsing ───────────────────────────────────────────────────────────

/**
 * Parse Central Directory from the end of a ZIP buffer.
 * Returns an array of ZipEntry objects.
 */
export function parseZip(buffer: ArrayBuffer): ZipEntry[] {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const len = buffer.byteLength;

  // Detect ZIP64 End of Central Directory signature (0x06064b50)
  // Scan the last 64KB for ZIP64 EOCD before checking for standard EOCD
  const zip64Sig = 0x06064b50;
  for (let i = len - 56; i >= Math.max(0, len - 65536); i--) {
    if (view.getUint32(i, true) === zip64Sig) {
      throw new Error(
        "This ZIP file uses the ZIP64 format (files >4 GB or >65535 entries). ZIP64 extraction is not supported in the browser. Please extract this archive using a desktop application such as 7-Zip or WinRAR.",
      );
    }
  }

  // Find End of Central Directory record (EOCD)
  let eocdOffset = -1;
  for (let i = len - 22; i >= Math.max(0, len - 65558); i--) {
    if (
      view.getUint32(i, true) === 0x06054b50 // PK\x05\x06
    ) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    throw new Error(
      "This file does not appear to be a valid ZIP archive — the ZIP end signature (EOCD) was not found. The file may be corrupted or truncated.",
    );
  }

  const cdOffset = readUint32LE(view, eocdOffset + 16);
  const cdSize = readUint32LE(view, eocdOffset + 12);
  const entryCount = readUint16LE(view, eocdOffset + 10);

  const entries: ZipEntry[] = [];
  let pos = cdOffset;

  for (let i = 0; i < entryCount; i++) {
    if (pos + 46 > len) break;
    const sig = readUint32LE(view, pos);
    if (sig !== 0x02014b50) break; // Central directory file header signature

    const method = readUint16LE(view, pos + 10);
    const crc32 = readUint32LE(view, pos + 16);
    const compressedSize = readUint32LE(view, pos + 20);
    const uncompressedSize = readUint32LE(view, pos + 24);
    const nameLen = readUint16LE(view, pos + 28);
    const extraLen = readUint16LE(view, pos + 30);
    const commentLen = readUint16LE(view, pos + 32);
    const localHeaderOffset = readUint32LE(view, pos + 42);

    const name = readString(bytes, pos + 46, nameLen);
    const isDirectory =
      name.endsWith("/") ||
      (uncompressedSize === 0 && name.includes("/") && compressedSize === 0);

    // Compute actual data offset from local file header
    let dataOffset = 0;
    if (localHeaderOffset + 30 <= len) {
      const localNameLen = readUint16LE(view, localHeaderOffset + 26);
      const localExtraLen = readUint16LE(view, localHeaderOffset + 28);
      dataOffset = localHeaderOffset + 30 + localNameLen + localExtraLen;
    }

    entries.push({
      name: isDirectory ? name.replace(/\/$/, "") : name,
      path: name,
      isDirectory,
      compressedSize,
      uncompressedSize,
      compressionMethod: method,
      crc32,
      localHeaderOffset,
      dataOffset,
    });

    pos += 46 + nameLen + extraLen + commentLen;
  }

  void cdSize; // intentional — used for bounds but computed from entryCount
  return entries;
}

export function computeStats(entries: ZipEntry[]): ZipStats {
  let fileCount = 0;
  let folderCount = 0;
  let totalUncompressed = 0;
  let totalCompressed = 0;

  for (const e of entries) {
    if (e.isDirectory) {
      folderCount++;
    } else {
      fileCount++;
      totalUncompressed += e.uncompressedSize;
      totalCompressed += e.compressedSize;
    }
  }

  const compressionRatio =
    totalUncompressed > 0
      ? ((totalUncompressed - totalCompressed) / totalUncompressed) * 100
      : 0;

  return {
    fileCount,
    folderCount,
    totalUncompressed,
    totalCompressed,
    compressionRatio,
  };
}

// ── Extraction ────────────────────────────────────────────────────────────

export async function extractEntry(
  buffer: ArrayBuffer,
  entry: ZipEntry,
): Promise<Blob> {
  if (entry.isDirectory) throw new Error("Cannot extract a directory");

  const compressedData = buffer.slice(
    entry.dataOffset,
    entry.dataOffset + entry.compressedSize,
  );

  if (entry.compressionMethod === 0) {
    // Stored — no compression
    return new Blob([compressedData]);
  }

  if (entry.compressionMethod === 8) {
    // Deflate-raw — use DecompressionStream if available
    if (typeof DecompressionStream === "undefined") {
      throw new Error(
        `Cannot extract "${entry.name}" — DecompressionStream API is not available in this browser. Try a modern Chromium-based browser.`,
      );
    }
    try {
      const ds = new DecompressionStream("deflate-raw");
      const writer = ds.writable.getWriter();
      const reader = ds.readable.getReader();

      writer.write(new Uint8Array(compressedData));
      writer.close();

      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }

      const totalLen = chunks.reduce((s, c) => s + c.length, 0);
      const out = new Uint8Array(totalLen);
      let offset = 0;
      for (const chunk of chunks) {
        out.set(chunk, offset);
        offset += chunk.length;
      }
      return new Blob([out]);
    } catch (err) {
      console.error(
        `[archiveUtils] extractEntry failed for "${entry.name}":`,
        err,
      );
      throw new Error(
        `Could not extract "${entry.name}" — the file data may be corrupted. (${
          err instanceof Error ? err.message : String(err)
        })`,
      );
    }
  }

  throw new Error(
    `Cannot extract "${entry.name}" — unsupported compression method (type ${entry.compressionMethod}). Only stored (0) and deflate (8) are supported.`,
  );
}

// ── ZIP Creation ──────────────────────────────────────────────────────────

function crc32(data: Uint8Array): number {
  const table = buildCrcTable();
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = (crc >>> 8) ^ table[(crc ^ byte) & 0xff];
  }
  return (crc ^ 0xffffffff) >>> 0;
}

let _crcTable: Uint32Array | null = null;

function buildCrcTable(): Uint32Array {
  if (_crcTable) return _crcTable;
  _crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    _crcTable[n] = c;
  }
  return _crcTable;
}

function writeUint16LE(view: DataView, offset: number, val: number) {
  view.setUint16(offset, val, true);
}

function writeUint32LE(view: DataView, offset: number, val: number) {
  view.setUint32(offset, val, true);
}

export interface ZipFileInput {
  name: string;
  data: Uint8Array;
}

/**
 * Build a ZIP file from an array of files (stored, no compression).
 * Uses "stored" method (method 0) — no CompressionStream needed.
 */
export function buildZip(files: ZipFileInput[]): Uint8Array {
  const encoder = new TextEncoder();
  const localHeaders: Uint8Array[] = [];
  const centralDir: Uint8Array[] = [];
  const localOffsets: number[] = [];

  let currentOffset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const crc = crc32(file.data);
    const size = file.data.length;

    // Local file header
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lView = new DataView(localHeader.buffer);
    writeUint32LE(lView, 0, 0x04034b50); // Local file header signature
    writeUint16LE(lView, 4, 20); // Version needed
    writeUint16LE(lView, 6, 0); // General purpose bit flag
    writeUint16LE(lView, 8, 0); // Compression method: stored
    writeUint16LE(lView, 10, 0); // Last mod time
    writeUint16LE(lView, 12, 0); // Last mod date
    writeUint32LE(lView, 14, crc); // CRC-32
    writeUint32LE(lView, 18, size); // Compressed size
    writeUint32LE(lView, 22, size); // Uncompressed size
    writeUint16LE(lView, 26, nameBytes.length); // File name length
    writeUint16LE(lView, 28, 0); // Extra field length
    localHeader.set(nameBytes, 30);

    localOffsets.push(currentOffset);
    localHeaders.push(localHeader);
    currentOffset += localHeader.length + size;

    // Central directory entry
    const cdEntry = new Uint8Array(46 + nameBytes.length);
    const cdView = new DataView(cdEntry.buffer);
    writeUint32LE(cdView, 0, 0x02014b50); // CD file header signature
    writeUint16LE(cdView, 4, 20); // Version made by
    writeUint16LE(cdView, 6, 20); // Version needed
    writeUint16LE(cdView, 8, 0); // Flags
    writeUint16LE(cdView, 10, 0); // Compression method
    writeUint16LE(cdView, 12, 0); // Last mod time
    writeUint16LE(cdView, 14, 0); // Last mod date
    writeUint32LE(cdView, 16, crc); // CRC-32
    writeUint32LE(cdView, 20, size); // Compressed size
    writeUint32LE(cdView, 24, size); // Uncompressed size
    writeUint16LE(cdView, 28, nameBytes.length); // File name length
    writeUint16LE(cdView, 30, 0); // Extra field length
    writeUint16LE(cdView, 32, 0); // File comment length
    writeUint16LE(cdView, 34, 0); // Disk number start
    writeUint16LE(cdView, 36, 0); // Internal file attributes
    writeUint32LE(cdView, 38, 0); // External file attributes
    writeUint32LE(cdView, 42, localOffsets[localOffsets.length - 1]); // Local header offset
    cdEntry.set(nameBytes, 46);

    centralDir.push(cdEntry);
  }

  // End of Central Directory record
  const cdSize = centralDir.reduce((s, e) => s + e.length, 0);
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  writeUint32LE(eocdView, 0, 0x06054b50); // EOCD signature
  writeUint16LE(eocdView, 4, 0); // Disk number
  writeUint16LE(eocdView, 6, 0); // Disk with start of CD
  writeUint16LE(eocdView, 8, files.length); // Entries on this disk
  writeUint16LE(eocdView, 10, files.length); // Total entries
  writeUint32LE(eocdView, 12, cdSize); // Central directory size
  writeUint32LE(eocdView, 16, currentOffset); // CD offset
  writeUint16LE(eocdView, 20, 0); // Comment length

  // Assemble
  const totalSize =
    localHeaders.reduce((s, h) => s + h.length, 0) +
    files.reduce((s, f) => s + f.data.length, 0) +
    cdSize +
    eocd.length;

  const out = new Uint8Array(totalSize);
  let pos = 0;

  for (let i = 0; i < files.length; i++) {
    out.set(localHeaders[i], pos);
    pos += localHeaders[i].length;
    out.set(files[i].data, pos);
    pos += files[i].data.length;
  }
  for (const cd of centralDir) {
    out.set(cd, pos);
    pos += cd.length;
  }
  out.set(eocd, pos);

  return out;
}

// ── File Utilities ────────────────────────────────────────────────────────

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / k ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function fileExtension(name: string): string {
  const parts = name.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
}
