import Map "mo:core/Map";
import Principal "mo:core/Principal";

mixin (langStore : Map.Map<Principal, Text>) {
  public shared ({ caller }) func setLanguage(lang : Text) : async () {
    langStore.add(caller, lang);
  };

  public shared ({ caller }) func getLanguage() : async Text {
    switch (langStore.get(caller)) {
      case (?lang) lang;
      case null "en";
    };
  };
};
