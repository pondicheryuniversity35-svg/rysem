export type FileCategory =
  | "images"
  | "documents"
  | "data"
  | "audio"
  | "video"
  | "archives"
  | "code";

export interface FileEntry {
  id: string;
  name: string;
  size: number;
  format: string;
  category: FileCategory;
  dataUrl: string;
  lastModified?: number;
  metadata?: Record<string, string | number | boolean>;
}

export interface TabEntry {
  fileId: string;
  title: string;
  closeable: boolean;
  category?: FileCategory;
}

export type Language = "en" | "hi" | "ta" | "es" | "fr";

export type Theme = "dark" | "light";

export interface ExportPreset {
  id: string;
  name: string;
  category: FileCategory;
  format: string;
  options: Record<string, string | number | boolean>;
}

export const CATEGORY_LABELS: Record<FileCategory, string> = {
  images: "Images",
  documents: "Documents",
  data: "Data",
  audio: "Audio",
  video: "Video",
  archives: "Archives",
  code: "Code",
};

export const CATEGORY_EXTENSIONS: Record<FileCategory, string[]> = {
  images: ["jpg", "jpeg", "png", "webp", "svg", "bmp", "gif", "tiff", "ico"],
  documents: [
    "txt",
    "html",
    "md",
    "rtf",
    "pdf",
    "doc",
    "docx",
    "ppt",
    "pptx",
    "xls",
    "xlsx",
  ],
  data: ["json", "csv", "xml", "xls", "xlsx", "tsv"],
  audio: ["mp3", "wav", "ogg"],
  video: ["mp4", "webm"],
  archives: ["zip"],
  code: ["js", "ts", "html", "css", "json", "xml", "py", "rb", "go"],
};

export const CATEGORY_ACCEPT: Record<FileCategory, string> = {
  images: "image/*,.svg",
  documents: ".txt,.html,.md,.rtf,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx",
  data: ".json,.csv,.xml,.xls,.xlsx,.tsv",
  audio: "audio/*",
  video: "video/*",
  archives: ".zip",
  code: ".js,.ts,.html,.css,.json,.xml,.py,.rb,.go,.jsx,.tsx",
};
