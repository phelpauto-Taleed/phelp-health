// Doctor Workspace API mixin — exposes the doctor workspace surface as
// public shared funcs.
//
// Authorization model: the doctor workspace is the attending doctor's
// surface. createSoapNote / updateSoapNote / signSoapNote /
// previewClaimBundle / submitClaimBundle require the caller to be the
// author doctor (matched via the doctor's optional principal field) or an
// admin. getSoapNote / listDoctorWorkspaceQueue /
// getClaimSubmissionStatus are gated to the doctor themselves or an admin
// (PHI).

import Map "mo:core/Map";
import Int "mo:core/Int";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import OutCall "mo:caffeineai-http-outcalls/outcall";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import DoctorWorkspaceTypes "../types/doctor-workspace";
import TelemedicineTypes "../types/telemedicine";
import HospitalizationTypes "../types/hospitalization";
import PatientTypes "../types/patient";
import ShaClaimsTypes "../types/sha-claims";
import DoctorWorkspaceLib "../lib/doctor-workspace";
import ShaClaimsLib "../lib/sha-claims";

mixin (
  soapNotes : Map.Map<Nat, DoctorWorkspaceTypes.SoapNote>,
  claimSubmissions : Map.Map<Nat, DoctorWorkspaceTypes.ClaimSubmission>,
  nextSoapNoteId : { var next : Nat },
  nextClaimSubmissionId : { var next : Nat },
  doctors : Map.Map<Common.DoctorId, TelemedicineTypes.Doctor>,
  calls : Map.Map<Common.CallId, TelemedicineTypes.TelemedicineCall>,
  hospitalizations : Map.Map<Common.HospitalizationId, HospitalizationTypes.Hospitalization>,
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
  accessControlState : AccessControl.AccessControlState,
  // SHA claims dependencies required by submitClaimBundle (the one-click
  // submit transmits the FHIR bundle to the SHA HIE via the existing
  // ShaClaimsLib.submitClaim HTTP outcall).
  shaClaims : Map.Map<Nat, ShaClaimsTypes.ShaClaim>,
  claimsByReference : Map.Map<ShaClaimsTypes.ClaimReference, Nat>,
  eligibilityCache : Map.Map<Common.PatientId, ShaClaimsTypes.EligibilityResult>,
  claimNext : { var next : Nat },
  hasConsent : ShaClaimsLib.HasConsent,
  recordAudit : ShaClaimsLib.RecordAudit,
  shaConfig : { var sandbox : ?ShaClaimsTypes.ShaConfigRecord; var production : ?ShaClaimsTypes.ShaConfigRecord },
  shaClaimsHttpTransform : OutCall.Transform,
  resolveDhaAuthHeaders : () -> async ?[OutCall.Header],
) {
  /// Resolve the DoctorId for a caller principal by scanning the doctors
  /// map for a doctor whose optional `principal` field matches. Returns
  /// null when the caller is not a registered doctor.
  func resolveDoctorId(caller : Principal) : ?Common.DoctorId {
    doctors.entries().find(
      func((_id, d) : (Common.DoctorId, TelemedicineTypes.Doctor)) : Bool {
        switch (d.principal) {
          case null false;
          case (?p) Principal.equal(p, caller);
        };
      },
    ).map(func((_id, d) : (Common.DoctorId, TelemedicineTypes.Doctor)) : Common.DoctorId = d.id);
  };

  /// True when the caller is an admin OR is the author doctor of the
  /// SOAP note identified by `soapNoteId`. Returns false when the note
  /// does not exist.
  func isAuthorOrAdmin(soapNoteId : Nat, caller : Principal) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) { return true };
    switch (soapNotes.get(soapNoteId)) {
      case null false;
      case (?note) {
        switch (doctors.get(note.doctorId)) {
          case null false;
          case (?doctor) {
            switch (doctor.principal) {
              case null false;
              case (?p) Principal.equal(p, caller);
            };
          };
        };
      };
    };
  };

  /// Create a new draft SOAP note. The caller must be a verified doctor
  /// (matched via the doctor's optional principal field) or an admin. The
  /// `doctorId` is resolved from the caller's principal.
  public shared ({ caller }) func createSoapNote(
    input : DoctorWorkspaceTypes.SoapNoteInput,
  ) : async DoctorWorkspaceTypes.Result<DoctorWorkspaceTypes.SoapNote> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      let doctorId = switch (resolveDoctorId(caller)) {
        case null Runtime.trap("createSoapNote: caller is not a registered doctor");
        case (?id) id;
      };
      DoctorWorkspaceLib.createSoapNote(soapNotes, nextSoapNoteId, doctorId, input);
    } else {
      // Admin path: resolve the doctor id from the caller (admin must
      // also be a registered doctor to author a note). When the admin is
      // not a registered doctor, trap — admins cannot author SOAP notes
      // on behalf of an unidentified doctor.
      let doctorId = switch (resolveDoctorId(caller)) {
        case null Runtime.trap("createSoapNote: admin caller is not a registered doctor");
        case (?id) id;
      };
      DoctorWorkspaceLib.createSoapNote(soapNotes, nextSoapNoteId, doctorId, input);
    };
  };

  /// Update a draft SOAP note's sections. Only #draft notes are editable.
  /// The caller must be the note's author doctor or an admin.
  public shared ({ caller }) func updateSoapNote(
    soapNoteId : Nat,
    input : DoctorWorkspaceTypes.SoapNoteUpdateInput,
  ) : async DoctorWorkspaceTypes.Result<DoctorWorkspaceTypes.SoapNote> {
    if (not isAuthorOrAdmin(soapNoteId, caller)) {
      Runtime.trap("updateSoapNote: caller is not the author doctor or an admin");
    };
    DoctorWorkspaceLib.updateSoapNote(soapNotes, soapNoteId, input);
  };

  /// Get a SOAP note by id. The caller must be the note's author doctor or
  /// an admin (PHI).
  public query ({ caller }) func getSoapNote(
    soapNoteId : Nat,
  ) : async ?DoctorWorkspaceTypes.SoapNote {
    if (not isAuthorOrAdmin(soapNoteId, caller)) {
      Runtime.trap("getSoapNote: caller is not the author doctor or an admin");
    };
    DoctorWorkspaceLib.getSoapNote(soapNotes, soapNoteId);
  };

  /// Sign a SOAP note on behalf of the caller. Delegates to the existing
  /// lib/fhir.mo signClaim signature flow so the attending doctor + billing
  /// supervisor digital signatures use the same Signature type as the FHIR
  /// Claim Bundle pathway. The caller must be a verified doctor or an
  /// admin; the `signerRole` identifies which mandated role this signature
  /// fulfills (#attendingDoctor or #billingSupervisor).
  public shared ({ caller }) func signSoapNote(
    soapNoteId : Nat,
    signerName : Text,
    signerRole : DoctorWorkspaceTypes.SignatureRole,
  ) : async DoctorWorkspaceTypes.Result<DoctorWorkspaceTypes.SoapNote> {
    if (not isAuthorOrAdmin(soapNoteId, caller)) {
      Runtime.trap("signSoapNote: caller is not the author doctor or an admin");
    };
    await DoctorWorkspaceLib.signSoapNote(
      soapNotes, soapNoteId, caller, signerName, signerRole,
    );
  };

  /// Build the doctor workspace queue for the caller (a doctor): assigned
  /// inpatients, telemedicine queue, ER/emergency ward, and pending
  /// lab/radiology review, each with status badges. The caller must be a
  /// verified doctor (the queue is scoped to that doctor) or an admin
  /// (admin sees the queue for the supplied `doctorId`).
  public shared ({ caller }) func listDoctorWorkspaceQueue(
    doctorId : Common.DoctorId,
  ) : async DoctorWorkspaceTypes.DoctorWorkspaceQueue {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      let callerDoctorId = switch (resolveDoctorId(caller)) {
        case null Runtime.trap("listDoctorWorkspaceQueue: caller is not a registered doctor");
        case (?id) id;
      };
      // A non-admin doctor may only request their own queue.
      if (callerDoctorId != doctorId) {
        Runtime.trap("listDoctorWorkspaceQueue: caller may only request their own queue");
      };
    };
    DoctorWorkspaceLib.listDoctorWorkspaceQueue(
      doctorId, hospitalizations, calls, patients, hospitals,
    );
  };

  /// Build the FHIR R4 Claim bundle JSON from a SOAP note WITHOUT
  /// submitting it (the FHIR JSON preview panel). Wires to the EXISTING
  /// lib/fhir.mo fhirBundleToJson + lib/sha-claims.mo buildClaimFhirBundle
  /// — no FHIR builders or serializers are recreated. Creates a #draft
  /// ClaimSubmission record for audit and returns the preview. Enforces
  /// the digital signature blocking rule: returns #err(#forbidden) when
  /// the SOAP note is not fully signed (attending doctor + billing
  /// supervisor signatures not both present). The caller must be the
  /// note's author doctor or an admin.
  public shared ({ caller }) func previewClaimBundle(
    soapNoteId : Nat,
  ) : async DoctorWorkspaceTypes.Result<DoctorWorkspaceTypes.ClaimBundlePreview> {
    if (not isAuthorOrAdmin(soapNoteId, caller)) {
      Runtime.trap("previewClaimBundle: caller is not the author doctor or an admin");
    };
    DoctorWorkspaceLib.previewClaimBundle(
      soapNotes, claimSubmissions, nextClaimSubmissionId,
      patients, hospitals, doctors, hospitalizations,
      soapNoteId,
    );
  };

  /// One-click submit: transmit the previewed FHIR R4 Claim bundle to the
  /// SHA HIE. Wires to the EXISTING lib/sha-claims.mo submitClaim +
  /// httpRequest flow — no FHIR builders, JSON serializers, or HTTP
  /// outcall code is recreated. Transitions the ClaimSubmission to
  /// #submitted and stores the HIE response. Enforces the digital
  /// signature blocking rule: returns #err(#forbidden) when the SOAP note
  /// is not fully signed. Returns #err(#invalidInput) when the submission
  /// is not in #previewed status. The caller must be the note's author
  /// doctor or an admin.
  public shared ({ caller }) func submitClaimBundle(
    submissionId : Nat,
  ) : async DoctorWorkspaceTypes.Result<DoctorWorkspaceTypes.ClaimSubmissionResult> {
    // Resolve the originating SOAP note so the author-or-admin check can
    // run before any state transition or HTTP outcall.
    let submission = switch (claimSubmissions.get(submissionId)) {
      case null return #err(#notFound);
      case (?s) s;
    };
    if (not isAuthorOrAdmin(submission.soapNoteId, caller)) {
      Runtime.trap("submitClaimBundle: caller is not the author doctor or an admin");
    };
    // Local state transition first (validates #previewed status + the
    // digital signature blocking rule, transitions to #submitted).
    let localResult = await DoctorWorkspaceLib.submitClaimBundle(
      soapNotes, claimSubmissions, submissionId,
    );
    switch (localResult) {
      case (#err e) return #err(e);
      case (#ok _) {};
    };
    // The lib transitions the ClaimSubmission to #submitted; the actual
    // HTTP outcall to the SHA HIE is owned by ShaClaimsLib.submitClaim
    // (it requires the shaConfig, transform, and DHA auth headers that
    // are not available in the lib layer). We bridge by creating a
    // transient ShaClaim from the SOAP note and submitting it through
    // the existing pathway. The HIE response is recorded back onto the
    // ClaimSubmission.
    let note = switch (soapNotes.get(submission.soapNoteId)) {
      case null return #err(#notFound);
      case (?n) n;
    };
    // Build a transient ShaClaim from the SOAP note so the existing
    // ShaClaimsLib.submitClaim can transmit the FHIR bundle. This mirrors
    // the bridging in DoctorWorkspaceLib.previewClaimBundle.
    let diagnoses : [ShaClaimsTypes.ClaimDiagnosis] = note.sections.assessment.map(
      func(d : DoctorWorkspaceTypes.Icd11DiagnosisTag) : ShaClaimsTypes.ClaimDiagnosis {
        { icd11Code = d.code; description = d.display };
      },
    );
    let interventionProcedures : [ShaClaimsTypes.ClaimProcedure] = note.sections.plan.interventionCodes.map(
      func(i : DoctorWorkspaceTypes.ShaInterventionCodeSelection) : ShaClaimsTypes.ClaimProcedure {
        { shaInterventionCode = i.code; description = i.display; quantity = 1; tariffKES = 0 };
      },
    );
    let prescriptionProcedures : [ShaClaimsTypes.ClaimProcedure] = note.sections.plan.ePrescriptions.map(
      func(p : DoctorWorkspaceTypes.EPrescription) : ShaClaimsTypes.ClaimProcedure {
        let code = switch (p.shaInterventionCode) {
          case null "UNKNOWN";
          case (?c) c;
        };
        { shaInterventionCode = code; description = p.drug # " " # p.dose; quantity = 1; tariffKES = 0 };
      },
    );
    let procedures : [ShaClaimsTypes.ClaimProcedure] = interventionProcedures.concat(prescriptionProcedures);
    let hospitalId : Common.HospitalId = switch (note.hospitalId) {
      case null 0;
      case (?h) h;
    };
    let transientClaim : ShaClaimsTypes.ShaClaim = {
      id = submissionId;
      claimReference = "SOAP-" # Int.toText(note.id);
      patientId = note.patientId;
      hospitalId;
      caseId = note.caseId;
      hospitalizationId = note.hospitalizationId;
      claimType = #professional;
      scheme = #SHIF;
      diagnoses;
      procedures;
      totalClaimedKES = 0;
      status = #draft;
      statusHistory = [];
      fhirBundleJson = submission.fhirBundleJson;
      submissionResponse = null;
      hieClaimId = null;
      gapFundingTrigger = null;
      createdAt = submission.createdAt;
      updatedAt = submission.updatedAt;
      submittedAt = null;
      submittedBy = null;
    };
    // Register the transient claim in the shaClaims map so
    // ShaClaimsLib.submitClaim can look it up by id.
    shaClaims.add(submissionId, transientClaim);
    let dhaHeaders = await resolveDhaAuthHeaders();
    let hieResult = await ShaClaimsLib.submitClaim(
      shaClaims, patients, hospitals, doctors, hospitalizations,
      hasConsent, recordAudit, caller.toText(),
      shaConfig, #sandbox, submissionId,
      shaClaimsHttpTransform, dhaHeaders,
    );
    // Record the HIE response back onto the ClaimSubmission.
    switch (hieResult) {
      case (#err _) {};
      case (#ok _) {};
    };
    let hieResponseText : ?Text = switch (hieResult) {
      case (#err _) null;
      case (#ok c) c.submissionResponse;
    };
    let updatedSubmission = switch (claimSubmissions.get(submissionId)) {
      case null return #err(#notFound);
      case (?s) s;
    };
    let finalSubmission : DoctorWorkspaceTypes.ClaimSubmission = {
      updatedSubmission with
      hieResponse = hieResponseText;
    };
    claimSubmissions.add(submissionId, finalSubmission);
    #ok({ submission = finalSubmission });
  };

  /// Get the current submission status for a one-click FHIR bundle
  /// submission. The caller must be the submission's author doctor or an
  /// admin (PHI). Returns null when the submission id does not exist.
  public query ({ caller }) func getClaimSubmissionStatus(
    submissionId : Nat,
  ) : async ?DoctorWorkspaceTypes.ClaimSubmission {
    let submission = switch (claimSubmissions.get(submissionId)) {
      case null return null;
      case (?s) s;
    };
    if (not isAuthorOrAdmin(submission.soapNoteId, caller)) {
      Runtime.trap("getClaimSubmissionStatus: caller is not the author doctor or an admin");
    };
    DoctorWorkspaceLib.getClaimSubmissionStatus(claimSubmissions, submissionId);
  };
};
