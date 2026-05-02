import List "mo:core/List";
import Time "mo:core/Time";
import Types "../types/workspaces";
import Common "../types/common";

module {
  public func addWorkspace(
    workspaces : List.List<Types.WorkspaceTab>,
    nextId : Nat,
    name : Text,
  ) : Types.WorkspaceTab {
    let ws : Types.WorkspaceTab = {
      id = nextId;
      name;
      openFileIds = [];
      activeFileId = null;
      createdAt = Time.now();
    };
    workspaces.add(ws);
    ws;
  };

  public func getWorkspace(
    workspaces : List.List<Types.WorkspaceTab>,
    id : Common.WorkspaceId,
  ) : ?Types.WorkspaceTab {
    workspaces.find(func(w) { w.id == id });
  };

  public func updateWorkspace(
    workspaces : List.List<Types.WorkspaceTab>,
    id : Common.WorkspaceId,
    name : Text,
    openFileIds : [Common.FileId],
    activeFileId : ?Common.FileId,
  ) : Bool {
    var found = false;
    workspaces.mapInPlace(func(w) {
      if (w.id == id) {
        found := true;
        { w with name; openFileIds; activeFileId };
      } else { w };
    });
    found;
  };

  public func deleteWorkspace(
    workspaces : List.List<Types.WorkspaceTab>,
    id : Common.WorkspaceId,
  ) : Bool {
    let before = workspaces.size();
    let filtered = workspaces.filter(func(w) { w.id != id });
    workspaces.clear();
    workspaces.append(filtered);
    workspaces.size() < before;
  };

  public func listWorkspaces(workspaces : List.List<Types.WorkspaceTab>) : [Types.WorkspaceTab] {
    workspaces.toArray();
  };

  public func clearWorkspaces(workspaces : List.List<Types.WorkspaceTab>) {
    workspaces.clear();
  };
};
