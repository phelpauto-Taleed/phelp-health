// AI provider configuration domain logic.
//
// Implements the admin-only AI config endpoints: reading the masked status,
// saving the config (provider + API key + model), and clearing the stored
// key. Enforces the masking rule (last 4 characters only) and persists the
// config in the stable `aiConfig` record wired in main.mo.
//
// SECURITY: the API key is NEVER returned in full. getStatus returns a masked
// view (AiConfigStatus) that shows only the last 4 characters; the
// full key lives only in the stable record and is used solely for the
// outbound OpenAI (ChatGPT) chat-completions http-outcall from the triage
// AI path (lib/triage.mo → api.openai.com/v1/chat/completions). OpenAI is
// the supported provider for the triage AI path. The `#anthropic` and
// `#google` variants are retained for forward-compatibility but are not
// wired to a transport in this build.

import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Text "mo:core/Text";

import Common "../types/common";
import AiConfigTypes "../types/ai-config";
import TriageTypes "../types/triage";

module {
  public type AiConfig = TriageTypes.AiConfig;
  public type AiConfigStatus = AiConfigTypes.AiConfigStatus;
  public type SetAiConfigRequest = AiConfigTypes.SetAiConfigRequest;
  public type Result<T> = AiConfigTypes.Result<T>;

  /// Mask an API key, showing only the last 4 characters prefixed with
  /// `••••`. Returns the empty string when the key is empty.
  func maskKey(apiKey : Text) : Text {
    if (apiKey == "") { return "" };
    let len = apiKey.size();
    if (len <= 4) {
      // Short key — mask everything except the last 4 (which is the whole key).
      // Still prefix to indicate a key is set without revealing length.
      "••••";
    } else {
      // Show only the last 4 characters.
      let chars = apiKey.chars().toArray();
      let last4 = chars.sliceToArray(len - 4, len);
      "••••" # Text.fromArray(last4);
    };
  };

  /// Return the masked read-back status of the stored AI configuration.
  /// `isSet` is `false` when no API key has been loaded; `maskedKey` shows
  /// only the last 4 characters of the stored key (prefixed with `••••`),
  /// or the empty string when no key is set.
  public func getStatus(
    aiConfig : { var value : AiConfig },
  ) : AiConfigStatus {
    let cfg = aiConfig.value;
    {
      isSet = cfg.apiKey != "";
      maskedKey = maskKey(cfg.apiKey);
      provider = cfg.provider;
      model = cfg.model;
    };
  };

  /// Save the AI configuration (provider + API key + model). An empty
  /// `apiKey` clears the stored key. Returns the updated masked status.
  /// Validates that the provider is a recognized variant (`#openai`,
  /// `#anthropic`, or `#google`) and rejects an empty model (the admin
  /// must supply a model identifier). OpenAI is the supported provider for
  /// the triage AI path; `#anthropic` and `#google` are retained for
  /// forward-compatibility but are not wired to a transport in this build.
  public func setConfig(
    aiConfig : { var value : AiConfig },
    request : SetAiConfigRequest,
  ) : Result<AiConfigStatus> {
    // Validate the provider variant is recognized. OpenAI is the supported
    // provider for the triage AI path; `#anthropic` and `#google` are
    // retained for forward-compatibility but are not wired to a transport
    // in this build.
    switch (request.provider) {
      case (#openai) {};
      case (#anthropic) {};
      case (#google) {};
    };
    // Reject an empty model — the admin must supply a model identifier.
    if (request.model == "") {
      return #err(#invalidInput);
    };
    aiConfig.value := {
      provider = request.provider;
      apiKey = request.apiKey;
      model = request.model;
    };
    #ok(getStatus(aiConfig));
  };

  /// Clear the stored AI configuration (reset the API key to empty so the
  /// triage engine falls back to keyword-based diagnosis). Keeps the
  /// provider and model defaults so the admin screen still renders a
  /// sensible selection after a clear.
  public func clearConfig(
    aiConfig : { var value : AiConfig },
  ) : Result<()> {
    let cfg = aiConfig.value;
    aiConfig.value := {
      provider = cfg.provider;
      apiKey = "";
      model = cfg.model;
    };
    #ok(());
  };
};
