// Adherence domain types.
//
// Transient (non-stable, in-memory) domain for post-care medication
// adherence scheduling, post-care AI check-ins, and smart refill
// prompts. Adherence state does NOT survive canister upgrades —
// acceptable since schedules are short-lived (days to weeks) and can be
// re-derived from the prescription record on restart. All Maps holding
// these records are let-bound (transient) in main.mo, NOT stable vars.
//
// Out of scope (deferred per build exclusion contract): real push
// notification delivery (SMS / WhatsApp gateways are simulated), live
// pharmacy refill ordering (the refill prompt is recorded; the actual
// order is placed via the existing pharmacy dispense flow).

import Common "common";

module {
  public type PatientId = Common.PatientId;
  public type PrescriptionId = Common.PrescriptionId;
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Stable identifier for an adherence schedule. Transient domain — ids
  /// are assigned from a transient counter in main.mo and reset on every
  /// canister (re)start.
  public type AdherenceScheduleId = Nat;

  /// Stable identifier for a post-care check-in. Transient domain.
  public type PostCareCheckInId = Nat;

  /// Stable identifier for a refill prompt. Transient domain.
  public type RefillPromptId = Nat;

  /// Lifecycle status of an adherence dose. `#scheduled` is a future
  /// dose; `#taken` is confirmed by the patient; `#missed` is past the
  /// scheduled time without confirmation; `#skipped` is explicitly
  /// skipped by the patient.
  public type AdherenceStatus = {
    #scheduled;
    #taken;
    #missed;
    #skipped;
  };

  /// A single scheduled dose within an adherence schedule. `doseNumber`
  /// is the 1-based index within the schedule. `scheduledAt` is the
  /// planned intake time; `confirmedAt` is the patient's confirmation
  /// timestamp (null until confirmed). `status` is the lifecycle.
  public type AdherenceDose = {
    doseNumber : Nat;
    scheduledAt : Timestamp;
    confirmedAt : ?Timestamp;
    status : AdherenceStatus;
  };

  /// An adherence schedule for a prescription. `episodeUuid` is the
  /// Episode-UUID join key back to the originating Case so the adherence
  /// timeline joins the full episode. `prescriptionId` links to the
  /// dispensed prescription. `doses` is the ordered list of scheduled
  /// doses (one per intake time). `totalDoses` is the count for display.
  /// Transient — does not survive canister upgrades.
  public type AdherenceSchedule = {
    id : AdherenceScheduleId;
    episodeUuid : Text;
    patientId : PatientId;
    prescriptionId : ?PrescriptionId;
    medicationName : Text;
    dosage : Text;
    frequency : Text;
    duration : Text;
    doses : [AdherenceDose];
    totalDoses : Nat;
    startedAt : Timestamp;
    createdAt : Timestamp;
  };

  /// A post-care AI check-in. Triggered automatically 24 hours
  /// post-delivery for side-effect tracking. `episodeUuid` joins back to
  /// the originating Case. `patientResponse` is the patient's free-text
  /// reply (null until the patient responds). `sideEffectsReported` is
  /// the structured side-effect list extracted from the response.
  /// `resolved` is true when the check-in is closed (patient responded
  /// or the follow-up window elapsed). Transient.
  public type PostCareCheckIn = {
    id : PostCareCheckInId;
    episodeUuid : Text;
    patientId : PatientId;
    prescriptionId : ?PrescriptionId;
    triggeredAt : Timestamp;
    patientResponse : ?Text;
    sideEffectsReported : [Text];
    resolved : Bool;
    resolvedAt : ?Timestamp;
  };

  /// A smart refill prompt. Auto-prompted 5 days before prescription
  /// completion to request chronic medication refills. `episodeUuid`
  /// joins back to the originating Case. `promptedAt` is when the prompt
  /// fired; `patientAccepted` is true when the patient requested the
  /// refill; `refillPrescriptionId` is the new prescription id once the
  /// refill is placed via the existing pharmacy dispense flow (null
  /// until the refill is ordered). Transient.
  public type RefillPrompt = {
    id : RefillPromptId;
    episodeUuid : Text;
    patientId : PatientId;
    prescriptionId : ?PrescriptionId;
    medicationName : Text;
    promptedAt : Timestamp;
    patientAccepted : Bool;
    refillPrescriptionId : ?PrescriptionId;
    respondedAt : ?Timestamp;
  };

  /// Input to schedule adherence for a dispensed prescription. The
  /// `episodeUuid` links back to the originating Case so the adherence
  /// schedule joins the full episode timeline. `frequency` and
  /// `duration` drive the dose schedule generation (e.g. "twice daily"
  /// for "7 days" yields 14 doses).
  public type AdherenceScheduleInput = {
    episodeUuid : Text;
    patientId : PatientId;
    prescriptionId : ?PrescriptionId;
    medicationName : Text;
    dosage : Text;
    frequency : Text;
    duration : Text;
  };

  /// Result of triggering a post-care check-in. On `#ok` the check-in
  /// record is created; on `#err` the trigger failed (e.g. no
  /// prescription found for the episode).
  public type PostCareCheckInResult = {
    ok : Bool;
    checkInId : ?PostCareCheckInId;
    error : ?Text;
  };

  /// Result of a smart refill request. On `#ok` the refill prompt is
  /// recorded and `refillPromptId` is returned; on `#err` the request
  /// failed.
  public type RefillPromptResult = {
    ok : Bool;
    refillPromptId : ?RefillPromptId;
    error : ?Text;
  };
};
