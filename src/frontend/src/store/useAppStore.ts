import type {
  ExportPreset,
  FileEntry,
  Language,
  TabEntry,
  Theme,
} from "@/types";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppState {
  openFiles: FileEntry[];
  tabs: TabEntry[];
  activeFileId: string | null;
  recentFiles: FileEntry[];
  workspaceName: string;
  language: Language;
  theme: Theme;
  sidebarCollapsed: boolean;
  exportPresets: ExportPreset[];
  shortcutsPanelOpen: boolean;

  // File actions
  addFile: (file: FileEntry) => void;
  removeFile: (id: string) => void;
  setActiveFile: (id: string | null) => void;
  clearOpenFiles: () => void;

  // Tab actions
  closeTab: (fileId: string) => void;

  // Workspace
  setWorkspaceName: (name: string) => void;

  // Settings
  setLanguage: (lang: Language) => void;
  setTheme: (theme: Theme) => void;
  toggleSidebar: () => void;

  // Presets
  addPreset: (preset: ExportPreset) => void;
  removePreset: (id: string) => void;

  // Shortcuts panel
  setShortcutsPanelOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      openFiles: [],
      tabs: [],
      activeFileId: null,
      recentFiles: [],
      workspaceName: "My Workspace",
      language: "en",
      theme: "dark",
      sidebarCollapsed: false,
      exportPresets: [],
      shortcutsPanelOpen: false,

      addFile: (file) => {
        const existing = get().openFiles.find((f) => f.id === file.id);
        if (existing) {
          set({ activeFileId: file.id });
          return;
        }
        const tab: TabEntry = {
          fileId: file.id,
          title: file.name,
          closeable: true,
          category: file.category,
        };
        set((state) => ({
          openFiles: [...state.openFiles, file],
          tabs: [...state.tabs, tab],
          activeFileId: file.id,
          recentFiles: [
            file,
            ...state.recentFiles.filter((f) => f.id !== file.id),
          ].slice(0, 20),
        }));
      },

      removeFile: (id) => {
        set((state) => {
          const newFiles = state.openFiles.filter((f) => f.id !== id);
          const newTabs = state.tabs.filter((t) => t.fileId !== id);
          let newActive = state.activeFileId;
          if (state.activeFileId === id) {
            const idx = state.tabs.findIndex((t) => t.fileId === id);
            const next = newTabs[idx] ?? newTabs[idx - 1] ?? null;
            newActive = next?.fileId ?? null;
          }
          return {
            openFiles: newFiles,
            tabs: newTabs,
            activeFileId: newActive,
          };
        });
      },

      setActiveFile: (id) => set({ activeFileId: id }),
      clearOpenFiles: () =>
        set({ openFiles: [], tabs: [], activeFileId: null }),

      closeTab: (fileId) => get().removeFile(fileId),

      setWorkspaceName: (name) => set({ workspaceName: name }),
      setLanguage: (lang) => set({ language: lang }),
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () =>
        set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

      addPreset: (preset) =>
        set((s) => ({ exportPresets: [...s.exportPresets, preset] })),
      removePreset: (id) =>
        set((s) => ({
          exportPresets: s.exportPresets.filter((p) => p.id !== id),
        })),

      setShortcutsPanelOpen: (open) => set({ shortcutsPanelOpen: open }),
    }),
    {
      name: "rysem-store",
      partialize: (s) => ({
        recentFiles: s.recentFiles,
        workspaceName: s.workspaceName,
        language: s.language,
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        exportPresets: s.exportPresets,
      }),
    },
  ),
);
