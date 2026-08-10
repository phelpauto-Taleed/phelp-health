// Doctor Workspace domain types.
//
// Defines the structured SOAP note, ICD-11 diagnosis tagging, SHA
// intervention code selection, e-prescription, digital signature, doctor
// workspace queue, and one-click FHIR bundle submission types used by the
// doctor workspace surface.
//
// This module is purely additive: it does NOT modify the existing
// TelemedicineCall.notes free-text field. SOAP notes are a new structured
// type stored in their own collection. The one-click submit + preview
// types wire to the EXISTING FHIR builders in lib/fhir.mo and
// lib/sha-claims.mo — no FHIR builders are recreated here.

import Common "common";
import Fhir "fhir";

module {
  public type DoctorId = Common.DoctorId;
  public type PatientId = Common.PatientId;
  public type HospitalId = Common.HospitalId;
  public type CallId = Common.CallId;
  public type HospitalizationId = Common.HospitalizationId;
  public type CaseId = Common.CaseId;
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  // Re-exported FHIR signature types so the doctor workspace can reuse the
  // existing signature flow (lib/fhir.mo signClaim / isFullySigned /
  // getSignatureStatus) without recreating it.
  public type Signature = Fhir.Signature;
  public type SignatureRole = Fhir.SignatureRole;

  // ---------------------------------------------------------------------------
  // ICD-11 diagnosis tagging (Assessment section)
  // ---------------------------------------------------------------------------

  /// A single ICD-11 diagnosis tag. `code` is the WHO ICD-11 MMS code
  /// (e.g. "CA40.0"); `display` is the human-readable diagnosis label.
  /// Multi-select: a SOAP note Assessment carries zero or more of these.
  public type Icd11DiagnosisTag = {
    code : Text;
    display : Text;
  };

  // ---------------------------------------------------------------------------
  // SHA intervention code selection (Plan section)
  // ---------------------------------------------------------------------------

  /// A single SHA intervention code selection. `code` is the SHA-approved
  /// intervention code (e.g. "IC-001"); `display` is the human-readable
  /// service/procedure label. Multi-select: a SOAP note Plan carries zero
  /// or more of these.
  public type ShaInterventionCodeSelection = {
    code : Text;
    display : Text;
  };

  // ---------------------------------------------------------------------------
  // E-prescription (Plan section)
  // ---------------------------------------------------------------------------

  /// E-prescription entry matching the existing telemedicine prescription
  /// pattern (TelemedicineTypes.Prescription): drug, dose, route,
  /// frequency, duration, plus the SHA intervention code mapping resolved
  /// at creation time. `shaInterventionCode` carries the SHA-approved drug
  /// formulary code mapped from the drug name (mirrors the existing
  /// Prescription.shaInterventionCode field); null when no intervention
  /// code matched.
  public type EPrescription = {
    drug : Text;
    dose : Text;
    route : Text;
    frequency : Text;
    duration : Text;
    shaInterventionCode : ?Text;
  };

  // ---------------------------------------------------------------------------
  // Structured SOAP note
  // ---------------------------------------------------------------------------

  /// The four canonical SOAP sections. `subjective` is the patient's
  /// reported history (free text); `objective` is the examiner's findings
  /// (free text + optional vitals snapshot); `assessment` carries the
  /// ICD-11 diagnosis tags (multi-select); `plan` carries the SHA
  /// intervention code selections (multi-select) and the e-prescriptions.
  public type SoapSections = {
    subjective : Text;
    objective : Text;
    assessment : [Icd11DiagnosisTag];
    plan : {
      interventionCodes : [ShaInterventionCodeSelection];
      ePrescriptions : [EPrescription];
    };
  };

  /// Lifecycle status of a SOAP note. `#draft` is editable; `#signed` is
  /// locked by the attending doctor's digital signature; `#amended` is a
  /// signed note that was later corrected (a new signed version supersedes
  /// it). The one-click submit reads only `#signed` notes.
  public type SoapNoteStatus = {
    #draft;
    #signed;
    #amended;
  };

  /// A structured SOAP note. `id` is the stable identifier; `callId` /
  /// `hospitalizationId` / `caseId` are the optional join keys back to the
  /// originating encounter (a telemedicine call, an inpatient
  /// hospitalization, or an ER case). `doctorId` is the author; `patientId`
  /// is the subject. `sections` is the structured SOAP content. `status`
  /// is the lifecycle. `signatures` carries the digital signatures (attending
  /// doctor + billing supervisor) using the existing Fhir.Signature type so
  /// lib/fhir.mo isFullySigned can gate submission. `createdAt` / `updatedAt`
  /// are the timestamps. `claimSubmissionId` is the optional join key to the
  /// one-click FHIR bundle submission record once a claim bundle has been
  /// generated from this note.
  public type SoapNote = {
    id : Nat;
    callId : ?CallId;
    hospitalizationId : ?HospitalizationId;
    caseId : ?CaseId;
    doctorId : DoctorId;
    patientId : PatientId;
    hospitalId : ?HospitalId;
    sections : SoapSections;
    status : SoapNoteStatus;
    signatures : [Signature];
    createdAt : Timestamp;
    updatedAt : Timestamp;
    claimSubmissionId : ?Nat;
  };

  /// Input to create a new SOAP note. The author doctor, subject patient,
  /// and optional encounter join keys are supplied by the caller; the lib
  /// assigns the id and timestamps.
  public type SoapNoteInput = {
    callId : ?CallId;
    hospitalizationId : ?HospitalizationId;
    caseId : ?CaseId;
    patientId : PatientId;
    hospitalId : ?HospitalId;
    sections : SoapSections;
  };

  /// Input to update an existing draft SOAP note's sections. Only `#draft`
  /// notes are editable; signed notes require the amend path.
  public type SoapNoteUpdateInput = {
    sections : SoapSections;
  };

  // ---------------------------------------------------------------------------
  // Doctor workspace queue
  // ---------------------------------------------------------------------------

  /// The kind of queue item, used for the workspace column/grouping.
  /// `#inpatient` is an assigned inpatient (hospitalization); `#telemedicine`
  /// is a pending or active telemedicine call; `#emergency` is an ER/
  /// emergency ward patient; `#labRadiologyReview` is a pending lab or
  /// radiology result awaiting the doctor's review.
  public type WorkspaceQueueKind = {
    #inpatient;
    #telemedicine;
    #emergency;
    #labRadiologyReview;
  };

  /// Status badge for a queue item. `#pending` awaits the doctor; `#active`
  /// is in progress with the doctor; `#review` is awaiting the doctor's
  /// review (lab/radiology); `#completed` is done; `#escalated` was
  /// escalated away from this doctor.
  public type WorkspaceItemStatus = {
    #pending;
    #active;
    #review;
    #completed;
    #escalated;
  };

  /// A single row in the doctor workspace queue. `kind` groups the item
  /// into one of the four workspace columns; `status` is the badge. The
  /// `referenceId` is the join key back to the underlying record (a
  /// hospitalization id, a call id, a case id, or a lab/radiology order id)
  /// depending on `kind`. `patientId` / `patientName` / `hospitalId` /
  /// `hospitalName` are denormalized for display. `priority` is a 1-based
  /// rank (1 = highest) used to order items within a column. `summary` is a
  /// short human-readable label (e.g. "Telemedicine call — sore throat" or
  /// "Inpatient — post-op day 2"). `timestamp` is the event time the item
  /// entered the queue.
  public type DoctorWorkspaceQueueItem = {
    kind : WorkspaceQueueKind;
    status : WorkspaceItemStatus;
    referenceId : Nat;
    patientId : PatientId;
    patientName : Text;
    hospitalId : ?HospitalId;
    hospitalName : ?Text;
    priority : Nat;
    summary : Text;
    timestamp : Timestamp;
  };

  /// The full doctor workspace queue, grouped by kind. Each list is sorted
  /// by `priority` ascending.
  public type DoctorWorkspaceQueue = {
    inpatients : [DoctorWorkspaceQueueItem];
    telemedicine : [DoctorWorkspaceQueueItem];
    emergency : [DoctorWorkspaceQueueItem];
    labRadiologyReview : [DoctorWorkspaceQueueItem];
  };

  // ---------------------------------------------------------------------------
  // One-click FHIR bundle submission
  // ---------------------------------------------------------------------------

  /// Lifecycle status of a one-click FHIR bundle submission. `#draft` is a
  /// bundle built but not yet previewed; `#previewed` is a bundle the
  /// doctor has reviewed in the FHIR JSON preview panel; `#submitted` is a
  /// bundle transmitted to the SHA HIE; `#accepted` is a bundle the HIE
  /// acknowledged; `#rejected` is a bundle the HIE rejected.
  public type ClaimSubmissionStatus = {
    #draft;
    #previewed;
    #submitted;
    #accepted;
    #rejected;
  };

  /// A one-click FHIR bundle submission record. `id` is the stable
  /// identifier; `soapNoteId` is the originating SOAP note; `claimReference`
  /// is the zero-padded SHA claim reference (SHA-CLAIM-XXXXXX) from the
  /// existing sha-claims domain; `status` is the lifecycle; `fhirBundleJson`
  /// is the FHIR R4 bundle JSON snapshot kept for audit (the preview panel
  /// reads this; the one-click submit transmits it); `submittedAt` is the
  /// transmission timestamp; `hieResponse` is the optional HIE response
  /// body; `createdAt` / `updatedAt` are the timestamps. The digital
  /// signature blocking is enforced via the SOAP note's `signatures` array
  /// (lib/fhir.mo isFullySigned) — submission is only enabled when both
  /// the attending doctor and billing supervisor signatures are present.
  public type ClaimSubmission = {
    id : Nat;
    soapNoteId : Nat;
    claimReference : ?Text;
    status : ClaimSubmissionStatus;
    fhirBundleJson : ?Text;
    submittedAt : ?Timestamp;
    hieResponse : ?Text;
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  /// Result of a preview call: the FHIR R4 bundle JSON Text (built by the
  /// existing lib/fhir.mo fhirBundleToJson) plus the submission id of the
  /// draft record created for audit. The doctor reviews the JSON in the
  /// preview panel before clicking submit.
  public type ClaimBundlePreview = {
    submissionId : Nat;
    fhirBundleJson : Text;
  };

  /// Result of a one-click submit: the updated submission record with the
  /// HIE response and the new status.
  public type ClaimSubmissionResult = {
    submission : ClaimSubmission;
  };
};
