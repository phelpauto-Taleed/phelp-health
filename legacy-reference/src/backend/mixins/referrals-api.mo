// Referrals domain public API mixin.
//
// Delegates to lib/referrals.mo. The mixin receives the referrals stable map
// and nextId counter as parameters. Caller authentication is enforced on
// every update function via { caller }; anonymous callers (Principal
// .anonymous) are rejected with #unauthorized. Query functions (getReferral,
// listReferrals) are open to any caller.

import Principal "mo:core/Principal";

import ReferralTypes "../types/referrals";
import ReferralLib "../lib/referrals";

mixin (
  referrals : ReferralLib.ReferralMap,
  nextReferralId : { var next : Nat },
) {
  /// Create a new referral. Caller must be an authenticated (non-anonymous)
  /// doctor.
  public shared ({ caller }) func createReferral(input : ReferralTypes.ReferralInput) : async ReferralTypes.Result<ReferralTypes.Referral> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    ReferralLib.createReferral(referrals, nextReferralId, input);
  };

  /// Look up a referral by id.
  public query func getReferral(id : Text) : async ?ReferralTypes.Referral {
    ReferralLib.getReferral(referrals, id);
  };

  /// List referrals, optionally filtered by doctor and / or status.
  public query func listReferrals(doctorId : ?ReferralTypes.DoctorId, status : ?ReferralTypes.ReferralStatus) : async [ReferralTypes.Referral] {
    ReferralLib.listReferrals(referrals, doctorId, status);
  };

  /// Update a referral's status (accept / decline / complete). Caller
  /// must be an authenticated (non-anonymous) doctor — the receiving
  /// doctor.
  public shared ({ caller }) func updateReferralStatus(id : Text, status : ReferralTypes.ReferralStatus) : async ReferralTypes.Result<ReferralTypes.Referral> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    ReferralLib.updateReferralStatus(referrals, id, status);
  };
};
