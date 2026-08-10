// SHA & Pharmacy DHI Integration Dashboard domain types.
//
// Defines the types for the enterprise-grade SHA & Pharmacy DHI Integration
// Dashboard — a 3-panel workspace for Doctors, Pharmacists, and Hospital
// Billing Managers ensuring end-to-end compliance with the Kenya Digital
// Health Act (2023) and SHA eClaims FHIR R4 standards.
//
// This module is purely additive and COMPOSES existing domain types rather
// than duplicating them. It re-exports / references:
//   - ShaClaimsTypes.ShaScheme, CoverageRef, DualEligibleCoverage, ClaimStatus,
//     ClaimReference, EligibilityResult (lib/sha-claims.mo lifecycle)
//   - HieTypes.Icd11Code, Icd11SearchResult, InterventionCode (lib/hie.mo)
//   - PharmacyTypes.PharmacyDispense (lib/pharmacy.mo tariff lookup)
//   - PreAuthTypes.PreAuthRequest, PreAuthStatus (lib/preauth.mo)
//   - FhirTypes FHIR R4 resource builders (lib/fhir.mo)
//   - DhaAfyalinkTypes DHA connectivity (lib/dha-afyalink.mo)
//
// The contract phase defines types and signatures only; the develop phase
// implements the bodies by delegating to the existing libs (HieLib,
// PharmacyLib, PreAuthLib, ShaClaimsLib, FhirLib, DhaAfyalinkLib,
// MpesaDarajaLib, biometric verify) rather than reimplementing domain logic.
//
// Out of scope (deferred per build exclusion contract): real-time
// adjudication push updates, bulk claim export and CSV/PDF ledger download.

import Common "common";
import ShaClaims "sha-claims";
import Hie "hie";
import Pharmacy "pharmacy";
import PreAuth "preauth";
import Fhir "fhir";
import DhaAfyalink "dha-afyalink";

