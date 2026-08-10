// HIE API mixin — SHA Health Information Exchange integration endpoints.
//
// Exposes the public HIE endpoints: OAuth2 credential vault (admin), token
// refresh (admin), Client/Facility/Health Worker registry lookups
// (staff/admin), ICD-11 code search + validation (any authenticated user),
// SHA intervention code mapping (admin write / any user read), and the
// per-environment integration health monitor (staff/admin). Also exposes
// the public query HTTP transform callback required by the IC for
// replicated HTTP outcalls.
//
// Authorization model: the platform AccessControl UserRole has only #admin,
// #user, #guest. Per the product spec (see mixins/chat-api.mo), staff are
// modeled as #admin in this platform's role system, so "staff/admin only"
// endpoints enforce AccessControl.isAdmin. "Any authenticated user"
// endpoints reject anonymous callers and unregistered principals.
//
// SECURITY: clientSecret and accessToken are NEVER returned to non-admin
// callers. getHieCredentials (full record, admin only) is the only view
// that surfaces the secret; getHieCredentialsMasked is the non-admin-safe
// view used by all other surfaces.
//
// The richer HieError variant (carrying HTTP status + reason) lets the
// frontend display 401/403/5xx distinctly.

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";
import OutCall "mo:caffeineai-http-outcalls/outcall";

import HieTypes "../types/hie";
import HieLib "../lib/hie";

