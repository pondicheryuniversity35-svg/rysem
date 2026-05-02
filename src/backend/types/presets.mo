import Common "common";

module {
  public type ConversionPreset = {
    id : Common.PresetId;
    name : Text;
    sourceFormat : Text;
    targetFormat : Text;
    settings : Text; // JSON-encoded settings
    category : Text;
    createdAt : Common.Timestamp;
  };
};
