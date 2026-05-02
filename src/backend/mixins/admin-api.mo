import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import FileTypes "../types/files";
import PresetTypes "../types/presets";
import WorkspaceTypes "../types/workspaces";
import FileLib "../lib/files";
import PresetLib "../lib/presets";
import WorkspaceLib "../lib/workspaces";

mixin (
  fileStore : Map.Map<Principal, List.List<FileTypes.FileMetadata>>,
  presetStore : Map.Map<Principal, List.List<PresetTypes.ConversionPreset>>,
  workspaces : List.List<WorkspaceTypes.WorkspaceTab>,
  nextFileId : { var val : Nat },
  nextPresetId : { var val : Nat },
  nextWorkspaceId : { var val : Nat },
  langStore : Map.Map<Principal, Text>,
) {
  public shared func clearAllData() : async () {
    FileLib.clearAllFiles(fileStore);
    PresetLib.clearAllPresets(presetStore);
    WorkspaceLib.clearWorkspaces(workspaces);
    nextFileId.val := 0;
    nextPresetId.val := 0;
    nextWorkspaceId.val := 0;
    langStore.clear();
  };
};
