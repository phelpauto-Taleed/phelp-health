// Hospital Emergency Facial Recognition Admission domain types.
//
// Models the emergency admission / unconscious patient scan flow: a hospital
// triage staff member captures a face photo of an unidentified emergency
// patient, the backend invokes a face-matching AI service via the
// http-outcalls extension to compare the captured embedding against
// registered patient photo embeddings, and on a confidence match above the
// threshold (>85%) retrieves the matched patient's critical health file and
// generates an HL7 FHIR Encounter bundle (type Emergency) for fast-track
// admission into the hospital EMR.
//
// An optional biometric confirmation flow lets hospitals/pharmacies verify a
// patient's identity via camera-based face-match against their stored profile
// photo before sensitive actions. Hardware biometric device integration is
// explicitly excluded by the build contract — biometric confirmation is
// camera-based face-match only.
//
// Every emergency facial lookup and biometric confirmation event is logged
// via the existing compliance AuditLogEntry + recordAuditEntry pattern with
// the operator's Practitioner ID (PUID), Facility MFL Code, and timestamp
// for strict medical data privacy and audit compliance under Kenya's Digital
// Health Act.

import Common "common";

module {
  public type PatientId = Common.PatientId;
  public type HospitalId = Common.HospitalId;
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Operator context for an emergency facial lookup or biometric
  /// confirmation. Captured at the call site and stamped onto the audit log
  /// entry so every facial access event is attributable to a specific
  /// practitioner at a specific facility under the Digital Health Act.
  public type OperatorContext = {
    practitionerId : Text; // PUID — SHA Practitioner ID of the operator
    facilityMflCode : Text; // Kenya MFL code of the facility where the scan occurred
  };

  /// Input payload for an emergency facial lookup. The frontend captures a
  /// face photo of an unconscious or unidentified emergency patient,
  /// derives the embedding (or submits the photo for the backend to derive
  /// it via the face-matching AI service), and submits this payload so the
  /// backend can compare the captured embedding against registered patient
  /// photo embeddings and return the best match with the matched patient's
  /// critical health file when confidence exceeds the threshold.
  public type FacialLookupInput = {
    capturedEmbedding : [Float]; // facial embedding vector of the captured face
    operator : OperatorContext;
  };

  /// The critical health file retrieved on a successful emergency facial
  /// lookup. Surfaced on the Emergency Admission / Unconscious Patient Scan
  /// UI so triage staff can act on the matched patient's identity and
  /// medical context without unlocking the full record. Mirrors the fields
  /// listed in the build contract: Full Name, CR-ID / SHA Number, Emergency
  /// Contacts, Blood Type, Allergies / Chronic Conditions, Pre-Authorizations,
  /// and Next of Kin.
  public type CriticalHealthFile = {
    patientId : PatientId;
    fullName : Text;
    crIdOrShaNumber : Text; // CR-ID or SHA member number
    emergencyContacts : [Text]; // phone numbers of emergency contacts
    bloodType : ?Text;
    allergies : [Text];
    chronicConditions : [Text];
    preAuthorizations : [Text]; // active SHA preauth references
    nextOfKin : ?Text; // name of next of kin
  };

  /// The best match returned by an emergency facial lookup. `confidence` is
  /// a 0-100 percentage from the face-matching AI service. When
  /// `confidence > 85` the `healthFile` is populated; otherwise it is null
  /// and the caller should prompt for manual identification.
  public type FacialLookupMatch = {
    patientId : PatientId;
    confidence : Nat; // 0-100 percentage
    healthFile : ?CriticalHealthFile;
  };

  /// Result of an emergency facial lookup. `#match` carries the best match
  /// (with the critical health file when confidence > 85%); `#noMatch` means
  /// no registered patient photo embedding was within the threshold.
  public type FacialLookupResult = {
    #match : FacialLookupMatch;
    #noMatch;
  };

  /// Input payload for Fast-Track Emergency Admission. After a successful
  /// facial lookup the triage staff member triggers fast-track admission;
  /// the backend generates an HL7 FHIR Encounter bundle (type Emergency)
  /// for the matched patient identity and admits the patient into the
  /// hospital EMR record.
  public type FastTrackAdmissionInput = {
    patientId : PatientId; // matched patient identity
    hospitalId : HospitalId; // admitting hospital
    operator : OperatorContext;
  };

  /// Result of a Fast-Track Emergency Admission. `encounterBundleJson` is
  /// the serialized FHIR R4 Bundle (type message) containing the Emergency
  /// Encounter resource; `encounterId` is the FHIR logical id of the
  /// Encounter resource within the bundle.
  public type FastTrackAdmissionResult = {
    encounterId : Text;
    encounterBundleJson : Text;
  };

  /// Input payload for optional biometric confirmation at a hospital or
  /// pharmacy. The frontend captures a face photo, derives the embedding,
  /// and submits this payload so the backend can verify the patient's
  /// identity via camera-based face-match against their stored profile photo
  /// before a sensitive action. Hardware biometric device integration is
  /// excluded — confirmation is camera-based face-match only.
  public type BiometricConfirmationInput = {
    patientId : PatientId; // the patient whose identity is being verified
    capturedEmbedding : [Float]; // facial embedding vector of the captured face
    operator : OperatorContext;
  };

  /// Result of a biometric confirmation. `verified` is true when the
  /// confidence of the face-match against the patient's stored profile photo
  /// exceeds the verification threshold; `confidence` is the 0-100
  /// percentage from the face-matching AI service.
  public type BiometricConfirmationResult = {
    verified : Bool;
    confidence : Nat; // 0-100 percentage
  };
};
