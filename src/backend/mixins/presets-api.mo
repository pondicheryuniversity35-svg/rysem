import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import PresetLib "../lib/presets";
import PresetTypes "../types/presets";
import Common "../types/common";

mixin (
  presetStore : Map.Map<Principal, List.List<PresetTypes.ConversionPreset>>,
  nextPresetId : { var val : Nat },
) {
  public shared ({ caller }) func addPreset(
    name : Text,
    sourceFormat : Text,
    targetFormat : Text,
    settings : Text,
    category : Text,
  ) : async PresetTypes.ConversionPreset {
    let preset = PresetLib.addPreset(presetStore, caller, nextPresetId.val, name, sourceFormat, targetFormat, settings, category);
    nextPresetId.val += 1;
    preset;
  };

  public shared ({ caller }) func getPreset(id : Common.PresetId) : async ?PresetTypes.ConversionPreset {
    PresetLib.getPreset(presetStore, caller, id);
  };

  public shared ({ caller }) func updatePreset(
    id : Common.PresetId,
    name : Text,
    sourceFormat : Text,
    targetFormat : Text,
    settings : Text,
    category : Text,
  ) : async Bool {
    PresetLib.updatePreset(presetStore, caller, id, name, sourceFormat, targetFormat, settings, category);
  };

  public shared ({ caller }) func deletePreset(id : Common.PresetId) : async Bool {
    PresetLib.deletePreset(presetStore, caller, id);
  };

  public shared ({ caller }) func listPresetsByCategory(category : Text) : async [PresetTypes.ConversionPreset] {
    PresetLib.listPresetsByCategory(presetStore, caller, category);
  };

  public shared ({ caller }) func listAllPresets() : async [PresetTypes.ConversionPreset] {
    PresetLib.listAllPresets(presetStore, caller);
  };
};
