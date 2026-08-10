// Adherence domain logic — post-care medication adherence scheduling,
// post-care AI check-ins, and smart refill prompts.
//
// Transient (non-stable, in-memory) domain. Adherence state does NOT
// survive canister upgrades — acceptable since schedules are short-lived
// (days to weeks) and can be re-derived from the prescription record on
// restart. All Maps holding these records are let-bound (transient) in
// main.mo.

import Array "mo:core/Array";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Text "mo:core/Text";
import Time "mo:core/Time";

import Common "../types/common";
import AdherenceTypes "../types/adherence";

module {
  public type AdherenceSchedule = AdherenceTypes.AdherenceSchedule;
  public type AdherenceDose = AdherenceTypes.AdherenceDose;
  public type PostCareCheckIn = AdherenceTypes.PostCareCheckIn;
  public type RefillPrompt = AdherenceTypes.RefillPrompt;
  public type Result<T> = AdherenceTypes.Result<T>;

  // ---------------------------------------------------------------------------
  // Frequency / duration parsing helpers. The frequency Text is parsed for
  // a leading integer dose count (e.g. "2x daily" -> 2, "twice daily" -> 2,
  // "once daily" -> 1). The duration Text is parsed for a leading integer
  // day count (e.g. "7 days" -> 7, "14 days" -> 14). Defaults to 1 dose/day
  // and 1 day when parsing fails so the schedule is always non-empty.
  // ---------------------------------------------------------------------------

  /// Parse the doses-per-day from a frequency Text. Recognizes leading
  /// integer ("2x daily" -> 2) and the words "once" -> 1, "twice" -> 2,
  /// "thrice" -> 3. Defaults to 1.
  func parseDosesPerDay(frequency : Text) : Nat {
    let lower = frequency.toLower();
    if (lower.contains(#text "once")) { return 1 };
    if (lower.contains(#text "twice")) { return 2 };
    if (lower.contains(#text "thrice")) { return 3 };
    // Scan for a leading digit run.
    var n : Nat = 0;
    var foundDigit : Bool = false;
    for (c in lower.chars()) {
      let cp = c.toNat32();
      if (cp >= 48 and cp <= 57) {
        n := n * 10 + Nat32.toNat(cp - 48);
        foundDigit := true;
      } else {
        if (foundDigit) { return n };
      };
    };
    if (foundDigit) { n } else { 1 };
  };

  /// Parse the day count from a duration Text. Scans for a leading integer
  /// (e.g. "7 days" -> 7, "14 days" -> 14). Defaults to 1.
  func parseDays(duration : Text) : Nat {
    var n : Nat = 0;
    var foundDigit : Bool = false;
    for (c in duration.chars()) {
      let cp = c.toNat32();
      if (cp >= 48 and cp <= 57) {
        n := n * 10 + Nat32.toNat(cp - 48);
        foundDigit := true;
      } else {
        if (foundDigit) { return n };
      };
    };
    if (foundDigit) { n } else { 1 };
  };

  /// Schedule adherence for a dispensed prescription. Generates the dose
  /// schedule from the frequency + duration (e.g. "twice daily" for "7
  /// days" yields 14 doses), links to the episode via episodeUuid, and
  /// returns the created AdherenceSchedule.
  public func scheduleAdherence(
    schedules : Map.Map<AdherenceTypes.AdherenceScheduleId, AdherenceSchedule>,
    nextScheduleId : { var next : Nat },
    input : AdherenceTypes.AdherenceScheduleInput,
  ) : Result<AdherenceSchedule> {
    let now : Common.Timestamp = Int.abs(Time.now());
    let dosesPerDay : Nat = parseDosesPerDay(input.frequency);
    let days : Nat = parseDays(input.duration);
    let totalDoses : Nat = dosesPerDay * days;
    let intervalSeconds : Nat = 86400 / dosesPerDay;
    // Build the dose list. Dose i (1-based) is scheduled at
    // startedAt + ((i-1) * intervalSeconds) so doses are evenly spaced
    // across each day.
    var doses : [AdherenceDose] = [];
    var i : Nat = 1;
    while (i <= totalDoses) {
      let scheduledAt : Common.Timestamp = now + ((i - 1) * intervalSeconds);
      doses := doses.concat([{
        doseNumber = i;
        scheduledAt = scheduledAt;
        confirmedAt = null;
        status = #scheduled;
      }]);
      i += 1;
    };
    let scheduleId : AdherenceTypes.AdherenceScheduleId = nextScheduleId.next;
    let schedule : AdherenceSchedule = {
      id = scheduleId;
      episodeUuid = input.episodeUuid;
      patientId = input.patientId;
      prescriptionId = input.prescriptionId;
      medicationName = input.medicationName;
      dosage = input.dosage;
      frequency = input.frequency;
      duration = input.duration;
      doses = doses;
      totalDoses = totalDoses;
      startedAt = now;
      createdAt = now;
    };
    schedules.add(scheduleId, schedule);
    nextScheduleId.next := nextScheduleId.next + 1;
    #ok schedule;
  };

  /// Get the adherence schedule by schedule id. Returns the schedule with
  /// its full dose list.
  public func getAdherenceSchedule(
    schedules : Map.Map<AdherenceTypes.AdherenceScheduleId, AdherenceSchedule>,
    scheduleId : AdherenceTypes.AdherenceScheduleId,
  ) : ?AdherenceSchedule {
    schedules.get(scheduleId);
  };

  /// Get the adherence schedule for an episode by episodeUuid. Returns
  /// the first schedule matching the episodeUuid (there is typically one
  /// schedule per episode).
  public func getAdherenceScheduleByEpisode(
    schedules : Map.Map<AdherenceTypes.AdherenceScheduleId, AdherenceSchedule>,
    episodeUuid : Text,
  ) : ?AdherenceSchedule {
    var found : ?AdherenceSchedule = null;
    for ((_, schedule) in schedules.entries()) {
      if (schedule.episodeUuid == episodeUuid) {
        found := ?schedule;
      };
    };
    found;
  };

  /// Confirm a dose as taken. Updates the dose status to #taken and
  /// stamps the confirmedAt timestamp. Returns the updated schedule.
  public func confirmDose(
    schedules : Map.Map<AdherenceTypes.AdherenceScheduleId, AdherenceSchedule>,
    scheduleId : AdherenceTypes.AdherenceScheduleId,
    doseNumber : Nat,
  ) : Result<AdherenceSchedule> {
    switch (schedules.get(scheduleId)) {
      case (?schedule) {
        let now : Common.Timestamp = Int.abs(Time.now());
        var updatedDoses : [AdherenceDose] = [];
        var doseFound : Bool = false;
        for (dose in schedule.doses.values()) {
          if (dose.doseNumber == doseNumber) {
            doseFound := true;
            updatedDoses := updatedDoses.concat([{
              doseNumber = dose.doseNumber;
              scheduledAt = dose.scheduledAt;
              confirmedAt = ?now;
              status = #taken;
            }]);
          } else {
            updatedDoses := updatedDoses.concat([dose]);
          };
        };
        if (not doseFound) {
          return #err(#notFound);
        };
        let updated : AdherenceSchedule = {
          id = schedule.id;
          episodeUuid = schedule.episodeUuid;
          patientId = schedule.patientId;
          prescriptionId = schedule.prescriptionId;
          medicationName = schedule.medicationName;
          dosage = schedule.dosage;
          frequency = schedule.frequency;
          duration = schedule.duration;
          doses = updatedDoses;
          totalDoses = schedule.totalDoses;
          startedAt = schedule.startedAt;
          createdAt = schedule.createdAt;
        };
        schedules.add(scheduleId, updated);
        #ok updated;
      };
      case null #err(#notFound);
    };
  };

  /// Trigger a post-care AI check-in 24 hours post-delivery for
  /// side-effect tracking. Creates the check-in record linked to the
  /// episode. The AI check-in message is sent to the patient via SMS
  /// (simulated in this build).
  public func triggerPostCareCheckIn(
    checkIns : Map.Map<AdherenceTypes.PostCareCheckInId, PostCareCheckIn>,
    nextCheckInId : { var next : Nat },
    episodeUuid : Text,
    patientId : Common.PatientId,
    prescriptionId : ?Common.PrescriptionId,
  ) : AdherenceTypes.PostCareCheckInResult {
    let now : Common.Timestamp = Int.abs(Time.now());
    let checkInId : AdherenceTypes.PostCareCheckInId = nextCheckInId.next;
    let checkIn : PostCareCheckIn = {
      id = checkInId;
      episodeUuid = episodeUuid;
      patientId = patientId;
      prescriptionId = prescriptionId;
      triggeredAt = now;
      patientResponse = null;
      sideEffectsReported = [];
      resolved = false;
      resolvedAt = null;
    };
    checkIns.add(checkInId, checkIn);
    nextCheckInId.next := nextCheckInId.next + 1;
    { ok = true; checkInId = ?checkInId; error = null };
  };

  /// Record a patient's response to a post-care check-in. Marks the
  /// check-in as resolved with the patient's free-text response. Side-
  /// effect extraction is deferred (the response is stored as-is).
  public func recordCheckInResponse(
    checkIns : Map.Map<AdherenceTypes.PostCareCheckInId, PostCareCheckIn>,
    checkInId : AdherenceTypes.PostCareCheckInId,
    response : Text,
  ) : Result<PostCareCheckIn> {
    switch (checkIns.get(checkInId)) {
      case (?checkIn) {
        let now : Common.Timestamp = Int.abs(Time.now());
        let updated : PostCareCheckIn = {
          id = checkIn.id;
          episodeUuid = checkIn.episodeUuid;
          patientId = checkIn.patientId;
          prescriptionId = checkIn.prescriptionId;
          triggeredAt = checkIn.triggeredAt;
          patientResponse = ?response;
          sideEffectsReported = checkIn.sideEffectsReported;
          resolved = true;
          resolvedAt = ?now;
        };
        checkIns.add(checkInId, updated);
        #ok updated;
      };
      case null #err(#notFound);
    };
  };

  /// Request a smart refill. Auto-prompted 5 days before prescription
  /// completion to request chronic medication refills. Creates the
  /// refill prompt record linked to the episode. The actual refill order
  /// is placed via the existing pharmacy dispense flow once the patient
  /// accepts.
  public func requestSmartRefill(
    refillPrompts : Map.Map<AdherenceTypes.RefillPromptId, RefillPrompt>,
    nextRefillPromptId : { var next : Nat },
    episodeUuid : Text,
    patientId : Common.PatientId,
    prescriptionId : ?Common.PrescriptionId,
    medicationName : Text,
  ) : AdherenceTypes.RefillPromptResult {
    let now : Common.Timestamp = Int.abs(Time.now());
    let promptId : AdherenceTypes.RefillPromptId = nextRefillPromptId.next;
    let prompt : RefillPrompt = {
      id = promptId;
      episodeUuid = episodeUuid;
      patientId = patientId;
      prescriptionId = prescriptionId;
      medicationName = medicationName;
      promptedAt = now;
      patientAccepted = false;
      refillPrescriptionId = null;
      respondedAt = null;
    };
    refillPrompts.add(promptId, prompt);
    nextRefillPromptId.next := nextRefillPromptId.next + 1;
    { ok = true; refillPromptId = ?promptId; error = null };
  };

  /// Accept a smart refill prompt. Marks the prompt as accepted and
  /// returns the prompt record so the existing pharmacy dispense flow
  /// can place the refill order.
  public func acceptRefillPrompt(
    refillPrompts : Map.Map<AdherenceTypes.RefillPromptId, RefillPrompt>,
    refillPromptId : AdherenceTypes.RefillPromptId,
  ) : Result<RefillPrompt> {
    switch (refillPrompts.get(refillPromptId)) {
      case (?prompt) {
        let now : Common.Timestamp = Int.abs(Time.now());
        let updated : RefillPrompt = {
          id = prompt.id;
          episodeUuid = prompt.episodeUuid;
          patientId = prompt.patientId;
          prescriptionId = prompt.prescriptionId;
          medicationName = prompt.medicationName;
          promptedAt = prompt.promptedAt;
          patientAccepted = true;
          refillPrescriptionId = prompt.refillPrescriptionId;
          respondedAt = ?now;
        };
        refillPrompts.add(refillPromptId, updated);
        #ok updated;
      };
      case null #err(#notFound);
    };
  };
};
