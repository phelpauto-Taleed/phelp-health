// FHIR R4 resource builder domain types.
//
// These types model FHIR R4 resources as Motoko records that will be
// serialized to JSON for submission to the Social Health Authority (SHA)
// HIE API. They are intentionally structural (no logic) so the lib/fhir
// builder module can compose them into FHIR R4 bundles for preauthorization
// and claim submission, in compliance with the Kenya Core FHIR IG and the
// Kenya Digital Health Act 2023.
//
// Reference: HL7 FHIR R4 (https://hl7.org/fhir/R4/)

import Common "common";

module {
  public type PatientId = Common.PatientId;
  public type HospitalId = Common.HospitalId;
  public type Timestamp = Common.Timestamp;

  /// Top-level FHIR resource type discriminator. Each variant corresponds
  /// to one of the FHIR R4 resources this domain builds. The `resourceType`
  /// text field on each resource record carries the same name as a string
  /// for JSON serialization.
  public type FhirResourceType = {
    #Patient;
    #Coverage;
    #Encounter;
    #Claim;
    #Practitioner;
    #Organization;
    #Bundle;
  };

  /// FHIR Identifier (https://hl7.org/fhir/R4/datatypes.html#Identifier)
  /// `systemUri` models the FHIR `system` URI; the Motoko field is renamed
  /// because `system` is a reserved keyword. The JSON serializer emits the
  /// wire-format key "system" per FHIR R4.
  public type FhirIdentifier = {
    systemUri : Text;
    value : Text;
    use : ?Text;
  };

  /// FHIR Coding (https://hl7.org/fhir/R4/datatypes.html#coding)
  /// `systemUri` models the FHIR `system` URI (reserved-keyword rename).
  public type FhirCoding = {
    systemUri : Text;
    code : Text;
    display : ?Text;
  };

  /// FHIR CodeableConcept (https://hl7.org/fhir/R4/datatypes.html#CodeableConcept)
  public type FhirCodeableConcept = {
    coding : [FhirCoding];
    text : ?Text;
  };

  /// FHIR Reference (https://hl7.org/fhir/R4/references.html#Reference)
  public type FhirReference = {
    reference : Text;
    display : ?Text;
  };

  /// FHIR Money (https://hl7.org/fhir/R4/datatypes.html#money)
  /// `value` is stored as Nat (whole KES amounts; SHA claims use integer
  /// currency units per Kenya Core FHIR IG guidance).
  public type FhirMoney = {
    value : Nat;
    currency : Text;
  };

  /// FHIR HumanName (https://hl7.org/fhir/R4/datatypes.html#HumanName)
  public type FhirHumanName = {
    family : Text;
    given : [Text];
    use : ?Text;
  };

  /// FHIR ContactPoint (https://hl7.org/fhir/R4/datatypes.html#ContactPoint)
  /// `systemUri` models the FHIR `system` field (reserved-keyword rename).
  public type FhirContactPoint = {
    systemUri : Text;
    value : Text;
    use : ?Text;
  };

  /// FHIR Period (https://hl7.org/fhir/R4/datatypes.html#Period)
  /// `start`/`end` are FHIR dateTime strings (ISO 8601).
  public type FhirPeriod = {
    start : ?Text;
    end : ?Text;
  };

  /// FHIR Quantity (https://hl7.org/fhir/R4/datatypes.html#Quantity)
  /// `value` is Nat for unit-counted services (e.g. procedure counts).
  public type FhirQuantity = {
    value : Nat;
    unit : ?Text;
  };

  /// FHIR Address (https://hl7.org/fhir/R4/datatypes.html#Address)
  public type FhirAddress = {
    line : [Text];
    city : ?Text;
    state : ?Text;
    country : ?Text;
  };

  /// FHIR Patient resource (https://hl7.org/fhir/R4/patient.html)
  public type FhirPatientResource = {
    resourceType : Text;
    id : Text;
    identifier : [FhirIdentifier];
    name : [FhirHumanName];
    gender : ?Text;
    birthDate : ?Text;
    telecom : [FhirContactPoint];
    managingOrganization : ?FhirReference;
  };

  /// FHIR Coverage.class backbone element
  /// (https://hl7.org/fhir/R4/coverage-definitions.html#Coverage.class)
  /// `typeCode` models the FHIR `type` field (reserved-keyword rename).
  /// The JSON serializer emits the wire-format key "type" per FHIR R4.
  public type FhirCoverageClass = {
    typeCode : FhirCodeableConcept;
    value : Text;
    name : ?Text;
  };

  /// FHIR Coverage resource (https://hl7.org/fhir/R4/coverage.html)
  /// `typeCode` models the FHIR `type` field (reserved-keyword rename).
  /// `classCode` models the FHIR `class` field (reserved-keyword rename).
  /// The JSON serializer emits the wire-format keys "type" and "class" per
  /// FHIR R4.
  public type FhirCoverageResource = {
    resourceType : Text;
    id : Text;
    status : Text;
    typeCode : FhirCodeableConcept;
    beneficiary : FhirReference;
    payor : [FhirReference];
    identifier : [FhirIdentifier];
    classCode : [FhirCoverageClass];
  };

  /// FHIR Encounter.participant backbone element
  /// (https://hl7.org/fhir/R4/encounter-definitions.html#Encounter.participant)
  /// `typeCode` models the FHIR `type` field (reserved-keyword rename).
  /// The JSON serializer emits the wire-format key "type" per FHIR R4.
  public type FhirEncounterParticipant = {
    typeCode : [FhirCodeableConcept];
    individual : FhirReference;
    period : ?FhirPeriod;
  };

  /// FHIR Encounter.location backbone element
  /// (https://hl7.org/fhir/R4/encounter-definitions.html#Encounter.location)
  public type FhirEncounterLocation = {
    location : FhirReference;
    status : ?Text;
  };

  /// FHIR Encounter resource (https://hl7.org/fhir/R4/encounter.html)
  /// `typeCode` models the FHIR `type` field (reserved-keyword rename).
  /// `classCode` models the FHIR `class` field (reserved-keyword rename).
  /// The JSON serializer emits the wire-format keys "type" and "class" per
  /// FHIR R4.
  public type FhirEncounterResource = {
    resourceType : Text;
    id : Text;
    status : Text;
    classCode : FhirCoding;
    typeCode : [FhirCodeableConcept];
    subject : FhirReference;
    participant : [FhirEncounterParticipant];
    period : ?FhirPeriod;
    location : [FhirEncounterLocation];
    serviceProvider : ?FhirReference;
  };

  /// FHIR Claim.insurance backbone element
  /// (https://hl7.org/fhir/R4/claim-definitions.html#Claim.insurance)
  public type FhirClaimInsurance = {
    sequence : Nat;
    focal : Bool;
    coverage : FhirReference;
  };

  /// FHIR Claim.diagnosis backbone element
  /// (https://hl7.org/fhir/R4/claim-definitions.html#Claim.diagnosis)
  public type FhirClaimDiagnosis = {
    sequence : Nat;
    diagnosisCodeableConcept : FhirCodeableConcept;
  };

  /// FHIR Claim.procedure backbone element
  /// (https://hl7.org/fhir/R4/claim-definitions.html#Claim.procedure)
  public type FhirClaimProcedure = {
    sequence : Nat;
    procedureCodeableConcept : FhirCodeableConcept;
  };

  /// FHIR Claim.item backbone element
  /// (https://hl7.org/fhir/R4/claim-definitions.html#Claim.item)
  public type FhirClaimItem = {
    sequence : Nat;
    productOrService : FhirCodeableConcept;
    net : FhirMoney;
    quantity : ?FhirQuantity;
  };

  /// FHIR Claim resource (https://hl7.org/fhir/R4/claim.html)
  /// `typeCode` models the FHIR `type` field (reserved-keyword rename).
  /// The JSON serializer emits the wire-format key "type" per FHIR R4.
  public type FhirClaimResource = {
    resourceType : Text;
    id : Text;
    status : Text;
    typeCode : FhirCodeableConcept;
    use : Text;
    patient : FhirReference;
    billablePeriod : FhirPeriod;
    created : Text;
    provider : FhirReference;
    insurance : [FhirClaimInsurance];
    diagnosis : [FhirClaimDiagnosis];
    procedure : [FhirClaimProcedure];
    item : [FhirClaimItem];
    total : ?FhirMoney;
  };

  /// FHIR Practitioner.qualification backbone element
  /// (https://hl7.org/fhir/R4/practitioner-definitions.html#Practitioner.qualification)
  public type FhirPractitionerQualification = {
    code : FhirCodeableConcept;
  };

  /// FHIR Practitioner resource (https://hl7.org/fhir/R4/practitioner.html)
  public type FhirPractitionerResource = {
    resourceType : Text;
    id : Text;
    identifier : [FhirIdentifier];
    name : [FhirHumanName];
    qualification : [FhirPractitionerQualification];
  };

  /// FHIR Organization resource (https://hl7.org/fhir/R4/organization.html)
  /// `typeCode` models the FHIR `type` field (reserved-keyword rename).
  /// The JSON serializer emits the wire-format key "type" per FHIR R4.
  public type FhirOrganizationResource = {
    resourceType : Text;
    id : Text;
    identifier : [FhirIdentifier];
    name : Text;
    typeCode : [FhirCodeableConcept];
    telecom : [FhirContactPoint];
    address : [FhirAddress];
  };

  /// Polymorphic FHIR resource — one branch per resource type that can
  /// appear as a Bundle entry. Used by FhirBundleEntry.resource.
  public type FhirResource = {
    #Patient : FhirPatientResource;
    #Coverage : FhirCoverageResource;
    #Encounter : FhirEncounterResource;
    #Claim : FhirClaimResource;
    #Practitioner : FhirPractitionerResource;
    #Organization : FhirOrganizationResource;
  };

  /// FHIR Bundle.entry backbone element
  /// (https://hl7.org/fhir/R4/bundle-definitions.html#Bundle.entry)
  public type FhirBundleEntry = {
    fullUrl : Text;
    resource : FhirResource;
  };

  /// The role of a signer on a FHIR Claim Bundle. Per the Kenya DHA/SHA
  /// pathway, the attending doctor and the hospital billing supervisor
  /// must both digitally sign the Claim Bundle before transmission to
  /// the SHA Claims Management Engine. The variant tags name the two
  /// mandated signer roles.
  public type SignatureRole = {
    #attendingDoctor;
    #billingSupervisor;
  };

  /// A digital signature on a FHIR Claim Bundle. Models the FHIR R4
  /// Signature datatype (https://hl7.org/fhir/R4/datatypes.html#Signature)
  /// as applied to the SHA claim submission flow. `signerPrincipal` is
  /// the Internet Computer principal of the signing user (the doctor or
  /// the billing supervisor); `signerName` is the human-readable display
  /// name captured at signing time; `signerRole` identifies which of the
  /// two mandated roles this signature fulfills; `signedPayloadHash` is
  /// the hash of the canonicalized Claim Bundle payload that was signed
  /// (so the receiver can verify the bundle was not tampered with after
  /// signing); `signedAt` is the nanosecond timestamp of the signature.
  ///
  /// The signature is recorded on the bundle so the SHA Claims
  /// Management Engine can verify both mandated signers signed the same
  /// payload before adjudication. A bundle is not submittable until it
  /// carries at least one #attendingDoctor and one #billingSupervisor
  /// signature.
  public type Signature = {
    signerPrincipal : Principal;
    signerName : Text;
    signerRole : SignatureRole;
    signedPayloadHash : Text;
    signedAt : Timestamp;
  };

  /// FHIR Bundle resource (https://hl7.org/fhir/R4/bundle.html)
  /// `bundleType` is the FHIR bundle-type code (e.g. "collection" for preauth
  /// submission bundles per SHA HIE conventions). Renamed from `type` because
  /// `type` is a Motoko reserved keyword. The JSON serializer emits the
  /// wire-format key "type" per FHIR R4.
  /// `signatures` carries the digital signatures of the attending doctor
  /// and the hospital billing supervisor required by the DHA/SHA pathway
  /// before the bundle is transmitted to the SHA Claims Management Engine.
  /// A bundle is not submittable until `signatures` contains at least one
  /// #attendingDoctor and one #billingSupervisor entry.
  public type FhirBundle = {
    resourceType : Text;
    bundleType : Text;
    entry : [FhirBundleEntry];
    signatures : [Signature];
  };

  /// Input for FHIR bundle construction. Captures the minimal set of
  /// references needed to build a preauthorization or claim bundle:
  /// the patient, the hospital (organization/provider), the claim type
  /// code, and the ICD-10 diagnosis codes and procedure codes to include.
  /// `environmentBase` is the DHI environment base URL (Dev/UAT
  /// https://qa-mis.apeiro-digital.com, Production https://fhir.sha.go.ke)
  /// used to construct absolute `fullUrl` values for every entry in the
  /// bundle per FHIR R4 message-bundle conventions.
  public type FhirBundleInput = {
    environmentBase : Text;
    patientId : PatientId;
    hospitalId : HospitalId;
    claimType : Text;
    diagnoses : [Text];
    procedures : [Text];
  };
};
