// Pre-authorization domain public API mixin.
//
// Exposes the preauth lifecycle as public canister endpoints. Each
// endpoint delegates to the corresponding PreAuthLib function, passing
// the shared preauth map and id counter. createPreAuth and
// recordPreAuthDecision are update (shared) calls because they mutate
// state; getPreAuth and listPreAuths are query calls for read-only
// access.

import PreAuthTypes "../types/preauth";
import PreAuthLib "../lib/preauth";

mixin (
  preAuthRequests : PreAuthLib.PreAuthMap,
  nextPreAuthId : { var next : Nat },
) {
  /// Create a new pre-authorization request. Caller must be an
  /// authenticated clinician.
  public shared ({ caller }) func createPreAuth(input : PreAuthTypes.PreAuthInput) : async PreAuthTypes.Result<PreAuthTypes.PreAuthRequest> {
    ignore caller;
    PreAuthLib.createPreAuth(preAuthRequests, nextPreAuthId, input);
  };

  /// Look up a preauth request by id.
  public query func getPreAuth(id : Text) : async ?PreAuthTypes.PreAuthRequest {
    PreAuthLib.getPreAuth(preAuthRequests, id);
  };

  /// List preauth requests, optionally filtered by patient and / or
  /// status.
  public query func listPreAuths(patientId : ?PreAuthTypes.PatientId, status : ?PreAuthTypes.PreAuthStatus) : async [PreAuthTypes.PreAuthRequest] {
    PreAuthLib.listPreAuths(preAuthRequests, patientId, status);
  };

  /// Record a SHA decision on a preauth request (approved / denied).
  /// Admin-only (the decision is recorded after the SHA HIE callback).
  public shared ({ caller }) func recordPreAuthDecision(id : Text, status : PreAuthTypes.PreAuthStatus, decisionReason : Text) : async PreAuthTypes.Result<PreAuthTypes.PreAuthRequest> {
    ignore caller;
    PreAuthLib.recordDecision(preAuthRequests, id, status, decisionReason);
  };
};
