// Help assistant API mixin — public endpoint for the AI help assistant.
//
// Exposes a single public canister method `askHelpAssistant(message: Text)`
// that returns `Result<Text, Text>` — the AI help assistant's reply to a
// Phelp Health app/help question. The method is callable by ANY caller
// including anonymous (signed-out users on /, /signin, /register need to ask
// the assistant before signing in). No authentication is enforced.
//
// The assistant reuses the existing Caffeine AI provider pattern from
// lib/triage.mo (http-outcalls). The shared `aiConfig` stable record (the
// same one wired into TriageApi and AiConfigApi) is injected from main.mo so
// the admin-configured API key is reused — no separate provider/key config
// for the help assistant. A dedicated `helpHttpTransform` public query
// mirrors `triageHttpTransform` for the IC HTTP outcall sanitization.
//
// This is purely additive: it does NOT touch the existing chat methods
// (sendChatMessage, getMyChat, replyToChat, etc.) or existing chat types.
// The assistant is scoped to Phelp Health app/help questions only and
// declines general health/symptom questions by redirecting to the phelp.ai
// health agent (triage); that scope is encoded in the system prompt built by
// lib/help-assistant.mo.

import OutCall "mo:caffeineai-http-outcalls/outcall";

import TriageTypes "../types/triage";
import HelpAssistantLib "../lib/help-assistant";

mixin (
  aiConfig : { var value : TriageTypes.AiConfig },
) {
  /// Transform callback required by the IC for HTTP outcalls. Delegates to the
  /// caffeineai-http-outcalls helper to sanitize the response (strip headers,
  /// etc.) so the help assistant AI outcall can be safely replicated. Mirrors
  /// `triageHttpTransform` in mixins/triage-api.mo.
  public query func helpHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  /// Ask the AI help assistant a Phelp Health app/help question. Callable by
  /// ANY caller including anonymous — no authentication required. Returns
  /// the assistant's reply string on #ok, or an error message string on #err
  /// (provider unconfigured, outcall failed, or empty message). Never crashes
  /// the canister on an AI failure — errors are returned as a friendly #err.
  public shared ({ caller }) func askHelpAssistant(message : Text) : async HelpAssistantLib.HelpResult {
    ignore caller;
    await HelpAssistantLib.askAssistant(message, aiConfig, helpHttpTransform);
  };
};
