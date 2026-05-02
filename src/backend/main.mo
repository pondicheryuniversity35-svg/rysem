import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import FileTypes "types/files";
import PresetTypes "types/presets";
import WorkspaceTypes "types/workspaces";
import FilesApi "mixins/files-api";
import PresetsApi "mixins/presets-api";
import WorkspacesApi "mixins/workspaces-api";
import SettingsApi "mixins/settings-api";
import AdminApi "mixins/admin-api";

actor {
  // Principal-scoped stores for files, presets, and language preference
  let fileStore = Map.empty<Principal, List.List<FileTypes.FileMetadata>>();
  let presetStore = Map.empty<Principal, List.List<PresetTypes.ConversionPreset>>();
  let langStore = Map.empty<Principal, Text>();

  // Global workspace state (not principal-scoped)
  let workspaces = List.empty<WorkspaceTypes.WorkspaceTab>();

  let nextFileId = { var val : Nat = 0 };
  let nextPresetId = { var val : Nat = 0 };
  let nextWorkspaceId = { var val : Nat = 0 };

  include FilesApi(fileStore, nextFileId);
  include PresetsApi(presetStore, nextPresetId);
  include WorkspacesApi(workspaces, nextWorkspaceId);
  include SettingsApi(langStore);
  include AdminApi(fileStore, presetStore, workspaces, nextFileId, nextPresetId, nextWorkspaceId, langStore);
};
