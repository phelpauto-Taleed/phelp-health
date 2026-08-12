// Facility onboarding public API mixin.
//
// Exposes the self-service integration portal endpoints to the frontend.
// Onboarding is open to any signed-in service-provider user — no new
// facility admin role is introduced. Every public update function
// verifies the caller via {caller} destructuring and rejects anonymous
// callers. AccessControl.isAdmin(state, principal) remains the admin
// check for the full-record views (the lib's getFacilityOnboarding
// accepts an isAdmin flag and applies the ownership-or-admin filter).
//
// The mixin receives the onboarding storage (facilities map + nextId
// counter), the HIE credential vault (reused for Step A Facility
// Registry lookups), the shared recordAudit callback (reused from the
// HIE / SHA claims domains), the HTTP outcall transform, and the
// AccessControl state for the admin check.

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";
import OutCall "mo:caffeineai-http-outcalls/outcall";

import FacilityOnboardingTypes "../types/facility-onboarding";
import HieTypes "../types/hie";
import FacilityOnboardingLib "../lib/facility-onboarding";

mixin (
  facilities : Map.Map<FacilityOnboardingTypes.FacilityOnboardingId, FacilityOnboardingTypes.FacilityOnboarding>,
  nextFacilityOnboardingId : { var next : Nat },
  hieCredentials : Map.Map<Text, HieTypes.HieCredentials>,
  accessControlState : AccessControl.AccessControlState,
  recordAudit : FacilityOnboardingLib.RecordAudit,
  transform : OutCall.Transform,
) {
  /// Reject anonymous callers. Onboarding is open to any signed-in
  /// service-provider user — the only requirement is a non-anonymous
  /// caller principal. Traps with a clear message so the frontend can
  /// surface a sign-in prompt.
  func requireSignedIn(caller : Principal) {
    if (caller.isAnonymous()) {
      Runtime.trap("Sign in required to manage facility onboarding");
    };
  };

  /// Step A — look up a facility by MFL/FID code in the Kenya HIE
  /// Facility Registry. Open to any signed-in service-provider user.
  /// Returns the official facility name, level, region, and KEPH level
  /// so the wizard can auto-populate the Step A fields.
  public shared ({ caller }) func lookupFacilityByMfl(
    environment : HieTypes.HieEnvironment,
    mflCode : Text,
  ) : async FacilityOnboardingTypes.Result<FacilityOnboardingTypes.FacilityRegistryLookup> {
    requireSignedIn(caller);
    await FacilityOnboardingLib.lookupFacilityByMfl(
      hieCredentials, environment, mflCode, transform, recordAudit, caller.toText(),
    );
  };

  /// Step C preview — run a handshake against the entered endpoints
  /// WITHOUT saving a facility record. Used by the wizard's "Connect
  /// Facility" button to show the green/red status indicator and the
  /// security/compliance badge before the user commits. Open to any
  /// signed-in service-provider user.
  public shared ({ caller }) func previewHandshake(
    endpoints : FacilityOnboardingTypes.IntegrationEndpointsInput,
  ) : async FacilityOnboardingTypes.HandshakeResult {
    requireSignedIn(caller);
    await FacilityOnboardingLib.runHandshake(endpoints, transform, recordAudit, caller.toText());
  };

  /// Create a new onboarded facility from the wizard. Runs a handshake
  /// against the entered endpoints before saving so the initial status
  /// reflects the live connection state. The caller principal is
  /// recorded as `onboardedBy`. Open to any signed-in service-provider
  /// user.
  public shared ({ caller }) func createFacilityOnboarding(
    input : FacilityOnboardingTypes.FacilityOnboardingInput,
  ) : async FacilityOnboardingTypes.Result<FacilityOnboardingTypes.FacilityOnboarding> {
    requireSignedIn(caller);
    await FacilityOnboardingLib.createFacilityOnboarding(
      facilities, nextFacilityOnboardingId, input, caller, transform, recordAudit, caller.toText(),
    );
  };

  /// List all facilities the signed-in service-provider user has
  /// onboarded. Scoped to the caller — a user only sees their own
  /// onboarded facilities. Returns slim summaries for the dashboard
  /// listing (name, MFL code, level, adapter mode, connection status).
  public shared ({ caller }) func listMyFacilities(
  ) : async [FacilityOnboardingTypes.FacilityOnboardingSummary] {
    requireSignedIn(caller);
    FacilityOnboardingLib.listMyFacilities(facilities, caller);
  };

  /// Get a single onboarded facility by id. Returns the full record when
  /// the caller is the owner or an admin; null otherwise. The detail
  /// view uses this to show endpoints (masked), adapter mode, last
  /// handshake timestamp, and current connection status.
  public shared ({ caller }) func getFacilityOnboarding(
    id : FacilityOnboardingTypes.FacilityOnboardingId,
  ) : async ?FacilityOnboardingTypes.FacilityOnboarding {
    requireSignedIn(caller);
    let isAdmin = AccessControl.isAdmin(accessControlState, caller);
    FacilityOnboardingLib.getFacilityOnboarding(facilities, id, caller, isAdmin);
  };

  /// Edit an existing facility's endpoints from the detail view. A
  /// re-handshake is run on save to refresh the status indicator. Only
  /// the owner or an admin can edit.
  public shared ({ caller }) func updateFacilityEndpoints(
    id : FacilityOnboardingTypes.FacilityOnboardingId,
    input : FacilityOnboardingTypes.FacilityOnboardingEditInput,
  ) : async FacilityOnboardingTypes.Result<FacilityOnboardingTypes.FacilityOnboarding> {
    requireSignedIn(caller);
    let isAdmin = AccessControl.isAdmin(accessControlState, caller);
    await FacilityOnboardingLib.updateFacilityEndpoints(
      facilities, id, input, caller, isAdmin, transform, recordAudit, caller.toText(),
    );
  };

  /// Re-run the handshake / "Test Connection" action on a facility to
  /// refresh the status indicator. Only the owner or an admin can
  /// re-run. Returns the new HandshakeResult.
  public shared ({ caller }) func testConnection(
    id : FacilityOnboardingTypes.FacilityOnboardingId,
  ) : async FacilityOnboardingTypes.Result<FacilityOnboardingTypes.HandshakeResult> {
    requireSignedIn(caller);
    let isAdmin = AccessControl.isAdmin(accessControlState, caller);
    await FacilityOnboardingLib.testConnection(
      facilities, id, caller, isAdmin, transform, recordAudit, caller.toText(),
    );
  };

  /// Return a masked view of the integration endpoints for the detail
  /// view. The HMIS API key is never returned in full — only a presence
  /// flag and a masked prefix are surfaced. Open to any signed-in
  /// service-provider user (the mask is safe to expose regardless of
  /// ownership).
  public shared ({ caller }) func maskEndpoints(
    endpoints : FacilityOnboardingTypes.IntegrationEndpointsInput,
  ) : async FacilityOnboardingTypes.IntegrationEndpointsView {
    requireSignedIn(caller);
    FacilityOnboardingLib.maskEndpoints(endpoints);
  };

  /// The canister http_request transform callback for facility
  /// onboarding outcalls (Step A Facility Registry lookup + Step C
  /// handshake ping). Delegates to the caffeineai-http-outcalls helper
  /// to sanitize the response (strip headers) so the onboarding
  /// outcalls can be safely replicated. Follows the hieHttpTransform
  /// pattern in lib/hie.mo and the dhaHttpTransform pattern in
  /// lib/dha-afyalink.mo. Declared as a public query so main.mo can
  /// pass it as the `transform` argument to the FacilityOnboardingApi
  /// include.
  public query func facilityOnboardingHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };
};
