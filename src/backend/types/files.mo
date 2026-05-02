import Common "common";

module {
  public type FileCategory = {
    #image;
    #document;
    #data;
    #audio;
    #video;
    #archive;
    #code;
  };

  public type FileMetadata = {
    id : Common.FileId;
    name : Text;
    size : Nat;
    format : Text;
    category : FileCategory;
    createdAt : Common.Timestamp;
  };
};
