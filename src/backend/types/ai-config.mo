// AI provider configuration admin API types.
//
// Defines the read-back status (masked key, provider, model) and the save
// request shape used by the admin-only AI config endpoints. These types
// mirror the existing HieConfigPage / DhaSettings pattern: no secrets are
// baked into the build pipeline — the admin loads the OpenAI (ChatGPT)
// API key at runtime, and the read-back view masks the key so only a
// "set / not set" status with the last 4 characters is ever surfaced.
// OpenAI is the supported provider for the triage AI path (the triage
// agent speaks directly to api.openai.com/v1/chat/completions). The
// `#anthropic` and `#google` variants are retained for forward-
// compatibility but are not wired to a transport in this build.

import Common "common";
import TriageTypes "triage";

module {
  public type Result<T> = Common.Result<T, Common.Error>;
  public type Error = Common.Error;
  public type AiProvider = TriageTypes.AiProvider;

  /// Read-back status of the stored AI configuration, returned to the admin
  /// screen. `isSet` is `false` when no API key has been loaded (the triage
  /// engine runs in offline/keyword-fallback mode). `maskedKey` shows only
  /// the last 4 characters of the stored key prefixed with `••••` so the
  /// admin can confirm a key is set without exposing the full secret; it is
  /// the empty string when no key is set. `provider` and `model` echo the
  /// stored configuration so the admin screen can render the current
  /// selection.
  public type AiConfigStatus = {
    isSet : Bool;
    maskedKey : Text;
    provider : AiProvider;
    model : Text;
  };

  /// Save request for the AI configuration. The admin supplies the provider,
  /// the API key, and the model identifier. An empty `apiKey` clears the
  /// stored key (the triage engine falls back to keyword-based diagnosis).
  public type SetAiConfigRequest = {
    provider : AiProvider;
    apiKey : Text;
    model : Text;
  };
};
