import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Types "../types/files";
import Common "../types/common";

module {
  // Returns the caller's file list, creating it if absent
  func getUserFiles(
    store : Map.Map<Principal, List.List<Types.FileMetadata>>,
    caller : Principal,
  ) : List.List<Types.FileMetadata> {
    switch (store.get(caller)) {
      case (?list) list;
      case null {
        let list = List.empty<Types.FileMetadata>();
        store.add(caller, list);
        list;
      };
    };
  };

  public func addFile(
    store : Map.Map<Principal, List.List<Types.FileMetadata>>,
    caller : Principal,
    nextId : Nat,
    name : Text,
    size : Nat,
    format : Text,
    category : Types.FileCategory,
  ) : Types.FileMetadata {
    let file : Types.FileMetadata = {
      id = nextId;
      name;
      size;
      format;
      category;
      createdAt = Time.now();
    };
    let files = getUserFiles(store, caller);
    files.add(file);
    file;
  };

  public func getFile(
    store : Map.Map<Principal, List.List<Types.FileMetadata>>,
    caller : Principal,
    id : Common.FileId,
  ) : ?Types.FileMetadata {
    switch (store.get(caller)) {
      case (?files) files.find(func(f) { f.id == id });
      case null null;
    };
  };

  public func deleteFile(
    store : Map.Map<Principal, List.List<Types.FileMetadata>>,
    caller : Principal,
    id : Common.FileId,
  ) : Bool {
    switch (store.get(caller)) {
      case (?files) {
        let before = files.size();
        let filtered = files.filter(func(f) { f.id != id });
        files.clear();
        files.append(filtered);
        files.size() < before;
      };
      case null false;
    };
  };

  public func listRecentFiles(
    store : Map.Map<Principal, List.List<Types.FileMetadata>>,
    caller : Principal,
    limit : Nat,
  ) : [Types.FileMetadata] {
    switch (store.get(caller)) {
      case (?files) {
        let all = files.toArray();
        let size = all.size();
        if (size == 0) return [];
        let start : Nat = if (size > limit) { size - limit } else { 0 };
        all.sliceToArray(start, size);
      };
      case null [];
    };
  };

  public func clearFiles(
    store : Map.Map<Principal, List.List<Types.FileMetadata>>,
    caller : Principal,
  ) {
    switch (store.get(caller)) {
      case (?files) files.clear();
      case null {};
    };
  };

  public func clearAllFiles(store : Map.Map<Principal, List.List<Types.FileMetadata>>) {
    store.forEach(func(_, files) { files.clear() });
    store.clear();
  };
};
