// Buffer API mixin — credential vault + push to Buffer.
//
// Exposes the public Buffer endpoints: admin-only credentials read/write
// (setBufferCredentials, clearBufferCredentials, getBufferCredentials).
// The push-to-Buffer flow is exposed via the marketing hub
// pushToBuffer endpoint (mixins/marketing-api.mo), which delegates to
// lib/buffer.mo pushPostToBuffer.
//
// All admin-write endpoints are super-admin only (guardSuperAdmin —
// Antony James nationalId 22932481 via the linked master principal in
// masterRoleSelections).
//
// SECURITY: the accessToken is NEVER returned in plaintext.
// getBufferCredentials returns a masked view with a reveal flag so the
// admin can reveal the token on demand.
//
// State (bufferCredentials record, master role selections) is injected
// from main.mo.

import Runtime "mo:core/Runtime";
import Map "mo:core/Map";

import OutCall "mo:caffeineai-http-outcalls/outcall";

import MarketingTypes "../types/marketing-hub";
import BufferLib "../lib/buffer";
import AuthRegistrationTypes "../types/auth-registration";
import StaffApprovalTypes "../types/staff-approval";

mixin (
  bufferCredentials : { var value : MarketingTypes.BufferCredentials },
  masterRoleSelections : Map.Map<Principal, AuthRegistrationTypes.MasterRoleSelection>,
) {
  /// Super-admin only: store Buffer credentials. Replaces the entire
  /// credentials record (accessToken). Persists across canister upgrades
  /// via the stable credentials record. No credentials are hardcoded —
  /// all values are loaded at runtime through this endpoint.
  public shared ({ caller }) func setBufferCredentials(
    input : MarketingTypes.BufferCredentialsInput,
  ) : async MarketingTypes.Result<MarketingTypes.BufferCredentials> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    BufferLib.setBufferCredentials(bufferCredentials, input);
  };

  /// Super-admin only: return a masked view of the Buffer credentials.
  /// The accessToken is replaced with a masked indicator unless the
  /// reveal flag is true.
  public query ({ caller }) func getBufferCredentials(
    revealAccessToken : Bool,
  ) : async MarketingTypes.BufferCredentialsView {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    BufferLib.getBufferCredentialsView(bufferCredentials, revealAccessToken);
  };

  /// Super-admin only: clear the stored Buffer credentials (reset to
  /// the empty/default state).
  public shared ({ caller }) func clearBufferCredentials() : async MarketingTypes.Result<()> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    BufferLib.clearBufferCredentials(bufferCredentials);
  };

  /// The canister http_request transform callback for Buffer outcalls.
  /// Delegates to the caffeineai-http-outcalls helper to sanitize the
  /// response (strip headers) so the push outcall can be safely
  /// replicated. Mirrors dhaHttpTransform.
  public query func bufferHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };
};
