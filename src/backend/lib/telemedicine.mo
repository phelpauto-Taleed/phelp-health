import Array "mo:core/Array";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Option "mo:core/Option";
import Order "mo:core/Order";
import Text "mo:core/Text";
import Time "mo:core/Time";

import Common "../types/common";
import TelemedicineTypes "../types/telemedicine";
import AttachmentTypes "../types/attachment";
import HospitalizationTypes "../types/hospitalization";
import CaseTypes "../types/case";
import HieTypes "../types/hie";

import HieLib "../lib/hie";

module {
  public type Doctor = TelemedicineTypes.Doctor;
  public type DoctorId = TelemedicineTypes.DoctorId;
  public type TelemedicineCall = TelemedicineTypes.TelemedicineCall;
  public type Prescription = TelemedicineTypes.Prescription;
  public type EscalationRequest = TelemedicineTypes.EscalationRequest;
  public type DoctorAvailability = TelemedicineTypes.DoctorAvailability;
  public type AllocationResult = TelemedicineTypes.AllocationResult;
  public type AllocateDoctorInput = TelemedicineTypes.AllocateDoctorInput;
  public type RankedCandidate = TelemedicineTypes.RankedCandidate;
  public type BulkDoctorRegistrationInput = TelemedicineTypes.BulkDoctorRegistrationInput;
  public type BulkDoctorRegistrationResult = TelemedicineTypes.BulkDoctorRegistrationResult;
  public type BulkDoctorRowResult = TelemedicineTypes.BulkDoctorRowResult;
  public type DoctorHospitalAttachment = AttachmentTypes.DoctorHospitalAttachment;
  public type DoctorAttachmentInput = AttachmentTypes.DoctorAttachmentInput;
  public type AttachmentStatus = AttachmentTypes.AttachmentStatus;
  public type Result<T> = TelemedicineTypes.Result<T>;

  /// Composite key for the doctor-hospital attachment map. A doctor can be
  /// attached to a given hospital at most once, so the (doctorId, hospitalId)
  /// pair is the natural unique key. Stored as a Map.Map<AttachmentKey, ...>
  /// where AttachmentKey is compared by (doctorId, hospitalId) lexicographic
  /// order.
  public type AttachmentKey = { doctorId : DoctorId; hospitalId : Common.HospitalId };

  /// Compare two AttachmentKeys by (doctorId, hospitalId) lexicographic
  /// order. Motoko's implicit compare inference picks up this module-level
  /// function (it must be named `compare`) so the attachments Map can be
  /// keyed by the composite record.
  public func compare(a : AttachmentKey, b : AttachmentKey) : Order.Order {
    let docCmp = Nat.compare(a.doctorId, b.doctorId);
    if (docCmp != #equal) { return docCmp };
    Nat.compare(a.hospitalId, b.hospitalId);
  };

  /// A row in the admin doctor panel view, returned by `getDoctorPanel`.
  /// Carries the doctor's identity, hospital attachment, verification
  /// status, availability snapshot, and the count of cases handled.
  public type DoctorPanelRow = {
    doctor : Doctor;
    casesHandled : Nat;
  };

  /// A row in the hospital-perspective doctor view, returned by
  /// `listDoctorsForHospital`. Carries the doctor's availability status
  /// and case count so the hospital can see which of its doctors have
  /// been active.
  public type HospitalDoctorRow = {
    doctor : Doctor;
    isOnline : Bool;
    currentCallCount : Nat;
    casesHandled : Nat;
  };

  /// Register a new doctor with verification KPIs.
  /// When `input.additionalHospitals` is non-null, a `#pending` attachment
  /// entry is created in the `attachments` map for each additional hospital
  /// (each is validated to exist). The primary `hospitalId` is always
  /// recorded as the first entry of `hospitalIds` and is NOT stored as an
  /// attachment at registration time (the primary relationship is implicit
  /// on the Doctor record; only additional hospitals get explicit
  /// attachment entries). This keeps the attachment map focused on the
  /// multi-hospital extensions while preserving backward compatibility
  /// for the single-hospital registration path.
  public func registerDoctor(
    doctors : Map.Map<DoctorId, Doctor>,
    hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
    attachments : Map.Map<AttachmentKey, DoctorHospitalAttachment>,
    nextId : { var next : Nat },
    input : TelemedicineTypes.DoctorRegistrationInput,
  ) : Result<Doctor> {
    // The referenced hospital must exist.
    switch (hospitals.get(input.hospitalId)) {
      case null return #err(#notFound);
      case (?_) {};
    };
    let id = nextId.next;
    nextId.next := id + 1;
    // Build the hospitalIds list: primary first, then any additional
    // hospital attachments from self-registration. Entries that duplicate
    // the primary hospitalId are filtered out (per DoctorRegistrationInput
    // contract: additionalHospitals must NOT duplicate the primary).
    let additional : [DoctorAttachmentInput] = switch (input.additionalHospitals) {
      case null [];
      case (?list) list.filter(
        func(a : DoctorAttachmentInput) : Bool { a.hospitalId != input.hospitalId },
      );
    };
    let additionalIds : [Common.HospitalId] = additional.map(
      func(a : DoctorAttachmentInput) : Common.HospitalId { a.hospitalId },
    );
    let hospitalIds : [Common.HospitalId] = [input.hospitalId].concat(additionalIds);
    let now = Int.abs(Time.now());
    let doc : Doctor = {
      id;
      principal = null;
      name = input.name;
      registrationNumber = input.registrationNumber;
      hospitalId = input.hospitalId;
      branchName = input.branchName;
      hospitalIds;
      region = input.region;
      specialization = input.specialization;
      verificationStatus = #pending;
      createdAt = now;
      availability = null;
      shaPuid = input.shaPuid;
    };
    doctors.add(id, doc);
    // Create a #pending attachment entry for each additional hospital.
    // Each additional hospital is validated to exist; a missing hospital
    // skips that attachment (the doctor is still registered with the
    // primary + any valid additional hospitals). The primary hospital is
    // NOT stored as an attachment here — its relationship is implicit on
    // the Doctor record.
    for (a in additional.values()) {
      switch (hospitals.get(a.hospitalId)) {
        case null {};
        case (?_) {
          let key : AttachmentKey = { doctorId = id; hospitalId = a.hospitalId };
          // Skip if an attachment already exists for this pair (defensive).
          switch (attachments.get(key)) {
            case (?_) {};
            case null {
              let att : DoctorHospitalAttachment = {
                doctorId = id;
                hospitalId = a.hospitalId;
                branchName = a.branchName;
                status = #pending;
                attachedAt = now;
              };
              attachments.add(key, att);
            };
          };
        };
      };
    };
    #ok(doc);
  };

  /// Bulk-register doctors from an HR form-table paste. Each row carries
  /// name, registration number, SHA PUID, branch name, and specialization.
  /// `hospitalId` is the hospital every row attaches to (doctors start
  /// attached to a hospital; independent doctors are deferred).
  ///
  /// Validation per row:
  ///   - required fields present (name, registrationNumber, shaPuid,
  ///     branchName, specialization all non-empty)
  ///   - registrationNumber is unique within the batch
  ///   - registrationNumber is not already in use by an existing doctor
  ///
  /// Valid rows register even if other rows fail; the result carries a
  /// per-row outcome plus registeredCount/failedCount totals.
  public func bulkRegisterDoctors(
    doctors : Map.Map<DoctorId, Doctor>,
    hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
    nextId : { var next : Nat },
    input : BulkDoctorRegistrationInput,
  ) : BulkDoctorRegistrationResult {
    // Validate the referenced hospital exists.
    switch (hospitals.get(input.hospitalId)) {
      case null {
        return {
          results = [];
          registeredCount = 0;
          failedCount = 0;
        };
      };
      case (?_) {};
    };
    // Collect existing registration numbers for the duplicate check.
    let existingRegNums = Array.fromIter(
      doctors.values().map(func(d : Doctor) : Text { d.registrationNumber }),
    );
    // Track registration numbers seen in this batch for intra-batch dupes.
    var batchRegNums : [Text] = [];
    var results : [BulkDoctorRowResult] = [];
    var registeredCount : Nat = 0;
    var failedCount : Nat = 0;
    var i : Nat = 0;
    for (row in input.rows.values()) {
      // Validate required fields are non-empty.
      let valid = row.name.size() > 0
        and row.registrationNumber.size() > 0
        and row.shaPuid.size() > 0
        and row.branchName.size() > 0
        and row.specialization.size() > 0;
      if (not valid) {
        results := results.concat(
          [{
            rowIndex = i;
            ok = false;
            doctorId = null;
            error = ?"missing required field(s)";
          }],
        );
        failedCount += 1;
        i += 1;
        // Still record the reg number so a later duplicate of THIS row is
        // caught as an intra-batch dupe (matches "first wins" semantics).
        batchRegNums := batchRegNums.concat([row.registrationNumber]);
        continue;
      };
      // Check intra-batch duplicate registration number.
      let inBatchDupe = Option.isSome(
        batchRegNums.find(
          func(n : Text) : Bool { n == row.registrationNumber },
        ),
      );
      // Check against existing doctors.
      let inExistingDupe = Option.isSome(
        existingRegNums.find(
          func(n : Text) : Bool { n == row.registrationNumber },
        ),
      );
      if (inBatchDupe or inExistingDupe) {
        results := results.concat(
          [{
            rowIndex = i;
            ok = false;
            doctorId = null;
            error = ?"duplicate registration number";
          }],
        );
        failedCount += 1;
        i += 1;
        batchRegNums := batchRegNums.concat([row.registrationNumber]);
        continue;
      };
      // Register the doctor.
      let id = nextId.next;
      nextId.next := id + 1;
      let doc : Doctor = {
        id;
        principal = null;
        name = row.name;
        registrationNumber = row.registrationNumber;
        hospitalId = input.hospitalId;
        branchName = ?row.branchName;
        hospitalIds = [input.hospitalId]; // bulk path attaches to one hospital only
        region = ""; // not collected in the bulk paste; defaults to empty
        specialization = row.specialization;
        verificationStatus = #pending;
        createdAt = Int.abs(Time.now());
        availability = null;
        shaPuid = ?row.shaPuid;
      };
      doctors.add(id, doc);
      results := results.concat(
        [{
          rowIndex = i;
          ok = true;
          doctorId = ?id;
          error = null;
        }],
      );
      registeredCount += 1;
      batchRegNums := batchRegNums.concat([row.registrationNumber]);
      i += 1;
    };
    {
      results;
      registeredCount;
      failedCount;
    };
  };

  /// Verify a doctor (admin only).
  public func verifyDoctor(
    doctors : Map.Map<DoctorId, Doctor>,
    doctorId : DoctorId,
  ) : Result<Doctor> {
    switch (doctors.get(doctorId)) {
      case null #err(#notFound);
      case (?d) {
        let updated : Doctor = { d with verificationStatus = #verified };
        doctors.add(doctorId, updated);
        #ok(updated);
      };
    };
  };

  /// Get a doctor by id.
  public func getDoctor(
    doctors : Map.Map<DoctorId, Doctor>,
    doctorId : DoctorId,
  ) : ?Doctor {
    doctors.get(doctorId);
  };

  /// Update a doctor's availability (isOnline, currentCallCount).
  public func setDoctorAvailability(
    doctors : Map.Map<DoctorId, Doctor>,
    doctorId : DoctorId,
    isOnline : Bool,
    currentCallCount : Nat,
  ) : Result<Doctor> {
    switch (doctors.get(doctorId)) {
      case null #err(#notFound);
      case (?d) {
        let avail : ?DoctorAvailability = ?{
          doctorId;
          isOnline;
          currentCallCount;
        };
        let updated : Doctor = { d with availability = avail };
        doctors.add(doctorId, updated);
        #ok(updated);
      };
    };
  };

  /// Get a doctor's availability snapshot.
  public func getDoctorAvailability(
    doctors : Map.Map<DoctorId, Doctor>,
    doctorId : DoctorId,
  ) : ?DoctorAvailability {
    switch (doctors.get(doctorId)) {
      case null null;
      case (?d) d.availability;
    };
  };

  /// Get a telemedicine call by id.
  public func getCall(
    calls : Map.Map<Common.CallId, TelemedicineCall>,
    callId : Common.CallId,
  ) : ?TelemedicineCall {
    calls.get(callId);
  };

  /// Save or update vitals on an existing telemedicine call.
  public func updateCallVitals(
    calls : Map.Map<Common.CallId, TelemedicineCall>,
    callId : Common.CallId,
    vitals : Common.Vitals,
  ) : Result<TelemedicineCall> {
    switch (calls.get(callId)) {
      case null #err(#notFound);
      case (?c) {
        let updated : TelemedicineCall = { c with vitals = ?vitals };
        calls.add(callId, updated);
        #ok(updated);
      };
    };
  };

  /// List all doctors (directory).
  public func listDoctors(
    doctors : Map.Map<DoctorId, Doctor>,
  ) : [Doctor] {
    Array.fromIter(doctors.values());
  };

  /// Get the number of cases a doctor has handled (cases whose `doctorId`
  /// matches the given doctor).
  public func getDoctorCaseCount(
    cases : Map.Map<Common.CaseId, CaseTypes.Case>,
    doctorId : DoctorId,
  ) : Nat {
    var count : Nat = 0;
    for ((_, c) in cases.entries()) {
      switch (c.doctorId) {
        case null {};
        case (?did) {
          if (did == doctorId) {
            count += 1;
          };
        };
      };
    };
    count;
  };

  /// List all doctors attached to a given hospital, with their availability
  /// status and case count (cases handled). For the hospital-perspective
  /// view so hospitals can see which of their doctors have been active.
  public func listDoctorsForHospital(
    doctors : Map.Map<DoctorId, Doctor>,
    cases : Map.Map<Common.CaseId, CaseTypes.Case>,
    hospitalId : Common.HospitalId,
  ) : [HospitalDoctorRow] {
    let allDoctors = Array.fromIter(doctors.values());
    let matched = allDoctors.filter(
      func(d : Doctor) : Bool { d.hospitalId == hospitalId },
    );
    let rows = matched.map(
      func(d : Doctor) : HospitalDoctorRow {
        let isOnline = switch (d.availability) {
          case null false;
          case (?a) a.isOnline;
        };
        let currentCallCount = switch (d.availability) {
          case null 0;
          case (?a) a.currentCallCount;
        };
        let casesHandled = getDoctorCaseCount(cases, d.id);
        {
          doctor = d;
          isOnline;
          currentCallCount;
          casesHandled;
        };
      },
    );
    rows;
  };

  /// Get the admin doctor panel: all doctors with name, specialization,
  /// hospitalId, branchName, verificationStatus, availability (isOnline,
  /// currentCallCount), and casesHandled count.
  public func getDoctorPanel(
    doctors : Map.Map<DoctorId, Doctor>,
    cases : Map.Map<Common.CaseId, CaseTypes.Case>,
  ) : [DoctorPanelRow] {
    Array.fromIter(doctors.values()).map(
      func(d : Doctor) : DoctorPanelRow {
        let casesHandled = getDoctorCaseCount(cases, d.id);
        { doctor = d; casesHandled };
      },
    );
  };

  /// Escalate a severe triage session to a human doctor.
  public func escalate(
    escalations : Map.Map<Nat, EscalationRequest>,
    nextId : { var next : Nat },
    triageSessionId : Common.TriageSessionId,
    patientId : Common.PatientId,
    doctorId : ?DoctorId,
    reason : Text,
  ) : Result<EscalationRequest> {
    let id = nextId.next;
    nextId.next := id + 1;
    let req : EscalationRequest = {
      id;
      triageSessionId;
      patientId;
      doctorId;
      reason;
      timestamp = Int.abs(Time.now());
      resolved = false;
    };
    escalations.add(id, req);
    #ok(req);
  };

  /// Start a telemedicine call. `hospitalId` is denormalized directly onto
  /// the call so both the doctor PUID (resolved via `doctorId`) and the
  /// hospital FID are captured on the treatment record without an extra
  /// lookup at claim-build time. When the caller passes `null`, the
  /// hospitalId is resolved from the doctor's `hospitalId` field.
  public func startCall(
    doctors : Map.Map<DoctorId, Doctor>,
    calls : Map.Map<Common.CallId, TelemedicineCall>,
    nextId : { var next : Nat },
    patientId : Common.PatientId,
    doctorId : DoctorId,
    hospitalId : ?Common.HospitalId,
    triageSessionId : ?Common.TriageSessionId,
    modality : TelemedicineTypes.CallModality,
  ) : Result<TelemedicineCall> {
    // Resolve the denormalized hospitalId: use the explicit argument when
    // supplied, otherwise fall back to the doctor's hospitalId.
    let resolvedHospitalId : ?Common.HospitalId = switch (hospitalId) {
      case (?h) ?h;
      case null {
        switch (doctors.get(doctorId)) {
          case null null;
          case (?d) ?d.hospitalId;
        };
      };
    };
    let id = nextId.next;
    nextId.next := id + 1;
    let now = Int.abs(Time.now());
    let call : TelemedicineCall = {
      id;
      patientId;
      doctorId;
      hospitalId = resolvedHospitalId;
      triageSessionId;
      modality;
      startedAt = now;
      endedAt = null;
      notes = "";
      vitals = null;
      diagnosisSummary = null;
      telemedicineClaimRef = null;
    };
    calls.add(id, call);
    #ok(call);
  };

  /// End a telemedicine call with notes.
  public func endCall(
    doctors : Map.Map<DoctorId, Doctor>,
    calls : Map.Map<Common.CallId, TelemedicineCall>,
    callId : Common.CallId,
    notes : Text,
  ) : Result<TelemedicineCall> {
    switch (calls.get(callId)) {
      case null #err(#notFound);
      case (?c) {
        let now = Int.abs(Time.now());
        let updated : TelemedicineCall = {
          c with
          endedAt = ?now;
          notes;
        };
        calls.add(callId, updated);
        // Decrement the doctor's current call count if available.
        switch (doctors.get(c.doctorId)) {
          case null {};
          case (?d) {
            switch (d.availability) {
              case null {};
              case (?a) {
                let newCount = if (a.currentCallCount > 0) { a.currentCallCount - 1 } else { 0 };
                let updatedAvail : DoctorAvailability = { a with currentCallCount = newCount };
                doctors.add(c.doctorId, { d with availability = ?updatedAvail });
              };
            };
          };
        };
        #ok(updated);
      };
    };
  };

  /// Complete a telemedicine visit: end the call with notes, then — when
  /// the patient is SHA-covered (eligibility check returns #eligible) —
  /// trigger `submitTelemedicineClaim` to generate and submit the SHA
  /// claim from the visit data. Returns the ended call plus the optional
  /// telemedicine claim result. When the patient is not SHA-covered, the
  /// claim result is null and only the ended call is returned.
  ///
  /// `submitTelemedicine` is an injected async function (the
  /// `submitTelemedicineClaim` lib function bound to the canister's state)
  /// so this module stays decoupled from SHA claims storage. `isEligible`
  /// is an injected sync function (the eligibility check bound to the
  /// canister's patient + eligibility cache state) so the SHA-covered gate
  /// is a pure read.
  public func completeVisit(
    doctors : Map.Map<DoctorId, Doctor>,
    calls : Map.Map<Common.CallId, TelemedicineCall>,
    callId : Common.CallId,
    notes : Text,
    isEligible : (Common.PatientId) -> Bool,
    submitTelemedicine : (TelemedicineTypes.TelemedicineClaimInput) -> async TelemedicineTypes.Result<TelemedicineTypes.TelemedicineClaimResult>,
    claimInput : TelemedicineTypes.TelemedicineClaimInput,
  ) : async Result<{ call : TelemedicineCall; claimResult : ?TelemedicineTypes.TelemedicineClaimResult }> {
    // End the call first.
    let endedCall = switch (endCall(doctors, calls, callId, notes)) {
      case (#err e) return #err(e);
      case (#ok c) c;
    };
    // Gate: only trigger the claim when the patient is SHA-covered.
    if (not isEligible(endedCall.patientId)) {
      return #ok({ call = endedCall; claimResult = null });
    };
    // Submit the telemedicine claim. The claim input carries the call id,
    // patient, doctor, hospital, diagnoses, procedures, prescriptions, and
    // total billing; the SHA claims lib builds the FHIR R4 bundle and
    // stamps `telemedicineClaimRef` on the call record.
    let claimResult = switch (await submitTelemedicine(claimInput)) {
      case (#ok r) ?r;
      case (#err _) null;
    };
    // Re-read the call so the returned record reflects the stamped
    // `telemedicineClaimRef` (the SHA claims lib updates the call in
    // place).
    let finalCall = switch (calls.get(callId)) {
      case null endedCall;
      case (?c) c;
    };
    #ok({ call = finalCall; claimResult });
  };

  /// Add a prescription from a call. Maps the medication name to the
  /// nearest SHA-approved drug formulary code via the existing intervention
  /// codes table (lib/hie.mo listInterventionCodes): the intervention code
  /// whose `shaDescription` (or `localServiceName`) best matches the
  /// prescription medication name (case-insensitive substring) is stamped
  /// onto `shaInterventionCode`. Null when no intervention code matches.
  public func addPrescription(
    prescriptions : Map.Map<Common.PrescriptionId, Prescription>,
    interventionCodes : Map.Map<Nat, HieTypes.InterventionCode>,
    nextId : { var next : Nat },
    callId : Common.CallId,
    patientId : Common.PatientId,
    doctorId : DoctorId,
    medication : Text,
    dosage : Text,
    instructions : Text,
  ) : Result<Prescription> {
    let id = nextId.next;
    nextId.next := id + 1;
    let shaInterventionCode = mapMedicationToInterventionCode(interventionCodes, medication);
    let p : Prescription = {
      id;
      callId;
      patientId;
      doctorId;
      medication;
      dosage;
      instructions;
      createdAt = Int.abs(Time.now());
      shaInterventionCode;
    };
    prescriptions.add(id, p);
    #ok(p);
  };

  /// Map a prescription medication name to the nearest SHA-approved drug
  /// formulary code. Searches the existing intervention codes table
  /// (lib/hie.mo listInterventionCodes) for the entry whose
  /// `shaDescription` or `localServiceName` best matches the medication
  /// name (case-insensitive substring). Returns the matched `shaCode` or
  /// null when no intervention code matches. The match prefers the
  /// description field (the SHA-side label) and falls back to the local
  /// service name so both the canonical SHA label and the platform's
  /// local service alias are considered.
  public func mapMedicationToInterventionCode(
    interventionCodes : Map.Map<Nat, HieTypes.InterventionCode>,
    medication : Text,
  ) : ?Text {
    if (medication == "") return null;
    let medLower = medication.toLower();
    let all = HieLib.listInterventionCodes(interventionCodes);
    // First pass: exact description match (case-insensitive).
    let exact = all.find(func(ic : HieTypes.InterventionCode) : Bool {
      ic.shaDescription.toLower() == medLower or ic.localServiceName.toLower() == medLower;
    });
    switch (exact) {
      case (?ic) return ?ic.shaCode;
      case null {};
    };
    // Second pass: description contains medication name (or vice versa).
    let contains = all.find(func(ic : HieTypes.InterventionCode) : Bool {
      let descLower = ic.shaDescription.toLower();
      let localLower = ic.localServiceName.toLower();
      descLower.contains(#text medLower) or medLower.contains(#text descLower)
        or localLower.contains(#text medLower) or medLower.contains(#text localLower);
    });
    switch (contains) {
      case (?ic) ?ic.shaCode;
      case null null;
    };
  };

  /// List prescriptions for a patient.
  public func listPrescriptionsForPatient(
    prescriptions : Map.Map<Common.PrescriptionId, Prescription>,
    patientId : Common.PatientId,
  ) : [Prescription] {
    let allPrescriptions = Array.fromIter(prescriptions.values());
    let matched = allPrescriptions.filter(
      func(p : Prescription) : Bool { p.patientId == patientId },
    );
    matched.map(
      func(p : Prescription) : Prescription { p },
    );
  };

  /// Rank verified doctors for a triage session that needs human escalation.
  /// Ranking criteria (in order):
  ///   1. Specialization match against `preferredSpecialization` (or any of
  ///      the `triageConditions` labels) — exact match ranks first.
  ///   2. Lowest current call count (free doctors first).
  ///   3. Online doctors preferred.
  /// Revenue/profitability is NEVER part of the ranking.
  public func rankDoctorCandidates(
    doctors : Map.Map<DoctorId, Doctor>,
    input : AllocateDoctorInput,
  ) : [RankedCandidate] {
    let all = Array.fromIter(doctors.values());
    let verified = all.filter(func(d) {
      d.verificationStatus == #verified;
    });
    let preferred = switch (input.preferredSpecialization) {
      case null "";
      case (?s) s;
    };
    let conditions = switch (input.triageConditions) {
      case null [];
      case (?cs) cs;
    };
    let ranked = verified.map(
      func(d : Doctor) : RankedCandidate {
        let specMatches = (preferred.size() > 0 and Text.equal(d.specialization, preferred))
          or conditions.any(func(c) { Text.equal(c, d.specialization) });
        let callCount = switch (d.availability) {
          case null 0;
          case (?a) a.currentCallCount;
        };
        let isOnline = switch (d.availability) {
          case null false;
          case (?a) a.isOnline;
        };
        // Lower score = better rank. Specialization match gives a big bonus.
        let score : Nat = (if (specMatches) { 0 } else { 1_000_000 })
          + callCount * 100
          + (if (isOnline) { 0 } else { 50 });
        let rationale = if (specMatches) {
          "Specialization matches suspected condition: " # d.specialization
          # "; current call load: " # callCount.toText()
          # (if (isOnline) { "; online" } else { "; offline" });
        } else {
          "No specialization match; current call load: " # callCount.toText()
          # (if (isOnline) { "; online" } else { "; offline" });
        };
        { doctor = d; rank = score; matchRationale = rationale };
      },
    );
    let sorted = ranked.sort(func(a, b) {
      Nat.compare(a.rank, b.rank);
    });
    // Re-assign 1-based ranks after sorting.
    sorted.mapEntries(
      func(r : RankedCandidate, i : Nat) : RankedCandidate {
        { r with rank = i + 1 };
      },
    );
  };

  /// Allocate the next available verified doctor (pure ranking pass).
  /// Returns the top 2-3 ranked candidates so the frontend can show a
  /// shortlist. Does NOT open a call here — the caller picks one and
  /// invokes `startTelemedicineCall`.
  public func allocateNextAvailableDoctor(
    doctors : Map.Map<DoctorId, Doctor>,
    calls : Map.Map<Common.CallId, TelemedicineCall>,
    nextCallId : { var next : Nat },
    input : AllocateDoctorInput,
  ) : [RankedCandidate] {
    ignore (calls, nextCallId);
    let ranked = rankDoctorCandidates(doctors, input);
    Array.tabulate(
      Nat.min(3, ranked.size()),
      func(i) { ranked[i] },
    );
  };

  // ---------------------------------------------------------------------------
  // Doctor-hospital attachment operations (multi-hospital model)
  // ---------------------------------------------------------------------------

  /// Attach a doctor to a hospital. Creates a new attachment entry in the
  /// attachment map keyed by (doctorId, hospitalId). The attachment starts in
  /// `#pending` status; the hospital verifies it via
  /// `verifyDoctorAttachment`. The doctor's `hospitalIds` array is updated
  /// to include the new hospital (appended if not already present). The
  /// primary `hospitalId` field is NEVER changed by this operation — only
  /// the attachment map and the `hospitalIds` array are mutated.
  /// Returns `#err(#alreadyExists)` if the attachment already exists,
  /// `#err(#notFound)` if the doctor or hospital does not exist.
  public func attachDoctorToHospital(
    doctors : Map.Map<DoctorId, Doctor>,
    hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
    attachments : Map.Map<AttachmentKey, DoctorHospitalAttachment>,
    doctorId : DoctorId,
    input : DoctorAttachmentInput,
  ) : Result<()> {
    // The doctor must exist.
    let doc = switch (doctors.get(doctorId)) {
      case null return #err(#notFound);
      case (?d) d;
    };
    // The hospital must exist.
    switch (hospitals.get(input.hospitalId)) {
      case null return #err(#notFound);
      case (?_) {};
    };
    let key : AttachmentKey = { doctorId; hospitalId = input.hospitalId };
    // Prevent duplicate attachments.
    switch (attachments.get(key)) {
      case (?_) return #err(#alreadyExists);
      case null {};
    };
    let now = Int.abs(Time.now());
    let att : DoctorHospitalAttachment = {
      doctorId;
      hospitalId = input.hospitalId;
      branchName = input.branchName;
      status = #pending;
      attachedAt = now;
    };
    attachments.add(key, att);
    // Append the hospitalId to the doctor's hospitalIds if not present.
    let alreadyListed = Option.isSome(
      Array.fromIter(doc.hospitalIds.values()).find(
        func(h : Common.HospitalId) : Bool { h == input.hospitalId },
      ),
    );
    if (not alreadyListed) {
      let newHospitalIds = doc.hospitalIds.concat([input.hospitalId]);
      doctors.add(doctorId, { doc with hospitalIds = newHospitalIds });
    };
    #ok(());
  };

  /// Detach a doctor from a hospital. Removes the attachment entry from the
  /// attachment map and removes the hospitalId from the doctor's
  /// `hospitalIds` array. The primary `hospitalId` field is NEVER removed
  /// even if it matches — detaching the primary hospital is a no-op that
  /// returns `#err(#invalidInput)` (use the primary-hospital reassignment
  /// path, not detach, to change a doctor's primary hospital).
  /// Returns `#err(#notFound)` if the attachment does not exist.
  public func detachDoctorFromHospital(
    doctors : Map.Map<DoctorId, Doctor>,
    attachments : Map.Map<AttachmentKey, DoctorHospitalAttachment>,
    doctorId : DoctorId,
    hospitalId : Common.HospitalId,
  ) : Result<()> {
    // Reject detaching the doctor's primary hospital — use the primary
    // reassignment path instead.
    let doc = switch (doctors.get(doctorId)) {
      case null return #err(#notFound);
      case (?d) d;
    };
    if (doc.hospitalId == hospitalId) {
      return #err(#invalidInput);
    };
    let key : AttachmentKey = { doctorId; hospitalId };
    // The attachment must exist.
    switch (attachments.get(key)) {
      case null return #err(#notFound);
      case (?_) {};
    };
    // Remove the attachment entry.
    attachments.remove(key);
    // Remove the hospitalId from the doctor's hospitalIds array. The
    // primary hospitalId is never removed (guarded above).
    let newHospitalIds = Array.fromIter(doc.hospitalIds.values()).filter(
      func(h : Common.HospitalId) : Bool { h != hospitalId },
    );
    doctors.add(doctorId, { doc with hospitalIds = newHospitalIds });
    #ok(());
  };

  /// Verify a doctor's attachment to a hospital. Sets the attachment's
  /// status to `#verified`. This is the per-attachment verification a
  /// hospital performs on doctors attached to it, independent of the
  /// doctor's primary `verificationStatus`. Returns `#err(#notFound)` if
  /// the attachment does not exist.
  public func verifyDoctorAttachment(
    attachments : Map.Map<AttachmentKey, DoctorHospitalAttachment>,
    doctorId : DoctorId,
    hospitalId : Common.HospitalId,
  ) : Result<DoctorHospitalAttachment> {
    let key : AttachmentKey = { doctorId; hospitalId };
    switch (attachments.get(key)) {
      case null #err(#notFound);
      case (?att) {
        let updated : DoctorHospitalAttachment = { att with status = #verified };
        attachments.add(key, updated);
        #ok(updated);
      };
    };
  };

  /// List all hospital attachments for a doctor. Returns the attachment
  /// entries from the attachment map for the given doctorId, including the
  /// primary hospital attachment (which is also stored in the attachment
  /// map at registration time so the listing is uniform). The order is
  /// unspecified; callers that need the primary first should sort by
  /// `attachedAt` ascending or match against the doctor's `hospitalId`.
  public func listDoctorAttachments(
    attachments : Map.Map<AttachmentKey, DoctorHospitalAttachment>,
    doctorId : DoctorId,
  ) : [DoctorHospitalAttachment] {
    let all = Array.fromIter(attachments.values());
    all.filter(
      func(a : DoctorHospitalAttachment) : Bool { a.doctorId == doctorId },
    );
  };

  /// List all doctors attached to a given hospital across BOTH the primary
  /// `hospitalId` field AND the attachment map. This is the extended
  /// hospital-perspective view that returns doctors attached via any
  /// attachment entry (primary or additional), not only those whose primary
  /// `hospitalId` matches. Returns the full Doctor records (not
  /// HospitalDoctorRow) so the caller can compose the row shape with
  /// availability/case-count data as needed. Deduplicates so a doctor
  /// attached via both primary and an additional entry appears once.
  public func listDoctorsForHospitalExtended(
    doctors : Map.Map<DoctorId, Doctor>,
    attachments : Map.Map<AttachmentKey, DoctorHospitalAttachment>,
    hospitalId : Common.HospitalId,
  ) : [Doctor] {
    // Collect doctorIds that have an attachment entry for this hospital.
    let attachedIds = Array.fromIter(attachments.entries()).filter(
      func(entry : (AttachmentKey, DoctorHospitalAttachment)) : Bool {
        entry.0.hospitalId == hospitalId;
      },
    ).map(
      func(entry : (AttachmentKey, DoctorHospitalAttachment)) : DoctorId {
        entry.0.doctorId;
      },
    );
    // Walk all doctors; include those whose primary hospitalId matches OR
    // who appear in the attachedIds set. Deduplicate by doctorId (a doctor
    // attached via both primary and an additional entry appears once).
    var seen : [DoctorId] = [];
    var result : [Doctor] = [];
    for ((_, d) in doctors.entries()) {
      let isPrimary = d.hospitalId == hospitalId;
      let isAttached = Option.isSome(
        attachedIds.find(func(id : DoctorId) : Bool { id == d.id }),
      );
      if (isPrimary or isAttached) {
        let alreadySeen = Option.isSome(
          seen.find(func(id : DoctorId) : Bool { id == d.id }),
        );
        if (not alreadySeen) {
          seen := seen.concat([d.id]);
          result := result.concat([d]);
        };
      };
    };
    result;
  };
};
