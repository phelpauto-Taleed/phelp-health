// Staff-approval audit domain public API mixin.
//
// Exposes the staff-approval audit log read and the super-admin-only
// revokeAdminAuthority action as public canister methods. The mixin receives
// the persisted staffApprovalAuditLog map + counter, the
// staffRegistrationRequests map (to find and demote the target), the
// AccessControl state (to reset the target's UserRole), and the
// masterRoleSelections map (to recognize Antony James as the super-admin).
//
// The existing approveStaffRegistration / rejectStaffRegistration methods
// (registration domain) append #approve / #reject audit entries via the
// shared StaffApprovalAuditLib.appendAuditEntry helper; this mixin owns the
// audit log read and the revoke action. Filtering/search and CSV/print
// export are explicitly excluded by the build contract.

import Map "mo:core/Map";
import Principal "mo:core/Principal";

import AccessControl "mo:caffeineai-authorization/access-control";

import AuthRegistrationTypes "../types/auth-registration";
import RegistrationTypes "../types/registration";
import StaffApprovalAuditTypes "../types/staff-approval-audit";
import StaffApprovalAuditLib "../lib/staff-approval-audit";

mixin (
  staffApprovalAuditLog : Map.Map<Nat, StaffApprovalAuditTypes.StaffApprovalAuditEntry>,
  staffApprovalAuditNextId : { var next : Nat },
  staffRegistrationRequests : Map.Map<RegistrationTypes.StaffRequestId, RegistrationTypes.StaffRegistrationRequest>,
  accessControlState : AccessControl.AccessControlState,
  masterRoleSelections : Map.Map<Principal, AuthRegistrationTypes.MasterRoleSelection>,
) {
  /// Return all staff-approval audit entries newest-first (highest id first).
  /// No filtering — the build contract excludes filter/search by approver,
  /// target, role, or date range. The audit log is append-only and
  /// tamper-evident; entries are never edited or removed. Surfaced on the
  /// separate /admin/approval-audit page.
  public query func listStaffApprovalAuditLog() : async [StaffApprovalAuditTypes.StaffApprovalAuditEntry] {
    StaffApprovalAuditLib.listStaffApprovalAuditLog(staffApprovalAuditLog);
  };

  /// Super-admin-only (Antony James) revocation of a target admin's
  /// authority. The caller must be recognized as the master account
  /// (recognizeMaster + nationalId 22932481 gate). On success the target's
  /// UserRole is reset to #user (written directly to accessControlState
  /// .userRoles, mirroring the bootstrap auto-grant pattern since
  /// AccessControl has no revokeRole), the target's staff registration
  /// status is reset to #pending (demote, not full removal, so they can be
  /// re-approved later), and a #revoke StaffApprovalAuditEntry is appended.
  ///
  /// `targetPhone` is the phone of the staff member whose admin authority is
  /// being revoked. The caller's `nationalId` is the super-admin gate
  /// (must equal 22932481).
  public shared ({ caller }) func revokeAdminAuthority(
    nationalId : Text,
    targetPhone : Text,
  ) : async StaffApprovalAuditTypes.RevokeAdminResult {
    StaffApprovalAuditLib.revokeAdminAuthority(
      staffApprovalAuditLog, staffApprovalAuditNextId,
      staffRegistrationRequests, accessControlState, masterRoleSelections,
      caller, nationalId, targetPhone,
    );
  };
};
