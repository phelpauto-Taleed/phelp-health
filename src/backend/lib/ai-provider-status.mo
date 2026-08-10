// AI Provider Status domain logic — diagnostic card.
//
// Surfaces the diagnostic status of the AI provider configuration on
// the super-admin dashboard so the admin can self-diagnose the
// mock-vs-canister issue. `isMock` is true when the frontend is running
// against the mock backend (env.json backend_canister_id == 'undefined');
// `isAiConfigured` mirrors mixins/triage-api.mo isAiConfigured; the
// masked key + provider + model echo the stored configuration.
//
// This is a read-only diagnostic — no admin-write endpoints. The
// `isMock` flag is computed from the canister's own principal (the mock
// backend has no real canister id) so the diagnostic is authoritative.

import Array "mo:core/Array";
import Char "mo:core/Char";
import Nat32 "mo:core/Nat32";
import Text "mo:core/Text";

import MarketingTypes "../types/marketing-hub";
import TriageTypes "../types/triage";

module {
  public type AiProviderStatus = MarketingTypes.AiProviderStatus;

  /// Return the diagnostic status of the AI provider configuration.
  /// `isMock` is true when the supplied canister id is empty or the
  /// literal "undefined" (the mock backend has no real canister id —
  /// env.json ships backend_canister_id='undefined' on fresh builds).
  /// `isAiConfigured` mirrors the triage isAiConfigured check
  /// (apiKey != ""). The masked key shows only the last 4 characters
  /// prefixed with "••••", mirroring lib/ai-config.mo maskKey (which
  /// is PRIVATE — the masking logic is inlined here).
  public func getAiProviderStatus(
    aiConfig : { var value : TriageTypes.AiConfig },
    canisterId : Text,
  ) : AiProviderStatus {
    let cfg = aiConfig.value;
    let isMock = canisterId == "" or canisterId == "undefined";
    let isAiConfigured = cfg.apiKey != "";
    let maskedKey = maskKey(cfg.apiKey);
    {
      isMock;
      isAiConfigured;
      maskedKey;
      provider = providerText(cfg.provider);
      model = cfg.model;
    };
  };

  /// Mask an API key, showing only the last 4 characters prefixed with
  /// "••••". Inlined here because AiConfigLib.maskKey is PRIVATE.
  func maskKey(key : Text) : Text {
    let len = key.size();
    if (len <= 4) {
      "••••";
    } else {
      let chars = key.toArray();
      let start = len - 4;
      var acc = "••••";
      var i = start;
      while (i < len) {
        acc := acc # Text.fromArray([chars[i]]);
        i += 1;
      };
      acc;
    };
  };

  /// Map an AiProvider variant to its display name.
  func providerText(p : TriageTypes.AiProvider) : Text {
    switch p {
      case (#openai) "openai";
      case (#anthropic) "anthropic";
      case (#google) "google";
    };
  };
};
