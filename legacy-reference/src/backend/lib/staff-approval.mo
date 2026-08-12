// Staff-approval domain logic.
//
// Stateless module functions implementing the bootstrap auto-grant decision
// for Antony James (master credential). The function takes the persisted
// masterRoleSelections map (to recognize the master account), the
// AccessControl state (to check and assign UserRole #admin), the caller
// principal, the supplied national ID, and the master phone just used to
// sign in. It returns a BootstrapResult describing whether the auto-grant
// was performed, skipped (already admin), or refused (not master / ID
// mismatch).
//
// The bootstrap is idempotent: if Antony James already holds UserRole #admin
// (from a prior sign-in or a manual assignment), sign-in proceeds normally
// without re-assigning. The auto-grant runs at most once per fresh canister
// state — after the first successful grant, subsequent sign-ins return
// #alreadyAdmin.
//
// This module does NOT implement the staff approval queue, the approval
// action, or any audit log. Those live in the registration domain
// (approveStaffRegistration / rejectStaffRegistration /
// listPendingStaffRegistrations) and are reused unchanged. This module
// owns ONLY the bootstrap auto-grant.

import Map "mo:core/Map";
import Principal "mo:core/Principal";

import AccessControl "mo:caffeineai-authorization/access-control";

import AuthRegistrationTypes "../types/auth-registration";
import StaffApprovalTypes "../types/staff-approval";

import AuthRegistrationLib "auth-registration";

module {
  public type BootstrapResult = StaffApprovalTypes.BootstrapResult;
  public type MasterRecognition = AuthRegistrationTypes.MasterRecognition;
  public type MasterRoleSelection = AuthRegistrationTypes.MasterRoleSelection;

  /// Decide whether to bootstrap-grant UserRole #admin to the caller at
  /// sign-in. The decision is gated on:
  ///   1. `recognizeMaster` returns `#master` with `linkedPrincipal`
  ///      matching the caller (the caller is the linked master account).
  ///   2. The supplied `nationalId` equals the master national ID
  ///      (22932481).
  ///   3. The caller does NOT already hold UserRole #admin (idempotent —
  ///      if already admin, return #alreadyAdmin without re-assigning).
  ///
  /// When all three hold, UserRole #admin is assigned directly on the
  /// AccessControl state. `AccessControl.assignRole` cannot be used here
  /// because it traps when the caller is not already an admin — which is
  /// precisely the bootstrap gap being closed. Instead the role is written
  /// directly to `accessControlState.userRoles` and `adminAssigned` is
  /// flipped to true, mirroring what `AccessControl.initialize` does for
  /// the very first admin. The gate is the master recognition + national-ID
  /// match, not an existing admin chain.
  ///
  /// Returns:
  ///   - `#granted` when the auto-grant was performed this call.
  ///   - `#alreadyAdmin` when the caller is the master and already held
  ///     UserRole #admin (no assignment performed).
  ///   - `#notMaster` when the caller was not recognized as the master.
  ///   - `#nationalIdMismatch` when the caller is the master but the
  ///     supplied national ID did not match the bootstrap gate.
  public func bootstrapMasterAdmin(
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>,
    accessControlState : AccessControl.AccessControlState,
    caller : Principal,
    nationalId : Text,
    masterPhone : Text,
  ) : BootstrapResult {
    // Gate 1: recognize the master account by the phone just used to sign in.
    let recognition = AuthRegistrationLib.recognizeMaster(masterRoleSelections, masterPhone);
    switch (recognition) {
      case (#regular) { return #notMaster };
      case (#master master) {
        // The linked principal must match the caller. When no principal is
        // linked yet (first sign-in), the caller is implicitly the master
        // being linked; when a principal is already linked, it must equal
        // the caller.
        switch (master.linkedPrincipal) {
          case (?linked) {
            if (not Principal.equal(linked, caller)) { return #notMaster };
          };
          case null {};
        };
      };
    };

    // Gate 2: the supplied national ID must match the master national ID.
    if (nationalId != StaffApprovalTypes.masterNationalId) {
      return #nationalIdMismatch;
    };

    // Gate 3 (idempotency): if the caller already holds UserRole #admin,
    // skip the assignment. `AccessControl.isAdmin` traps on unregistered
    // principals (via getUserRole), so read the role map directly.
    switch (accessControlState.userRoles.get(caller)) {
      case (?#admin) { return #alreadyAdmin };
      case _ {};
    };

    // All gates passed — assign UserRole #admin directly. We cannot use
    // AccessControl.assignRole because it requires the caller to already
    // be an admin (the bootstrap gap). Write directly to the state, the
    // same way AccessControl.initialize does for the first admin.
    accessControlState.userRoles.add(caller, #admin);
    accessControlState.adminAssigned := true;
    #granted;
  };
};
