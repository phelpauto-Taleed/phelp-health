// Compliance API mixin — consent registry, audit log, data-subject access.
//
// Exposes the public compliance endpoints. State (consents map, audit log
// map, DSARs map, id counters, platform access-control state, and the
// patient principal index + patient registry for the compliance summary)
// is injected from main.mo.
//
// Authorization model (Kenya Digital Health Act 2023 — purpose limitation,
// data-subject access rights, and least-privilege audit access):
//   - grantConsent: caller must be the patient (matched via
//     patientsByPrincipal) or an admin.
//   - revokeConsent: caller must be the patient who owns the consent or an
//     admin.
//   - getConsent / listConsentsForPatient / listAuditEntriesForPatient /
//     getConsentHistory: patient-self or admin.
//   - listAllConsents / listAuditEntries / fulfillDSAR / getComplianceSummary:
//     admin only.
//   - createDSAR: patient-self only (a member exercises their own access
//     right; staff cannot file a DSAR on a member's behalf through this
//     endpoint).
//   - recordAuditEntry and hasConsent are internal lib helpers and are NOT
//     exposed publicly; other domains call them via ComplianceLib.

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import PatientTypes "../types/patient";
import ComplianceTypes "../types/compliance";
import ComplianceLib "../lib/compliance";

mixin (
  consents : Map.Map<Nat, ComplianceTypes.ConsentRecord>,
  auditLog : Map.Map<Nat, ComplianceTypes.AuditLogEntry>,
  dsars : Map.Map<Nat, ComplianceTypes.DataSubjectAccessRequest>,
  consentNext : { var next : Nat },
  auditNext : { var next : Nat },
  dsarNext : { var next : Nat },
  accessControlState : AccessControl.AccessControlState,
  patientsByPrincipal : Map.Map<Principal, Common.PatientId>,
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
) {
  /// Grant per-purpose consent for a patient. The caller must be the
  /// patient (matched via patientsByPrincipal) or an admin. `expiresAt` is
  /// an optional nanosecond timestamp; null means consent does not expire.
  public shared ({ caller }) func grantConsent(
    patientId : Common.PatientId,
    purpose : ComplianceTypes.ConsentPurpose,
    expiresAt : ?Common.Timestamp,
  ) : async ComplianceTypes.Result<ComplianceTypes.ConsentRecord> {
    if (not complianceIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("grantConsent: patient-self or admin only");
    };
    ComplianceLib.grantConsent(
      consents, auditLog, consentNext, auditNext, patientId, purpose,
      caller.toText(), expiresAt,
    );
  };

  /// Revoke an existing consent by id. The caller must be the patient who
  /// owns the consent or an admin.
  public shared ({ caller }) func revokeConsent(
    consentId : Nat,
  ) : async ComplianceTypes.Result<ComplianceTypes.ConsentRecord> {
    let consent = switch (consents.get(consentId)) {
      case null Runtime.trap("revokeConsent: consent not found");
      case (?c) c;
    };
    if (not complianceIsPatientOrAdmin(caller, consent.patientId)) {
      Runtime.trap("revokeConsent: patient-self or admin only");
    };
    ComplianceLib.revokeConsent(
      consents, auditLog, auditNext, consentId, caller.toText(),
    );
  };

  /// Get the active (#granted, not expired) consent for a (patient,
  /// purpose) pair. Any authenticated caller can check their own; an admin
  /// can check any patient's. Returns null if no active consent exists.
  public query ({ caller }) func getConsent(
    patientId : Common.PatientId,
    purpose : ComplianceTypes.ConsentPurpose,
  ) : async ?ComplianceTypes.ConsentRecord {
    if (not complianceIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("getConsent: patient-self or admin only");
    };
    ComplianceLib.getConsent(consents, patientId, purpose);
  };

  /// List all consent records for a patient (every status, every purpose),
  /// newest first. Patient-self or admin.
  public query ({ caller }) func listConsentsForPatient(
    patientId : Common.PatientId,
  ) : async [ComplianceTypes.ConsentRecord] {
    if (not complianceIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("listConsentsForPatient: patient-self or admin only");
    };
    ComplianceLib.listConsentsForPatient(consents, patientId);
  };

  /// List every consent record in the registry. Admin only.
  public query ({ caller }) func listAllConsents() : async [ComplianceTypes.ConsentRecord] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listAllConsents: admin only");
    };
    ComplianceLib.listAllConsents(consents);
  };

  /// List audit entries matching the given filter (all fields optional),
  /// newest first. Admin only.
  public query ({ caller }) func listAuditEntries(
    filter : ComplianceLib.AuditFilter,
  ) : async [ComplianceTypes.AuditLogEntry] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listAuditEntries: admin only");
    };
    ComplianceLib.listAuditEntries(auditLog, filter);
  };

  /// List every audit entry that touches a given patient's data, newest
  /// first. Used in the data-subject access view. Patient-self or admin.
  public query ({ caller }) func listAuditEntriesForPatient(
    patientId : Common.PatientId,
  ) : async [ComplianceTypes.AuditLogEntry] {
    if (not complianceIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("listAuditEntriesForPatient: patient-self or admin only");
    };
    ComplianceLib.listAuditEntriesForPatient(auditLog, patientId);
  };

  /// Derive the consent history for a patient (one entry per grant/revoke,
  /// newest first). This is the consolidated view a member receives when
  /// exercising their data-subject access right. Patient-self or admin.
  public query ({ caller }) func getConsentHistory(
    patientId : Common.PatientId,
  ) : async [ComplianceTypes.ConsentHistoryEntry] {
    if (not complianceIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("getConsentHistory: patient-self or admin only");
    };
    ComplianceLib.getConsentHistory(consents, auditLog, patientId);
  };

  /// Create a data-subject access request for the caller's own patient
  /// profile. A member uses this to request a consolidated view of their
  /// consent history and audit trail. Patient-self only — staff cannot
  /// file a DSAR on a member's behalf through this endpoint.
  public shared ({ caller }) func createDSAR(
    patientId : Common.PatientId,
  ) : async ComplianceTypes.Result<ComplianceTypes.DataSubjectAccessRequest> {
    switch (patientsByPrincipal.get(caller)) {
      case null Runtime.trap("createDSAR: caller is not a registered patient");
      case (?pid) {
        if (pid != patientId) {
          Runtime.trap("createDSAR: patient-self only");
        };
      };
    };
    ComplianceLib.createDSAR(
      dsars, dsarNext, auditLog, auditNext, patientId, caller.toText(),
    );
  };

  /// Mark a DSAR as fulfilled. Stamps fulfilledAt and sets status to
  /// #fulfilled. Admin only.
  public shared ({ caller }) func fulfillDSAR(
    id : Nat,
  ) : async ComplianceTypes.Result<ComplianceTypes.DataSubjectAccessRequest> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("fulfillDSAR: admin only");
    };
    ComplianceLib.fulfillDSAR(
      dsars, auditLog, auditNext, id, caller.toText(),
    );
  };

  /// Aggregate the compliance posture for the admin compliance view
  /// (consent coverage, 30-day audit volume, encryption-at-rest, DHA
  /// readiness). Admin only.
  public query ({ caller }) func getComplianceSummary() : async ComplianceTypes.ComplianceSummary {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getComplianceSummary: admin only");
    };
    ComplianceLib.getComplianceSummary(consents, auditLog, patients);
  };

  // --- Authorization helper ---

  /// True if the caller is the patient identified by `patientId` (matched
  /// via patientsByPrincipal) or an admin. Used to gate patient-self /
  /// admin endpoints uniformly.
  func complianceIsPatientOrAdmin(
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
};
