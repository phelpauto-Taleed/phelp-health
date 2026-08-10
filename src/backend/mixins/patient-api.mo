// Patient API mixin — patient profile lifecycle.
//
// Exposes the public patient endpoints. State (patients map, principal index,
// id counter, and platform access-control state) is injected from main.mo.
//
// Authorization model:
//   - patientSignup: any non-anonymous authenticated caller (creates the
//     caller's own profile).
//   - completePatientProfile / updatePatientProfile: caller must be the
//     patient identified by `patientId` (matched via patientsByPrincipal)
//     or an admin.
//   - getPatient: any authenticated caller (directory lookup).
//   - getMyPatientProfile: caller's own profile (matched via principal).
//   - listPatients: admin only.
//   - addDependent / updateDependent / removeDependent / listDependents:
//     caller must be the patient or an admin (patientIsPatientOrAdmin gate).

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import PatientTypes "../types/patient";
import PatientLib "../lib/patient";

mixin (
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  patientsByPrincipal : Map.Map<Principal, Common.PatientId>,
  nextPatientId : { var next : Nat },
  accessControlState : AccessControl.AccessControlState,
) {
  /// Phase 1 signup: phone OTP-verified + name.
  public shared ({ caller }) func patientSignup(
    input : PatientTypes.PatientSignupInput,
  ) : async PatientTypes.Result<PatientTypes.Patient> {
    if (caller.isAnonymous()) {
      Runtime.trap("patientSignup: anonymous callers are not allowed");
    };
    PatientLib.signup(patients, patientsByPrincipal, nextPatientId, caller, input);
  };

  /// Phase 2 profile completion: national ID/passport, dependents, SHA.
  /// Caller must be the patient or an admin.
  public shared ({ caller }) func completePatientProfile(
    patientId : Common.PatientId,
    input : PatientTypes.ProfileCompletionInput,
  ) : async PatientTypes.Result<PatientTypes.Patient> {
    if (not patientIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("completePatientProfile: caller is not the patient or an admin");
    };
    PatientLib.completeProfile(patients, patientId, input);
  };

  /// Update patient profile. Caller must be the patient or an admin.
  public shared ({ caller }) func updatePatientProfile(
    patientId : Common.PatientId,
    input : PatientTypes.PatientUpdateInput,
  ) : async PatientTypes.Result<PatientTypes.Patient> {
    if (not patientIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("updatePatientProfile: caller is not the patient or an admin");
    };
    PatientLib.updateProfile(patients, patientId, input);
  };

  /// Get a patient by id.
  public query func getPatient(
    patientId : Common.PatientId,
  ) : async ?PatientTypes.Patient {
    PatientLib.getPatient(patients, patientId);
  };

  /// Get the caller's own patient profile.
  public query ({ caller }) func getMyPatientProfile() : async ?PatientTypes.Patient {
    PatientLib.getPatientByPrincipal(patientsByPrincipal, patients, caller);
  };

  /// List all patients (admin only).
  public query ({ caller }) func listPatients() : async [PatientTypes.Patient] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listPatients: admin only");
    };
    PatientLib.listPatients(patients);
  };

  /// Add a new dependent to the caller's patient profile. Caller must be
  /// the patient or an admin. Returns the updated patient.
  public shared ({ caller }) func addDependent(
    patientId : Common.PatientId,
    input : PatientTypes.DependentInput,
  ) : async PatientTypes.Result<PatientTypes.Patient> {
    if (not patientIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("addDependent: caller is not the patient or an admin");
    };
    PatientLib.addDependent(patients, patientId, input);
  };

  /// Update an existing dependent by id. Caller must be the patient or an
  /// admin. Returns the updated patient.
  public shared ({ caller }) func updateDependent(
    patientId : Common.PatientId,
    dependentId : Nat,
    input : PatientTypes.DependentUpdateInput,
  ) : async PatientTypes.Result<PatientTypes.Patient> {
    if (not patientIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("updateDependent: caller is not the patient or an admin");
    };
    PatientLib.updateDependent(patients, patientId, dependentId, input);
  };

  /// Remove a dependent by id. Caller must be the patient or an admin.
  /// Returns the updated patient.
  public shared ({ caller }) func removeDependent(
    patientId : Common.PatientId,
    dependentId : Nat,
  ) : async PatientTypes.Result<PatientTypes.Patient> {
    if (not patientIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("removeDependent: caller is not the patient or an admin");
    };
    PatientLib.removeDependent(patients, patientId, dependentId);
  };

  /// List the dependents of a patient. Caller must be the patient or an
  /// admin. Query method.
  public query ({ caller }) func listDependents(
    patientId : Common.PatientId,
  ) : async PatientTypes.Result<[Common.Dependent]> {
    if (not patientIsPatientOrAdmin(caller, patientId)) {
      Runtime.trap("listDependents: caller is not the patient or an admin");
    };
    PatientLib.listDependents(patients, patientId);
  };

  // --- Authorization helper ---

  /// True if the caller is the patient identified by `patientId` (matched
  /// via patientsByPrincipal) or an admin.
  ///
  /// CRITICAL ordering: check the principal index FIRST and short-circuit to
  /// true on a match. AccessControl.isAdmin traps on unregistered principals,
  /// so calling it for a patient who is not also an admin would trap. Only
  /// fall back to isAdmin when the caller is not found in patientsByPrincipal
  /// (i.e. a non-patient caller that may be an admin).
  func patientIsPatientOrAdmin(
    caller : Principal,
    patientId : Common.PatientId,
  ) : Bool {
    switch (patientsByPrincipal.get(caller)) {
      case (?callerPatientId) {
        // Caller is a registered patient — short-circuit on id match.
        // Do NOT fall through to isAdmin here: a patient who is not an admin
        // would cause isAdmin to trap on their principal.
        callerPatientId == patientId;
      };
      case null {
        // Caller is not a registered patient — may still be an admin.
        AccessControl.isAdmin(accessControlState, caller);
      };
    };
  };
};
