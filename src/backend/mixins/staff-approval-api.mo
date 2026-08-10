// Staff-approval domain public API mixin.
//
// Exposes the bootstrap auto-grant as a public canister method. The mixin
// receives the persisted masterRoleSelections map (to recognize the master
// account) and the AccessControl state (to check and assign UserRole #admin).
//
// The existing approveStaffRegistration / rejectStaffRegistration /
// listPendingStaffRegistrations / getMyStaffRegistration methods (owned by
// the registration domain mixin) are reused unchanged — Antony James, once
// bootstrapped to UserRole #admin, and any admin he approves for a #admin
// staff role, act on the staff approval queue through those existing
// methods. This mixin adds ONLY the bootstrap entry point.

import Map "mo:core/Map";
import Principal "mo:core/Principal";

import AccessControl "mo:caffeineai-authorization/access-control";

import AuthRegistrationTypes "../types/auth-registration";
import StaffApprovalTypes "../types/staff-approval";
import StaffApprovalLib "../lib/staff-approval";

mixin (
  masterRoleSelections : Map.Map<Principal, AuthRegistrationTypes.MasterRoleSelection>,
  accessControlState : AccessControl.AccessControlState,
) {
  /// Bootstrap-grant UserRole #admin to the caller at sign-in when the
  /// caller is recognized as the master account (Antony James) and the
  /// supplied national ID matches the master national ID (22932481).
  /// Idempotent: if the caller already holds UserRole #admin, returns
  /// #alreadyAdmin without re-assigning. Called by the frontend after a
  /// successful signInWithPassword when the master phone was used.
  ///
  /// `masterPhone` is the master credential phone (+254713053152) used to
  /// sign in; it is passed through to the lib so the recognition check
  /// matches the master credential exactly.
  public shared ({ caller }) func bootstrapMasterAdmin(
    nationalId : Text,
    masterPhone : Text,
  ) : async StaffApprovalTypes.BootstrapResult {
    StaffApprovalLib.bootstrapMasterAdmin(
      masterRoleSelections,
      accessControlState,
      caller,
      nationalId,
      masterPhone,
    );
  };
};
