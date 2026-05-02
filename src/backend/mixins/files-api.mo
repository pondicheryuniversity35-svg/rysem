import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import FileLib "../lib/files";
import FileTypes "../types/files";
import Common "../types/common";

mixin (
  fileStore : Map.Map<Principal, List.List<FileTypes.FileMetadata>>,
  nextFileId : { var val : Nat },
) {
  public shared ({ caller }) func addFile(
    name : Text,
    size : Nat,
    format : Text,
    category : FileTypes.FileCategory,
  ) : async FileTypes.FileMetadata {
    let file = FileLib.addFile(fileStore, caller, nextFileId.val, name, size, format, category);
    nextFileId.val += 1;
    file;
  };

  public shared ({ caller }) func getFile(id : Common.FileId) : async ?FileTypes.FileMetadata {
    FileLib.getFile(fileStore, caller, id);
  };

  public shared ({ caller }) func deleteFile(id : Common.FileId) : async Bool {
    FileLib.deleteFile(fileStore, caller, id);
  };

  public shared ({ caller }) func listRecentFiles() : async [FileTypes.FileMetadata] {
    FileLib.listRecentFiles(fileStore, caller, 20);
  };

  public shared ({ caller }) func clearFileHistory() : async () {
    FileLib.clearFiles(fileStore, caller);
  };
};
