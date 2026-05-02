import Common "common";

module {
  public type WorkspaceTab = {
    id : Common.WorkspaceId;
    name : Text;
    openFileIds : [Common.FileId];
    activeFileId : ?Common.FileId;
    createdAt : Common.Timestamp;
  };
};
