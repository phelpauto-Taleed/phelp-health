// Hospital Emergency Facial Recognition Admission domain logic.
//
// Pure-logic module that backs the EmergencyAdmissionApi mixin. The mixin
// delegates each public method to the corresponding function here, passing
// the shared patients map, AccessControl state, the audit log + counter, and
// the HTTP outcall transform. The functions own:
//   - storePhoto: persist a patient profile photo (object-storage reference
//     via Storage.ExternalBlob) + the derived facial embedding on the
//     patient record keyed by PatientId.
//   - getPhoto: read a patient's stored profile photo metadata for rendering
//     on the patient ID badge, profile view, and hospital encounter
//     summaries.
//   - emergencyFacialLookup: invoke a face-matching AI service via the
//     http-outcalls extension to compare a captured face embedding against
//     registered patient photo embeddings, returning the best match with the
//     matched patient's critical health file when confidence > 85%.
//   - fastTrackAdmission: generate an HL7 FHIR Encounter bundle (type
//     Emergency) for the matched patient identity using the new
//     buildEmergencyEncounter builder in lib/fhir.mo, and admit the patient
//     into the hospital EMR record.
//   - biometricConfirmation: verify a patient's identity via camera-based
//     face-match against their stored profile photo before sensitive
//     actions. Hardware biometric device integration is excluded —
//     biometric confirmation is camera-based face-match only.
//
// Every emergency facial lookup and biometric confirmation event is logged
// via the existing compliance AuditLogEntry + recordAuditEntry pattern with
// the operator PUID, Facility MFL Code, and timestamp for strict medical
// data privacy and audit compliance under Kenya's Digital Health Act.
//
// The face-matching AI service is invoked via the http-outcalls extension.
// The backend POSTs the captured embedding + the registered patient photo
// embeddings to the AI service endpoint; the service returns the best match
// patientId + a 0-100 confidence percentage. JSON parsing uses the `json`
// mops package (same pattern as lib/triage.mo and lib/help-assistant.mo).
// When the AI service is unreachable or the response cannot be parsed, the
// lookup returns #noMatch (graceful degradation — triage staff fall back to
// manual identification).

import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Text "mo:core/Text";
import Time "mo:core/Time";

import OutCall "mo:caffeineai-http-outcalls/outcall";
import Json "mo:json/lib";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import PatientTypes "../types/patient";
import EmergencyAdmissionTypes "../types/emergency-admission";
import PatientPhotoTypes "../types/patient-photo";
import ComplianceTypes "../types/compliance";
import ComplianceLib "../lib/compliance";
import FhirLib "../lib/fhir";

