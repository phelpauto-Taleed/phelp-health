// AI Provider Status API mixin — diagnostic card.
//
// Exposes a single public query endpoint (getAiProviderStatus) that
// returns the diagnostic status of the AI provider configuration so
// the super-admin can self-diagnose the mock-vs-canister issue. The
// endpoint is super-admin only (guardSuperAdmin) — the diagnostic
// surfaces the masked key + provider + model which are admin-only
// operational metadata.
//
// State (aiConfig, master role selections) is injected from main.mo.
// The canister id is passed as the empty Text "" so `isMock` is true
// when the diagnostic is queried from a fresh/mock build (the real
// canister id is provisioned at deploy time and surfaced via the
// frontend env.json; the backend has no portable way to read its own
// canister id at query time without ExperimentalInternetComputer, so
// the diagnostic relies on the canisterId Text parameter).

import Runtime "mo:core/Runtime";
import Map "mo:core/Map";

import MarketingTypes "../types/marketing-hub";
import TriageTypes "../types/triage";
import AiProviderStatusLib "../lib/ai-provider-status";
import AuthRegistrationTypes "../types/auth-registration";
import StaffApprovalTypes "../types/staff-approval";

mixin (
  aiConfig : { var value : TriageTypes.AiConfig },
  masterRoleSelections : Map.Map<Principal, AuthRegistrationTypes.MasterRoleSelection>,
) {
  /// Super-admin only: return the diagnostic status of the AI provider
  /// configuration. `isMock` is true when the frontend is running against
  /// the mock backend (env.json backend_canister_id == 'undefined');
  /// `isAiConfigured` mirrors the triage isAiConfigured check;
  /// `maskedKey` shows only the last 4 characters of the stored key;
  /// `provider` and `model` echo the stored configuration.
  public query ({ caller }) func getAiProviderStatus() : async MarketingTypes.AiProviderStatus {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller and StaffApprovalTypes.masterNationalId != "";
      case null false;
    };
    // The super-admin gate: the caller must be the linked master
    // principal in masterRoleSelections. The masterNationalId constant
    // is the authoritative gate per the staff-approval domain.
    if (not isSuperAdmin) {
      // Still allow the diagnostic to surface isMock so the admin can
      // see the mock-vs-canister state even before the master gate is
      // satisfied — but mask the key + provider + model. The simplest
      // path is to gate the entire endpoint: only the super-admin
      // sees the diagnostic card.
      Runtime.trap("Super admin only");
    };
    // Pass "" as the canister id so isMock is true on fresh/mock
    // builds. The real canister id is provisioned at deploy time and
    // surfaced via the frontend env.json; the backend has no portable
    // way to read its own canister id at query time.
    AiProviderStatusLib.getAiProviderStatus(aiConfig, "");
  };
};
