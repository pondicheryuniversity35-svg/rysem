import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface WorkspaceTab {
    id: WorkspaceId;
    name: string;
    createdAt: Timestamp;
    openFileIds: Array<FileId>;
    activeFileId?: FileId;
}
export type Timestamp = bigint;
export type PresetId = bigint;
export interface FileMetadata {
    id: FileId;
    name: string;
    createdAt: Timestamp;
    size: bigint;
    category: FileCategory;
    format: string;
}
export type WorkspaceId = bigint;
export type FileId = bigint;
export interface ConversionPreset {
    id: PresetId;
    name: string;
    createdAt: Timestamp;
    settings: string;
    category: string;
    targetFormat: string;
    sourceFormat: string;
}
export enum FileCategory {
    audio = "audio",
    video = "video",
    code = "code",
    data = "data",
    document_ = "document",
    archive = "archive",
    image = "image"
}
export interface backendInterface {
    addFile(name: string, size: bigint, format: string, category: FileCategory): Promise<FileMetadata>;
    addPreset(name: string, sourceFormat: string, targetFormat: string, settings: string, category: string): Promise<ConversionPreset>;
    addWorkspace(name: string): Promise<WorkspaceTab>;
    clearAllData(): Promise<void>;
    clearFileHistory(): Promise<void>;
    deleteFile(id: FileId): Promise<boolean>;
    deletePreset(id: PresetId): Promise<boolean>;
    deleteWorkspace(id: WorkspaceId): Promise<boolean>;
    getFile(id: FileId): Promise<FileMetadata | null>;
    getLanguage(): Promise<string>;
    getPreset(id: PresetId): Promise<ConversionPreset | null>;
    getWorkspace(id: WorkspaceId): Promise<WorkspaceTab | null>;
    listAllPresets(): Promise<Array<ConversionPreset>>;
    listPresetsByCategory(category: string): Promise<Array<ConversionPreset>>;
    listRecentFiles(): Promise<Array<FileMetadata>>;
    listWorkspaces(): Promise<Array<WorkspaceTab>>;
    setLanguage(lang: string): Promise<void>;
    updatePreset(id: PresetId, name: string, sourceFormat: string, targetFormat: string, settings: string, category: string): Promise<boolean>;
    updateWorkspace(id: WorkspaceId, name: string, openFileIds: Array<FileId>, activeFileId: FileId | null): Promise<boolean>;
}
