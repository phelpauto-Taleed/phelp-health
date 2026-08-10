import Array "mo:core/Array";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Time "mo:core/Time";

import Common "../types/common";
import PatientTypes "../types/patient";

module {
  public type Patient = PatientTypes.Patient;
  public type PatientId = PatientTypes.PatientId;
  public type Dependent = Common.Dependent;
  public type Result<T> = PatientTypes.Result<T>;

  /// Normalize a relationship string to one of spouse/child/parent/other.
  func normalizeRelationship(raw : Text) : Text {
    let lowered = raw.toLower();
    if (lowered == "spouse" or lowered == "husband" or lowered == "wife") { "spouse" }
    else if (lowered == "child" or lowered == "son" or lowered == "daughter") { "child" }
    else if (lowered == "parent" or lowered == "mother" or lowered == "father") { "parent" }
    else { "other" };
  };

  /// Normalize a gender string to one of male/female/other.
  func normalizeGender(raw : Text) : Text {
    let lowered = raw.toLower();
    if (lowered == "male" or lowered == "m") { "male" }
    else if (lowered == "female" or lowered == "f") { "female" }
    else { "other" };
  };

  /// Register a new patient (Phase 1: phone OTP + name). Returns
  /// `#err(#alreadyExists)` if the caller's principal is already registered.
  public func signup(
    patients : Map.Map<PatientId, Patient>,
    byPrincipal : Map.Map<Principal, PatientId>,
    nextId : { var next : Nat },
    caller : Principal,
    input : PatientTypes.PatientSignupInput,
  ) : Result<Patient> {
    if (byPrincipal.get(caller) != null) {
      return #err(#alreadyExists);
    };
    let patientId = nextId.next;
    nextId.next := patientId + 1;
    let now = Time.now().toNat();
    let patient : Patient = {
      id = patientId;
      principal = caller;
      phone = input.phone;
      name = input.name;
      nationalId = null;
      passportNumber = null;
      dependents = [];
      sha = null;
      onboardingPhase = #phase1;
      photoMetadata = null;
      photoEmbeddings = [];
      createdAt = now;
      updatedAt = now;
    };
    patients.add(patientId, patient);
    byPrincipal.add(caller, patientId);
    #ok(patient);
  };

  /// Complete Phase 2 profile (national ID/passport, dependents, SHA).
  /// Returns `#err(#notFound)` if the patient does not exist.
  public func completeProfile(
    patients : Map.Map<PatientId, Patient>,
    patientId : PatientId,
    input : PatientTypes.ProfileCompletionInput,
  ) : Result<Patient> {
    switch (patients.get(patientId)) {
      case null { #err(#notFound) };
      case (?patient) {
        let updatedPatient : Patient = {
          patient with
          nationalId = input.nationalId;
          passportNumber = input.passportNumber;
          dependents = input.dependents;
          sha = input.sha;
          onboardingPhase = #phase2;
          updatedAt = Time.now().toNat();
        };
        patients.add(patientId, updatedPatient);
        #ok(updatedPatient);
      };
    };
  };

  /// Update an existing patient profile. Omitted (`null`) fields preserve
  /// the existing value. Returns `#err(#notFound)` if the patient does
  /// not exist. Dependents are NOT mutated here — they are managed only
  /// via the dedicated dependent endpoints.
  public func updateProfile(
    patients : Map.Map<PatientId, Patient>,
    patientId : PatientId,
    input : PatientTypes.PatientUpdateInput,
  ) : Result<Patient> {
    switch (patients.get(patientId)) {
      case null { #err(#notFound) };
      case (?patient) {
        let updatedPatient : Patient = {
          patient with
          name = switch (input.name) { case (?n) { n }; case null { patient.name } };
          nationalId = switch (input.nationalId) { case (?v) { ?v }; case null { patient.nationalId } };
          passportNumber = switch (input.passportNumber) { case (?v) { ?v }; case null { patient.passportNumber } };
          sha = switch (input.sha) { case (?v) { ?v }; case null { patient.sha } };
          updatedAt = Time.now().toNat();
        };
        patients.add(patientId, updatedPatient);
        #ok(updatedPatient);
      };
    };
  };

  /// Get a patient by id.
  public func getPatient(
    patients : Map.Map<PatientId, Patient>,
    patientId : PatientId,
  ) : ?Patient {
    patients.get(patientId);
  };

  /// Get a patient by their principal.
  public func getPatientByPrincipal(
    byPrincipal : Map.Map<Principal, PatientId>,
    patients : Map.Map<PatientId, Patient>,
    principal : Principal,
  ) : ?Patient {
    switch (byPrincipal.get(principal)) {
      case null { null };
      case (?patientId) { patients.get(patientId) };
    };
  };

  /// List all patients.
  public func listPatients(
    patients : Map.Map<PatientId, Patient>,
  ) : [Patient] {
    patients.entries().map(func(_, patient) = patient).toArray();
  };

  /// Compute the next dependent id for a patient using a max-id + 1
  /// approach so that removed dependent ids are never reused (no
  /// size()+1 collision). Returns 1 when the patient has no dependents.
  func nextDependentId(dependents : [Dependent]) : Nat {
    if (dependents.size() == 0) { return 1 };
    var maxId : Nat = 0;
    for (dep in dependents.vals()) {
      if (dep.id > maxId) { maxId := dep.id };
    };
    maxId + 1;
  };

  /// Add a new dependent to a patient's profile. The dependent id is
  /// assigned via nextDependentId (max existing id + 1), so removed ids
  /// are never reused. Returns the updated patient.
  public func addDependent(
    patients : Map.Map<PatientId, Patient>,
    patientId : PatientId,
    input : PatientTypes.DependentInput,
  ) : Result<Patient> {
    switch (patients.get(patientId)) {
      case null { #err(#notFound) };
      case (?patient) {
        let newId = nextDependentId(patient.dependents);
        let dependent : Dependent = {
          id = newId;
          name = input.name;
          relationship = normalizeRelationship(input.relationship);
          nationalId = input.nationalId;
          birthDate = input.birthDate;
          gender = normalizeGender(input.gender);
          phone = input.phone;
        };
        let updatedPatient : Patient = {
          patient with
          dependents = patient.dependents.concat([dependent]);
          updatedAt = Time.now().toNat();
        };
        patients.add(patientId, updatedPatient);
        #ok(updatedPatient);
      };
    };
  };

  /// Update an existing dependent in place by id. Omitted (`null`) fields
  /// preserve the existing value. Returns `#err(#notFound)` if the patient
  /// or the dependent does not exist.
  public func updateDependent(
    patients : Map.Map<PatientId, Patient>,
    patientId : PatientId,
    dependentId : Nat,
    input : PatientTypes.DependentUpdateInput,
  ) : Result<Patient> {
    switch (patients.get(patientId)) {
      case null { #err(#notFound) };
      case (?patient) {
        let updatedDependents = patient.dependents.map(
          func(dep : Dependent) : Dependent {
            if (dep.id != dependentId) { dep } else {
              {
                dep with
                name = switch (input.name) { case (?v) { v }; case null { dep.name } };
                relationship = switch (input.relationship) {
                  case (?v) { normalizeRelationship(v) };
                  case null { dep.relationship };
                };
                birthDate = switch (input.birthDate) {
                  case (?v) { ?v };
                  case null { dep.birthDate };
                };
                gender = switch (input.gender) {
                  case (?v) { normalizeGender(v) };
                  case null { dep.gender };
                };
                phone = switch (input.phone) { case (?v) { ?v }; case null { dep.phone } };
                nationalId = switch (input.nationalId) {
                  case (?v) { ?v };
                  case null { dep.nationalId };
                };
              };
            };
          },
        );
        let found = updatedDependents.find(func(dep : Dependent) : Bool { dep.id == dependentId });
        switch (found) {
          case null { #err(#notFound) };
          case (?_) {
            let updatedPatient : Patient = {
              patient with
              dependents = updatedDependents;
              updatedAt = Time.now().toNat();
            };
            patients.add(patientId, updatedPatient);
            #ok(updatedPatient);
          };
        };
      };
    };
  };

  /// Remove a dependent by id. Returns `#err(#notFound)` if the patient
  /// does not exist. Removing a non-existent dependent is idempotent
  /// (returns the patient unchanged).
  public func removeDependent(
    patients : Map.Map<PatientId, Patient>,
    patientId : PatientId,
    dependentId : Nat,
  ) : Result<Patient> {
    switch (patients.get(patientId)) {
      case null { #err(#notFound) };
      case (?patient) {
        let updatedDependents = patient.dependents.filter(
          func(dep : Dependent) : Bool { dep.id != dependentId },
        );
        let updatedPatient : Patient = {
          patient with
          dependents = updatedDependents;
          updatedAt = Time.now().toNat();
        };
        patients.add(patientId, updatedPatient);
        #ok(updatedPatient);
      };
    };
  };

  /// List the dependents of a patient. Returns `#err(#notFound)` if the
  /// patient does not exist.
  public func listDependents(
    patients : Map.Map<PatientId, Patient>,
    patientId : PatientId,
  ) : Result<[Dependent]> {
    switch (patients.get(patientId)) {
      case null { #err(#notFound) };
      case (?patient) { #ok(patient.dependents) };
    };
  };
};
