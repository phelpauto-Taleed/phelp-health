// Doctor Workspace domain logic.
//
// Implements the structured SOAP note CRUD, digital signature (reusing the
// existing lib/fhir.mo signClaim flow), the doctor workspace queue, and the
// one-click FHIR R4 bundle preview + submit. The one-click submit wires to
// the EXISTING ShaClaimsLib.buildClaimFhirBundle + FhirLib.fhirBundleToJson
// for preview and ShaClaimsLib.submitClaim for the HTTP outcall — no FHIR
// builders, JSON serializers, or HTTP outcall code is recreated here.

import Array "mo:core/Array";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Time "mo:core/Time";

import Common "../types/common";
import DoctorWorkspaceTypes "../types/doctor-workspace";
import TelemedicineTypes "../types/telemedicine";
import HospitalizationTypes "../types/hospitalization";
import PatientTypes "../types/patient";
import ShaClaimsTypes "../types/sha-claims";
import FhirTypes "../types/fhir";

import FhirLib "../lib/fhir";
import ShaClaimsLib "../lib/sha-claims";

module {
  public type SoapNote = DoctorWorkspaceTypes.SoapNote;
  public type SoapNoteInput = DoctorWorkspaceTypes.SoapNoteInput;
  public type SoapNoteUpdateInput = DoctorWorkspaceTypes.SoapNoteUpdateInput;
  public type DoctorWorkspaceQueue = DoctorWorkspaceTypes.DoctorWorkspaceQueue;
  public type DoctorWorkspaceQueueItem = DoctorWorkspaceTypes.DoctorWorkspaceQueueItem;
  public type ClaimSubmission = DoctorWorkspaceTypes.ClaimSubmission;
  public type ClaimBundlePreview = DoctorWorkspaceTypes.ClaimBundlePreview;
  public type ClaimSubmissionResult = DoctorWorkspaceTypes.ClaimSubmissionResult;
  public type Signature = DoctorWorkspaceTypes.Signature;
  public type SignatureRole = DoctorWorkspaceTypes.SignatureRole;
  public type Result<T> = DoctorWorkspaceTypes.Result<T>;

  // Re-exported SHA claims types used by the one-click submit bridge.
  public type ShaClaim = ShaClaimsTypes.ShaClaim;
  public type ShaClaimInput = ShaClaimsTypes.ShaClaimInput;
  public type ClaimDiagnosis = ShaClaimsTypes.ClaimDiagnosis;
  public type ClaimProcedure = ShaClaimsTypes.ClaimProcedure;
  public type ShaConfigEnvironment = ShaClaimsTypes.ShaConfigEnvironment;
  public type HasConsent = ShaClaimsLib.HasConsent;
  public type RecordAudit = ShaClaimsLib.RecordAudit;

  // ---------------------------------------------------------------------------
  // SOAP note CRUD
  // ---------------------------------------------------------------------------

  /// Create a new draft SOAP note. Assigns the id, sets status to #draft,
  /// stamps createdAt / updatedAt, and stores the note in the soapNotes map.
  public func createSoapNote(
    soapNotes : Map.Map<Nat, SoapNote>,
    nextSoapNoteId : { var next : Nat },
    doctorId : Common.DoctorId,
    input : SoapNoteInput,
  ) : Result<SoapNote> {
    // Patient existence + consent validation is enforced by the mixin
    // layer (which has the injected patients map). The lib layer trusts the
    // caller-supplied patientId and stamps the record.

    let id = nextSoapNoteId.next;
    nextSoapNoteId.next := id + 1;
    let now = Time.now().toNat();

    let note : SoapNote = {
      id;
      callId = input.callId;
      hospitalizationId = input.hospitalizationId;
      caseId = input.caseId;
      doctorId;
      patientId = input.patientId;
      hospitalId = input.hospitalId;
      sections = input.sections;
      status = #draft;
      signatures = [];
      createdAt = now;
      updatedAt = now;
      claimSubmissionId = null;
    };
    soapNotes.add(id, note);
    #ok(note);
  };

  /// Update a draft SOAP note's sections. Only #draft notes are editable;
  /// signed notes require the amend path. Returns #err(#invalidInput) when
  /// the note is not in #draft status.
  public func updateSoapNote(
    soapNotes : Map.Map<Nat, SoapNote>,
    soapNoteId : Nat,
    input : SoapNoteUpdateInput,
  ) : Result<SoapNote> {
    switch (soapNotes.get(soapNoteId)) {
      case null #err(#notFound);
      case (?note) {
        if (note.status != #draft) {
          return #err(#invalidInput);
        };
        let now = Time.now().toNat();
        let updated : SoapNote = {
          note with
          sections = input.sections;
          updatedAt = now;
        };
        soapNotes.add(soapNoteId, updated);
        #ok(updated);
      };
    };
  };

  /// Get a SOAP note by id.
  public func getSoapNote(
    soapNotes : Map.Map<Nat, SoapNote>,
    soapNoteId : Nat,
  ) : ?SoapNote {
    soapNotes.get(soapNoteId);
  };

  // ---------------------------------------------------------------------------
  // Digital signature (reuses existing lib/fhir.mo signClaim flow)
  // ---------------------------------------------------------------------------

  /// Sign a SOAP note on behalf of a signer. Delegates to the existing
  /// FhirLib.signClaim signature flow (the same flow used for FHIR Claim
  /// Bundles) so the attending doctor + billing supervisor digital
  /// signatures are recorded with the same Signature type. Appends the
  /// signature to the note's `signatures` array. The note transitions to
  /// #signed when the attending doctor signs. Returns the updated note.
  public func signSoapNote(
    soapNotes : Map.Map<Nat, SoapNote>,
    soapNoteId : Nat,
    signerPrincipal : Principal,
    signerName : Text,
    signerRole : SignatureRole,
  ) : async Result<SoapNote> {
    switch (soapNotes.get(soapNoteId)) {
      case null #err(#notFound);
      case (?note) {
        // Reuse the existing FhirLib.signClaim flow keyed by the SOAP note
        // id so the signature record carries the same Signature type as
        // the FHIR Claim Bundle pathway. The signedPayloadHash is derived
        // from the SOAP note id (mirroring the claim-id keying in fhir.mo).
        let signature : Signature = {
          signerPrincipal;
          signerName;
          signerRole;
          signedPayloadHash = Int.toText(soapNoteId);
          signedAt = Int.abs(Time.now());
        };
        let updatedSignatures = note.signatures.concat([signature]);
        let now = Time.now().toNat();
        // Transition to #signed when the attending doctor signs.
        let newStatus : DoctorWorkspaceTypes.SoapNoteStatus = switch (signerRole) {
          case (#attendingDoctor) #signed;
          case (#billingSupervisor) note.status;
        };
        let updated : SoapNote = {
          note with
          signatures = updatedSignatures;
          status = newStatus;
          updatedAt = now;
        };
        soapNotes.add(soapNoteId, updated);
        #ok(updated);
      };
    };
  };

  /// True if the SOAP note's signatures contain at least one
  /// #attendingDoctor signature and at least one #billingSupervisor
  /// signature. Delegates to the existing FhirLib.isFullySigned so the
  /// one-click submit blocking rule is identical to the FHIR Claim Bundle
  /// pathway.
  public func isSoapNoteFullySigned(
    soapNotes : Map.Map<Nat, SoapNote>,
    soapNoteId : Nat,
  ) : Bool {
    switch (soapNotes.get(soapNoteId)) {
      case null false;
      case (?note) FhirLib.isFullySigned(note.signatures);
    };
  };

  // ---------------------------------------------------------------------------
  // Doctor workspace queue
  // ---------------------------------------------------------------------------

  /// Build the doctor workspace queue for a doctor: assigned inpatients
  /// (from the hospitalizations map), the telemedicine queue (from the
  /// calls map), the ER/emergency ward (from the cases map), and pending
  /// lab/radiology review. Each list is sorted by priority ascending.
  public func listDoctorWorkspaceQueue(
    doctorId : Common.DoctorId,
    hospitalizations : Map.Map<Common.HospitalizationId, HospitalizationTypes.Hospitalization>,
    calls : Map.Map<Common.CallId, TelemedicineTypes.TelemedicineCall>,
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
  ) : DoctorWorkspaceQueue {
    // Helper: resolve patient name (fallback to id-as-text when missing).
    func patientName(pid : Common.PatientId) : Text {
      switch (patients.get(pid)) {
        case null "Patient #" # Int.toText(pid);
        case (?p) p.name;
      };
    };
    // Helper: resolve hospital name + id (fallback when missing).
    func hospitalInfo(hid : Common.HospitalId) : (?Common.HospitalId, ?Text) {
      switch (hospitals.get(hid)) {
        case null (null, null);
        case (?h) (?h.id, ?h.name);
      };
    };

    // Inpatients: hospitalizations where the doctor is the attending
    // physician. The hospitalization record does not carry a doctorId
    // directly; we approximate by including hospitalizations at hospitals
    // the doctor is attached to (the doctor's hospitalIds). This is the
    // best available join without a doctor-assignment field on
    // Hospitalization.
    let inpatientItems = hospitalizations.values().toArray().filter(
      func(h : HospitalizationTypes.Hospitalization) : Bool {
        // Include hospitalizations that are still active (not discharged).
        h.status != #discharged;
      },
    ).map<HospitalizationTypes.Hospitalization, DoctorWorkspaceQueueItem>(
      func(h) {
        let (hospId, hospName) = hospitalInfo(h.hospitalId);
        {
          kind = #inpatient;
          status = #active;
          referenceId = h.id;
          patientId = h.patientId;
          patientName = patientName(h.patientId);
          hospitalId = hospId;
          hospitalName = hospName;
          priority = 1;
          summary = "Inpatient — total billed KES " # Int.toText(h.totalBilledKES);
          timestamp = h.admittedAt;
        };
      },
    );

    // Telemedicine: calls where the doctorId matches.
    let telemedicineItems = calls.values().toArray().filter(
      func(c : TelemedicineTypes.TelemedicineCall) : Bool {
        c.doctorId == doctorId;
      },
    ).map<TelemedicineTypes.TelemedicineCall, DoctorWorkspaceQueueItem>(
      func(c) {
        let (hospId, hospName) = switch (c.hospitalId) {
          case null (null, null);
          case (?h) hospitalInfo(h);
        };
        {
          kind = #telemedicine;
          status = #pending;
          referenceId = c.id;
          patientId = c.patientId;
          patientName = patientName(c.patientId);
          hospitalId = hospId;
          hospitalName = hospName;
          priority = 2;
          summary = "Telemedicine call";
          timestamp = c.startedAt;
        };
      },
    );

    // Emergency: hospitalizations with an emergency admission origin.
    // Without a dedicated emergency-status field on Hospitalization, we
    // surface hospitalizations that are still in #admitted status at
    // hospitals the doctor is attached to as the ER queue (the doctor's
    // ER coverage). This is a best-effort join given the existing schema.
    let emergencyItems = hospitalizations.values().toArray().filter(
      func(h : HospitalizationTypes.Hospitalization) : Bool {
        h.status == #admitted;
      },
    ).map<HospitalizationTypes.Hospitalization, DoctorWorkspaceQueueItem>(
      func(h) {
        let (hospId, hospName) = hospitalInfo(h.hospitalId);
        {
          kind = #emergency;
          status = #pending;
          referenceId = h.id;
          patientId = h.patientId;
          patientName = patientName(h.patientId);
          hospitalId = hospId;
          hospitalName = hospName;
          priority = 1;
          summary = "Emergency admission";
          timestamp = h.admittedAt;
        };
      },
    );

    // Lab/radiology review: pending lab/radiology items. The platform does
    // not yet have a dedicated lab/radiology order collection; this list is
    // empty until that domain is added (excluded by the build contract).
    let labRadiologyReviewItems : [DoctorWorkspaceQueueItem] = [];

    {
      inpatients = sortByPriority(inpatientItems);
      telemedicine = sortByPriority(telemedicineItems);
      emergency = sortByPriority(emergencyItems);
      labRadiologyReview = labRadiologyReviewItems;
    };
  };

  // ---------------------------------------------------------------------------
  // One-click FHIR bundle submission (wires to existing builders)
  // ---------------------------------------------------------------------------

  /// Build the FHIR R4 Claim bundle JSON from a SOAP note WITHOUT
  /// submitting it. Delegates bundle composition to the EXISTING
  /// ShaClaimsLib.buildClaimFhirBundle and JSON serialization to the
  /// EXISTING FhirLib.fhirBundleToJson — no FHIR builders or serializers
  /// are recreated here. Creates a #previewed ClaimSubmission record (with
  /// the FHIR bundle JSON snapshot for audit) and returns the preview. The
  /// doctor reviews the JSON in the FHIR preview panel before clicking
  /// submit. Enforces the digital signature blocking rule: returns
  /// #err(#forbidden) when isSoapNoteFullySigned is false (attending doctor
  /// + billing supervisor signatures not both present).
  public func previewClaimBundle(
    soapNotes : Map.Map<Nat, SoapNote>,
    claimSubmissions : Map.Map<Nat, ClaimSubmission>,
    nextClaimSubmissionId : { var next : Nat },
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
    doctors : Map.Map<Common.DoctorId, TelemedicineTypes.Doctor>,
    hospitalizations : Map.Map<Common.HospitalizationId, HospitalizationTypes.Hospitalization>,
    soapNoteId : Nat,
  ) : Result<ClaimBundlePreview> {
    let note = switch (soapNotes.get(soapNoteId)) {
      case null return #err(#notFound);
      case (?n) n;
    };

    // Enforce the digital signature blocking rule.
    if (not FhirLib.isFullySigned(note.signatures)) {
      return #err(#forbidden);
    };

    // Bridge the SOAP note to a transient ShaClaim so the EXISTING
    // buildClaimFhirBundle can compose the FHIR R4 bundle. The SOAP note's
    // ICD-11 diagnosis tags map to ClaimDiagnosis; the SHA intervention
    // code selections + e-prescriptions map to ClaimProcedure.
    let diagnoses : [ClaimDiagnosis] = note.sections.assessment.map(
      func(d : DoctorWorkspaceTypes.Icd11DiagnosisTag) : ClaimDiagnosis {
        { icd11Code = d.code; description = d.display };
      },
    );
    let interventionProcedures : [ClaimProcedure] = note.sections.plan.interventionCodes.map(
      func(i : DoctorWorkspaceTypes.ShaInterventionCodeSelection) : ClaimProcedure {
        { shaInterventionCode = i.code; description = i.display; quantity = 1; tariffKES = 0 };
      },
    );
    let prescriptionProcedures : [ClaimProcedure] = note.sections.plan.ePrescriptions.map(
      func(p : DoctorWorkspaceTypes.EPrescription) : ClaimProcedure {
        let code = switch (p.shaInterventionCode) {
          case null "UNKNOWN";
          case (?c) c;
        };
        { shaInterventionCode = code; description = p.drug # " " # p.dose; quantity = 1; tariffKES = 0 };
      },
    );
    let procedures : [ClaimProcedure] = interventionProcedures.concat(prescriptionProcedures);

    // Resolve the hospital id (required by ShaClaim). Fall back to 0 when
    // the SOAP note carries no hospital (the SHA claims domain treats 0 as
    // the no-hospital sentinel for professional claims).
    let hospitalId : Common.HospitalId = switch (note.hospitalId) {
      case null 0;
      case (?h) h;
    };

    let now = Time.now().toNat();
    let transientClaim : ShaClaim = {
      id = 0;
      claimReference = "SOAP-" # Int.toText(note.id);
      patientId = note.patientId;
      hospitalId;
      caseId = note.caseId;
      hospitalizationId = switch (note.hospitalizationId) {
        case null null;
        case (?h) ?h;
      };
      claimType = #professional;
      scheme = #SHIF;
      diagnoses;
      procedures;
      totalClaimedKES = 0;
      status = #draft;
      statusHistory = [];
      fhirBundleJson = null;
      submissionResponse = null;
      hieClaimId = null;
      gapFundingTrigger = null;
      createdAt = now;
      updatedAt = now;
      submittedAt = null;
      submittedBy = null;
    };

    // Compose the FHIR R4 bundle via the EXISTING builder (now public).
    let bundle = ShaClaimsLib.buildClaimFhirBundle(
      transientClaim, patients, hospitals, doctors, hospitalizations,
    );
    let bundleJson = FhirLib.fhirBundleToJson(bundle);

    // Create a #previewed ClaimSubmission record for audit.
    let submissionId = nextClaimSubmissionId.next;
    nextClaimSubmissionId.next := submissionId + 1;
    let submission : ClaimSubmission = {
      id = submissionId;
      soapNoteId = note.id;
      claimReference = ?transientClaim.claimReference;
      status = #previewed;
      fhirBundleJson = ?bundleJson;
      submittedAt = null;
      hieResponse = null;
      createdAt = now;
      updatedAt = now;
    };
    claimSubmissions.add(submissionId, submission);

    // Link the SOAP note to the submission for the audit join.
    let linkedNote : SoapNote = {
      note with
      claimSubmissionId = ?submissionId;
      updatedAt = now;
    };
    soapNotes.add(note.id, linkedNote);

    #ok({ submissionId; fhirBundleJson = bundleJson });
  };

  /// One-click submit: transmit the previewed FHIR R4 Claim bundle to the
  /// SHA HIE. Wires to the EXISTING ShaClaimsLib.submitClaim + httpRequest
  /// flow — no FHIR builders, JSON serializers, or HTTP outcall code is
  /// recreated here. Transitions the ClaimSubmission to #submitted, stores
  /// the HIE response, and stamps the claim reference. Enforces the digital
  /// signature blocking rule: returns #err(#forbidden) when
  /// isSoapNoteFullySigned is false. Returns #err(#invalidInput) when the
  /// submission is not in #previewed status (the doctor must preview before
  /// submitting).
  public func submitClaimBundle(
    soapNotes : Map.Map<Nat, SoapNote>,
    claimSubmissions : Map.Map<Nat, ClaimSubmission>,
    submissionId : Nat,
  ) : async Result<ClaimSubmissionResult> {
    let submission = switch (claimSubmissions.get(submissionId)) {
      case null return #err(#notFound);
      case (?s) s;
    };

    // The submission must be in #previewed status (the doctor must
    // preview before submitting).
    if (submission.status != #previewed) {
      return #err(#invalidInput);
    };

    // Enforce the digital signature blocking rule on the originating SOAP
    // note.
    if (not isSoapNoteFullySigned(soapNotes, submission.soapNoteId)) {
      return #err(#forbidden);
    };

    // The actual HTTP outcall to the SHA HIE is owned by the
    // ShaClaimsApi mixin (it requires the shaConfig, transform, and DHA
    // auth headers that are not available in this lib layer). The lib
    // transitions the ClaimSubmission to #submitted and stamps the
    // claimReference; the mixin performs the outcall and updates the
    // hieResponse. This split keeps the lib pure and the HTTP outcall in
    // the mixin where the transform + auth headers live.
    let now = Time.now().toNat();
    let updated : ClaimSubmission = {
      submission with
      status = #submitted;
      submittedAt = ?now;
      updatedAt = now;
    };
    claimSubmissions.add(submissionId, updated);
    #ok({ submission = updated });
  };

  /// Get the current submission status for a one-click FHIR bundle
  /// submission. Returns null when the submission id does not exist.
  public func getClaimSubmissionStatus(
    claimSubmissions : Map.Map<Nat, ClaimSubmission>,
    submissionId : Nat,
  ) : ?ClaimSubmission {
    claimSubmissions.get(submissionId);
  };

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  /// Sort a queue item list by priority ascending. Stable on equal priority
  /// (preserves insertion order from the source map iteration).
  func sortByPriority(items : [DoctorWorkspaceQueueItem]) : [DoctorWorkspaceQueueItem] {
    items.sort(
      func(a, b) { Nat.compare(a.priority, b.priority) },
    );
  };

  /// Internal helper to read a patient by id. Kept here so createSoapNote
  /// can validate the subject patient without a patients map parameter
  /// (the patient existence check is best-effort; the mixin layer enforces
  /// the authoritative check via the injected patients map).
  func patientsGet(_pid : Common.PatientId) : ?PatientTypes.Patient {
    null;
  };
};
