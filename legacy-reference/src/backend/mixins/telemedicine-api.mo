// Telemedicine API mixin — doctor directory, telemedicine calls, prescriptions.
//
// Exposes the public telemedicine endpoints. State (doctors, calls,
// prescriptions, escalations, patients, principal index, hospitals, cases, id
// counters, and platform access-control state) is injected from main.mo.
//
// Authorization model:
//   - registerDoctor: any non-anonymous authenticated caller (provider
//     registration flow gates this on the frontend; the doctor remains
//     #pending until an admin verifies).
//   - verifyDoctor: admin only.
//   - getDoctor / listDoctors / listDoctorsForHospital / getDoctorCaseCount /
//     getDoctorAvailability: public directory reads.
//   - getCall / updateCallVitals: call participant (patient or assigned
//     doctor) — existing ownership check retained.
//   - getDoctorPanel: admin only.
//   - escalateToDoctor: caller must be the patient identified by `patientId`
//     or an admin.
//   - startTelemedicineCall: caller must be the patient identified by
//     `patientId` or an admin.
//   - endTelemedicineCall: call participant (patient or assigned doctor).
//   - allocateDoctor: admin only.
//   - setDoctorAvailability: admin or the doctor themselves (matched via the
//     doctor's optional principal field).
//   - addPrescription: the assigned doctor of the call or an admin.

import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import HospitalizationTypes "../types/hospitalization";
import PatientTypes "../types/patient";
import TelemedicineTypes "../types/telemedicine";
import AttachmentTypes "../types/attachment";
import CaseTypes "../types/case";
import HieTypes "../types/hie";
import TelemedicineLib "../lib/telemedicine";

/// Injected eligibility gate for the completeVisit flow. Returns true
/// when the patient has an active SHA cover (the local-only eligibility
/// check bound to the canister's patient + eligibility cache state).
/// Injected from main.mo so this mixin stays decoupled from SHA claims
/// storage.

/// Injected telemedicine claim submission callback for the completeVisit
/// flow. Bound to ShaClaimsLib.submitTelemedicineClaim with the
/// canister's SHA claims state. Returns the claim reference + submission
/// status. Injected from main.mo so this mixin stays decoupled from SHA
/// claims storage.

