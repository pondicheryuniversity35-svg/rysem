import {
  type FileCategory as BackendFileCategory,
  createActor,
} from "@/backend";
import { useAppStore } from "@/store/useAppStore";
import type { ExportPreset, FileCategory } from "@/types";
import { useActor, useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useEffect, useRef } from "react";

// Map backend FileCategory enum values to frontend FileCategory type
function mapBackendCategory(cat: string): FileCategory {
  const map: Record<string, FileCategory> = {
    image: "images",
    audio: "audio",
    video: "video",
    code: "code",
    data: "data",
    document: "documents",
    archive: "archives",
  };
  return (map[cat] as FileCategory) ?? "data";
}

/**
 * useBackendSync — syncs files and presets between the backend canister and
 * Zustand store when the user is authenticated via Internet Identity.
 *
 * Behavior:
 * - On mount (logged in): loads file history and presets from backend → merges into store
 * - Exposes addFileToBackend / addPresetToBackend helpers for callers to persist items
 */
export function useBackendSync() {
  const { actor, isFetching } = useActor(createActor);
  const { identity } = useInternetIdentity();
  const { exportPresets, addPreset } = useAppStore();
  const syncedRef = useRef(false);

  const isLoggedIn = !!identity && !isFetching && !!actor;

  // On login: load recent files + presets from backend
  useEffect(() => {
    if (!isLoggedIn || syncedRef.current) return;
    syncedRef.current = true;

    (async () => {
      try {
        // Sync presets
        const backendPresets = await actor.listAllPresets();
        for (const bp of backendPresets) {
          const alreadyExists = exportPresets.some(
            (p) => p.id === String(bp.id),
          );
          if (!alreadyExists) {
            let parsedOptions: Record<string, string | number | boolean> = {};
            try {
              parsedOptions = JSON.parse(bp.settings) as Record<
                string,
                string | number | boolean
              >;
            } catch {
              // settings not JSON — ignore
            }
            const preset: ExportPreset = {
              id: String(bp.id),
              name: bp.name,
              category: mapBackendCategory(bp.category),
              format: bp.targetFormat,
              options: parsedOptions,
            };
            addPreset(preset);
          }
        }
      } catch (err) {
        console.warn("[useBackendSync] Failed to sync from backend:", err);
      }
    })();
  }, [isLoggedIn, actor, exportPresets, addPreset]);

  // Reset sync flag on logout so next login triggers re-sync
  useEffect(() => {
    if (!identity) {
      syncedRef.current = false;
    }
  }, [identity]);

  /**
   * Persist a new file record to the backend after local conversion/open.
   * Non-blocking — failures are silently logged.
   */
  async function addFileToBackend(
    name: string,
    size: bigint,
    format: string,
    category: FileCategory,
  ) {
    if (!isLoggedIn) return;
    // Map frontend category to backend enum
    const catMap: Record<FileCategory, string> = {
      images: "image",
      audio: "audio",
      video: "video",
      code: "code",
      data: "data",
      documents: "document",
      archives: "archive",
    };
    try {
      const { FileCategory: BackendCat } = await import("@/backend");
      const backendCat =
        Object.values(BackendCat).find((v) => v === catMap[category]) ??
        BackendCat.data;
      await actor.addFile(
        name,
        size,
        format,
        backendCat as unknown as BackendFileCategory,
      );
    } catch (err) {
      console.warn("[useBackendSync] addFile failed:", err);
    }
  }

  /**
   * Persist a new preset to the backend.
   * Non-blocking — failures are silently logged.
   */
  async function addPresetToBackend(preset: ExportPreset) {
    if (!isLoggedIn) return;
    try {
      await actor.addPreset(
        preset.name,
        "", // sourceFormat — not tracked in frontend ExportPreset
        preset.format,
        JSON.stringify(preset.options),
        preset.category,
      );
    } catch (err) {
      console.warn("[useBackendSync] addPreset failed:", err);
    }
  }

  return { isLoggedIn, addFileToBackend, addPresetToBackend };
}
