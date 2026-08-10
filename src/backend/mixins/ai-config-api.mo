// AI provider configuration API mixin — admin-only endpoints for the
// OpenAI (ChatGPT) integration.
//
// Exposes the public AI config endpoints: getAiConfigStatus (masked read-back,
// admin/staff only), setAiConfig (save the key, admin/staff only), and
// clearAiConfig (clear the key, admin/staff only). These mirror the existing
// HieConfigPage / DhaSettings admin config pattern.
//
// Authorization model: admin-only endpoints enforce AccessControl.isAdmin
// (staff are modeled as #admin in this platform's role system, per the
// product spec). Members cannot call these endpoints — the environment
// selectors and credential config are admin/staff-only surfaces.
//
// SECURITY: the API key is NEVER returned in full. getAiConfigStatus returns
// a masked view (AiConfigStatus) that shows only the last 4 characters
// of the stored key; the full key lives only in the stable record and is used
// solely for the outbound OpenAI http-outcall from the triage AI path
// (lib/triage.mo → api.openai.com/v1/chat/completions).

import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import AiConfigTypes "../types/ai-config";
import TriageTypes "../types/triage";
import AiConfigLib "../lib/ai-config";

mixin (
  aiConfig : { var value : TriageTypes.AiConfig },
  accessControlState : AccessControl.AccessControlState,
) {
  /// Admin/staff only: return the masked read-back status of the stored AI
  /// configuration. `isSet` is `false` when no API key has been loaded;
  /// `maskedKey` shows only the last 4 characters of the stored key, or the
  /// empty string when no key is set. Members cannot call this endpoint.
  public query ({ caller }) func getAiConfigStatus() : async AiConfigTypes.AiConfigStatus {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getAiConfigStatus: admin only");
    };
    AiConfigLib.getStatus(aiConfig);
  };

  /// Admin/staff only: save the AI configuration (provider + API key +
  /// model). An empty `apiKey` clears the stored key. Returns the updated
  /// masked status. Members cannot call this endpoint.
  public shared ({ caller }) func setAiConfig(
    request : AiConfigTypes.SetAiConfigRequest,
  ) : async AiConfigTypes.Result<AiConfigTypes.AiConfigStatus> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("setAiConfig: admin only");
    };
    AiConfigLib.setConfig(aiConfig, request);
  };

  /// Admin/staff only: clear the stored AI configuration (reset to the
  /// empty/default state so the triage engine falls back to keyword-based
  /// diagnosis). Members cannot call this endpoint.
  public shared ({ caller }) func clearAiConfig() : async AiConfigTypes.Result<()> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("clearAiConfig: admin only");
    };
    AiConfigLib.clearConfig(aiConfig);
  };
};
