// Telemedicine escalation domain types.

import Common "common";
import Attachment "attachment";

module {
  public type DoctorId = Common.DoctorId;
  public type PatientId = Common.PatientId;
  public type TriageSessionId = Common.TriageSessionId;
  public type CallId = Common.CallId;
  public type PrescriptionId = Common.PrescriptionId;
  public type Timestamp = Common.Timestamp;
  public type HospitalId = Common.HospitalId;
  public type Vitals = Common.Vitals;
  public type VerificationStatus = Common.VerificationStatus;
  public type Result<T> = Common.Result<T, Common.Error>;
  public type DoctorHospitalAttachment = Attachment.DoctorHospitalAttachment;
  public type DoctorAttachmentInput = Attachment.DoctorAttachmentInput;
  public type AttachmentStatus = Attachment.AttachmentStatus;

  /// Doctor registration input (verification KPIs). Doctors no longer carry a
  /// GPS pin; instead they reference a hospital by id and optionally a branch
  /// name within that hospital. `shaPuid` carries the SHA-assigned Practitioner
  /// Unique ID captured at registration time so it is present on every claim.
  /// `additionalHospitals` is an optional list of extra hospital attachments
  /// created at self-registration time so a doctor can attach to multiple
  /// hospitals in one call. The primary `hospitalId` is always required and
  /// preserved for backward compatibility; entries in
  /// `additionalHospitals` must NOT duplicate the primary `hospitalId`.
  public type DoctorRegistrationInput = {
    name : Text;
    registrationNumber : Text; // Certificate of Registration Number
    hospitalId : HospitalId; // primary hospital reference (backward compat)
    branchName : ?Text; // optional branch within the primary hospital
    region : Text;
    specialization : Text;
    shaPuid : ?Text; // SHA-assigned Practitioner Unique ID
    additionalHospitals : ?[DoctorAttachmentInput]; // extra hospital attachments
  };

  /// Doctor availability snapshot used by the allocator to pick the next
  /// available verified doctor (verified + lowest currentCallCount).
  public type DoctorAvailability = {
    doctorId : DoctorId;
    isOnline : Bool;
    currentCallCount : Nat;
  };

  /// Doctor profile record. GPS pin removed; doctors reference a hospital by
  /// id and an optional branch name instead of a free-text affiliatedHospital.
  /// The optional availability field lets the allocator track who is free.
  /// `shaPuid` carries the SHA-assigned Practitioner Unique ID, captured at
  /// registration and surfaced on every SHA claim that attributes work to
  /// this doctor.
  /// `hospitalIds` is the list of ALL hospitals this doctor is attached to
  /// (primary first, then additional attachments). It is a denormalized
  /// convenience view over the attachment map so callers can read a doctor's
  /// full hospital footprint without a separate attachment lookup. The
  /// primary `hospitalId` field is retained for backward compatibility and
  /// always equals `hospitalIds[0]` when the list is non-empty. The
  /// attachment map (lib/telemedicine.mo) is the source of truth for
  /// per-attachment status and branchName; this array carries only the
  /// hospital ids.
  public type Doctor = {
    id : DoctorId;
    principal : ?Principal;
    name : Text;
    registrationNumber : Text;
    hospitalId : HospitalId;
    branchName : ?Text;
    hospitalIds : [HospitalId]; // all attached hospitals (primary first)
    region : Text;
    specialization : Text;
    verificationStatus : VerificationStatus;
    createdAt : Timestamp;
    availability : ?DoctorAvailability;
    shaPuid : ?Text; // SHA-assigned Practitioner Unique ID
  };

  /// Telemedicine call modality. WebRTC video is represented; live WebRTC
  /// infrastructure is future work. IVR fallback is represented for legacy/USSD.
  public type CallModality = {
    #video; // WebRTC (future live infra)
    #voice; // voice session
    #ivr; // IVR fallback for legacy/USSD clients
  };

  /// Telemedicine call record. Vitals are captured and stored on the call
  /// itself (at the telemedicine stage, not during triage). The optional
  /// diagnosisSummary carries a short text snapshot of the AI diagnosis so
  /// the doctor sees context even before opening the full conversation.
  /// `hospitalId` is denormalized directly onto the call so both the doctor
  /// PUID (resolved via `doctorId`) and the hospital FID are captured on the
  /// treatment record without an extra lookup at claim-build time.
  /// `telemedicineClaimRef` carries the SHA claim reference once a
  /// telemedicine claim has been generated and submitted from this call
  /// (null until the post-consultation claim is created).
  public type TelemedicineCall = {
    id : CallId;
    patientId : PatientId;
    doctorId : DoctorId;
    hospitalId : ?HospitalId; // denormalized from doctor.hospitalId
    triageSessionId : ?TriageSessionId;
    modality : CallModality;
    startedAt : Timestamp;
    endedAt : ?Timestamp;
    notes : Text;
    vitals : ?Vitals;
    diagnosisSummary : ?Text;
    telemedicineClaimRef : ?Text; // SHA claim reference once a telemedicine claim is submitted
  };

  /// Prescription entry by a doctor. `shaInterventionCode` carries the
  /// SHA-approved drug formulary code mapped from the medication name at
  /// prescription-creation time (via lib/hie.mo listInterventionCodes best-
  /// match by description). Null when no intervention code matched the
  /// medication name; the claim-build path falls back to the raw
  /// medication text in that case.
  public type Prescription = {
    id : PrescriptionId;
    callId : CallId;
    patientId : PatientId;
    doctorId : DoctorId;
    medication : Text;
    dosage : Text;
    instructions : Text;
    createdAt : Timestamp;
    shaInterventionCode : ?Text; // SHA-approved drug formulary code (best-match)
  };

  /// Escalation request from a severe triage session to a human doctor.
  public type EscalationRequest = {
    id : Nat;
    triageSessionId : TriageSessionId;
    patientId : PatientId;
    doctorId : ?DoctorId;
    reason : Text;
    timestamp : Timestamp;
    resolved : Bool;
  };

  /// Request to allocate a doctor for a triage session that needs human
  /// escalation. The reason is tied to diagnosis severity.
  public type AllocationRequest = {
    triageSessionId : TriageSessionId;
    patientId : PatientId;
    preferredSpecialization : ?Text;
    reason : Text;
  };

  /// Result of a doctor allocation attempt. On #allocated the call is already
  /// open and the doctor profile is returned; #queued means the request was
  /// enqueued pending an available doctor; #noDoctorAvailable means no
  /// verified doctor could be found.
  public type AllocationStatus = {
    #allocated;
    #queued;
    #noDoctorAvailable;
  };

  public type AllocationResult = {
    callId : CallId;
    doctor : Doctor;
    triageSessionId : TriageSessionId;
    status : AllocationStatus;
  };

  /// Input for the allocate-doctor endpoint. Carries the AI diagnosis summary
  /// snapshot so it can be stamped onto the opened call for doctor context.
  /// The optional `triageConditions` field carries the suspected condition
  /// labels from the triage diagnosis so the allocator can rank candidate
  /// doctors by specialization match against those conditions.
  public type AllocateDoctorInput = {
    triageSessionId : TriageSessionId;
    patientId : PatientId;
    diagnosisSummary : ?Text;
    preferredSpecialization : ?Text;
    reason : Text;
    triageConditions : ?[Text];
  };

  /// A ranked candidate doctor produced by the allocation ranking flow.
  /// `rank` is 1-based (1 = best fit). `matchRationale` is a short
  /// human-readable explanation of why this doctor was suggested (e.g.
  /// "Specialization matches suspected condition: Cardiology; lowest active
  /// call load; same hospital branch as patient's region"). Revenue or
  /// profitability is NEVER part of the rationale.
  public type RankedCandidate = {
    doctor : Doctor;
    rank : Nat;
    matchRationale : Text;
  };

  /// One row of an HR bulk doctor registration paste. Each row carries the
  /// fields a single doctor registration needs: name, registration number,
  /// SHA PUID, branch name within the hospital, and specialization. No file
  /// parsing — the frontend pastes rows into a form-table.
  public type BulkDoctorRow = {
    name : Text;
    registrationNumber : Text;
    shaPuid : Text;
    branchName : Text;
    specialization : Text;
  };

  /// Input to the HR bulk doctor registration endpoint. `hospitalId` is the
  /// hospital every row attaches to (doctors start attached to a hospital;
  /// independent doctors are deferred). `rows` is the pasted form-table.
  public type BulkDoctorRegistrationInput = {
    hospitalId : HospitalId;
    rows : [BulkDoctorRow];
  };

  /// Per-row outcome of a bulk doctor registration. `rowIndex` is the 0-based
  /// index into the input `rows` array so the frontend can map results back
  /// to the pasted row. On `ok` the created `doctorId` is returned; on
  /// failure `error` carries the per-row reason (e.g. duplicate registration
  /// number, missing SHA PUID).
  public type BulkDoctorRowResult = {
    rowIndex : Nat;
    ok : Bool;
    doctorId : ?DoctorId;
    error : ?Text;
  };

  /// Aggregate result of a bulk doctor registration. `results` mirrors the
  /// input `rows` order; `registeredCount` and `failedCount` are convenience
  /// totals for the frontend summary banner.
  public type BulkDoctorRegistrationResult = {
    results : [BulkDoctorRowResult];
    registeredCount : Nat;
    failedCount : Nat;
  };

  // ---------------------------------------------------------------------------
  // Telemedicine SHA claim generation (post-consultation)
  // ---------------------------------------------------------------------------

  /// Input to generate and submit an SHA claim from a completed telemedicine
  /// consultation. `telemedicineCallId` is the completed call the claim
  /// originates from; `patientId`, `doctorId`, and `hospitalId` are
  /// denormalized from the call so the FHIR bundle carries the doctor PUID
  /// and hospital FID; `diagnosisIcd11Codes` are the ICD-11 diagnosis codes
  /// recorded during the consult; `procedureCodes` are the SHA intervention
  /// codes for the services rendered; `prescriptionCodes` are the SHA drug
  /// formulary codes for any e-prescriptions issued; `totalBillingKES` is
  /// the consult invoice total (computed from procedure tariffs + co-pay).
  public type TelemedicineClaimInput = {
    telemedicineCallId : CallId;
    patientId : PatientId;
    doctorId : DoctorId;
    hospitalId : ?HospitalId;
    diagnosisIcd11Codes : [Text];
    procedureCodes : [Text];
    prescriptionCodes : [Text];
    totalBillingKES : Nat;
  };

  /// Result of generating and submitting a telemedicine SHA claim.
  /// `claimReference` is the zero-padded `SHA-CLAIM-XXXXXX` join key;
  /// `submitted` is true when the claim was successfully submitted to the
  /// SHA HIE; `submissionResponse` carries the HIE response body (or an
  /// error detail when submission failed).
  public type TelemedicineClaimResult = {
    claimReference : Text;
    submitted : Bool;
    submissionResponse : ?Text;
  };
};
