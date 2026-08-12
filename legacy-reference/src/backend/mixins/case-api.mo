// Case handling API mixin — case lifecycle and timeline events.
//
// Exposes the public case endpoints. State (cases, case events, id counters,
// patient principal index, and platform access-control state) is injected
// from main.mo.
//
// Authorization model:
//   - createCase: caller must be the patient identified by
//     `input.patientId` (matched via patientsByPrincipal) or an admin.
//   - getCase: any authenticated caller (directory lookup).
//   - listCases: admin only (admin/MHR dashboard).
//   - listCasesForHandler: caller must be the handler themselves or an admin.
//   - listCasesForPatient: caller must be the patient or an admin.
//   - updateCaseStatus: caller must be the case's patient (matched via
//     patientsByPrincipal against the case's patientId), the assigned case
//     handler, or an admin.
//   - assignCaseHandler: admin only.
//   - addCaseEvent: caller must be the case's patient, the assigned case
//     handler, or an admin.
//   - listCaseEvents: caller must be the case's patient, the assigned case
//     handler, or an admin.

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import CaseTypes "../types/case";
import CaseLib "../lib/case";

mixin (
  cases : Map.Map<Common.CaseId, CaseTypes.Case>,
  caseEvents : Map.Map<Nat, Common.CaseEvent>,
  nextCaseId : { var next : Nat },
  nextCaseEventId : { var next : Nat },
  accessControlState : AccessControl.AccessControlState,
  patientsByPrincipal : Map.Map<Principal, Common.PatientId>,
) {
  /// Create a new case (auto-assigns to an available MHR). Caller must be
  /// the patient identified by `input.patientId` or an admin.
  public shared ({ caller }) func createCase(
    input : CaseTypes.CaseCreateInput,
  ) : async CaseTypes.Result<CaseTypes.Case> {
    if (not caseIsPatientOrAdmin(caller, input.patientId)) {
      return #err(#forbidden);
    };
    CaseLib.createCase(cases, nextCaseId, input);
  };

  /// Get a case by id.
  public query func getCase(
    caseId : Common.CaseId,
  ) : async ?CaseTypes.Case {
    CaseLib.getCase(cases, caseId);
  };

  /// List all cases (admin/MHR dashboard). Admin only.
  public query ({ caller }) func listCases() : async [CaseTypes.Case] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listCases: admin only");
    };
    CaseLib.listCases(cases);
  };

  /// List cases assigned to a specific case handler. Caller must be the
  /// handler themselves or an admin.
  public query ({ caller }) func listCasesForHandler(
    handler : Principal,
  ) : async [CaseTypes.Case] {
    if (not AccessControl.isAdmin(accessControlState, caller) and not Principal.equal(caller, handler)) {
      Runtime.trap("listCasesForHandler: handler self or admin only");
    };
    CaseLib.listCasesForHandler(cases, handler);
  };

  /// List cases for a patient. Caller must be the patient or an admin.
  public query ({ caller }) func listCasesForPatient(
    patientId : Common.PatientId,
  ) : async [CaseTypes.Case] {
    if (not caseIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("listCasesForPatient: patient self or admin only");
    };
    CaseLib.listCasesForPatient(cases, patientId);
  };

  /// Update case status. Caller must be the case's patient, the assigned
  /// case handler, or an admin.
  public shared ({ caller }) func updateCaseStatus(
    input : CaseTypes.CaseStatusUpdate,
  ) : async CaseTypes.Result<CaseTypes.Case> {
    if (not caseIsCaseParticipantOrAdmin(caller, input.caseId)) {
      return #err(#forbidden);
    };
    CaseLib.updateStatus(cases, input);
  };

  /// Assign/reassign a case handler. Admin only.
  public shared ({ caller }) func assignCaseHandler(
    input : CaseTypes.CaseAssignmentInput,
  ) : async CaseTypes.Result<CaseTypes.Case> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("assignCaseHandler: admin only");
    };
    CaseLib.assignHandler(cases, input);
  };

  /// Add a timeline event to a case. Caller must be the case's patient, the
  /// assigned case handler, or an admin.
  public shared ({ caller }) func addCaseEvent(
    input : CaseTypes.CaseEventInput,
  ) : async CaseTypes.Result<Common.CaseEvent> {
    if (not caseIsCaseParticipantOrAdmin(caller, input.caseId)) {
      return #err(#forbidden);
    };
    CaseLib.addEvent(caseEvents, nextCaseEventId, input, ?caller);
  };

  /// List timeline events for a case. Caller must be the case's patient, the
  /// assigned case handler, or an admin.
  public query ({ caller }) func listCaseEvents(
    caseId : Common.CaseId,
  ) : async [Common.CaseEvent] {
    if (not caseIsCaseParticipantOrAdmin(caller, caseId)) {
      [];
    } else {
      CaseLib.listEventsForCase(caseEvents, caseId);
    };
  };

  // --- Authorization helpers ---

  /// True if the caller is the patient identified by `patientId` (matched
  /// via patientsByPrincipal) or an admin.
  func caseIsPatientOrAdmin(
    caller : Principal,
    patientId : Common.PatientId,
  ) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (patientsByPrincipal.get(caller)) {
      case (?pid) pid == patientId;
      case null false;
    };
  };

  /// True if the caller is the case's patient (matched via
  /// patientsByPrincipal against the case's patientId), the assigned case
  /// handler (matched against the case's caseHandlerId), or an admin.
  func caseIsCaseParticipantOrAdmin(
    caller : Principal,
    caseId : Common.CaseId,
  ) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (cases.get(caseId)) {
      case null false;
      case (?c) {
        if (caseIsPatientOrAdmin(caller, c.patientId)) {
          return true;
        };
        switch (c.caseHandlerId) {
          case null false;
          case (?h) Principal.equal(h, caller);
        };
      };
    };
  };
};
