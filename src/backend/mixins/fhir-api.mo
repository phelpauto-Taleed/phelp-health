// FHIR Claim Bundle digital-signature API mixin.
//
// Exposes the public endpoints for the FHIR Claim Bundle digital-signature
// flow required by the Kenya DHA/SHA pathway: the attending doctor and the
// hospital billing supervisor must both digitally sign the Claim Bundle
// before it is transmitted to the SHA Claims Management Engine for
// adjudication. The signatures are stored in the shared `claimSignatures`
// stable map keyed by the SHA claim id and serialized into the FHIR
// Bundle JSON by lib/fhir.mo fhirBundleToJson.
//
// Authorization model: any non-anonymous authenticated caller may sign a
// claim (the lib does not enforce role-to-signature-role binding — the
// frontend gates which role a given user may sign as). The signature
// status query is open to any authenticated caller so the claim detail
// view can render the signature badges. Delegates all logic to FhirLib.

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import FhirTypes "../types/fhir";
import FhirLib "../lib/fhir";

mixin (
  claimSignatures : Map.Map<Nat, [FhirTypes.Signature]>,
  accessControlState : AccessControl.AccessControlState,
) {
  /// Sign a FHIR Claim Bundle on behalf of the caller. Appends a
  /// `Signature` record carrying the caller's principal, display name,
  /// role, a payload hash derived from the claim id, and the signing
  /// timestamp to the `claimSignatures` map keyed by `claimId`. Returns
  /// the full signatures list for the claim. Any non-anonymous
  /// authenticated caller may sign; the frontend gates which role a given
  /// user may sign as.
  public shared ({ caller }) func signClaim(
    claimId : Nat,
    signerName : Text,
    signerRole : FhirTypes.SignatureRole,
  ) : async Common.Result<[FhirTypes.Signature], Common.Error> {
    if (caller.isAnonymous()) {
      Runtime.trap("signClaim: authentication required");
    };
    ignore accessControlState;
    #ok(await FhirLib.signClaim(claimId, caller, signerName, signerRole, claimSignatures));
  };

  /// Query the per-claim signature status: whether the attending doctor
  /// has signed, whether the billing supervisor has signed, and whether
  /// the bundle is fully signed (both mandated roles present). Any
  /// authenticated caller may read the status so the claim detail view
  /// can render the signature badges.
  public query ({ caller }) func getSignatureStatus(
    claimId : Nat,
  ) : async Common.Result<{
    doctorSigned : Bool;
    supervisorSigned : Bool;
    fullySigned : Bool;
  }, Common.Error> {
    if (caller.isAnonymous()) {
      Runtime.trap("getSignatureStatus: authentication required");
    };
    let status = FhirLib.getSignatureStatus(claimId, claimSignatures);
    #ok(status);
  };
};
