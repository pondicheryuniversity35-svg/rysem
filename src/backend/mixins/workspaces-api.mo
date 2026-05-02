import List "mo:core/List";
import WorkspaceLib "../lib/workspaces";
import WorkspaceTypes "../types/workspaces";
import Common "../types/common";

mixin (
  workspaces : List.List<WorkspaceTypes.WorkspaceTab>,
  nextWorkspaceId : { var val : Nat },
) {
  public shared func addWorkspace(name : Text) : async WorkspaceTypes.WorkspaceTab {
    let ws = WorkspaceLib.addWorkspace(workspaces, nextWorkspaceId.val, name);
    nextWorkspaceId.val += 1;
    ws;
  };

  public query func getWorkspace(id : Common.WorkspaceId) : async ?WorkspaceTypes.WorkspaceTab {
    WorkspaceLib.getWorkspace(workspaces, id);
  };

  public shared func updateWorkspace(
    id : Common.WorkspaceId,
    name : Text,
    openFileIds : [Common.FileId],
    activeFileId : ?Common.FileId,
  ) : async Bool {
    WorkspaceLib.updateWorkspace(workspaces, id, name, openFileIds, activeFileId);
  };

  public shared func deleteWorkspace(id : Common.WorkspaceId) : async Bool {
    WorkspaceLib.deleteWorkspace(workspaces, id);
  };

  public query func listWorkspaces() : async [WorkspaceTypes.WorkspaceTab] {
    WorkspaceLib.listWorkspaces(workspaces);
  };
};