mixin (
  hieCredentials : Map.Map<Text, HieTypes.HieCredentials>,
  interventionCodes : Map.Map<Nat, HieTypes.InterventionCode>,
  icd11Codes : Map.Map<Text, HieTypes.Icd11Code>,
  interventionNext : { var next : Nat },
  accessControlState : AccessControl.AccessControlState,
  recordAudit : HieLib.RecordAudit,
) {
  // --- Credential vault ---

  /// Admin only: store OAuth2 client credentials for an environment. Resets
  /// any existing access token (the new credentials invalidate the old
  /// token). Returns the full credential record (admin caller is authorized
  /// to see the secret).
  public shared ({ caller }) func setHieCredentials(
    environment : HieTypes.HieEnvironment,
    clientId : Text,
    clientSecret : Text,
    tokenUrl : Text,
    apiBaseUrl : Text,
  ) : async HieTypes.Result<HieTypes.HieCredentials> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("setHieCredentials: admin only");
    };
    HieLib.setHieCredentials(
      hieCredentials, environment, clientId, clientSecret, tokenUrl, apiBaseUrl,
    );
  };

  /// Admin only: return the full credential record including the client
  /// secret and current access token. The mixin enforces admin
  /// authorization so the secret never leaks to non-admin surfaces.
  public query ({ caller }) func getHieCredentials(
    environment : HieTypes.HieEnvironment,
  ) : async ?HieTypes.HieCredentials {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getHieCredentials: admin only");
    };
    HieLib.getHieCredentials(hieCredentials, environment);
  };

  /// Any authenticated user: return a masked credential view (environment,
  /// clientId, tokenUrl, apiBaseUrl, token presence + expiry + refresh
  /// metadata). NEVER includes the clientSecret or accessToken.
  public query ({ caller }) func getHieCredentialsMasked(
    environment : HieTypes.HieEnvironment,
  ) : async ?{
    environment : HieTypes.HieEnvironment;
    clientId : Text;
    tokenUrl : Text;
    apiBaseUrl : Text;
    hasToken : Bool;
    tokenExpiresAt : ?HieTypes.Timestamp;
    lastRefreshAt : ?HieTypes.Timestamp;
  } {
    assertAuthenticated(accessControlState, caller);
    HieLib.getHieCredentialsMasked(hieCredentials, environment);
  };

  // --- Token refresh ---

  /// Admin only: refresh the OAuth2 access token for an environment by
  /// POSTing the client_credentials grant to the token URL. Stores the
  /// new token and updates lastRefreshAt. Uses the OutCall pattern from
  /// lib/triage.mo with this mixin's hieHttpTransform as the IC transform
  /// callback. SECURITY: the secret is sent only to the token URL over
  /// HTTPS; it is never logged or returned in error messages. Errors
  /// carry the HTTP status code and a short reason via HieError.
  public shared ({ caller }) func refreshToken(
    environment : HieTypes.HieEnvironment,
  ) : async HieTypes.Result<HieTypes.HieCredentials> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("refreshToken: admin only");
    };
    await HieLib.refreshToken(
      hieCredentials, environment, hieHttpTransform, recordAudit, caller.toText(),
    );
  };

  // --- Registry lookups ---

  /// Staff/admin only: resolve a patient's SHA CR number and UPI from a
  /// national ID or member number via the SHA Client Registry API. Uses
  /// the current environment's credentials. Errors carry the HTTP status
  /// code and a short reason via HieError.
  public shared ({ caller }) func lookupClientRegistry(
    environment : HieTypes.HieEnvironment,
    identifier : Text,
  ) : async HieTypes.Result<HieTypes.ClientRegistryResult> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("lookupClientRegistry: staff/admin only");
    };
    await HieLib.lookupClientRegistry(
      hieCredentials, environment, identifier, hieHttpTransform, recordAudit, caller.toText(),
    );
  };

  /// Staff/admin only: validate and store the submitting facility's FID
  /// and facility level via the SHA Facility Registry API. Errors carry
  /// the HTTP status code and a short reason via HieError.
  public shared ({ caller }) func lookupFacilityRegistry(
    environment : HieTypes.HieEnvironment,
    fid : Text,
  ) : async HieTypes.Result<HieTypes.FacilityRegistryResult> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("lookupFacilityRegistry: staff/admin only");
    };
    await HieLib.lookupFacilityRegistry(
      hieCredentials, environment, fid, hieHttpTransform, recordAudit, caller.toText(),
    );
  };

  /// Staff/admin only: validate a practitioner's PUID against the SHA
  /// Health Worker Registry before claim submission. Errors carry the
  /// HTTP status code and a short reason via HieError.
  public shared ({ caller }) func lookupHealthWorkerRegistry(
    environment : HieTypes.HieEnvironment,
    puid : Text,
  ) : async HieTypes.Result<HieTypes.HealthWorkerRegistryResult> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("lookupHealthWorkerRegistry: staff/admin only");
    };
    await HieLib.lookupHealthWorkerRegistry(
      hieCredentials, environment, puid, hieHttpTransform, recordAudit, caller.toText(),
    );
  };

  // --- ICD-11 code search ---

  /// Any authenticated user: search the local ICD-11 code table by query.
  /// Matches on code or display (case-insensitive substring). Returns up
  /// to 20 results. No HTTP call — the table is seeded on canister init.
  public query ({ caller }) func searchIcd11(
    queryText : Text,
  ) : async HieTypes.Icd11SearchResult {
    assertAuthenticated(accessControlState, caller);
    HieLib.searchIcd11(icd11Codes, queryText);
  };

  /// Any authenticated user: validate that an ICD-11 code exists in the
  /// local table and is a selectable leaf node clinicians can assign
  /// during a SHA visit.
  public query ({ caller }) func validateIcd11Code(
    code : Text,
  ) : async Bool {
    assertAuthenticated(accessControlState, caller);
    HieLib.validateIcd11Code(icd11Codes, code);
  };

  // --- SHA intervention code mapping ---

  /// Admin only: add an intervention code mapping entry linking a local
  /// service to its SHA code with the preauth-required flag and tariff.
  /// Rejects duplicate SHA codes.
  public shared ({ caller }) func addInterventionCode(
    input : HieTypes.InterventionCodeInput,
  ) : async HieTypes.Result<HieTypes.InterventionCode> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("addInterventionCode: admin only");
    };
    HieLib.addInterventionCode(interventionCodes, interventionNext, input);
  };

  /// Any authenticated user: list all intervention code mappings.
  public query ({ caller }) func listInterventionCodes() : async [HieTypes.InterventionCode] {
    assertAuthenticated(accessControlState, caller);
    HieLib.listInterventionCodes(interventionCodes);
  };

  /// Any authenticated user: get an intervention code mapping by its
  /// SHA code.
  public query ({ caller }) func getInterventionCode(
    shaCode : Text,
  ) : async ?HieTypes.InterventionCode {
    assertAuthenticated(accessControlState, caller);
    HieLib.getInterventionCode(interventionCodes, shaCode);
  };

  // --- Integration health monitor ---

  /// Staff/admin only: aggregate the per-environment HIE integration
  /// health snapshot. Surfaces the last token refresh, last successful
  /// registry call, and last claim submission outcome.
  public query ({ caller }) func getHieHealthStatus(
    environment : HieTypes.HieEnvironment,
  ) : async HieTypes.HieHealthStatus {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getHieHealthStatus: staff/admin only");
    };
    HieLib.getHieHealthStatus(hieCredentials, environment);
  };

  // --- HTTP transform callback ---

  /// Public query transform callback required by the IC for HTTP outcalls.
  /// Delegates to the caffeineai-http-outcalls helper to sanitize the
  /// response (strip headers) so the HIE registry/token calls can be
  /// safely replicated. Follows the triageHttpTransform pattern in
  /// mixins/triage-api.mo exactly.
  public query func hieHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    HieLib.hieHttpTransform(input);
  };

  // --- Authorization helper ---

  /// True if the caller is a registered, non-anonymous principal. Traps
  /// for anonymous callers and unregistered principals (AccessControl.
  /// getUserRole traps on unregistered principals). Used to gate
  /// "any authenticated user" endpoints uniformly.
  func assertAuthenticated(
    state : AccessControl.AccessControlState,
    caller : Principal,
  ) {
    if (caller.isAnonymous()) {
      Runtime.trap("authentication required");
    };
    ignore AccessControl.getUserRole(state, caller);
  };
};