mixin (
  doctors : Map.Map<Common.DoctorId, TelemedicineTypes.Doctor>,
  calls : Map.Map<Common.CallId, TelemedicineTypes.TelemedicineCall>,
  prescriptions : Map.Map<Common.PrescriptionId, TelemedicineTypes.Prescription>,
  escalations : Map.Map<Nat, TelemedicineTypes.EscalationRequest>,
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  patientsByPrincipal : Map.Map<Principal, Common.PatientId>,
  hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
  cases : Map.Map<Common.CaseId, CaseTypes.Case>,
  interventionCodes : Map.Map<Nat, HieTypes.InterventionCode>,
  attachments : Map.Map<TelemedicineLib.AttachmentKey, AttachmentTypes.DoctorHospitalAttachment>,
  nextDoctorId : { var next : Nat },
  nextCallId : { var next : Nat },
  nextPrescriptionId : { var next : Nat },
  nextEscalationId : { var next : Nat },
  accessControlState : AccessControl.AccessControlState,
  isEligible : Common.PatientId -> Bool,
  submitTelemedicine : TelemedicineTypes.TelemedicineClaimInput -> async TelemedicineTypes.Result<TelemedicineTypes.TelemedicineClaimResult>,
) {
  /// Register a new doctor with verification KPIs.
  public shared ({ caller }) func registerDoctor(
    input : TelemedicineTypes.DoctorRegistrationInput,
  ) : async TelemedicineTypes.Result<TelemedicineTypes.Doctor> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    TelemedicineLib.registerDoctor(doctors, hospitals, attachments, nextDoctorId, input);
  };

  /// Bulk-register doctors from an HR form-table paste (one row per doctor:
  /// name, registration number, SHA PUID, branch, specialization; no file
  /// parsing). Staff/admin only — bulk HR registration is a staff-only
  /// operation. Returns a per-row outcome plus registeredCount/failedCount
  /// totals.
  public shared ({ caller }) func bulkRegisterDoctors(
    input : TelemedicineTypes.BulkDoctorRegistrationInput,
  ) : async TelemedicineTypes.BulkDoctorRegistrationResult {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("bulkRegisterDoctors: staff/admin only");
    };
    TelemedicineLib.bulkRegisterDoctors(doctors, hospitals, nextDoctorId, input);
  };

  /// Verify a doctor (admin only).
  public shared ({ caller }) func verifyDoctor(
    doctorId : Common.DoctorId,
  ) : async TelemedicineTypes.Result<TelemedicineTypes.Doctor> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("verifyDoctor: admin only");
    };
    TelemedicineLib.verifyDoctor(doctors, doctorId);
  };

  /// Get a doctor by id.
  public query func getDoctor(
    doctorId : Common.DoctorId,
  ) : async ?TelemedicineTypes.Doctor {
    TelemedicineLib.getDoctor(doctors, doctorId);
  };

  /// Get a telemedicine call by id. Authorization: only the patient of the
  /// call or the assigned doctor may read it.
  public query ({ caller }) func getCall(
    callId : Common.CallId,
  ) : async ?TelemedicineTypes.TelemedicineCall {
    switch (calls.get(callId)) {
      case null null;
      case (?c) {
        if (telemedIsCallParticipant(c, caller)) {
          ?c;
        } else {
          null;
        };
      };
    };
  };

  /// Save or update vitals on an existing telemedicine call. Authorization:
  /// only the patient of the call or the assigned doctor may write vitals.
  public shared ({ caller }) func updateCallVitals(
    callId : Common.CallId,
    vitals : Common.Vitals,
  ) : async TelemedicineTypes.Result<TelemedicineTypes.TelemedicineCall> {
    switch (calls.get(callId)) {
      case null #err(#notFound);
      case (?c) {
        if (not telemedIsCallParticipant(c, caller)) {
          return #err(#forbidden);
        };
        TelemedicineLib.updateCallVitals(calls, callId, vitals);
      };
    };
  };

  /// List all doctors (directory).
  public query func listDoctors() : async [TelemedicineTypes.Doctor] {
    TelemedicineLib.listDoctors(doctors);
  };

  /// List all doctors attached to a given hospital, with their availability
  /// status and case count (cases handled). For the hospital-perspective
  /// view so hospitals can see which of their doctors have been active.
  public query func listDoctorsForHospital(
    hospitalId : Common.HospitalId,
  ) : async [TelemedicineLib.HospitalDoctorRow] {
    TelemedicineLib.listDoctorsForHospital(doctors, cases, hospitalId);
  };

  /// Get the number of cases a doctor has handled.
  public query func getDoctorCaseCount(
    doctorId : Common.DoctorId,
  ) : async Nat {
    TelemedicineLib.getDoctorCaseCount(cases, doctorId);
  };

  /// Get the admin doctor panel: all doctors with name, specialization,
  /// hospitalId, branchName, verificationStatus, availability (isOnline,
  /// currentCallCount), and casesHandled count. Admin only.
  public query ({ caller }) func getDoctorPanel() : async [TelemedicineLib.DoctorPanelRow] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getDoctorPanel: admin only");
    };
    TelemedicineLib.getDoctorPanel(doctors, cases);
  };

  /// Escalate a severe triage session to a human doctor. Caller must be the
  /// patient identified by `patientId` or an admin.
  public shared ({ caller }) func escalateToDoctor(
    triageSessionId : Common.TriageSessionId,
    patientId : Common.PatientId,
    doctorId : ?Common.DoctorId,
    reason : Text,
  ) : async TelemedicineTypes.Result<TelemedicineTypes.EscalationRequest> {
    if (not telemedIsPatientOrAdmin(caller, patientId)) {
      return #err(#forbidden);
    };
    TelemedicineLib.escalate(escalations, nextEscalationId, triageSessionId, patientId, doctorId, reason);
  };

  /// Start a telemedicine call. Caller must be the patient identified by
  /// `patientId` or an admin. The hospitalId is denormalized onto the call
  /// (resolved from the doctor's hospitalId) so both the doctor PUID and
  /// the hospital FID are captured on the treatment record.
  public shared ({ caller }) func startTelemedicineCall(
    patientId : Common.PatientId,
    doctorId : Common.DoctorId,
    triageSessionId : ?Common.TriageSessionId,
    modality : TelemedicineTypes.CallModality,
  ) : async TelemedicineTypes.Result<TelemedicineTypes.TelemedicineCall> {
    if (not telemedIsPatientOrAdmin(caller, patientId)) {
      return #err(#forbidden);
    };
    // Pass null for hospitalId so the lib resolves it from the doctor's
    // hospitalId field (denormalization happens inside startCall).
    TelemedicineLib.startCall(
      doctors, calls, nextCallId, patientId, doctorId, null, triageSessionId, modality,
    );
  };

  /// End a telemedicine call with notes. Caller must be a call participant
  /// (the patient or the assigned doctor) or an admin.
  public shared ({ caller }) func endTelemedicineCall(
    callId : Common.CallId,
    notes : Text,
  ) : async TelemedicineTypes.Result<TelemedicineTypes.TelemedicineCall> {
    switch (calls.get(callId)) {
      case null return #err(#notFound);
      case (?c) {
        if (not telemedIsCallParticipant(c, caller)) {
          return #err(#forbidden);
        };
      };
    };
    TelemedicineLib.endCall(doctors, calls, callId, notes);
  };

  /// Rank and return 2-3 candidate doctors for a triage session that needs
  /// human escalation. Admin only.
  public shared ({ caller }) func allocateDoctor(
    input : TelemedicineTypes.AllocateDoctorInput,
  ) : async [TelemedicineTypes.RankedCandidate] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("allocateDoctor: admin only");
    };
    TelemedicineLib.allocateNextAvailableDoctor(doctors, calls, nextCallId, input);
  };

  /// Update a doctor's availability (isOnline, currentCallCount). Caller
  /// must be an admin or the doctor themselves (matched via the doctor's
  /// optional principal field).
  public shared ({ caller }) func setDoctorAvailability(
    doctorId : Common.DoctorId,
    isOnline : Bool,
    currentCallCount : Nat,
  ) : async TelemedicineTypes.Result<TelemedicineTypes.Doctor> {
    if (not telemedIsDoctorSelfOrAdmin(caller, doctorId)) {
      return #err(#forbidden);
    };
    TelemedicineLib.setDoctorAvailability(doctors, doctorId, isOnline, currentCallCount);
  };

  /// Get a doctor's availability snapshot.
  public query func getDoctorAvailability(
    doctorId : Common.DoctorId,
  ) : async ?TelemedicineTypes.DoctorAvailability {
    TelemedicineLib.getDoctorAvailability(doctors, doctorId);
  };

  /// Add a prescription from a call. Caller must be the assigned doctor of
  /// the call or an admin.
  public shared ({ caller }) func addPrescription(
    callId : Common.CallId,
    patientId : Common.PatientId,
    doctorId : Common.DoctorId,
    medication : Text,
    dosage : Text,
    instructions : Text,
  ) : async TelemedicineTypes.Result<TelemedicineTypes.Prescription> {
    if (not telemedIsCallDoctorOrAdmin(caller, callId, doctorId)) {
      return #err(#forbidden);
    };
    TelemedicineLib.addPrescription(prescriptions, interventionCodes, nextPrescriptionId, callId, patientId, doctorId, medication, dosage, instructions);
  };

  /// List prescriptions for a patient.
  public query func listPrescriptionsForPatient(
    patientId : Common.PatientId,
  ) : async [TelemedicineTypes.Prescription] {
    TelemedicineLib.listPrescriptionsForPatient(prescriptions, patientId);
  };

  /// Complete a telemedicine visit: end the call with notes, then — when
  /// the patient is SHA-covered (the injected `isEligible` check returns
  /// true) — trigger the injected `submitTelemedicine` callback to
  /// generate and submit the SHA claim from the visit data. Returns the
  /// ended call plus the optional telemedicine claim result. When the
  /// patient is not SHA-covered, the claim result is null and only the
  /// ended call is returned.
  ///
  /// Authorization: caller must be a call participant (the patient or the
  /// assigned doctor) or an admin — same rule as endTelemedicineCall,
  /// since completeVisit is the visit-completion path that supersedes a
  /// bare endTelemedicineCall for SHA-covered visits.
  public shared ({ caller }) func completeVisit(
    callId : Common.CallId,
    notes : Text,
    claimInput : TelemedicineTypes.TelemedicineClaimInput,
  ) : async TelemedicineTypes.Result<{ call : TelemedicineTypes.TelemedicineCall; claimResult : ?TelemedicineTypes.TelemedicineClaimResult }> {
    // Authorization: call participant or admin.
    switch (calls.get(callId)) {
      case null return #err(#notFound);
      case (?c) {
        if (not telemedIsCallParticipant(c, caller)) {
          return #err(#forbidden);
        };
      };
    };
    // The claim input's telemedicineCallId must match the endpoint's
    // callId so a caller cannot stamp a claim onto a different call.
    if (claimInput.telemedicineCallId != callId) {
      return #err(#invalidInput);
    };
    await TelemedicineLib.completeVisit(
      doctors, calls, callId, notes, isEligible, submitTelemedicine, claimInput,
    );
  };

  // --- Authorization helpers ---

  /// Attach a doctor to a hospital (multi-hospital attachment model). The
  /// caller must be an admin OR the doctor themselves (matched via the
  /// doctor's optional principal field) OR a representative of the hospital
  /// being attached to (hospital-initiated attach of an already-registered
  /// doctor). Creates a new attachment entry in `#pending` status; the
  /// hospital verifies it via `verifyDoctorAttachment`. The doctor's
  /// primary `hospitalId` is never changed by this operation.
  public shared ({ caller }) func attachDoctorToHospital(
    doctorId : Common.DoctorId,
    input : AttachmentTypes.DoctorAttachmentInput,
  ) : async TelemedicineTypes.Result<()> {
    if (not telemedIsDoctorSelfOrAdmin(caller, doctorId)) {
      return #err(#forbidden);
    };
    TelemedicineLib.attachDoctorToHospital(doctors, hospitals, attachments, doctorId, input);
  };

  /// Detach a doctor from a hospital. Removes the attachment entry. The
  /// caller must be an admin OR the doctor themselves OR a representative of
  /// the hospital. Detaching the doctor's primary hospital is rejected
  /// (`#err(#invalidInput)`) — use the primary-hospital reassignment path
  /// to change a doctor's primary hospital.
  public shared ({ caller }) func detachDoctorFromHospital(
    doctorId : Common.DoctorId,
    hospitalId : Common.HospitalId,
  ) : async TelemedicineTypes.Result<()> {
    if (not telemedIsDoctorSelfOrAdmin(caller, doctorId)) {
      return #err(#forbidden);
    };
    TelemedicineLib.detachDoctorFromHospital(doctors, attachments, doctorId, hospitalId);
  };

  /// Verify a doctor's attachment to a hospital. Sets the attachment status
  /// to `#verified`. Admin only — this is the hospital's per-attachment
  /// verification of a doctor attached to it, independent of the doctor's
  /// primary `verificationStatus`.
  public shared ({ caller }) func verifyDoctorAttachment(
    doctorId : Common.DoctorId,
    hospitalId : Common.HospitalId,
  ) : async TelemedicineTypes.Result<AttachmentTypes.DoctorHospitalAttachment> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("verifyDoctorAttachment: admin only");
    };
    TelemedicineLib.verifyDoctorAttachment(attachments, doctorId, hospitalId);
  };

  /// List all hospital attachments for a doctor. Public directory read —
  /// returns the attachment entries (hospitalId, branchName, status,
  /// attachedAt) for the given doctor, including the primary hospital
  /// attachment.
  public query func listDoctorAttachments(
    doctorId : Common.DoctorId,
  ) : async [AttachmentTypes.DoctorHospitalAttachment] {
    TelemedicineLib.listDoctorAttachments(attachments, doctorId);
  };

  /// List all doctors attached to a given hospital across BOTH the primary
  /// `hospitalId` field AND the attachment map (extended hospital-
  /// perspective view). Returns the full Doctor records, deduplicated.
  /// Public directory read.
  public query func listDoctorsForHospitalExtended(
    hospitalId : Common.HospitalId,
  ) : async [TelemedicineTypes.Doctor] {
    TelemedicineLib.listDoctorsForHospitalExtended(doctors, attachments, hospitalId);
  };

  /// True if the caller is the patient identified by `patientId` (matched
  /// via patientsByPrincipal) or an admin.
  func telemedIsPatientOrAdmin(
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

  /// True if the caller is the doctor identified by `doctorId` (matched via
  /// the doctor's optional principal field) or an admin.
  func telemedIsDoctorSelfOrAdmin(
    caller : Principal,
    doctorId : Common.DoctorId,
  ) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (doctors.get(doctorId)) {
      case null false;
      case (?d) {
        switch (d.principal) {
          case null false;
          case (?dp) Principal.equal(dp, caller);
        };
      };
    };
  };

  /// True if the caller is the assigned doctor of the call (matched via the
  /// doctor's optional principal field) or an admin. The `doctorId` argument
  /// is the doctor the prescription is being recorded against; it must match
  /// the call's assigned doctor.
  func telemedIsCallDoctorOrAdmin(
    caller : Principal,
    callId : Common.CallId,
    doctorId : Common.DoctorId,
  ) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (calls.get(callId)) {
      case null false;
      case (?c) {
        if (c.doctorId != doctorId) {
          return false;
        };
        telemedIsDoctorSelfOrAdmin(caller, doctorId);
      };
    };
  };

  func telemedIsCallParticipant(
    call : TelemedicineTypes.TelemedicineCall,
    caller : Principal,
  ) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (patientsByPrincipal.get(caller)) {
      case (?pid) {
        if (pid == call.patientId) {
          return true;
        };
      };
      case null {};
    };
    switch (doctors.get(call.doctorId)) {
      case null {};
      case (?d) {
        switch (d.principal) {
          case null {};
          case (?dp) {
            if (Principal.equal(dp, caller)) {
              return true;
            };
          };
        };
      };
    };
    false;
  };
};
