// Staff-approval audit domain logic.
//
// Stateless module functions implementing:
//   - listStaffApprovalAuditLog: returns all audit entries newest-first
//     (highest id first). No filtering — the build contract excludes
//     filter/search by approver, target, role, or date range.
//   - revokeAdminAuthority: super-admin-only (Antony James via recognizeMaster
//     + nationalId 22932481 gate) revocation of a target admin's authority.
//     Revoked admins are demoted back to pending (UserRole reset to #user and
//     the staff registration status reset to #pending), NOT fully removed, so
//     they can be re-approved later. A #revoke StaffApprovalAuditEntry is
//     appended to the audit log.
//
// This module owns the audit log read, the revoke action, and the shared
// appendAuditEntry helper used by the registration domain's
// approveStaffRegistration / rejectStaffRegistration (which receive the
// audit log map + counter as additional parameters from the composition
// root).

import Array "mo:core/Array";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Time "mo:core/Time";

import AccessControl "mo:caffeineai-authorization/access-control";

import AuthRegistrationTypes "../types/auth-registration";
import RegistrationTypes "../types/registration";
import StaffApprovalAuditTypes "../types/staff-approval-audit";
import StaffApprovalTypes "../types/staff-approval";

import AuthRegistrationLib "auth-registration";

module {
  public type StaffApprovalAuditEntry = StaffApprovalAuditTypes.StaffApprovalAuditEntry;
  public type RevokeAdminResult = StaffApprovalAuditTypes.RevokeAdminResult;
  public type StaffRegistrationRequest = RegistrationTypes.StaffRegistrationRequest;
  public type MasterRoleSelection = AuthRegistrationTypes.MasterRoleSelection;

  /// Append a StaffApprovalAuditEntry to the audit log. Shared by the
  /// approve / reject / revoke flows so the audit trail is consistent.
  /// The id is the staffApprovalAuditNextId counter value at append time;
  /// the counter is then incremented. The audit log is append-only and
  /// tamper-evident — entries are never edited or removed.
  public func appendAuditEntry(
    staffApprovalAuditLog : Map.Map<Nat, StaffApprovalAuditEntry>,
    staffApprovalAuditNextId : { var next : Nat },
    approverPrincipal : Text,
    approverName : Text,
    targetPrincipal : Text,
    targetName : Text,
    targetPhone : Text,
    staffRole : StaffApprovalAuditTypes.StaffRole,
    action : StaffApprovalAuditTypes.StaffApprovalAction,
    timestamp : StaffApprovalAuditTypes.Timestamp,
  ) : () {
    let id = staffApprovalAuditNextId.next;
    staffApprovalAuditNextId.next := id + 1;
    let entry : StaffApprovalAuditEntry = {
      id;
      approverPrincipal;
      approverName;
      targetPrincipal;
      targetName;
      targetPhone;
      staffRole;
      action;
      timestamp;
    };
    staffApprovalAuditLog.add(id, entry);
  };

  /// Return all staff-approval audit entries newest-first (highest id first).
  /// No filtering — the build contract excludes filter/search by approver,
  /// target, role, or date range. The audit log is append-only and
  /// tamper-evident; entries are never edited or removed.
  public func listStaffApprovalAuditLog(
    staffApprovalAuditLog : Map.Map<Nat, StaffApprovalAuditEntry>,
  ) : [StaffApprovalAuditEntry] {
    let arr = staffApprovalAuditLog.toArray();
    // Sort newest-first (highest id first). The audit log is keyed by a
    // monotonically increasing Nat id, so descending id order is
    // chronological newest-first.
    arr.sort(func(a : (Nat, StaffApprovalAuditEntry), b : (Nat, StaffApprovalAuditEntry)) : { #less; #equal; #greater } {
      Nat.compare(b.0, a.0);
    }).map(func((_, entry) : (Nat, StaffApprovalAuditEntry)) : StaffApprovalAuditEntry { entry });
  };

  /// Super-admin-only (Antony James) revocation of a target admin's authority.
  /// The caller must be recognized as the master account (recognizeMaster
  /// returns #master with the linked principal matching the caller) AND the
  /// supplied nationalId must equal 22932481. On success the target's
  /// UserRole is reset to #user (written directly to
  /// accessControlState.userRoles, mirroring the bootstrap auto-grant pattern
  /// since AccessControl has no revokeRole), the target's staff registration
  /// status is reset to #pending (demote, not full removal, so they can be
  /// re-approved later), and a #revoke StaffApprovalAuditEntry is appended.
  ///
  /// Returns:
  ///   - `#success` when the revocation was performed and the audit entry
  ///     appended.
  ///   - `#notFound` when no staff registration matched the supplied
  ///     targetPhone.
  ///   - `#notSuperAdmin` when the caller was not recognized as Antony James.
  ///   - `#cannotRevokeSelf` when the caller attempted to revoke their own
  ///     admin authority.
  ///   - `#notAnAdmin` when the target staff member is not currently an admin.
  public func revokeAdminAuthority(
    staffApprovalAuditLog : Map.Map<Nat, StaffApprovalAuditEntry>,
    staffApprovalAuditNextId : { var next : Nat },
    staffRegistrationRequests : Map.Map<RegistrationTypes.StaffRequestId, StaffRegistrationRequest>,
    accessControlState : AccessControl.AccessControlState,
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>,
    caller : Principal,
    nationalId : Text,
    targetPhone : Text,
  ) : RevokeAdminResult {
    // Gate 1: recognize the master account. The master is the single entry
    // in masterRoleSelections (Antony James's linked principal). recognizeMaster
    // takes a phone, but the revoke flow only has the caller principal + the
    // supplied nationalId. Iterate masterRoleSelections to find the linked
    // master principal and compare with the caller, mirroring how
    // recognizeMaster resolves the linked principal internally.
    let masterEntry = masterRoleSelections.entries().next();
    let isMaster : Bool = switch (masterEntry) {
      case null { false };
      case (?entry) { Principal.equal(entry.1.principal, caller) };
    };
    if (not isMaster) { return #notSuperAdmin };

    // Gate 2: the supplied national ID must match the master national ID
    // (22932481). This is the super-admin proof — only Antony James knows
    // this value (it is also his staff sign-in password).
    if (nationalId != StaffApprovalTypes.masterNationalId) {
      return #notSuperAdmin;
    };

    // Find the target staff registration by targetPhone. The
    // staffRegistrationRequests map is keyed by StaffRequestId (Nat); iterate
    // values to find the request whose phone matches targetPhone. If multiple
    // requests share the same phone, the most recent (highest id) wins so the
    // revoke acts on the current admin record.
    let requestsArr = staffRegistrationRequests.toArray();
    var targetRequest : ?StaffRegistrationRequest = null;
    var targetId : ?RegistrationTypes.StaffRequestId = null;
    for ((id, req) in requestsArr.vals()) {
      if (req.phone == targetPhone) {
        switch (targetId) {
          case null {
            targetRequest := ?req;
            targetId := ?id;
          };
          case (?existing) {
            if (id > existing) {
              targetRequest := ?req;
              targetId := ?id;
            };
          };
        };
      };
    };
    let request = switch (targetRequest) {
      case null { return #notFound };
      case (?r) r;
    };
    let requestId = switch (targetId) {
      case null { return #notFound };
      case (?id) id;
    };

    // Gate 3: the target must currently be an admin. Check the target's
    // current UserRole via accessControlState.userRoles.get (read directly
    // — AccessControl.isAdmin traps on unregistered principals). The target
    // principal is the staff registration's stored principal; if null, the
    // target was never onboarded and cannot be an admin.
    let targetPrincipal = switch (request.principal) {
      case null { return #notAnAdmin };
      case (?p) p;
    };
    let targetRole = accessControlState.userRoles.get(targetPrincipal);
    let isTargetAdmin : Bool = switch (targetRole) {
      case (?#admin) { true };
      case _ { false };
    };
    if (not isTargetAdmin) { return #notAnAdmin };

    // Gate 4: prevent self-revoke. The caller cannot revoke their own admin
    // authority (Antony James cannot revoke himself).
    if (Principal.equal(caller, targetPrincipal)) {
      return #cannotRevokeSelf;
    };

    // Demote: write accessControlState.userRoles.add(targetPrincipal, #user)
    // directly. AccessControl has no revokeRole, so we mirror the bootstrap
    // auto-grant pattern and write directly to the role map. This demotes
    // the target from #admin to #user (a regular platform user) without
    // fully removing them, so they can be re-approved later.
    accessControlState.userRoles.add(targetPrincipal, #user);

    // Reset the staff registration status back to #pending (demote, not
    // full removal) and clear reviewedBy / reviewedAt so the target returns
    // to the pending approval queue. The target's staffRole is preserved so
    // a re-approval restores the same requested role.
    let demoted : StaffRegistrationRequest = {
      request with
      status = #pending;
      reviewedBy = null;
      reviewedAt = null;
    };
    staffRegistrationRequests.add(requestId, demoted);

    // Append a #revoke StaffApprovalAuditEntry. The approver name is the
    // master credential name (Antony James) since the super-admin is the
    // master account; the target info comes from the demoted request.
    let now = Time.now().toNat();
    appendAuditEntry(
      staffApprovalAuditLog, staffApprovalAuditNextId,
      caller.toText(),
      AuthRegistrationLib.masterCredential.name,
      targetPrincipal.toText(),
      request.name,
      request.phone,
      request.staffRole,
      #revoke,
      now,
    );

    #success;
  };
};
