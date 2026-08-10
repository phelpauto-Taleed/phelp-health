// Staff-approval audit domain types.
//
// Mirrors the compliance AuditLogEntry pattern (Map.Map<Nat, AuditLogEntry> +
// nextId counter + recordAuditEntry append + listAuditEntries filter) for the
// staff-approval workflow. Every approveStaffRegistration,
// rejectStaffRegistration, and revokeAdminAuthority action appends an
// immutable StaffApprovalAuditEntry to the staffApprovalAuditLog map so the
// full approval/revocation history is tamper-evident and surfaced on the
// separate /admin/approval-audit page.
//
// Scope: this domain owns ONLY the audit entry type, the revoke result
// variant, and the public read/revoke API. The actual append wiring inside
// approveStaffRegistration / rejectStaffRegistration / revokeAdminAuthority
// happens in the develop phase. Filtering/search by approver, target, role,
// or date range and CSV/print export are explicitly excluded by the build
// contract — listStaffApprovalAuditLog returns ALL entries newest-first with
// no filter parameters.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;
  public type StaffRole = Common.StaffRole;

  /// The action recorded in a staff-approval audit entry. `#approve` and
  /// `#reject` correspond to the existing approveStaffRegistration /
  /// rejectStaffRegistration flow (admin-only). `#revoke` corresponds to the
  /// new super-admin-only revokeAdminAuthority flow (Antony James only).
  public type StaffApprovalAction = {
    #approve;
    #reject;
    #revoke;
  };

  /// An immutable staff-approval audit log entry. Mirrors the compliance
  /// AuditLogEntry shape but is keyed to the staff-approval workflow:
  /// approver + target + staff role + action + timestamp. One entry is
  /// appended per approve/reject/revoke action. The id is the
  /// staffApprovalAuditNextId counter value at append time.
  public type StaffApprovalAuditEntry = {
    id : Nat;
    approverPrincipal : Text; // Principal.toText of the acting admin/super-admin
    approverName : Text; // display name of the acting admin/super-admin
    targetPrincipal : Text; // Principal.toText of the staff member acted on
    targetName : Text; // display name of the staff member acted on
    targetPhone : Text; // phone of the staff member acted on
    staffRole : StaffRole; // staff role requested by the target
    action : StaffApprovalAction;
    timestamp : Timestamp;
  };

  /// Outcome of the super-admin-only revokeAdminAuthority call.
  /// `#success` means the target admin was demoted back to pending
  /// (UserRole reset to #user and the staff registration status reset to
  /// #pending) and a #revoke audit entry was appended. `#notFound` means no
  /// staff registration matched the supplied targetPhone. `#notSuperAdmin`
  /// means the caller was not recognized as Antony James (recognizeMaster +
  /// nationalId 22932481 gate failed). `#cannotRevokeSelf` means the caller
  /// attempted to revoke their own admin authority (forbidden — Antony James
  /// cannot revoke himself). `#notAnAdmin` means the target staff member is
  /// not currently an admin (no UserRole #admin to revoke).
  public type RevokeAdminResult = {
    #success;
    #notFound;
    #notSuperAdmin;
    #cannotRevokeSelf;
    #notAnAdmin;
  };
};
