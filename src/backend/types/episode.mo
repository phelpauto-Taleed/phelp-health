// Episode domain types.
//
// The Episode-UUID is anchored on the existing Case record
// (types/case.mo) via a TRANSIENT `episodeLinks` map keyed by CaseId
// (no episode fields live on the stable Case record itself, so no new
// stable types or migrations are introduced). The episode id is a
// deterministic UUID v5-style Text generated at triage escalation
// (reusing the pattern from lib/sha-claims.mo deterministicUuidV5).
//
// The QR code + 6-digit PIN for an e-Prescription are stored in a
// TRANSIENT `prescriptionQrPins` map keyed by PrescriptionId (no qrCode
// / prescriptionPin fields live on the stable Prescription record
// itself, so no new stable types or migrations are introduced).
//
// This module defines the Episode timeline view types returned by
// getEpisodeTimeline, the transient EpisodeLink + PrescriptionQrPin
// storage types, and the episode lifecycle input types. The actual
// record extensions live in their respective types/<domain>.mo files.

import Common "common";

module {
  public type CaseId = Common.CaseId;
  public type PatientId = Common.PatientId;
  public type DoctorId = Common.DoctorId;
  public type TriageSessionId = Common.TriageSessionId;
  public type CallId = Common.CallId;
  public type PrescriptionId = Common.PrescriptionId;
  public type PharmacyId = Common.PharmacyId;
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// The Episode-UUID. A deterministic UUID v5-style Text generated at
  /// triage escalation (reusing the deterministicUuidV5 pattern from
  /// lib/sha-claims.mo). The same seed (patientId + triageSessionId +
  /// timestamp) always yields the same UUID, so the episode id is stable
  /// across re-submissions and replicas. Carried in the transient
  /// `episodeLinks` map (keyed by CaseId) so the Case record is the
  /// Episode-UUID carrier without any new stable fields.
  public type EpisodeUuid = Text;

  /// Transient link record anchoring an Episode-UUID onto an existing
  /// Case. Stored in the transient `episodeLinks` map keyed by CaseId
  /// (no episode fields live on the stable Case record itself, so no
  /// new stable types or migrations are introduced). `episodeUuid` is
  /// the join key across the full Triage -> Consultation ->
  /// e-Prescription -> Dispense -> Delivery -> Adherence timeline.
  /// `prescriptionId` / `pharmacyDispenseId` / `deliveryId` are the
  /// optional join keys stamped onto the link as each stage completes so
  /// the episode timeline persists the full patient journey.
  public type EpisodeLink = {
    episodeUuid : EpisodeUuid;
    caseId : CaseId;
    patientId : PatientId;
    prescriptionId : ?PrescriptionId;
    pharmacyDispenseId : ?Nat;
    deliveryId : ?Nat;
  };

  /// Transient QR code + 6-digit PIN record for an e-Prescription.
  /// Stored in the transient `prescriptionQrPins` map keyed by
  /// PrescriptionId (no qrCode / prescriptionPin fields live on the
  /// stable Prescription record itself, so no new stable types or
  /// migrations are introduced). `qrCode` is the base64 or data-URI
  /// Text QR code rendered on the e-Prescription Wallet pass.
  /// `prescriptionPin` is the 6-digit PIN the patient supplies at
  /// pharmacy dispense. `episodeUuid` joins back to the originating
  /// Case so the e-Prescription stage persists under one episode id.
  public type PrescriptionQrPin = {
    qrCode : Text;
    prescriptionPin : Text;
    episodeUuid : EpisodeUuid;
  };

  /// A single entry in the episode timeline. `stage` names the workflow
  /// stage (#triage, #consultation, #prescription, #dispense, #delivery,
  /// #adherence); `referenceId` is the join key back to the underlying
  /// record (triage session id, call id, prescription id, dispense id,
  /// delivery id, adherence schedule id); `timestamp` is when the stage
  /// event occurred; `summary` is a short human-readable label.
  public type EpisodeStage = {
    #triage;
    #consultation;
    #prescription;
    #dispense;
    #delivery;
    #adherence;
  };

  public type EpisodeTimelineEntry = {
    stage : EpisodeStage;
    referenceId : Nat;
    timestamp : Timestamp;
    summary : Text;
  };

  /// The full episode timeline view returned by getEpisodeTimeline.
  /// `episodeUuid` is the join key; `caseId` is the underlying Case id;
  /// `patientId` is the subject; `entries` is the ordered timeline
  /// (sorted by timestamp ascending) spanning Triage -> Consultation ->
  /// e-Prescription -> Dispense -> Delivery -> Adherence.
  public type EpisodeTimeline = {
    episodeUuid : EpisodeUuid;
    caseId : CaseId;
    patientId : PatientId;
    entries : [EpisodeTimelineEntry];
  };

  /// Input to start a new episode. `patientId` is the subject; the
  /// `episodeUuid` is generated deterministically from the seed
  /// (patientId + triageSessionId + timestamp) inside startEpisode and
  /// stamped onto the created Case's transient EpisodeLink. `triageSessionId`
  /// links to the originating triage session. `summary` is the initial
  /// case summary.
  public type StartEpisodeInput = {
    patientId : PatientId;
    triageSessionId : ?TriageSessionId;
    summary : Text;
  };

  /// Input to escalate a triage session to a doctor, linking the triage
  /// to the episode. `triageSessionId` is the originating triage session;
  /// `episodeUuid` is the episode to link (the Case must already exist).
  /// `reason` is the escalation rationale.
  public type EscalateToDoctorInput = {
    triageSessionId : TriageSessionId;
    episodeUuid : EpisodeUuid;
    reason : Text;
  };

  /// Input to create a prescription with a QR code + 6-digit PIN. The
  /// `episodeUuid` links the prescription to the episode; `callId` is the
  /// originating telemedicine call; the QR code (base64 or data-URI Text)
  /// and 6-digit PIN are generated inside createPrescriptionWithQrPin and
  /// stored in the transient `prescriptionQrPins` map keyed by the new
  /// PrescriptionId.
  public type CreatePrescriptionWithQrPinInput = {
    episodeUuid : EpisodeUuid;
    callId : CallId;
    patientId : PatientId;
    doctorId : DoctorId;
    medication : Text;
    dosage : Text;
    instructions : Text;
    shaInterventionCode : ?Text;
  };
};
