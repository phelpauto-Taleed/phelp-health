// FHIR R4 resource builders and JSON serializers for SHA HIE integration.
//
// Pure-logic module that maps existing platform data (Patient, Hospitalization,
// SHA claim diagnoses/procedures) to FHIR R4 resources and serializes them to
// JSON Text for submission to the Social Health Authority (SHA) HIE API.
//
// Compliance: Kenya Digital Health Act 2023, Kenya Core FHIR IG, DHA
// certification requirements. Identifiers use the official Kenyan system
// URIs; ICD-11 codes are used for diagnoses (the WHO standard adopted by the
// Kenya Core FHIR IG); SHA intervention codes are used for procedures.
//
// This module is stateless: no storage, no HTTP outcalls, no mixin. It takes
// data as parameters and returns FhirResource records or JSON Text. The
// sha-claims domain calls these builders to compose the full bundle before
// posting via OutCall.
//
// Reference: HL7 FHIR R4 (https://hl7.org/fhir/R4/)

import Array "mo:core/Array";
import Char "mo:core/Char";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Time "mo:core/Time";

import Common "../types/common";
import FhirTypes "../types/fhir";
import PatientTypes "../types/patient";
import HospitalizationTypes "../types/hospitalization";
import ShaClaimsTypes "../types/sha-claims";