module {
  public type Timestamp = Common.Timestamp;
  public type PatientId = Common.PatientId;
  public type Result<T> = Common.Result<T, Common.Error>;

  // Re-exported existing types so the dashboard composes rather than
  // duplicates. The develop phase passes these through to / from the
  // existing libs unchanged.
  public type ShaScheme = ShaClaims.ShaScheme;
  public type ClaimStatus = ShaClaims.ClaimStatus;
  public type ClaimReference = ShaClaims.ClaimReference;
  public type CoverageRef = ShaClaims.CoverageRef;
  public type DualEligibleCoverage = ShaClaims.DualEligibleCoverage;
  public type EligibilityResult = ShaClaims.EligibilityResult;
  public type Icd11Code = Hie.Icd11Code;
  public type Icd11SearchResult = Hie.Icd11SearchResult;
  public type InterventionCode = Hie.InterventionCode;
  public type PharmacyDispense = Pharmacy.PharmacyDispense;
  public type PreAuthRequest = PreAuth.PreAuthRequest;
  public type PreAuthStatus = PreAuth.PreAuthStatus;

  // ---------------------------------------------------------------------------
  // Top-level navigation: roles + system state bar
  // ---------------------------------------------------------------------------

  /// Role-based panel selector for the 3-panel DHI dashboard. Each role
  /// sees its own focused panel; #admin (super-admin) can switch between
  /// all three. Drives the role-based tab/switching UX on the frontend.
  public type DhiRole = {
    #doctor;
    #pharmacist;
    #billingManager;
    #admin;
  };

  /// Patient context card shown in the top header (System State Bar).
  /// `crId` is the SHA Client Registry number; `afyaYanguId` is the
  /// Afya Yangu ID (one of the two is the active patient identifier).
  /// `shaRegistrationStatus` is the human-readable SHA registration
  /// status (e.g. "Active"); `capitatedFacilityName` is the capitated
  /// facility name when the patient is capitated (null otherwise).
  public type DhiPatientContext = {
    name : Text;
    crId : ?Text;
    afyaYanguId : ?Text;
    nationalId : ?Text;
    age : ?Nat;
    gender : ?Text;
    shaRegistrationStatus : Text;
    capitatedFacilityName : ?Text;
  };

  /// Fund coverage badges shown in the top header. Each boolean maps to
  /// one of the three coverage pill tags: [ PHCF Active ], [ SHIF Covered ],
  /// [ ECCIF Pre-Authorized ]. Composed from the existing
  /// ShaClaimsTypes.EligibilityResult per-scheme eligibility checks.
  public type DhiFundCoverage = {
    phcfActive : Bool;
    shifCovered : Bool;
    eccifPreAuthorized : Bool;
  };

  /// Live connectivity status for one integration endpoint. `connected`
  /// is the live up/down flag; `latencyMs` is the measured round-trip
  /// latency in milliseconds (0 when the endpoint is down). The System
  /// Connectivity Indicator renders "Connected (Latency <120ms)" when
  /// `connected` is true and `latencyMs < 120`.
  public type DhiEndpointStatus = {
    connected : Bool;
    latencyMs : Nat;
  };

  /// System connectivity indicator shown in the top header. `dhaIsl` is
  /// the DHA Interoperability Services Layer (ISL) status; `shaGateway`
  /// is the SHA eClaims Gateway status. Both are probed by the develop
  /// phase via the existing DhaAfyalinkLib / ShaClaimsLib health-check
  /// paths.
  public type DhiConnectivityStatus = {
    dhaIsl : DhiEndpointStatus;
    shaGateway : DhiEndpointStatus;
  };

  /// The full System State Bar payload returned by getDhiSystemState.
  /// Composes the patient context card, the fund coverage badges, and
  /// the system connectivity indicator into a single response so the
  /// frontend can hydrate the top header in one call.
  public type DhiSystemState = {
    patientContext : ?DhiPatientContext;
    fundCoverage : DhiFundCoverage;
    connectivity : DhiConnectivityStatus;
  };

  // ---------------------------------------------------------------------------
  // Module A: Doctor e-Prescription & SHA Tariff Validator
  // ---------------------------------------------------------------------------

  /// A single ICD-11 diagnostic search result for the Doctor panel's
  /// searchable auto-complete field. `code` is the WHO ICD-11 MMS code;
  /// `description` is the clinical description. Composed from the
  /// existing HieTypes.Icd11Code entries returned by HieLib.searchIcd11.
  public type DhiIcd11SearchResult = {
    code : Text;
    description : Text;
  };

  /// A single drug prescription line in the Doctor panel's prescription
  /// grid. `drugName` is the KEML / MOH OCL drug name; `shaCode` is the
  /// SHA intervention code mapped via the existing pharmacy tariff index;
  /// `dosage` / `frequency` / `duration` / `route` are the prescription
  /// inputs. `shaMruPrice` is the SHA Maximum Reimbursable Unit Price
  /// (from PharmacyLib.lookupTariff); `facilityPrice` is the facility's
  /// price; `requiresPreAuth` flags medications requiring ECCIF or prior
  /// authorization (auto-flagged from the intervention code's
  /// `preauthRequired` field).
  public type DhiPrescriptionLine = {
    drugName : Text;
    shaCode : Text;
    dosage : Text;
    frequency : Text;
    duration : Text;
    route : Text;
    shaMruPrice : Nat;
    facilityPrice : Nat;
    requiresPreAuth : Bool;
  };

  /// Live tariff calculation for the Doctor panel. `lines` are the
  /// per-line tariff results; `runningTotalKes` is the running SHA
  /// reimbursable total across all lines. Composed by aggregating
  /// PharmacyLib.lookupTariff per line in the develop phase.
  public type DhiTariffCalculation = {
    lines : [DhiPrescriptionLine];
    runningTotalKes : Nat;
  };

  /// A pre-authorization request triggered from the Doctor panel when a
  /// medication requires ECCIF or prior authorization. Composed into the
  /// existing PreAuthTypes.PreAuthInput and submitted via
  /// PreAuthLib.createPreAuth in the develop phase. `patientId` is the
  /// active patient; `clinicianId` is the requesting clinician; the
  /// procedure fields map to the existing PreAuthInput shape.
  public type DhiPreAuthRequest = {
    patientId : PatientId;
    clinicianId : Text;
    procedureCode : Text;
    clinicalJustification : Text;
    estimatedCostKes : Nat;
  };

  // ---------------------------------------------------------------------------
  // Module B: Pharmacy Dispensing & Multi-Pay Splitter
  // ---------------------------------------------------------------------------

  /// Lookup key for an active MedicationRequest in the Pharmacy panel.
  /// The pharmacy pulls active MedicationRequest records by scanning a
  /// QR code OR entering the CR-ID. Exactly one of `qrCode` / `crId` is
  /// set; the develop phase resolves the lookup via the existing
  /// pharmacy / SHA claims paths.
  public type DhiMedicationRequestLookup = {
    qrCode : ?Text;
    crId : ?Text;
  };

  /// A single dispense verification table row in the Pharmacy panel.
  /// `itemDescription` is the drug/item description; `prescribedQty` and
  /// `dispensedQty` are the prescribed vs. dispensed quantities;
  /// `unitPriceKes` is the unit price; `shaCoverageKes` is the SHA
  /// coverage amount; `patientCopayKes` is the patient copay amount.
  /// The net SHA claim amount vs. out-of-pocket copay is auto-calculated
  /// across all lines in DhiDispenseVerification.
  public type DhiDispenseLine = {
    itemDescription : Text;
    prescribedQty : Nat;
    dispensedQty : Nat;
    unitPriceKes : Nat;
    shaCoverageKes : Nat;
    patientCopayKes : Nat;
  };

  /// The dispense verification summary for the Pharmacy panel. `lines`
  /// are the per-item dispense rows; `netShaClaimAmount` is the total
  /// SHA claim amount across all lines; `outOfPocketCopay` is the total
  /// patient out-of-pocket copay across all lines.
  public type DhiDispenseVerification = {
    lines : [DhiDispenseLine];
    netShaClaimAmount : Nat;
    outOfPocketCopay : Nat;
  };

  /// Patient authentication method for the Pharmacy panel's
  /// authentication modal. `#biometric` is fingerprint biometric
  /// verification (existing verifyBiometric / EmergencyAdmissionLib
  /// path); `#mpesaOtp` is M-Pesa OTP verification (existing
  /// MpesaDarajaLib STK push + /callback); `#guardian` is guardian
  /// verification; `#payerOverride` is payer authorized override.
  public type DhiAuthMethod = {
    #biometric;
    #mpesaOtp;
    #guardian;
    #payerOverride;
  };

  /// Result of a patient authentication attempt in the Pharmacy panel.
  /// `verified` is the verification outcome; `method` is the method
  /// used; `receiptId` is the generated digital receipt id when
  /// verified; `timestamp` is the verification timestamp.
  public type DhiAuthResult = {
    verified : Bool;
    method : DhiAuthMethod;
    receiptId : ?Text;
    timestamp : Timestamp;
  };

  /// A digital receipt generated upon successful patient authentication
  /// in the Pharmacy panel. `receiptId` is the unique receipt id;
  /// `dispenseVerification` is the dispense verification summary the
  /// receipt covers; `authResult` is the authentication result that
  /// authorized the receipt; `generatedAt` is the generation timestamp.
  public type DhiDigitalReceipt = {
    receiptId : Text;
    dispenseVerification : DhiDispenseVerification;
    authResult : DhiAuthResult;
    generatedAt : Timestamp;
  };

  // ---------------------------------------------------------------------------
  // Module C: SHA eClaim Bundle Generator & Adjudication Dashboard
  // ---------------------------------------------------------------------------

  /// A single FHIR Bundle Preview section in the Claims panel's visual
  /// accordion. Each variant maps to one structured JSON payload
  /// component: Patient, Encounter, Coverage, MedicationRequest,
  /// MedicationDispense, and Claim. The develop phase composes these
  /// from the existing FhirLib / ShaClaimsLib FHIR R4 builders.
  public type DhiFhirBundleSection = {
    #patient;
    #encounter;
    #coverage;
    #medicationRequest;
    #medicationDispense;
    #claim;
  };

  /// One entry in the FHIR Bundle Preview accordion. `section` is the
  /// section kind; `json` is the serialized FHIR R4 JSON for that
  /// section (produced by FhirLib.fhirBundleToJson in the develop
  /// phase).
  public type DhiFhirBundleSectionEntry = {
    section : DhiFhirBundleSection;
    json : Text;
  };

  /// The full FHIR Bundle Preview for the Claims panel. `sections` is
  /// the per-section JSON accordion (one entry per
  /// Patient/Encounter/Coverage/MedicationRequest/MedicationDispense/
  /// Claim); `fullBundleJson` is the complete serialized FHIR R4 bundle
  /// JSON (composed by ShaClaimsLib.buildClaimFhirBundle +
  /// FhirLib.fhirBundleToJson in the develop phase).
  public type DhiFhirBundlePreview = {
    sections : [DhiFhirBundleSectionEntry];
    fullBundleJson : Text;
  };

  /// Severity of a pre-flight validation issue in the Claims panel's
  /// validation engine. `#error` blocks submission (red); `#warning`
  /// is a non-blocking advisory (amber).
  public type DhiValidationSeverity = {
    #error;
    #warning;
  };

  /// A single pre-flight validation issue. `severity` is error vs.
  /// warning; `field` is the dotted path of the offending field (e.g.
  /// `practitioner.kmpdcRegistrationNumber` or `medicationRequest[0].oclCode`);
  /// `message` is the human-readable explanation (e.g. "missing
  /// practitioner KMPDC registration number" or "unmapped OCL drug
  /// code"). Composed from the existing
  /// ShaClaimsTypes.PreSubmissionValidationResult in the develop phase.
  public type DhiValidationIssue = {
    severity : DhiValidationSeverity;
    field : Text;
    message : Text;
  };

  /// Result of the pre-flight validation engine. `valid` is true only
  /// when there are no `#error` issues; `issues` is the full list of
  /// errors and warnings. Renders "Green Valid" when `valid` is true
  /// and `issues` is empty, "Red Error" otherwise.
  public type DhiValidationResult = {
    valid : Bool;
    issues : [DhiValidationIssue];
  };

  /// A single Claims Tracking Ledger row. `claimId` is the SHA claim
  /// reference (SHA-CLAIM-XXXXXX); `submissionTimestamp` is the
  /// submission time; `fundCategory` is the SHA scheme (PHCF/SHIF/ECCIF);
  /// `claimValueKes` is the claim value; `adjudicationStatus` is the
  /// live adjudication status (one of the 9 DHI states + local pre-HIE
  /// states from ShaClaimsTypes.ClaimStatus); `isDemo` flags demo seed
  /// rows so the frontend can clearly distinguish them from real claims
  /// and never overwrite real claims.
  public type DhiClaimLedgerEntry = {
    claimId : ClaimReference;
    submissionTimestamp : Timestamp;
    fundCategory : ShaScheme;
    claimValueKes : Nat;
    adjudicationStatus : ClaimStatus;
    isDemo : Bool;
  };

  /// The Claims Tracking Ledger for the Claims panel. `entries` is the
  /// full list of claim ledger rows (real + demo, with `isDemo` flagging
  /// the demo rows). Composed from the existing ShaClaimsLib claims
  /// list + the demo seed data in the develop phase.
  public type DhiClaimLedger = {
    entries : [DhiClaimLedgerEntry];
  };

  // ---------------------------------------------------------------------------
  // Demo seed data (clearly flagged + isolated from real records)
  // ---------------------------------------------------------------------------

  /// Demo seed data for first-load demonstration. `demoPatients` is the
  /// seeded demo patient contexts; `demoPrescriptions` is the seeded
  /// demo prescription lines; `demoClaims` is the seeded demo claim
  /// ledger entries; `demoCoverageScenarios` is the seeded demo fund
  /// coverage scenarios. ALL demo data is clearly flagged (`isDemo =
  /// true` on every claim ledger entry) and isolated from real records
  /// — the develop phase seeds demo data only when the demo seed store
  /// is empty and never overwrites real claims. `seededAt` is the
  /// timestamp the demo seed was created (0 until seeded).
  public type DhiDemoSeed = {
    demoPatients : [DhiPatientContext];
    demoPrescriptions : [DhiPrescriptionLine];
    demoClaims : [DhiClaimLedgerEntry];
    demoCoverageScenarios : [DhiFundCoverage];
    seededAt : Timestamp;
  };

  /// Status of the demo seed data store. `seeded` is true once the demo
  /// seed has been created (via seedDhiDemoData); `seededAt` is the
  /// timestamp the seed was created (0 until seeded); `demoClaimCount`
  /// is the number of demo claim ledger entries currently seeded.
  public type DhiDemoSeedStatus = {
    seeded : Bool;
    seededAt : Timestamp;
    demoClaimCount : Nat;
  };
};
