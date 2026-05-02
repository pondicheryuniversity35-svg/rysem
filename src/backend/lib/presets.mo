import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Types "../types/presets";
import Common "../types/common";

module {
  // Returns the caller's preset list, creating it if absent
  func getUserPresets(
    store : Map.Map<Principal, List.List<Types.ConversionPreset>>,
    caller : Principal,
  ) : List.List<Types.ConversionPreset> {
    switch (store.get(caller)) {
      case (?list) list;
      case null {
        let list = List.empty<Types.ConversionPreset>();
        store.add(caller, list);
        list;
      };
    };
  };

  public func addPreset(
    store : Map.Map<Principal, List.List<Types.ConversionPreset>>,
    caller : Principal,
    nextId : Nat,
    name : Text,
    sourceFormat : Text,
    targetFormat : Text,
    settings : Text,
    category : Text,
  ) : Types.ConversionPreset {
    let preset : Types.ConversionPreset = {
      id = nextId;
      name;
      sourceFormat;
      targetFormat;
      settings;
      category;
      createdAt = Time.now();
    };
    let presets = getUserPresets(store, caller);
    presets.add(preset);
    preset;
  };

  public func getPreset(
    store : Map.Map<Principal, List.List<Types.ConversionPreset>>,
    caller : Principal,
    id : Common.PresetId,
  ) : ?Types.ConversionPreset {
    switch (store.get(caller)) {
      case (?presets) presets.find(func(p) { p.id == id });
      case null null;
    };
  };

  public func updatePreset(
    store : Map.Map<Principal, List.List<Types.ConversionPreset>>,
    caller : Principal,
    id : Common.PresetId,
    name : Text,
    sourceFormat : Text,
    targetFormat : Text,
    settings : Text,
    category : Text,
  ) : Bool {
    switch (store.get(caller)) {
      case (?presets) {
        var found = false;
        presets.mapInPlace(func(p) {
          if (p.id == id) {
            found := true;
            { p with name; sourceFormat; targetFormat; settings; category };
          } else { p };
        });
        found;
      };
      case null false;
    };
  };

  public func deletePreset(
    store : Map.Map<Principal, List.List<Types.ConversionPreset>>,
    caller : Principal,
    id : Common.PresetId,
  ) : Bool {
    switch (store.get(caller)) {
      case (?presets) {
        let before = presets.size();
        let filtered = presets.filter(func(p) { p.id != id });
        presets.clear();
        presets.append(filtered);
        presets.size() < before;
      };
      case null false;
    };
  };

  public func listPresetsByCategory(
    store : Map.Map<Principal, List.List<Types.ConversionPreset>>,
    caller : Principal,
    category : Text,
  ) : [Types.ConversionPreset] {
    switch (store.get(caller)) {
      case (?presets) presets.filter(func(p) { p.category == category }).toArray();
      case null [];
    };
  };

  public func listAllPresets(
    store : Map.Map<Principal, List.List<Types.ConversionPreset>>,
    caller : Principal,
  ) : [Types.ConversionPreset] {
    switch (store.get(caller)) {
      case (?presets) presets.toArray();
      case null [];
    };
  };

  public func clearAllPresets(store : Map.Map<Principal, List.List<Types.ConversionPreset>>) {
    store.forEach(func(_, presets) { presets.clear() });
    store.clear();
  };
};
