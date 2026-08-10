// Staff-approval domain types.
//
// Closes the fresh-canister bootstrap gap: AccessControl has no bootstrap
// admin, so the very first admin must be auto-granted. Antony James (master
// credential, phone +254713053152, national ID 22932481) is the designated
// super-admin approver. On his first sign-in, when recognizeMaster returns
// #master with the linked principal matching the caller AND the supplied
// national ID equals 22932481, his principal is auto-granted UserRole #admin
// via AccessControl.assignRole. After bootstrap he lands on the AdminPanel
// (the existing staff approval queue) and can approve/reject ALL pending staff
// registrations across every staff role. Any admin he approves for a #admin
// staff role inherits approval authority (UserRole #admin) and can act on the
// queue independently — Antony James is not the sole approver forever.
//
// This domain is intentionally narrow: it owns ONLY the bootstrap auto-grant
// decision and the master national-ID constant. The existing
// approveStaffRegistration / rejectStaffRegistration / listPendingStaffRegistrations
// flow in the registration domain is reused unchanged. No approval audit log,
// no admin authority revocation, and no per-approval reviewer/timestamp audit
// trail are added (those are excluded by the build contract).

import Common "common";

module {
  public type Timestamp = Common.Timestamp;

  /// Antony James's authoritative national ID. Used as the bootstrap
  /// auto-grant gate: the master principal is auto-granted UserRole #admin
  /// only when the supplied national ID equals this value. Treated as the
  /// password per the existing staff sign-in flow (nationalId is hashed into
  /// the MemberCredential passwordHash).
  public let masterNationalId : Text = "22932481";

  /// Outcome of the bootstrap auto-grant decision. `#granted` means the
  /// caller was recognized as the master account, the supplied national ID
  /// matched, and UserRole #admin was assigned this sign-in (first bootstrap).
  /// `#alreadyAdmin` means the caller is the master account and already held
  /// UserRole #admin, so no assignment was performed (idempotent re-sign-in).
  /// `#notMaster` means the caller was not recognized as the master account.
  /// `#nationalIdMismatch` means the caller was recognized as the master
  /// account but the supplied national ID did not match the bootstrap gate.
  public type BootstrapResult = {
    #granted;
    #alreadyAdmin;
    #notMaster;
    #nationalIdMismatch;
  };
};