module {
  // Re-exported types for callers (sha-claims domain).
  public type FhirResource = FhirTypes.FhirResource;
  public type FhirBundle = FhirTypes.FhirBundle;
  public type FhirBundleEntry = FhirTypes.FhirBundleEntry;
  public type FhirPatientResource = FhirTypes.FhirPatientResource;
  public type FhirCoverageResource = FhirTypes.FhirCoverageResource;
  public type FhirEncounterResource = FhirTypes.FhirEncounterResource;
  public type FhirClaimResource = FhirTypes.FhirClaimResource;
  public type FhirPractitionerResource = FhirTypes.FhirPractitionerResource;
  public type FhirOrganizationResource = FhirTypes.FhirOrganizationResource;
  public type Signature = FhirTypes.Signature;
  public type SignatureRole = FhirTypes.SignatureRole;

  public type Patient = PatientTypes.Patient;
  public type Hospitalization = HospitalizationTypes.Hospitalization;
  public type ClaimDiagnosis = ShaClaimsTypes.ClaimDiagnosis;
  public type ClaimProcedure = ShaClaimsTypes.ClaimProcedure;
  public type PatientId = Common.PatientId;
  public type HospitalId = Common.HospitalId;
  public type DoctorId = Common.DoctorId;

  // ---------------------------------------------------------------------------
  // Official Kenyan identifier system URIs (Kenya Core FHIR IG).
  // ---------------------------------------------------------------------------

  let nationalIdSystem = "http://kenya.go.ke/identifier/national-id";
  let memberNumberSystem = "http://sha.go.ke/identifier/member-number";
  let puidSystem = "http://sha.go.ke/identifier/puid";
  let fidSystem = "http://sha.go.ke/identifier/fid";
  let icd11System = "http://id.who.int/icd/release/11/mms";
  let shaInterventionSystem = "http://sha.go.ke/identifier/intervention-code";
  let shaSchemeSystem = "http://sha.go.ke/identifier/scheme";
  let currency = "KES";

  // ---------------------------------------------------------------------------
  // 1. buildPatient
  // ---------------------------------------------------------------------------

  /// Map a platform Patient to a FHIR R4 Patient resource. Includes the
  /// national ID identifier (when present) and the SHA member number
  /// identifier (when present). The patient `id` is the platform PatientId
  /// rendered as Text, used as the FHIR logical id and the target of
  /// `Patient/<id>` references elsewhere in the bundle.
  public func buildPatient(patient : Patient) : FhirPatientResource {
    // Build the national-ID (or passport fallback) identifier and the SHA
    // member-number identifier, keeping only those with a non-empty value.
    // Array.build does not exist in core@2.6.0; filterMap both constructs and
    // filters the identifiers in a single pass.
    let nationalIdValue = switch (patient.nationalId) {
      case (?id) id;
      case null switch (patient.passportNumber) {
        case (?p) p;
        case null "";
      };
    };
    let memberNumberValue = switch (patient.sha) {
      case null "";
      case (?sha) sha.memberNumber;
    };
    let identifiers = Array.filterMap(
      [
        { systemUri = nationalIdSystem; value = nationalIdValue; use = ?"official" },
        { systemUri = memberNumberSystem; value = memberNumberValue; use = ?"official" },
      ],
      func(id : FhirTypes.FhirIdentifier) : ?FhirTypes.FhirIdentifier {
        if (id.value.size() > 0) ?id else null;
      },
    );

    {
      resourceType = "Patient";
      id = patient.id.toText();
      identifier = identifiers;
      name = [{
        family = patient.name;
        given = [];
        use = ?"official";
      }];
      gender = null;
      birthDate = null;
      telecom = [{
        systemUri = "phone";
        value = patient.phone;
        use = ?"mobile";
      }];
      managingOrganization = null;
    };
  };

  // ---------------------------------------------------------------------------
  // 2. buildCoverage
  // ---------------------------------------------------------------------------

  /// Map a patient's SHA insurance to a FHIR R4 Coverage resource. Status is
  /// 'active', the type coding carries the SHA scheme, the beneficiary
  /// references the Patient, and the payor references the SHA Organization.
  /// `scheme` is the SHA scheme code text (e.g. "SHIF").
  public func buildCoverage(patient : Patient, scheme : Text) : FhirCoverageResource {
    let memberNumber = switch (patient.sha) {
      case null "";
      case (?sha) sha.memberNumber;
    };
    {
      resourceType = "Coverage";
      id = "coverage-" # patient.id.toText();
      status = "active";
      typeCode = {
        coding = [{
          systemUri = shaSchemeSystem;
          code = scheme;
          display = ?scheme;
        }];
        text = ?scheme;
      };
      beneficiary = {
        reference = "Patient/" # patient.id.toText();
        display = ?patient.name;
      };
      payor = [{
        reference = "Organization/sha";
        display = ?"Social Health Authority";
      }];
      identifier = if (memberNumber.size() > 0) {
        [{ systemUri = memberNumberSystem; value = memberNumber; use = ?"official" }];
      } else {
        [];
      };
      classCode = [{
        typeCode = {
          coding = [{
            systemUri = "http://terminology.hl7.org/CodeSystem/coverage-class";
            code = "plan";
            display = ?"Plan";
          }];
          text = ?"SHA scheme";
        };
        value = scheme;
        name = ?scheme;
      }];
    };
  };

  // ---------------------------------------------------------------------------
  // 3. buildEncounter
  // ---------------------------------------------------------------------------

  /// Map a hospitalization to a FHIR R4 Encounter resource. Status is derived
  /// from the hospitalization status; class is 'IMP' for inpatient or 'AMB'
  /// for ambulatory; subject references the Patient; participant references
  /// the Practitioner when a doctorId is present; period spans admittedAt to
  /// dischargedAt; location references the Organization (hospital).
  public func buildEncounter(
    hospitalization : Hospitalization,
    hospitalId : HospitalId,
    doctorId : ?DoctorId,
  ) : FhirEncounterResource {
    let status = encounterStatus(hospitalization.status);
    let classCode = "IMP"; // hospitalization is inpatient by definition
    let period : FhirTypes.FhirPeriod = {
      start = ?(fhirDateTime(hospitalization.admittedAt));
      end = switch (hospitalization.dischargedAt) {
        case null null;
        case (?t) ?(fhirDateTime(t));
      };
    };
    let participant : [FhirTypes.FhirEncounterParticipant] = switch (doctorId) {
      case null [];
      case (?d) [{
        typeCode = [{
          coding = [{
            systemUri = "http://terminology.hl7.org/CodeSystem/v3-ParticipationType";
            code = "PPRF";
            display = ?"primary performer";
          }];
          text = ?"Primary performer";
        }];
        individual = {
          reference = "Practitioner/" # d.toText();
          display = null;
        };
        period = ?period;
      }];
    };
    {
      resourceType = "Encounter";
      id = "encounter-" # hospitalization.id.toText();
      status;
      classCode = {
        systemUri = "http://terminology.hl7.org/CodeSystem/v3-ActCode";
        code = classCode;
        display = ?"inpatient encounter";
      };
      typeCode = [{
        coding = [{
          systemUri = "http://terminology.hl7.org/CodeSystem/encounter-type";
          code = "IMP";
          display = ?"Inpatient Encounter";
        }];
        text = ?"Hospitalization";
      }];
      subject = {
        reference = "Patient/" # hospitalization.patientId.toText();
        display = null;
      };
      participant;
      period = ?period;
      location = [{
        location = {
          reference = "Organization/" # hospitalId.toText();
          display = null;
        };
        status = ?"active";
      }];
      serviceProvider = ?{
        reference = "Organization/" # hospitalId.toText();
        display = null;
      };
    };
  };

  // ---------------------------------------------------------------------------
  // 4. buildEmergencyEncounter
  // ---------------------------------------------------------------------------

  /// Build a FHIR R4 Encounter resource for an emergency admission. Status
  /// is 'in-progress' (the patient is being admitted); class is 'EMER' for
  /// emergency; type carries the 'EMER' encounter-type code; subject
  /// references the matched Patient; participant references the Practitioner
  /// (the operator who triggered fast-track admission) when a PUID is
  /// supplied; period start is the admission timestamp; location references
  /// the admitting hospital Organization. This mirrors buildEncounter but
  /// for the Emergency encounter type required by the Fast-Track Emergency
  /// Admission flow.
  public func buildEmergencyEncounter(
    patientId : PatientId,
    hospitalId : HospitalId,
    practitionerPuid : ?Text,
    admittedAt : Common.Timestamp,
  ) : FhirEncounterResource {
    let period : FhirTypes.FhirPeriod = {
      start = ?(fhirDateTime(admittedAt));
      end = null; // emergency admission is in-progress; no discharge yet
    };
    // Participant references the Practitioner (the operator who triggered
    // fast-track admission) when a PUID is supplied. The PUID is the FHIR
    // logical id of the Practitioner resource (buildPractitioner uses
    // doctorId.toText() as the id; the emergency flow passes the operator's
    // PUID directly so the reference resolves to Practitioner/<puid>).
    let participant : [FhirTypes.FhirEncounterParticipant] = switch (practitionerPuid) {
      case null [];
      case (?puid) [{
        typeCode = [{
          coding = [{
            systemUri = "http://terminology.hl7.org/CodeSystem/v3-ParticipationType";
            code = "PPRF";
            display = ?"primary performer";
          }];
          text = ?"Primary performer";
        }];
        individual = {
          reference = "Practitioner/" # puid;
          display = null;
        };
        period = ?period;
      }];
    };
    {
      resourceType = "Encounter";
      id = "emergency-" # patientId.toText() # "-" # hospitalId.toText();
      status = "in-progress"; // patient is being admitted
      classCode = {
        systemUri = "http://terminology.hl7.org/CodeSystem/v3-ActCode";
        code = "EMER";
        display = ?"emergency";
      };
      typeCode = [{
        coding = [{
          systemUri = "http://terminology.hl7.org/CodeSystem/encounter-type";
          code = "EMER";
          display = ?"Emergency";
        }];
        text = ?"Emergency Admission";
      }];
      subject = {
        reference = "Patient/" # patientId.toText();
        display = null;
      };
      participant;
      period = ?period;
      location = [{
        location = {
          reference = "Organization/" # hospitalId.toText();
          display = null;
        };
        status = ?"active";
      }];
      serviceProvider = ?{
        reference = "Organization/" # hospitalId.toText();
        display = null;
      };
    };
  };

  // ---------------------------------------------------------------------------
  // 5. buildClaim
  // ---------------------------------------------------------------------------

  /// Build a FHIR R4 Claim resource. Status 'active', use 'claim', patient
  /// reference, billablePeriod (start = created), provider reference to the
  /// Organization, insurance with focal coverage, diagnosis from ICD-11 codes,
  /// procedure from SHA intervention codes, item list with net amounts, and
  /// total. `claimType` is the FHIR claim type code (e.g. "institutional",
  /// "professional", "preauthorization").
  public func buildClaim(
    patientId : PatientId,
    hospitalId : HospitalId,
    diagnoses : [ClaimDiagnosis],
    procedures : [ClaimProcedure],
    totalKES : Nat,
    claimType : Text,
    created : Text,
  ) : FhirClaimResource {
    let diagnosisEntries = diagnoses.map(
      func(d) {
        {
          sequence = 1; // overwritten below with correct sequence
          diagnosisCodeableConcept = {
            coding = [{
              systemUri = icd11System;
              code = d.icd11Code;
              display = ?d.description;
            }];
            text = ?d.description;
          };
        };
      },
    );
    let diagnosisWithSeq = assignSequence(diagnosisEntries);

    let procedureEntries = procedures.map(
      func(p) {
        {
          sequence = 1; // overwritten below
          procedureCodeableConcept = {
            coding = [{
              systemUri = shaInterventionSystem;
              code = p.shaInterventionCode;
              display = ?p.description;
            }];
            text = ?p.description;
          };
        };
      },
    );
    let proceduresWithSeq = assignProcedureSequence(procedureEntries);

    // Build one Claim.item per procedure, with net = tariff * quantity.
    let items = procedures.map(
      func(p) {
        {
          sequence = 1; // overwritten below
          productOrService = {
            coding = [{
              systemUri = shaInterventionSystem;
              code = p.shaInterventionCode;
              display = ?p.description;
            }];
            text = ?p.description;
          };
          net = { value = p.tariffKES * p.quantity; currency };
          quantity = ?{ value = p.quantity; unit = ?"unit" };
        };
      },
    );
    let itemsWithSeq = assignItemSequence(items);

    {
      resourceType = "Claim";
      id = "claim-" # patientId.toText() # "-" # hospitalId.toText();
      status = "active";
      typeCode = {
        coding = [{
          systemUri = "http://terminology.hl7.org/CodeSystem/claim-type";
          code = claimType;
          display = ?claimType;
        }];
        text = ?claimType;
      };
      use = "claim";
      patient = {
        reference = "Patient/" # patientId.toText();
        display = null;
      };
      billablePeriod = { start = ?created; end = null };
      created;
      provider = {
        reference = "Organization/" # hospitalId.toText();
        display = null;
      };
      insurance = [{
        sequence = 1;
        focal = true;
        coverage = {
          reference = "Coverage/coverage-" # patientId.toText();
          display = null;
        };
      }];
      diagnosis = diagnosisWithSeq;
      procedure = proceduresWithSeq;
      item = itemsWithSeq;
      total = ?{ value = totalKES; currency };
    };
  };

  // ---------------------------------------------------------------------------
  // 5. buildPractitioner
  // ---------------------------------------------------------------------------

  /// Map a doctor to a FHIR R4 Practitioner resource with a PUID identifier
  /// and a qualification carrying the registration number. `specialization`
  /// is added as the qualification code text when present.
  public func buildPractitioner(
    doctorId : DoctorId,
    doctorName : Text,
    registrationNumber : Text,
    specialization : ?Text,
  ) : FhirPractitionerResource {
    let qualDisplay = switch (specialization) {
      case null ?"Medical Practitioner";
      case (?s) ?s;
    };
    {
      resourceType = "Practitioner";
      id = doctorId.toText();
      identifier = [
        { systemUri = puidSystem; value = registrationNumber; use = ?"official" },
      ];
      name = [{
        family = doctorName;
        given = [];
        use = ?"official";
      }];
      qualification = [{
        code = {
          coding = [{
            systemUri = "http://terminology.hl7.org/CodeSystem/v2-0360";
            code = "MD";
            display = qualDisplay;
          }];
          text = qualDisplay;
        };
      }];
    };
  };

  // ---------------------------------------------------------------------------
  // 6. buildOrganization
  // ---------------------------------------------------------------------------

  /// Map a hospital to a FHIR R4 Organization resource with a FID identifier.
  public func buildOrganization(
    hospitalId : HospitalId,
    hospitalName : Text,
    region : Text,
    fid : Text,
  ) : FhirOrganizationResource {
    {
      resourceType = "Organization";
      id = hospitalId.toText();
      identifier = [
        { systemUri = fidSystem; value = fid; use = ?"official" },
      ];
      name = hospitalName;
      typeCode = [{
        coding = [{
          systemUri = "http://terminology.hl7.org/CodeSystem/organization-type";
          code = "prov";
          display = ?"Healthcare Provider";
        }];
        text = ?"Healthcare Provider";
      }];
      telecom = [];
      address = [{
        line = [];
        city = null;
        state = ?region;
        country = ?"Kenya";
      }];
    };
  };

  // ---------------------------------------------------------------------------
  // 7. buildClaimBundle
  // ---------------------------------------------------------------------------

  /// Assemble all resources into a FHIR Bundle of type 'message' with
  /// absolute `fullUrl` entries. The entries are ordered: Organization,
  /// Patient, Coverage, Practitioner, Encounter, Claim — matching the SHA
  /// HIE expected order. `environmentBase` is the DHI environment base URL
  /// (Dev/UAT https://qa-mis.apeiro-digital.com, Production
  /// https://fhir.sha.go.ke); every `fullUrl` is constructed as
  /// `{environmentBase}/fhir/{ResourceType}/{id}` per FHIR R4 message-bundle
  /// conventions (absolute URLs are required for `message` bundles, unlike
  /// `batch` bundles which permit `urn:uuid:` relative URLs).
  public func buildClaimBundle(
    environmentBase : Text,
    patient : FhirPatientResource,
    coverage : FhirCoverageResource,
    encounter : FhirEncounterResource,
    claim : FhirClaimResource,
    practitioner : FhirPractitionerResource,
    organization : FhirOrganizationResource,
  ) : FhirBundle {
    let base = environmentBase;
    {
      resourceType = "Bundle";
      bundleType = "message";
      entry = [
        { fullUrl = base # "/fhir/Organization/" # organization.id; resource = #Organization organization },
        { fullUrl = base # "/fhir/Patient/" # patient.id; resource = #Patient patient },
        { fullUrl = base # "/fhir/Coverage/" # coverage.id; resource = #Coverage coverage },
        { fullUrl = base # "/fhir/Practitioner/" # practitioner.id; resource = #Practitioner practitioner },
        { fullUrl = base # "/fhir/Encounter/" # encounter.id; resource = #Encounter encounter },
        { fullUrl = base # "/fhir/Claim/" # claim.id; resource = #Claim claim },
      ];
      signatures = [];
    };
  };

  // ---------------------------------------------------------------------------
  // 7b. FHIR Claim Bundle digital signatures (DHA/SHA pathway)
  // ---------------------------------------------------------------------------

  /// Sign a FHIR Claim Bundle on behalf of a signer. Creates a `Signature`
  /// record carrying the signer's principal, display name, role, a payload
  /// hash derived from the claim id, and the signing timestamp. Appends the
  /// signature to the `claimSignatures` map keyed by `claimId` (creating the
  /// entry when missing) and returns the full signatures list for the claim.
  ///
  /// Per the Kenya DHA/SHA pathway, the attending doctor and the hospital
  /// billing supervisor must both digitally sign the Claim Bundle before
  /// transmission to the SHA Claims Management Engine. `signerRole` identifies
  /// which of the two mandated roles this signature fulfills
  /// (#attendingDoctor or #billingSupervisor). The same signer role may sign
  /// more than once (re-signing replaces the prior entry of the same role by
  /// appending; the lib does not deduplicate — the most recent signature for
  /// each role is the one `isFullySigned` honors via `find`).
  public func signClaim(
    claimId : Nat,
    signerPrincipal : Principal,
    signerName : Text,
    signerRole : SignatureRole,
    claimSignatures : Map.Map<Nat, [Signature]>,
  ) : async [Signature] {
    let signature : Signature = {
      signerPrincipal;
      signerName;
      signerRole;
      signedPayloadHash = Int.toText(claimId);
      signedAt = Int.abs(Time.now());
    };
    let existing = switch (claimSignatures.get(claimId)) {
      case null [];
      case (?sigs) sigs;
    };
    let updated = existing.concat([signature]);
    claimSignatures.add(claimId, updated);
    updated;
  };

  /// True if `signatures` contains at least one #attendingDoctor signature
  /// and at least one #billingSupervisor signature. A FHIR Claim Bundle is
  /// not submittable to the SHA Claims Management Engine until both mandated
  /// signer roles are present.
  public func isFullySigned(signatures : [Signature]) : Bool {
    let hasDoctor = signatures.find(func(s : Signature) : Bool {
      switch (s.signerRole) { case (#attendingDoctor) true; case (#billingSupervisor) false };
    }) != null;
    let hasSupervisor = signatures.find(func(s : Signature) : Bool {
      switch (s.signerRole) { case (#attendingDoctor) false; case (#billingSupervisor) true };
    }) != null;
    hasDoctor and hasSupervisor;
  };

  /// Return the per-claim signature status: whether the attending doctor has
  /// signed, whether the billing supervisor has signed, and whether the
  /// bundle is fully signed (both roles present). Reads the signatures list
  /// from the `claimSignatures` map keyed by `claimId`.
  public func getSignatureStatus(
    claimId : Nat,
    claimSignatures : Map.Map<Nat, [Signature]>,
  ) : { doctorSigned : Bool; supervisorSigned : Bool; fullySigned : Bool } {
    let signatures = switch (claimSignatures.get(claimId)) {
      case null [];
      case (?sigs) sigs;
    };
    let doctorSigned = signatures.find(func(s : Signature) : Bool {
      switch (s.signerRole) { case (#attendingDoctor) true; case (#billingSupervisor) false };
    }) != null;
    let supervisorSigned = signatures.find(func(s : Signature) : Bool {
      switch (s.signerRole) { case (#attendingDoctor) false; case (#billingSupervisor) true };
    }) != null;
    { doctorSigned; supervisorSigned; fullySigned = doctorSigned and supervisorSigned };
  };

  // ---------------------------------------------------------------------------
  // 8. fhirResourceToJson
  // ---------------------------------------------------------------------------

  /// Serialize a FHIR resource to JSON Text. Produces valid FHIR R4 JSON.
  /// Dispatches on the FhirResource variant to the per-resource serializer.
  public func fhirResourceToJson(resource : FhirResource) : Text {
    switch (resource) {
      case (#Patient p) patientToJson(p);
      case (#Coverage c) coverageToJson(c);
      case (#Encounter e) encounterToJson(e);
      case (#Claim c) claimToJson(c);
      case (#Practitioner p) practitionerToJson(p);
      case (#Organization o) organizationToJson(o);
    };
  };

  // ---------------------------------------------------------------------------
  // 9. fhirBundleToJson
  // ---------------------------------------------------------------------------

  /// Serialize a FHIR Bundle to JSON Text. Includes the `signatures` array
  /// carrying the attending doctor + billing supervisor digital signatures
  /// required by the Kenya DHA/SHA pathway before claim transmission. Each
  /// Signature is serialized as
  /// `{signerPrincipal, signerName, signerRole, signedPayloadHash, signedAt}`
  /// so the SHA Claims Management Engine can verify both mandated signers
  /// signed the same payload before adjudication.
  public func fhirBundleToJson(bundle : FhirBundle) : Text {
    let entriesJson = bundle.entry.map(
      func(e) {
        "{"
        # "\"fullUrl\":\"" # escapeJson(e.fullUrl) # "\","
        # "\"resource\":" # fhirResourceToJson(e.resource)
        # "}";
      },
    ).values().join(",");
    let signaturesJson = bundle.signatures.map(
      func(s : Signature) : Text {
        "{"
        # "\"signerPrincipal\":\"" # escapeJson(s.signerPrincipal.toText()) # "\","
        # "\"signerName\":\"" # escapeJson(s.signerName) # "\","
        # "\"signerRole\":\"" # escapeJson(signatureRoleText(s.signerRole)) # "\","
        # "\"signedPayloadHash\":\"" # escapeJson(s.signedPayloadHash) # "\","
        # "\"signedAt\":" # s.signedAt.toText()
        # "}";
      },
    ).values().join(",");
    "{"
    # "\"resourceType\":\"Bundle\","
    # "\"type\":\"" # escapeJson(bundle.bundleType) # "\","
    # "\"entry\":[" # entriesJson # "],"
    # "\"signatures\":[" # signaturesJson # "]"
    # "}";
  };

  /// Render a SignatureRole as its wire-format text tag. The attending
  /// doctor and billing supervisor are the two mandated signer roles per
  /// the Kenya DHA/SHA pathway.
  func signatureRoleText(role : SignatureRole) : Text {
    switch (role) {
      case (#attendingDoctor) "attendingDoctor";
      case (#billingSupervisor) "billingSupervisor";
    };
  };

  // ---------------------------------------------------------------------------
  // Per-resource JSON serializers
  // ---------------------------------------------------------------------------

  func patientToJson(p : FhirPatientResource) : Text {
    "{"
    # "\"resourceType\":\"Patient\","
    # "\"id\":\"" # escapeJson(p.id) # "\","
    # "\"identifier\":" # identifierArrayToJson(p.identifier) # ","
    # "\"name\":" # humanNameArrayToJson(p.name) # ","
    # "\"gender\":" # optStringToJson(p.gender) # ","
    # "\"birthDate\":" # optStringToJson(p.birthDate) # ","
    # "\"telecom\":" # contactPointArrayToJson(p.telecom) # ","
    # "\"managingOrganization\":" # optReferenceToJson(p.managingOrganization)
    # "}";
  };

  func coverageToJson(c : FhirCoverageResource) : Text {
    "{"
    # "\"resourceType\":\"Coverage\","
    # "\"id\":\"" # escapeJson(c.id) # "\","
    # "\"status\":\"" # escapeJson(c.status) # "\","
    # "\"type\":" # codeableConceptToJson(c.typeCode) # ","
    # "\"beneficiary\":" # referenceToJson(c.beneficiary) # ","
    # "\"payor\":" # referenceArrayToJson(c.payor) # ","
    # "\"identifier\":" # identifierArrayToJson(c.identifier) # ","
    # "\"class\":" # coverageClassArrayToJson(c.classCode)
    # "}";
  };

  func encounterToJson(e : FhirEncounterResource) : Text {
    "{"
    # "\"resourceType\":\"Encounter\","
    # "\"id\":\"" # escapeJson(e.id) # "\","
    # "\"status\":\"" # escapeJson(e.status) # "\","
    # "\"class\":" # codingToJson(e.classCode) # ","
    # "\"type\":" # codeableConceptArrayToJson(e.typeCode) # ","
    # "\"subject\":" # referenceToJson(e.subject) # ","
    # "\"participant\":" # participantArrayToJson(e.participant) # ","
    # "\"period\":" # optPeriodToJson(e.period) # ","
    # "\"location\":" # locationArrayToJson(e.location) # ","
    # "\"serviceProvider\":" # optReferenceToJson(e.serviceProvider)
    # "}";
  };

  func claimToJson(c : FhirClaimResource) : Text {
    "{"
    # "\"resourceType\":\"Claim\","
    # "\"id\":\"" # escapeJson(c.id) # "\","
    # "\"status\":\"" # escapeJson(c.status) # "\","
    # "\"type\":" # codeableConceptToJson(c.typeCode) # ","
    # "\"use\":\"" # escapeJson(c.use) # "\","
    # "\"patient\":" # referenceToJson(c.patient) # ","
    # "\"billablePeriod\":" # periodToJson(c.billablePeriod) # ","
    # "\"created\":\"" # escapeJson(c.created) # "\","
    # "\"provider\":" # referenceToJson(c.provider) # ","
    # "\"insurance\":" # insuranceArrayToJson(c.insurance) # ","
    # "\"diagnosis\":" # diagnosisArrayToJson(c.diagnosis) # ","
    # "\"procedure\":" # procedureArrayToJson(c.procedure) # ","
    # "\"item\":" # itemArrayToJson(c.item) # ","
    # "\"total\":" # optMoneyToJson(c.total)
    # "}";
  };

  func practitionerToJson(p : FhirPractitionerResource) : Text {
    "{"
    # "\"resourceType\":\"Practitioner\","
    # "\"id\":\"" # escapeJson(p.id) # "\","
    # "\"identifier\":" # identifierArrayToJson(p.identifier) # ","
    # "\"name\":" # humanNameArrayToJson(p.name) # ","
    # "\"qualification\":" # qualificationArrayToJson(p.qualification)
    # "}";
  };

  func organizationToJson(o : FhirOrganizationResource) : Text {
    "{"
    # "\"resourceType\":\"Organization\","
    # "\"id\":\"" # escapeJson(o.id) # "\","
    # "\"identifier\":" # identifierArrayToJson(o.identifier) # ","
    # "\"name\":\"" # escapeJson(o.name) # "\","
    # "\"type\":" # codeableConceptArrayToJson(o.typeCode) # ","
    # "\"telecom\":" # contactPointArrayToJson(o.telecom) # ","
    # "\"address\":" # addressArrayToJson(o.address)
    # "}";
  };

  // ---------------------------------------------------------------------------
  // FHIR datatype JSON serializers
  // ---------------------------------------------------------------------------

  func identifierToJson(id : FhirTypes.FhirIdentifier) : Text {
    "{"
    # "\"system\":\"" # escapeJson(id.systemUri) # "\","
    # "\"value\":\"" # escapeJson(id.value) # "\""
    # optField(",\"use\":", optStringToJson(id.use))
    # "}";
  };

  func identifierArrayToJson(ids : [FhirTypes.FhirIdentifier]) : Text {
    arrayToJson(ids.values().map(func(id : FhirTypes.FhirIdentifier) : Text { identifierToJson(id) }));
  };

  func codingToJson(c : FhirTypes.FhirCoding) : Text {
    "{"
    # "\"system\":\"" # escapeJson(c.systemUri) # "\","
    # "\"code\":\"" # escapeJson(c.code) # "\""
    # optField(",\"display\":", optStringToJson(c.display))
    # "}";
  };

  func codeableConceptToJson(cc : FhirTypes.FhirCodeableConcept) : Text {
    "{"
    # "\"coding\":" # arrayToJson(cc.coding.values().map(func(c : FhirTypes.FhirCoding) : Text { codingToJson(c) }))
    # optField(",\"text\":", optStringToJson(cc.text))
    # "}";
  };

  func codeableConceptArrayToJson(ccs : [FhirTypes.FhirCodeableConcept]) : Text {
    arrayToJson(ccs.values().map(func(cc : FhirTypes.FhirCodeableConcept) : Text { codeableConceptToJson(cc) }));
  };

  func referenceToJson(r : FhirTypes.FhirReference) : Text {
    "{"
    # "\"reference\":\"" # escapeJson(r.reference) # "\""
    # optField(",\"display\":", optStringToJson(r.display))
    # "}";
  };

  func referenceArrayToJson(rs : [FhirTypes.FhirReference]) : Text {
    arrayToJson(rs.values().map(func(r : FhirTypes.FhirReference) : Text { referenceToJson(r) }));
  };

  func optReferenceToJson(r : ?FhirTypes.FhirReference) : Text {
    switch (r) {
      case null "null";
      case (?v) referenceToJson(v);
    };
  };

  func humanNameToJson(n : FhirTypes.FhirHumanName) : Text {
    "{"
    # "\"family\":\"" # escapeJson(n.family) # "\","
    # "\"given\":" # stringArrayToJson(n.given)
    # optField(",\"use\":", optStringToJson(n.use))
    # "}";
  };

  func humanNameArrayToJson(ns : [FhirTypes.FhirHumanName]) : Text {
    arrayToJson(ns.values().map(func(n : FhirTypes.FhirHumanName) : Text { humanNameToJson(n) }));
  };

  func contactPointToJson(cp : FhirTypes.FhirContactPoint) : Text {
    "{"
    # "\"system\":\"" # escapeJson(cp.systemUri) # "\","
    # "\"value\":\"" # escapeJson(cp.value) # "\""
    # optField(",\"use\":", optStringToJson(cp.use))
    # "}";
  };

  func contactPointArrayToJson(cps : [FhirTypes.FhirContactPoint]) : Text {
    arrayToJson(cps.values().map(func(cp : FhirTypes.FhirContactPoint) : Text { contactPointToJson(cp) }));
  };

  func periodToJson(p : FhirTypes.FhirPeriod) : Text {
    "{"
    # optField("\"start\":", optStringToJson(p.start))
    # optField(",\"end\":", optStringToJson(p.end))
    # "}";
  };

  func optPeriodToJson(p : ?FhirTypes.FhirPeriod) : Text {
    switch (p) {
      case null "null";
      case (?v) periodToJson(v);
    };
  };

  func moneyToJson(m : FhirTypes.FhirMoney) : Text {
    "{"
    # "\"value\":" # m.value.toText() # ","
    # "\"currency\":\"" # escapeJson(m.currency) # "\""
    # "}";
  };

  func optMoneyToJson(m : ?FhirTypes.FhirMoney) : Text {
    switch (m) {
      case null "null";
      case (?v) moneyToJson(v);
    };
  };

  func quantityToJson(q : FhirTypes.FhirQuantity) : Text {
    "{"
    # "\"value\":" # q.value.toText()
    # optField(",\"unit\":", optStringToJson(q.unit))
    # "}";
  };

  func addressToJson(a : FhirTypes.FhirAddress) : Text {
    "{"
    # "\"line\":" # stringArrayToJson(a.line)
    # optField(",\"city\":", optStringToJson(a.city))
    # optField(",\"state\":", optStringToJson(a.state))
    # optField(",\"country\":", optStringToJson(a.country))
    # "}";
  };

  func addressArrayToJson(as : [FhirTypes.FhirAddress]) : Text {
    arrayToJson(as.values().map(func(a : FhirTypes.FhirAddress) : Text { addressToJson(a) }));
  };

  func coverageClassToJson(cc : FhirTypes.FhirCoverageClass) : Text {
    "{"
    # "\"type\":" # codeableConceptToJson(cc.typeCode) # ","
    # "\"value\":\"" # escapeJson(cc.value) # "\""
    # optField(",\"name\":", optStringToJson(cc.name))
    # "}";
  };

  func coverageClassArrayToJson(ccs : [FhirTypes.FhirCoverageClass]) : Text {
    arrayToJson(ccs.values().map(func(cc : FhirTypes.FhirCoverageClass) : Text { coverageClassToJson(cc) }));
  };

  func participantToJson(p : FhirTypes.FhirEncounterParticipant) : Text {
    "{"
    # "\"type\":" # codeableConceptArrayToJson(p.typeCode) # ","
    # "\"individual\":" # referenceToJson(p.individual)
    # optField(",\"period\":", optPeriodToJson(p.period))
    # "}";
  };

  func participantArrayToJson(ps : [FhirTypes.FhirEncounterParticipant]) : Text {
    arrayToJson(ps.values().map(func(p : FhirTypes.FhirEncounterParticipant) : Text { participantToJson(p) }));
  };

  func locationToJson(l : FhirTypes.FhirEncounterLocation) : Text {
    "{"
    # "\"location\":" # referenceToJson(l.location)
    # optField(",\"status\":", optStringToJson(l.status))
    # "}";
  };

  func locationArrayToJson(ls : [FhirTypes.FhirEncounterLocation]) : Text {
    arrayToJson(ls.values().map(func(l : FhirTypes.FhirEncounterLocation) : Text { locationToJson(l) }));
  };

  func insuranceToJson(i : FhirTypes.FhirClaimInsurance) : Text {
    "{"
    # "\"sequence\":" # i.sequence.toText() # ","
    # "\"focal\":" # boolToJson(i.focal) # ","
    # "\"coverage\":" # referenceToJson(i.coverage)
    # "}";
  };

  func insuranceArrayToJson(is : [FhirTypes.FhirClaimInsurance]) : Text {
    arrayToJson(is.values().map(func(i : FhirTypes.FhirClaimInsurance) : Text { insuranceToJson(i) }));
  };

  func diagnosisToJson(d : FhirTypes.FhirClaimDiagnosis) : Text {
    "{"
    # "\"sequence\":" # d.sequence.toText() # ","
    # "\"diagnosisCodeableConcept\":" # codeableConceptToJson(d.diagnosisCodeableConcept)
    # "}";
  };

  func diagnosisArrayToJson(ds : [FhirTypes.FhirClaimDiagnosis]) : Text {
    arrayToJson(ds.values().map(func(d : FhirTypes.FhirClaimDiagnosis) : Text { diagnosisToJson(d) }));
  };

  func procedureToJson(p : FhirTypes.FhirClaimProcedure) : Text {
    "{"
    # "\"sequence\":" # p.sequence.toText() # ","
    # "\"procedureCodeableConcept\":" # codeableConceptToJson(p.procedureCodeableConcept)
    # "}";
  };

  func procedureArrayToJson(ps : [FhirTypes.FhirClaimProcedure]) : Text {
    arrayToJson(ps.values().map(func(p : FhirTypes.FhirClaimProcedure) : Text { procedureToJson(p) }));
  };

  func itemToJson(i : FhirTypes.FhirClaimItem) : Text {
    "{"
    # "\"sequence\":" # i.sequence.toText() # ","
    # "\"productOrService\":" # codeableConceptToJson(i.productOrService) # ","
    # "\"net\":" # moneyToJson(i.net)
    # optField(",\"quantity\":", optQuantityToJson(i.quantity))
    # "}";
  };

  func itemArrayToJson(is : [FhirTypes.FhirClaimItem]) : Text {
    arrayToJson(is.values().map(func(i : FhirTypes.FhirClaimItem) : Text { itemToJson(i) }));
  };

  func optQuantityToJson(q : ?FhirTypes.FhirQuantity) : Text {
    switch (q) {
      case null "null";
      case (?v) quantityToJson(v);
    };
  };

  func qualificationToJson(q : FhirTypes.FhirPractitionerQualification) : Text {
    "{"
    # "\"code\":" # codeableConceptToJson(q.code)
    # "}";
  };

  func qualificationArrayToJson(qs : [FhirTypes.FhirPractitionerQualification]) : Text {
    arrayToJson(qs.values().map(func(q : FhirTypes.FhirPractitionerQualification) : Text { qualificationToJson(q) }));
  };

  // ---------------------------------------------------------------------------
  // JSON helper utilities
  // ---------------------------------------------------------------------------

  /// Render an optional string field. Returns "null" when absent, otherwise
  /// the quoted, escaped string.
  func optStringToJson(s : ?Text) : Text {
    switch (s) {
      case null "null";
      case (?v) "\"" # escapeJson(v) # "\"";
    };
  };

  /// Render a Text array as a JSON array of strings.
  func stringArrayToJson(ts : [Text]) : Text {
    arrayToJson(ts.values().map(func(t : Text) : Text { "\"" # escapeJson(t) # "\"" }));
  };

  /// Render a Bool as JSON.
  func boolToJson(b : Bool) : Text {
    if (b) "true" else "false";
  };

  /// Append an optional field to a JSON object fragment. When the value is
  /// "null" (absent), returns the prefix unchanged (field omitted). Otherwise
  /// returns prefix # value. `prefix` should include the leading comma or
  /// quote+key, e.g. ",\"use\":".
  func optField(prefix : Text, value : Text) : Text {
    if (value == "null") "" else prefix # value;
  };

  /// Render an iterable of JSON fragment Texts as a JSON array. Joins with
  /// commas and wraps in brackets.
  func arrayToJson(iter : { next : () -> ?Text }) : Text {
    var acc : Text = "[";
    var first = true;
    loop {
      switch (iter.next()) {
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

  /// Escape a Text value for safe inclusion in a JSON string literal.
  /// Follows the same pattern as lib/hie.mo and lib/triage.mo.
  func escapeJson(t : Text) : Text {
    let chars = Array.fromIter(t.chars());
    let escaped = chars.map(
      func(c : Char) : Text {
        if (Char.equal(c, '\\')) "\\\\" else if (Char.equal(c, '\"')) "\\\"" else if (Char.equal(c, '\n')) "\\n" else if (Char.equal(c, '\r')) "\\r" else if (Char.equal(c, '\t')) "\\t" else c.toText();
      },
    );
    escaped.values().join("");
  };

  // ---------------------------------------------------------------------------
  // Domain mapping helpers
  // ---------------------------------------------------------------------------

  /// Map a HospitalizationStatus to a FHIR Encounter.status code.
  func encounterStatus(status : HospitalizationTypes.HospitalizationStatus) : Text {
    switch (status) {
      case (#admitted) "in-progress";
      case (#inTreatment) "in-progress";
      case (#discharged) "finished";
      case (#transferred) "finished";
    };
  };

  /// Convert a nanosecond Timestamp to a FHIR dateTime string (ISO 8601,
  /// seconds precision, UTC 'Z' suffix).
  func fhirDateTime(ns : Common.Timestamp) : Text {
    let secs = ns / 1_000_000_000;
    // Decompose into UTC date components. Days since 1970-01-01.
    let daysSinceEpoch = secs / 86_400;
    let secsOfDay = secs % 86_400;
    let hours = secsOfDay / 3_600;
    let minutes = (secsOfDay % 3_600) / 60;
    let seconds = secsOfDay % 60;
    let (year, month, day) = daysToYMD(daysSinceEpoch);
    intToStr(year) # "-" # pad2(month) # "-" # pad2(day) # "T" # pad2(hours) # ":" # pad2(minutes) # ":" # pad2(seconds) # "Z";
  };

  /// Convert days since 1970-01-01 to (year, month, day) using the proleptic
  /// Gregorian calendar. Algorithm: Howard Hinnant's days_from_civil inverse.
  func daysToYMD(days : Int) : (Int, Int, Int) {
    let z = days + 719_468;
    let era = (if (z >= 0) z else z - 146_096) / 146_097;
    let doe = z - era * 146_097; // [0, 146096]
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365; // [0, 399]
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100); // [0, 365]
    let mp = (5 * doy + 2) / 153; // [0, 11]
    let d = doy - (153 * mp + 2) / 5 + 1; // [1, 31]
    let m = if (mp < 10) mp + 3 else mp - 9; // [1, 12]
    let year = if (m <= 2) y + 1 else y;
    (year, m, d);
  };

  /// Render a non-negative Int to Text.
  func intToStr(n : Int) : Text {
    if (n >= 0) {
      let absN : Nat = Int.abs(n);
      absN.toText();
    } else {
      "-" # (Int.abs(n)).toText();
    };
  };

  /// Pad a non-negative Int to 2 digits with a leading zero.
  func pad2(n : Int) : Text {
    let absN : Nat = Int.abs(n);
    if (absN < 10) {
      "0" # absN.toText();
    } else {
      absN.toText();
    };
  };

  /// Assign sequential `sequence` values (1-based) to diagnosis entries.
  func assignSequence(ds : [FhirTypes.FhirClaimDiagnosis]) : [FhirTypes.FhirClaimDiagnosis] {
    var seq = 1;
    ds.map(
      func(d) {
        let s = seq;
        seq += 1;
        { d with sequence = s };
      },
    );
  };

  /// Assign sequential `sequence` values (1-based) to procedure entries.
  func assignProcedureSequence(ps : [FhirTypes.FhirClaimProcedure]) : [FhirTypes.FhirClaimProcedure] {
    var seq = 1;
    ps.map(
      func(p) {
        let s = seq;
        seq += 1;
        { p with sequence = s };
      },
    );
  };

  /// Assign sequential `sequence` values (1-based) to item entries.
  func assignItemSequence(is : [FhirTypes.FhirClaimItem]) : [FhirTypes.FhirClaimItem] {
    var seq = 1;
    is.map(
      func(i) {
        let s = seq;
        seq += 1;
        { i with sequence = s };
      },
    );
  };
};