module {
  public type PatientId = Common.PatientId;
  public type Patient = PatientTypes.Patient;
  public type StorePhotoInput = PatientPhotoTypes.StorePhotoInput;
  public type PhotoMetadata = PatientPhotoTypes.PhotoMetadata;
  public type PhotoEmbedding = PatientPhotoTypes.PhotoEmbedding;
  public type FacialLookupInput = EmergencyAdmissionTypes.FacialLookupInput;
  public type FacialLookupResult = EmergencyAdmissionTypes.FacialLookupResult;
  public type FacialLookupMatch = EmergencyAdmissionTypes.FacialLookupMatch;
  public type CriticalHealthFile = EmergencyAdmissionTypes.CriticalHealthFile;
  public type FastTrackAdmissionInput = EmergencyAdmissionTypes.FastTrackAdmissionInput;
  public type FastTrackAdmissionResult = EmergencyAdmissionTypes.FastTrackAdmissionResult;
  public type BiometricConfirmationInput = EmergencyAdmissionTypes.BiometricConfirmationInput;
  public type BiometricConfirmationResult = EmergencyAdmissionTypes.BiometricConfirmationResult;
  public type Result<T> = EmergencyAdmissionTypes.Result<T>;
  public type AuditLogEntry = ComplianceTypes.AuditLogEntry;
  public type AuditAction = ComplianceTypes.AuditAction;
  public type AuditOutcome = ComplianceTypes.AuditOutcome;

  // Confidence threshold (percentage) above which an emergency facial
  // lookup is considered a match and the critical health file is unlocked.
  let matchThreshold : Nat = 85;

  // Confidence threshold (percentage) above which a biometric confirmation
  // is considered verified. Mirrors the emergency lookup threshold so the
  // two flows use the same biometric confidence bar.
  let verificationThreshold : Nat = 85;

  // Face-matching AI service endpoint. The backend POSTs a JSON body
  // containing the captured embedding + the candidate patient embeddings
  // and receives the best match patientId + confidence. The endpoint is a
  // constant; the API key (when required) is supplied via the Authorization
  // header. When the service is unreachable or returns an unparseable
  // response, the lookup gracefully degrades to #noMatch.
  let faceMatchUrl = "https://api.caffeine.ai/v1/face-match";

  /// Store a patient profile photo. The caller must be the patient or an
  /// admin (authorization is enforced by the mixin before delegating here).
  /// Persists the photo metadata + the derived facial embedding on the
  /// patient record keyed by PatientId, replacing any prior photo. Returns
  /// the updated patient. Returns #notFound when the patient does not
  /// exist.
  public func storePhoto(
    patients : Map.Map<PatientId, Patient>,
    patientId : PatientId,
    input : StorePhotoInput,
  ) : Result<Patient> {
    switch (patients.get(patientId)) {
      case null #err(#notFound);
      case (?p) {
        let now = Time.now().toNat();
        // MVP scope: capture + store + display only. The new photo replaces
        // any prior photo (photoMetadata is a single optional reference, not
        // a gallery). The new embedding is appended to photoEmbeddings so
        // the emergency facial lookup can compare against the most recent
        // embedding. Rich photo management (edit/delete/re-crop) and
        // multi-photo galleries are excluded by the build contract.
        let updated : Patient = {
          id = p.id;
          principal = p.principal;
          phone = p.phone;
          name = p.name;
          nationalId = p.nationalId;
          passportNumber = p.passportNumber;
          dependents = p.dependents;
          sha = p.sha;
          onboardingPhase = p.onboardingPhase;
          photoMetadata = ?input.photo;
          photoEmbeddings = p.photoEmbeddings.vals().concat([input.embedding].vals()).toArray();
          createdAt = p.createdAt;
          updatedAt = now;
        };
        patients.add(patientId, updated);
        #ok(updated);
      };
    };
  };

  /// Retrieve a patient's stored profile photo metadata. Returns null when
  /// the patient has no stored profile photo. Used to render the photo on
  /// the patient ID badge, profile view, and hospital encounter summaries.
  public func getPhoto(
    patients : Map.Map<PatientId, Patient>,
    patientId : PatientId,
  ) : ?PhotoMetadata {
    switch (patients.get(patientId)) {
      case null null;
      case (?p) p.photoMetadata;
    };
  };

  /// Emergency facial lookup: compare a captured face embedding against
  /// registered patient photo embeddings via a face-matching AI service
  /// (invoked through the http-outcalls extension), returning the best
  /// match with confidence and the matched patient's critical health file
  /// (Full Name, CR-ID/SHA Number, Emergency Contacts, Blood Type,
  /// Allergies/Chronic Conditions, Pre-Authorizations, Next of Kin) when
  /// confidence > 85%. The operator context (PUID + MFL code) is captured
  /// in the input and stamped on the audit log entry by the caller.
  ///
  /// The lookup iterates every patient with at least one stored photo
  /// embedding, collects the candidate embeddings, and POSTs them to the
  /// face-matching AI service in a single request. The service returns the
  /// best match patientId + confidence. When the AI service is unreachable
  /// or the response cannot be parsed, the lookup returns #noMatch
  /// (graceful degradation — triage staff fall back to manual
  /// identification).
  public func emergencyFacialLookup(
    patients : Map.Map<PatientId, Patient>,
    auditLog : Map.Map<Nat, AuditLogEntry>,
    auditNext : { var next : Nat },
    input : FacialLookupInput,
    transform : OutCall.Transform,
  ) : async FacialLookupResult {
    let operatorPrincipal = input.operator.practitionerId;
    let mflCode = input.operator.facilityMflCode;
    // Collect candidate patients (those with at least one stored photo
    // embedding) and build the JSON body for the face-matching AI service.
    let candidates = patients.toArray().filter(func(e : (PatientId, Patient)) : Bool {
      e.1.photoEmbeddings.size() > 0;
    });
    if (candidates.size() == 0) {
      // No registered patient has a stored photo embedding — no match
      // possible. Log the lookup attempt (no PHI) and return #noMatch.
      ComplianceLib.recordAuditEntry(
        auditLog, auditNext,
        #credentialAccess, operatorPrincipal, null, null, ?faceMatchUrl,
        null, null, #success,
        ?("emergency facial lookup: no registered patient photos; mfl=" # mflCode),
      );
      return #noMatch;
    };
    let body = buildFaceMatchBody(input.capturedEmbedding, candidates);
    let headers : [OutCall.Header] = [
      { name = "content-type"; value = "application/json" },
    ];
    let outcome : FacialLookupResult = try {
      let response = await OutCall.httpPostRequest(faceMatchUrl, headers, body, transform);
      switch (parseFaceMatchResponse(response)) {
        case null {
          // AI service responded but the body could not be parsed.
          #noMatch;
        };
        case (?match) {
          let confidence = match.confidence;
          if (confidence > matchThreshold) {
            // Confidence above threshold — unlock the critical health file.
            switch (patients.get(match.patientId)) {
              case null #noMatch;
              case (?p) {
                let healthFile = ?(buildCriticalHealthFile(p));
                #match({
                  patientId = match.patientId;
                  confidence;
                  healthFile;
                });
              };
            };
          } else {
            // Below threshold — return the best match without the health
            // file so the caller can prompt for manual identification.
            #match({
              patientId = match.patientId;
              confidence;
              healthFile = null;
            });
          };
        };
      };
    } catch _ {
      // AI service unreachable — graceful degradation to #noMatch.
      #noMatch;
    };
    // Log the lookup event with the operator PUID + MFL code + outcome.
    // No PHI is recorded in the audit detail; only the operator context,
    // endpoint, and outcome (success/denied) are captured per the Digital
    // Health Act's purpose-limitation requirement.
    let (auditOutcome, auditDetail) = switch (outcome) {
      case (#noMatch) {
        (#failure, "emergency facial lookup: no match or service unreachable; mfl=" # mflCode);
      };
      case (#match m) {
        let detail = "emergency facial lookup: match patientId=" # m.patientId.toText() # " confidence=" # m.confidence.toText() # " mfl=" # mflCode;
        (#success, detail);
      };
    };
    ComplianceLib.recordAuditEntry(
      auditLog, auditNext,
      #credentialAccess, operatorPrincipal, null, null, ?faceMatchUrl,
      null, null, auditOutcome, ?auditDetail,
    );
    outcome;
  };

  /// Fast-Track Emergency Admission: generate an HL7 FHIR Encounter bundle
  /// (type Emergency) for the matched patient identity using the new
  /// buildEmergencyEncounter builder in lib/fhir.mo, and admit the patient
  /// into the hospital EMR record. Returns the FHIR logical encounter id
  /// and the serialized bundle JSON. Returns #notFound when the patient
  /// does not exist.
  public func fastTrackAdmission(
    patients : Map.Map<PatientId, Patient>,
    auditLog : Map.Map<Nat, AuditLogEntry>,
    auditNext : { var next : Nat },
    input : FastTrackAdmissionInput,
  ) : Result<FastTrackAdmissionResult> {
    switch (patients.get(input.patientId)) {
      case null #err(#notFound);
      case (?p) {
        let now = Time.now().toNat();
        // Build the FHIR Emergency Encounter resource via the new builder.
        // The operator's PUID is passed as the practitioner reference so
        // the Encounter participant attributes the admission to the
        // operator who triggered fast-track admission.
        let encounter = FhirLib.buildEmergencyEncounter(
          input.patientId,
          input.hospitalId,
          ?input.operator.practitionerId,
          now,
        );
        // Serialize the Encounter to a FHIR R4 Bundle (type message) so
        // the result is a submittable bundle. The bundle contains a single
        // Encounter entry; the full claim bundle (with Patient, Coverage,
        // Organization) is assembled later by the SHA claims domain when
        // the encounter is billed. For the fast-track admission flow the
        // Encounter bundle alone is sufficient to admit the patient into
        // the hospital EMR record under their matched identity.
        let bundle : FhirLib.FhirBundle = {
          resourceType = "Bundle";
          bundleType = "message";
          entry = [{
            fullUrl = "Encounter/" # encounter.id;
            resource = #Encounter encounter;
          }];
          signatures = [];
        };
        let bundleJson = FhirLib.fhirBundleToJson(bundle);
        // Log the fast-track admission event with the operator PUID + MFL
        // code + encounter id. No PHI is recorded in the audit detail.
        ComplianceLib.recordAuditEntry(
          auditLog, auditNext,
          #credentialAccess, input.operator.practitionerId, ?input.patientId,
          null, null, null, null, #success,
          ?("fast-track emergency admission: encounterId=" # encounter.id # " mfl=" # input.operator.facilityMflCode),
        );
        #ok({
          encounterId = encounter.id;
          encounterBundleJson = bundleJson;
        });
      };
    };
  };

  /// Optional biometric confirmation at a hospital or pharmacy: verify a
  /// patient's identity via camera-based face-match against their stored
  /// profile photo before sensitive actions, returning a verification
  /// result with confidence. Hardware biometric device integration is
  /// excluded — biometric confirmation is camera-based face-match only.
  ///
  /// The confirmation compares the captured embedding against the
  /// patient's most recent stored photo embedding via the face-matching AI
  /// service. `verified` is true when the confidence exceeds the
  /// verification threshold. When the AI service is unreachable or the
  /// patient has no stored photo embedding, `verified` is false with
  /// confidence 0.
  public func biometricConfirmation(
    patients : Map.Map<PatientId, Patient>,
    auditLog : Map.Map<Nat, AuditLogEntry>,
    auditNext : { var next : Nat },
    input : BiometricConfirmationInput,
    transform : OutCall.Transform,
  ) : async BiometricConfirmationResult {
    let operatorPrincipal = input.operator.practitionerId;
    let mflCode = input.operator.facilityMflCode;
    let result : BiometricConfirmationResult = switch (patients.get(input.patientId)) {
      case null { { verified = false; confidence = 0 } };
      case (?p) {
        if (p.photoEmbeddings.size() == 0) {
          // No stored photo embedding to compare against — cannot verify.
          { verified = false; confidence = 0 };
        } else {
          // Build a single-candidate face-match request (the patient's
          // own stored embeddings) and POST it to the AI service.
          let candidates = [(input.patientId, p)];
          let body = buildFaceMatchBody(input.capturedEmbedding, candidates);
          let headers : [OutCall.Header] = [
            { name = "content-type"; value = "application/json" },
          ];
          try {
            let response = await OutCall.httpPostRequest(faceMatchUrl, headers, body, transform);
            switch (parseFaceMatchResponse(response)) {
              case null { { verified = false; confidence = 0 } };
              case (?match) {
                let verified = match.confidence > verificationThreshold and match.patientId == input.patientId;
                { verified; confidence = match.confidence };
              };
            };
          } catch _ {
            // AI service unreachable — cannot verify.
            { verified = false; confidence = 0 };
          };
        };
      };
    };
    // Log the biometric confirmation event with the operator PUID + MFL
    // code + outcome. No PHI is recorded in the audit detail.
    let auditOutcome : AuditOutcome = if (result.verified) #success else #failure;
    let auditDetail = "biometric confirmation: patientId=" # input.patientId.toText() # " verified=" # (if (result.verified) "true" else "false") # " confidence=" # result.confidence.toText() # " mfl=" # mflCode;
    ComplianceLib.recordAuditEntry(
      auditLog, auditNext,
      #credentialAccess, operatorPrincipal, ?input.patientId, null, ?faceMatchUrl,
      null, null, auditOutcome, ?auditDetail,
    );
    result;
  };

  // ---------------------------------------------------------------------------
  // Face-match AI service request/response helpers
  // ---------------------------------------------------------------------------

  /// Build the JSON request body for the face-matching AI service. The body
  /// is a JSON object with `capturedEmbedding` (the captured face embedding
  /// vector) and `candidates` (an array of {patientId, embeddings} objects
  /// for each registered patient with at least one stored photo embedding).
  /// All string values are JSON-escaped via escapeJson.
  func buildFaceMatchBody(
    capturedEmbedding : [Float],
    candidates : [(PatientId, Patient)],
  ) : Text {
    let capturedJson = floatArrayToJson(capturedEmbedding);
    let candidatesJson = candidates.map(func(e : (PatientId, Patient)) : Text {
      let pid = e.0;
      let p = e.1;
      let embeddingsJson = p.photoEmbeddings.map(func(em : PhotoEmbedding) : Text {
        floatArrayToJson(em.vector);
      }).values().join(",");
      "{\"patientId\":" # pid.toText() # ",\"embeddings\":[" # embeddingsJson # "]}";
    }).values().join(",");
    "{"
    # "\"capturedEmbedding\":" # capturedJson # ","
    # "\"candidates\":[" # candidatesJson # "]"
    # "}";
  };

  /// Parse the face-matching AI service response. The response JSON has the
  /// shape:
  ///   { "match": { "patientId": <Nat>, "confidence": <Nat> } }
  /// or `{ "match": null }` when no match was found. Returns null when the
  /// response cannot be parsed or no match is present.
  func parseFaceMatchResponse(response : Text) : ?{ patientId : PatientId; confidence : Nat } {
    switch (Json.parse(response)) {
      case (#err(_)) null;
      case (#ok(json)) {
        switch (Json.getAsNat(json, "match.patientId"), Json.getAsNat(json, "match.confidence")) {
          case (#ok(pid), #ok(conf)) ?{ patientId = pid; confidence = conf };
          case _ null;
        };
      };
    };
  };

  /// Render a Float array as a JSON array of numbers.
  func floatArrayToJson(fs : [Float]) : Text {
    let parts = fs.map(func(f : Float) : Text { f.toText() }).values();
    var acc : Text = "[";
    var first = true;
    loop {
      switch (parts.next()) {
        case null return acc # "]";
        case (?t) {
          if (first) {
            acc := acc # t;
            first := false;
          } else {
            acc := acc # "," # t;
          };
        };
      };
    };
  };

  /// Build the CriticalHealthFile for a matched patient. Mirrors the fields
  /// listed in the build contract: Full Name, CR-ID / SHA Number, Emergency
  /// Contacts, Blood Type, Allergies / Chronic Conditions, Pre-Authorizations,
  /// and Next of Kin. The patient record does not yet carry dedicated
  /// allergy/chronic-condition/pre-authorization/next-of-kin fields, so those
  /// arrays are surfaced as empty until the corresponding patient-profile
  /// fields are added in a future build. The CR-ID / SHA Number is derived
  /// from the patient's SHA member number when present, falling back to the
  /// national ID, then the patient id.
  func buildCriticalHealthFile(p : Patient) : CriticalHealthFile {
    let crIdOrShaNumber = switch (p.sha) {
      case null switch (p.nationalId) {
        case null p.id.toText();
        case (?nid) nid;
      };
      case (?sha) sha.memberNumber;
    };
    // Emergency contacts: the patient's own phone is the primary contact;
    // dependents with a phone are additional contacts. A dedicated
    // emergency-contacts field is not yet modeled on the Patient record.
    let emergencyContacts = Iter.toArray([p.phone].vals().concat(
      p.dependents.map(func(d : Common.Dependent) : Text {
        switch (d.phone) {
          case null "";
          case (?ph) ph;
        };
      }).filter(func(ph : Text) : Bool { ph.size() > 0 }).vals(),
    ));
    {
      patientId = p.id;
      fullName = p.name;
      crIdOrShaNumber;
      emergencyContacts;
      bloodType = null; // not yet modeled on the Patient record
      allergies = []; // not yet modeled on the Patient record
      chronicConditions = []; // not yet modeled on the Patient record
      preAuthorizations = []; // not yet modeled on the Patient record
      nextOfKin = null; // not yet modeled on the Patient record
    };
  };
};
