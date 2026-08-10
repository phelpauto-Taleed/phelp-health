// Hospital Emergency Facial Recognition Admission public API mixin.
//
// Exposes the emergency admission / unconscious patient scan, profile photo
// storage, fast-track emergency admission, and optional biometric
// confirmation as public canister methods. State (patients map, AccessControl
// state, audit log + counter, HTTP outcall transform) is injected from
// main.mo.
//
// Authorization model:
//   - storePatientPhoto: caller must be the patient (matched via the
//     patient record's `principal` field) or an admin.
//   - getPatientPhoto: any authenticated caller (rendering on ID badge /
//     profile / encounter summaries).
//   - emergencyFacialLookup: any authenticated non-anonymous caller
//     (hospital triage staff). The operator context (PUID + MFL code) is
//     captured in the payload and stamped on the audit log.
//   - fastTrackEmergencyAdmission: any authenticated non-anonymous caller
//     (hospital triage staff).
//   - biometricConfirmation: any authenticated non-anonymous caller
//     (hospital / pharmacy staff).
//
// Every emergency facial lookup and biometric confirmation event is logged
// via the existing compliance AuditLogEntry + recordAuditEntry pattern with
// the operator PUID, Facility MFL Code, and timestamp for strict medical
// data privacy and audit compliance under Kenya's Digital Health Act.

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";
import OutCall "mo:caffeineai-http-outcalls/outcall";

import Common "../types/common";
import PatientTypes "../types/patient";
import EmergencyAdmissionTypes "../types/emergency-admission";
import PatientPhotoTypes "../types/patient-photo";
import ComplianceTypes "../types/compliance";
import EmergencyAdmissionLib "../lib/emergency-admission";

mixin (
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  accessControlState : AccessControl.AccessControlState,
  auditLog : Map.Map<Nat, ComplianceTypes.AuditLogEntry>,
  auditNext : { var next : Nat },
  transform : OutCall.Transform,
) {
  /// Reject anonymous callers. Emergency facial lookup, fast-track
  /// admission, and biometric confirmation are open to any signed-in
  /// hospital / pharmacy staff member — the only requirement is a
  /// non-anonymous caller principal. Traps with a clear message so the
  /// frontend can surface a sign-in prompt.
  func requireEmergencySignedIn(caller : Principal) {
    if (caller.isAnonymous()) {
      Runtime.trap("Sign in required for emergency admission actions");
    };
  };

  /// True if the caller is the patient identified by `patientId` (matched
  /// via the patient record's `principal` field) or an admin. Used by
  /// storePatientPhoto so a patient can upload their own profile photo
  /// and an admin can upload on a patient's behalf.
  func isPatientOrAdmin(caller : Principal, patientId : Common.PatientId) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (patients.get(patientId)) {
      case null false;
      case (?p) Principal.equal(p.principal, caller);
    };
  };

  /// Store a patient profile photo. Caller must be the patient or an admin.
  /// The frontend captures the photo (camera capture or file upload),
  /// uploads the bytes to object storage via ExternalBlob.fromBytes, and
  /// submits the metadata + derived embedding so the backend persists them
  /// on the patient record keyed by PatientId.
  public shared ({ caller }) func storePatientPhoto(
    patientId : Common.PatientId,
    input : PatientPhotoTypes.StorePhotoInput,
  ) : async PatientTypes.Result<PatientTypes.Patient> {
    if (not isPatientOrAdmin(caller, patientId)) {
      return #err(#forbidden);
    };
    EmergencyAdmissionLib.storePhoto(patients, patientId, input);
  };

  /// Retrieve a patient profile photo URL/metadata for rendering on the
  /// patient ID badge, profile view, and hospital encounter summaries.
  /// Returns null when the patient has no stored profile photo.
  public query func getPatientPhoto(
    patientId : Common.PatientId,
  ) : async ?PatientPhotoTypes.PhotoMetadata {
    EmergencyAdmissionLib.getPhoto(patients, patientId);
  };

  /// Emergency facial lookup: accept a captured face embedding + operator
  /// context (Practitioner ID/PUID, Facility MFL Code), invoke a
  /// face-matching AI service via the http-outcalls extension to compare
  /// against registered patient photo embeddings, return the best match
  /// with confidence score and the matched patient's critical health file
  /// (Full Name, CR-ID/SHA Number, Emergency Contacts, Blood Type,
  /// Allergies/Chronic Conditions, Pre-Authorizations, Next of Kin) when
  /// confidence > 85%.
  public shared ({ caller }) func emergencyFacialLookup(
    input : EmergencyAdmissionTypes.FacialLookupInput,
  ) : async EmergencyAdmissionTypes.FacialLookupResult {
    requireEmergencySignedIn(caller);
    await EmergencyAdmissionLib.emergencyFacialLookup(
      patients, auditLog, auditNext, input, transform,
    );
  };

  /// Fast-Track Emergency Admission: generate an HL7 FHIR Encounter bundle
  /// (type Emergency) for the matched patient identity using the new
  /// buildEmergencyEncounter builder in lib/fhir.mo, and admit the patient
  /// into the hospital EMR record.
  public shared ({ caller }) func fastTrackEmergencyAdmission(
    input : EmergencyAdmissionTypes.FastTrackAdmissionInput,
  ) : async EmergencyAdmissionTypes.Result<EmergencyAdmissionTypes.FastTrackAdmissionResult> {
    requireEmergencySignedIn(caller);
    EmergencyAdmissionLib.fastTrackAdmission(
      patients, auditLog, auditNext, input,
    );
  };

  /// Optional biometric confirmation at a hospital or pharmacy: verify a
  /// patient's identity via camera-based face-match against their stored
  /// profile photo before sensitive actions, returning a verification result
  /// with confidence. Hardware biometric device integration is excluded —
  /// biometric confirmation is camera-based face-match only.
  public shared ({ caller }) func biometricConfirmation(
    input : EmergencyAdmissionTypes.BiometricConfirmationInput,
  ) : async EmergencyAdmissionTypes.BiometricConfirmationResult {
    requireEmergencySignedIn(caller);
    await EmergencyAdmissionLib.biometricConfirmation(
      patients, auditLog, auditNext, input, transform,
    );
  };

  /// The canister http_request transform callback for emergency admission
  /// outcalls (face-matching AI service). Delegates to the
  /// caffeineai-http-outcalls helper to sanitize the response (strip
  /// headers) so the emergency admission outcalls can be safely
  /// replicated. Follows the facilityOnboardingHttpTransform pattern in
  /// mixins/facility-onboarding-api.mo and the helpHttpTransform pattern
  /// in mixins/help-assistant-api.mo. Declared as a public query so
  /// main.mo can pass it as the `transform` argument to the
  /// EmergencyAdmissionApi include.
  public query func emergencyAdmissionHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };
};
