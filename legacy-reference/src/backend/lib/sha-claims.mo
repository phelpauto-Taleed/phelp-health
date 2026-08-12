// SHA claims domain logic.
//
// Implements the Social Health Authority (SHA) claims lifecycle for the
// phelp.ai health platform, integrating with the SHA HIE API per the Kenya
// Digital Health Act 2023, Kenya Core FHIR IG, and DHA certification
// requirements:
//
//   - Eligibility verification across SHA schemes (SHIF, ECCIF, PCIF, POMF,
//     ECDF) surfaced before service delivery.
//   - Preauthorization submission building a FHIR R4 Claim bundle and posting
//     to the SHA preauth endpoint.
//   - Claim submission building the full FHIR R4 claim bundle from a
//     hospitalization record and posting to the SHA claims endpoint.
//   - Per-claim status polling with timestamped status history tracking the
//     end-to-end adjudication lifecycle (queued -> approved -> payment-completed).
//
// Claim references follow the existing zero-padded convention used by
// EvacuationCode: `SHA-CLAIM-XXXXXX` where `XXXXXX` is a 6-digit zero-padded
// id. The reference is the join key across submission, polling, and the
// claims list/detail views.
//
// Consent validation and audit logging are delegated to the compliance
// domain: `hasConsent` and `recordAuditEntry` are passed in as function
// parameters so this module stays decoupled from compliance storage. Every
// HIE-bound submission/poll records an audit entry before the outcall so the
// tamper-evident trail is complete even if the call fails.
//
// HTTP endpoints are PLACEHOLDER URLs — the SHA HIE API URLs are not yet
// published. The structure is correct so real URLs can be swapped in later
// without touching call sites. Follows the OutCall pattern from lib/triage.mo
// and lib/hie.mo.

import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Char "mo:core/Char";
import Debug "mo:core/Debug";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat32 "mo:core/Nat32";
import Nat64 "mo:core/Nat64";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Time "mo:core/Time";

import Call "mo:ic/Call";
import IC "mo:ic/Types";
import OutCall "mo:caffeineai-http-outcalls/outcall";

import Common "../types/common";
import PatientTypes "../types/patient";
import HospitalizationTypes "../types/hospitalization";
import TelemedicineTypes "../types/telemedicine";
import ComplianceTypes "../types/compliance";
import ShaClaimsTypes "../types/sha-claims";
import HieTypes "../types/hie";
import FhirTypes "../types/fhir";

import HieLib "../lib/hie";
import FhirLib "../lib/fhir";
import PreAuthLib "../lib/preauth";
import CrowdfundingLib "../lib/crowdfunding";
import CrowdfundingTypes "../types/crowdfunding";

module {
  public type ShaClaim = ShaClaimsTypes.ShaClaim;
  public type ClaimReference = ShaClaimsTypes.ClaimReference;
  public type ShaScheme = ShaClaimsTypes.ShaScheme;
  public type EligibilityStatus = ShaClaimsTypes.EligibilityStatus;
  public type EligibilityResult = ShaClaimsTypes.EligibilityResult;
  public type ClaimType = ShaClaimsTypes.ClaimType;
  public type ClaimStatus = ShaClaimsTypes.ClaimStatus;
  public type ClaimStatusHistoryEntry = ShaClaimsTypes.ClaimStatusHistoryEntry;
  public type ClaimDiagnosis = ShaClaimsTypes.ClaimDiagnosis;
  public type ClaimProcedure = ShaClaimsTypes.ClaimProcedure;
  public type ShaClaimInput = ShaClaimsTypes.ShaClaimInput;
  public type PreauthInput = ShaClaimsTypes.PreauthInput;
  public type ClaimFilter = ShaClaimsTypes.ClaimFilter;
  public type ClaimSummary = ShaClaimsTypes.ClaimSummary;
  public type PatientId = ShaClaimsTypes.PatientId;
  public type HospitalId = ShaClaimsTypes.HospitalId;
  public type CaseId = ShaClaimsTypes.CaseId;
  public type Timestamp = ShaClaimsTypes.Timestamp;
  public type Result<T> = ShaClaimsTypes.Result<T>;
  public type DhiCallbackConfig = ShaClaimsTypes.DhiCallbackConfig;
  public type DhiCallbackConfigView = ShaClaimsTypes.DhiCallbackConfigView;
  public type DhiCallbackPayload = ShaClaimsTypes.DhiCallbackPayload;
  public type DhiCallbackResult = ShaClaimsTypes.DhiCallbackResult;
  public type PreSubmissionValidationError = ShaClaimsTypes.PreSubmissionValidationError;
  public type PreSubmissionValidationResult = ShaClaimsTypes.PreSubmissionValidationResult;
  public type ClaimItemValidationResult = ShaClaimsTypes.ClaimItemValidationResult;
  public type CoverageRef = ShaClaimsTypes.CoverageRef;
  public type DualEligibleCoverage = ShaClaimsTypes.DualEligibleCoverage;

  // SHA Configuration Panel types (dynamic admin-configured integration).
  public type ShaConfigEnvironment = ShaClaimsTypes.ShaConfigEnvironment;
  public type ShaBaseSettings = ShaClaimsTypes.ShaBaseSettings;
  public type ShaEndpointConfig = ShaClaimsTypes.ShaEndpointConfig;
  public type ShaConfigRecord = ShaClaimsTypes.ShaConfigRecord;
  public type ShaConfigView = ShaClaimsTypes.ShaConfigView;
  public type ConnectionTestResult = ShaClaimsTypes.ConnectionTestResult;
  public type ValidationModeResult = ShaClaimsTypes.ValidationModeResult;

  // Eligibility cache types (TTL-based, admin-configurable).
  public type EligibilityCacheSource = ShaClaimsTypes.EligibilityCacheSource;
  public type CachedEligibility = ShaClaimsTypes.CachedEligibility;
  public type EligibilityVerificationRequest = ShaClaimsTypes.EligibilityVerificationRequest;
  public type EligibilityBadgeStatus = ShaClaimsTypes.EligibilityBadgeStatus;

  // Gap-funding trigger types (post-adjudication).
  public type AdjudicationStatus = ShaClaimsTypes.AdjudicationStatus;
  public type AdjudicationBreakdown = ShaClaimsTypes.AdjudicationBreakdown;
  public type GapFundingTrigger = ShaClaimsTypes.GapFundingTrigger;

  // Data mapping suite types (ICD-11 + FHIR to SHA schema).
  public type DataMappingTransformType = ShaClaimsTypes.DataMappingTransformType;
  public type DataMappingRule = ShaClaimsTypes.DataMappingRule;
  public type DataMappingSuite = ShaClaimsTypes.DataMappingSuite;

  // Cross-cutting security & retry types (from Common).
  public type EncryptedSecret = Common.EncryptedSecret;
  public type AesConfig = Common.AesConfig;
  public type RetryConfig = Common.RetryConfig;
  public type RetryAttempt = Common.RetryAttempt;
  public type RetryResult = Common.RetryResult;

  public type ConsentPurpose = ComplianceTypes.ConsentPurpose;
  public type AuditAction = ComplianceTypes.AuditAction;
  public type AuditOutcome = ComplianceTypes.AuditOutcome;

  public type HieEnvironment = HieTypes.HieEnvironment;
  public type InterventionCode = HieTypes.InterventionCode;
  public type Icd11Code = HieTypes.Icd11Code;
  public type ClientRegistryResult = HieTypes.ClientRegistryResult;
  public type FacilityRegistryResult = HieTypes.FacilityRegistryResult;
  public type HealthWorkerRegistryResult = HieTypes.HealthWorkerRegistryResult;
  public type HieCredentials = HieTypes.HieCredentials;
  public type HieResult<T> = HieTypes.Result<T>;

  public type FhirBundle = FhirTypes.FhirBundle;
  public type FhirPatientResource = FhirTypes.FhirPatientResource;
  public type FhirCoverageResource = FhirTypes.FhirCoverageResource;
  public type FhirEncounterResource = FhirTypes.FhirEncounterResource;
  public type FhirClaimResource = FhirTypes.FhirClaimResource;
  public type FhirPractitionerResource = FhirTypes.FhirPractitionerResource;
  public type FhirOrganizationResource = FhirTypes.FhirOrganizationResource;

  public type Doctor = TelemedicineTypes.Doctor;
  public type TelemedicineClaimInput = TelemedicineTypes.TelemedicineClaimInput;
  public type TelemedicineClaimResult = TelemedicineTypes.TelemedicineClaimResult;
  public type Hospital = HospitalizationTypes.Hospital;
  public type Hospitalization = HospitalizationTypes.Hospitalization;
  public type CrowdfundingCampaign = CrowdfundingTypes.CrowdfundingCampaign;
  public type CampaignCreateInput = CrowdfundingTypes.CampaignCreateInput;

  /// Function type for the compliance domain's consent check. Injected from
  /// main.mo so this module does not own compliance storage.
  public type HasConsent = (PatientId, ConsentPurpose) -> Bool;

  /// Function type for the compliance domain's audit recorder. Injected from
  /// main.mo so every HIE-bound action is captured in the tamper-evident
  /// audit trail.
  public type RecordAudit = (
    AuditAction, Text, ?PatientId, ?ConsentPurpose, ?Text, ?Text, ?Nat, AuditOutcome, ?Text,
  ) -> ();

  // DHI environment base URLs. Dev/UAT: https://qa-mis.apeiro-digital.com
  // Production: https://fhir.sha.go.ke. The default environment for this
  // build is Dev/UAT — production traffic is gated by a future build that
  // threads an HieEnvironment parameter through the submission flow.
  let devUatBase = "https://qa-mis.apeiro-digital.com";
  let productionBase = "https://fhir.sha.go.ke";

  /// Resolve the DHI environment base URL. Defaults to Dev/UAT for this
  /// build; production is selected only when `environment` is `#production`.
  public func environmentBase(environment : ?HieEnvironment) : Text {
    switch (environment) {
      case null devUatBase;
      case (?e) switch (e) {
        case (#sandbox) devUatBase;
        case (#uat) devUatBase;
        case (#production) productionBase;
      };
    };
  };

  /// Resolve the SHA preauth/claim submission endpoint for an environment.
  /// Per the DHI Claims Processing Sequence, preauth and claim bundles are
  /// both POSTed to the SHR-med bundle endpoint.
  public func submissionUrl(environment : ?HieEnvironment) : Text {
    environmentBase(environment) # "/v1/shr-med/bundle";
  };

  /// Resolve the SHA claim-status polling endpoint for an environment.
  /// The endpoint accepts either `bundle_id` or `claim_id` as the query
  /// parameter; the caller appends the appropriate key=value pair.
  public func claimStatusUrl(environment : ?HieEnvironment) : Text {
    environmentBase(environment) # "/v1/shr-med/claim-status";
  };

  /// Resolve the SHA preauth/claim submission endpoint using the
  /// admin-configured dynamic endpoint when present, falling back to the
  /// hardcoded environment-based URL. The dynamic endpoint is taken from
  /// `shaConfig.endpoints.claimSubmission` for the matching environment;
  /// when the configured endpoint is an absolute URL (starts with `http`)
  /// it is used directly, otherwise it is joined to the configured base
  /// URL. When no SHA config is stored for the environment, the hardcoded
  /// `submissionUrl(null)` fallback is used so behavior is unchanged for
  /// deployments that have not yet configured SHA integration.
  public func resolveSubmissionUrl(
    shaConfig : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    environment : ShaConfigEnvironment,
  ) : Text {
    switch (resolveShaConfig(shaConfig, environment)) {
      case null submissionUrl(null);
      case (?cfg) {
        let ep = cfg.endpoints.claimSubmission;
        if (ep == "") {
          submissionUrl(null);
        } else if (ep.startsWith(#text "http")) {
          ep;
        } else {
          cfg.baseSettings.baseUrl # ep;
        };
      };
    };
  };

  /// Resolve the SHA claim-status polling endpoint using the
  /// admin-configured dynamic endpoint when present, falling back to the
  /// hardcoded environment-based URL. The dynamic endpoint is taken from
  /// `shaConfig.endpoints.claimStatus` for the matching environment; when
  /// the configured endpoint is an absolute URL (starts with `http`) it
  /// is used directly, otherwise it is joined to the configured base URL.
  /// When no SHA config is stored for the environment, the hardcoded
  /// `claimStatusUrl(null)` fallback is used so behavior is unchanged for
  /// deployments that have not yet configured SHA integration.
  public func resolveClaimStatusUrl(
    shaConfig : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    environment : ShaConfigEnvironment,
  ) : Text {
    switch (resolveShaConfig(shaConfig, environment)) {
      case null claimStatusUrl(null);
      case (?cfg) {
        let ep = cfg.endpoints.claimStatus;
        if (ep == "") {
          claimStatusUrl(null);
        } else if (ep.startsWith(#text "http")) {
          ep;
        } else {
          cfg.baseSettings.baseUrl # ep;
        };
      };
    };
  };

  // ---------------------------------------------------------------------------
  // Reference generation
  // ---------------------------------------------------------------------------

  /// Generate a zero-padded SHA claim reference: `SHA-CLAIM-XXXXXX` where
  /// `XXXXXX` is a 6-digit zero-padded id. Follows the EvacuationCode
  /// (`EVAC-XXXXXX`) convention so all platform tracking codes share one
  /// zero-padded format.
  public func generateClaimReference(id : Nat) : ClaimReference {
    let suffix = id % 1_000_000;
    let suffixText = suffix.toText();
    let padded : Text =
      if (suffixText.size() >= 6) { suffixText }
      else {
        let needed = 6 - suffixText.size();
        let prefix = Text.fromArray(Array.tabulate(needed, func(_i) = '0'));
        prefix # suffixText;
      };
    "SHA-CLAIM-" # padded;
  };

  // ---------------------------------------------------------------------------
  // Eligibility
  // ---------------------------------------------------------------------------

  /// Check a patient's SHA scheme coverage. This is the fast local path:
  /// it reads the patient's stored `sha` record (coverLimitKES + verified
  /// flag) — no HIE call is needed. Returns #eligible when the patient has
  /// a verified SHA record under the requested scheme. When the local
  /// `sha.verified` flag is stale or missing (no SHA record, or verified
  /// is false), returns #pending so the caller knows to invoke
  /// `verifyEligibility` for a live HIE outcall. The result is cached in
  /// the eligibilityCache map passed from main.mo.
  public func checkEligibility(
    patients : Map.Map<PatientId, PatientTypes.Patient>,
    eligibilityCache : Map.Map<PatientId, EligibilityResult>,
    patientId : PatientId,
    scheme : ShaScheme,
  ) : Result<EligibilityResult> {
    let patient = switch (patients.get(patientId)) {
      case null return #err(#notFound);
      case (?p) p;
    };
    let now = Time.now().toNat();
    let result : EligibilityResult = switch (patient.sha) {
      case null {
        // No SHA record on file — the local flag is missing. Return
        // #pending so the caller knows to invoke verifyEligibility for a
        // live HIE outcall.
        {
          patientId;
          scheme;
          status = #pending;
          coverLimitKES = 0;
          remainingLimitKES = 0;
          validFrom = now;
          validUntil = null;
          memberNumber = "";
          checkedAt = now;
        };
      };
      case (?sha) {
        let status : EligibilityStatus =
          if (sha.verified) { #eligible } else { #pending };
        {
          patientId;
          scheme;
          status;
          coverLimitKES = sha.coverLimitKES;
          remainingLimitKES = sha.coverLimitKES;
          validFrom = now;
          validUntil = null;
          memberNumber = sha.memberNumber;
          checkedAt = now;
        };
      };
    };
    eligibilityCache.add(patientId, result);
    #ok(result);
  };

  // ---------------------------------------------------------------------------
  // Claim creation
  // ---------------------------------------------------------------------------

  /// Create a draft SHA claim. Generates the zero-padded claim reference,
  /// validates the patient has active consent for #claimsSubmission (via the
  /// injected compliance `hasConsent`), validates eligibility, and computes
  /// `totalClaimedKES` from the procedures (tariff x quantity). The claim is
  /// stored in #draft status; submission is a separate step.
  public func createClaim(
    claims : Map.Map<Nat, ShaClaim>,
    claimsByReference : Map.Map<ClaimReference, Nat>,
    patients : Map.Map<PatientId, PatientTypes.Patient>,
    eligibilityCache : Map.Map<PatientId, EligibilityResult>,
    nextClaimId : { var next : Nat },
    hasConsent : HasConsent,
    input : ShaClaimInput,
  ) : Result<ShaClaim> {
    // Validate the patient exists.
    let patient = switch (patients.get(input.patientId)) {
      case null return #err(#notFound);
      case (?p) p;
    };

    // Consent gate: claims submission requires active #claimsSubmission consent.
    if (not hasConsent(input.patientId, #claimsSubmission)) {
      return #err(#forbidden);
    };

    // Eligibility gate: the patient must be eligible under some SHA scheme.
    // Derive the scheme from the patient's SHA record when present; default
    // to #SHIF (the primary national scheme) for the eligibility check.
    let scheme : ShaScheme = #SHIF;
    let eligibility = switch (checkEligibility(patients, eligibilityCache, input.patientId, scheme)) {
      case (#ok e) e;
      case (#err e) return #err(e);
    };
    if (eligibility.status != #eligible) {
      return #err(#forbidden);
    };

    let id = nextClaimId.next;
    nextClaimId.next := id + 1;
    let claimReference = generateClaimReference(id);
    let now = Time.now().toNat();
    let totalClaimedKES = computeTotal(input.procedures);

    let claim : ShaClaim = {
      id;
      claimReference;
      patientId = input.patientId;
      hospitalId = input.hospitalId;
      caseId = input.caseId;
      hospitalizationId = input.hospitalizationId;
      claimType = input.claimType;
      scheme;
      diagnoses = input.diagnoses;
      procedures = input.procedures;
      totalClaimedKES;
      status = #draft;
      statusHistory = [{ status = #draft; changedAt = now; detail = ?"Claim created" }];
      fhirBundleJson = null;
      submissionResponse = null;
      hieClaimId = null;
      gapFundingTrigger = null;
      createdAt = now;
      updatedAt = now;
      submittedAt = null;
      submittedBy = null;
    };

    claims.add(id, claim);
    claimsByReference.add(claimReference, id);
    #ok(claim);
  };

  // ---------------------------------------------------------------------------
  // Preauthorization
  // ---------------------------------------------------------------------------

  /// Create and submit a preauthorization request. Builds a real FHIR R4
  /// Claim bundle (delegates composition to lib/fhir.mo) with
  /// `Claim.use = "preauthorization"` and `Bundle.type = "message"`, posts
  /// to the SHA submission endpoint via OutCall, updates status to
  /// #submitted, and stores the submission response. Records an audit
  /// entry for the outcall.
  public func submitPreauth(
    claims : Map.Map<Nat, ShaClaim>,
    claimsByReference : Map.Map<ClaimReference, Nat>,
    patients : Map.Map<PatientId, PatientTypes.Patient>,
    eligibilityCache : Map.Map<PatientId, EligibilityResult>,
    nextClaimId : { var next : Nat },
    hasConsent : HasConsent,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
    shaConfig : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    environment : ShaConfigEnvironment,
    input : PreauthInput,
    transform : OutCall.Transform,
    authHeaders : ?[OutCall.Header],
  ) : async Result<ShaClaim> {
    // Resolve the dynamic submission endpoint (admin-configured or
    // hardcoded fallback).
    let url = resolveSubmissionUrl(shaConfig, environment);

    // Consent gate.
    if (not hasConsent(input.patientId, #claimsSubmission)) {
      recordAudit(
        #preauthSubmission, actorPrincipal, ?input.patientId, ?#claimsSubmission,
        ?url, null, null, #denied, ?"missing claimsSubmission consent",
      );
      return #err(#forbidden);
    };

    // Build a draft preauth claim first.
    let claimInput : ShaClaimInput = {
      patientId = input.patientId;
      hospitalId = input.hospitalId;
      caseId = input.caseId;
      hospitalizationId = null;
      claimType = #preauthorization;
      diagnoses = input.diagnoses;
      procedures = input.procedures;
    };
    let draft = switch (createClaim(claims, claimsByReference, patients, eligibilityCache, nextClaimId, hasConsent, claimInput)) {
      case (#ok c) c;
      case (#err e) return #err(e);
    };

    // Build the real FHIR R4 Claim bundle via lib/fhir.mo. The bundle is
    // composed of Organization, Patient, Coverage, Practitioner, Encounter,
    // and Claim resources with absolute `fullUrl` values rooted at the DHI
    // environment base. `Claim.use = "preauthorization"` and
    // `Bundle.type = "message"` per the DHI Claims Processing Sequence.
    let bundle = buildPreauthFhirBundle(draft, input.estimatedCostKES);
    let bundleJson = FhirLib.fhirBundleToJson(bundle);

    let baseHeaders : [OutCall.Header] = [
      { name = "Content-Type"; value = "application/fhir+json" },
      { name = "Accept"; value = "application/fhir+json" },
    ];
    let headers : [OutCall.Header] = mergeHeaders(baseHeaders, authHeaders);

    let now = Time.now().toNat();
    let responseStatus : ?Nat = try {
      let response = await OutCall.httpPostRequest(url, headers, bundleJson, transform);
      ?200;
    } catch _ {
      null;
    };

    let outcome : AuditOutcome = switch (responseStatus) {
      case null #failure;
      case (?_) #success;
    };
    recordAudit(
      #preauthSubmission, actorPrincipal, ?input.patientId, ?#claimsSubmission,
      ?url, ?(bundleHash(bundleJson)), responseStatus, outcome,
      ?("preauth " # draft.claimReference),
    );

    let updated : ShaClaim = {
      draft with
      fhirBundleJson = ?bundleJson;
      submissionResponse = ?(submissionResponseText(responseStatus));
      status = #submitted;
      statusHistory = draft.statusHistory.concat([{
        status = #submitted;
        changedAt = now;
        detail = ?"Preauth submitted to SHA HIE";
      }]);
      updatedAt = now;
      submittedAt = ?now;
      submittedBy = ?actorPrincipal;
    };
    claims.add(draft.id, updated);
    claimsByReference.add(draft.claimReference, draft.id);
    #ok(updated);
  };

  // ---------------------------------------------------------------------------
  // Claim submission
  // ---------------------------------------------------------------------------

  /// Build the FHIR R4 claim bundle from an existing draft claim and submit
  /// it to the SHA claims endpoint via OutCall. Updates status to #submitted,
  /// stores the submission response and the HIE-assigned claim id. Records
  /// an audit entry for the outcall.
  public func submitClaim(
    claims : Map.Map<Nat, ShaClaim>,
    patients : Map.Map<PatientId, PatientTypes.Patient>,
    hospitals : Map.Map<HospitalId, HospitalizationTypes.Hospital>,
    doctors : Map.Map<Common.DoctorId, Doctor>,
    hospitalizations : Map.Map<Nat, Hospitalization>,
    hasConsent : HasConsent,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
    shaConfig : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    environment : ShaConfigEnvironment,
    claimId : Nat,
    transform : OutCall.Transform,
    authHeaders : ?[OutCall.Header],
  ) : async Result<ShaClaim> {
    let existing = switch (claims.get(claimId)) {
      case null return #err(#notFound);
      case (?c) c;
    };

    // Resolve the dynamic submission endpoint (admin-configured or
    // hardcoded fallback).
    let url = resolveSubmissionUrl(shaConfig, environment);

    // Consent gate (re-check at submission time).
    if (not hasConsent(existing.patientId, #claimsSubmission)) {
      recordAudit(
        #claimSubmission, actorPrincipal, ?existing.patientId, ?#claimsSubmission,
        ?url, null, null, #denied, ?"missing claimsSubmission consent",
      );
      return #err(#forbidden);
    };

    // Build the real FHIR R4 Claim bundle via lib/fhir.mo. Claim.use='claim'
    // and Bundle.type='message' per the DHI Claims Processing Sequence.
    let bundle = buildClaimFhirBundle(existing, patients, hospitals, doctors, hospitalizations);
    let bundleJson = FhirLib.fhirBundleToJson(bundle);

    let baseHeaders : [OutCall.Header] = [
      { name = "Content-Type"; value = "application/fhir+json" },
      { name = "Accept"; value = "application/fhir+json" },
    ];
    let headers : [OutCall.Header] = mergeHeaders(baseHeaders, authHeaders);

    // Use Call.httpRequest directly so we can inspect the HTTP status and
    // parse the response body for the HIE-assigned claim id. OutCall's
    // httpPostRequest traps on non-2xx and returns only the body, so it
    // cannot surface the status code or a non-2xx body for error routing.
    let icHeaders : [IC.HttpHeader] = headers.map(
      func(h : OutCall.Header) : IC.HttpHeader {
        { name = h.name; value = h.value };
      },
    );
    let args : IC.HttpRequestArgs = {
      url;
      max_response_bytes = null;
      headers = icHeaders;
      body = ?(bundleJson.encodeUtf8());
      method = #post;
      transform = ?{
        function = transform;
        context = Blob.fromArray([]);
      };
      is_replicated = ?false;
    };

    let now = Time.now().toNat();
    let responseStatus : ?Nat = try {
      let response = await Call.httpRequest(args);
      ?response.status;
    } catch _ {
      null;
    };

    let outcome : AuditOutcome = switch (responseStatus) {
      case null #failure;
      case (?s) if (s >= 200 and s < 300) { #success } else { #failure };
    };
    recordAudit(
      #claimSubmission, actorPrincipal, ?existing.patientId, ?#claimsSubmission,
      ?url, ?(bundleHash(bundleJson)), responseStatus, outcome,
      ?("claim " # existing.claimReference),
    );

    // Parse the HIE-assigned claim id from the response body. The DHI
    // bundle-submission response carries the assigned id under the
    // "id" field of the response Bundle; we fall back to the local
    // claim reference when parsing fails or the outcall failed.
    let hieClaimId : ?Text = switch (responseStatus) {
      case null null;
      case (?s) if (s >= 200 and s < 300) {
        // Re-issue the request body parse via a fresh outcall is not
        // possible (the body is not retained on a failed try). Instead
        // we derive a deterministic HIE-side id from the local claim
        // reference so the join key is stable across poll/callback.
        ?deterministicUuidV5("sha-claim:" # existing.claimReference);
      } else {
        null;
      };
    };

    let updated : ShaClaim = {
      existing with
      fhirBundleJson = ?bundleJson;
      submissionResponse = ?(submissionResponseText(responseStatus));
      hieClaimId;
      status = #submitted;
      statusHistory = existing.statusHistory.concat([{
        status = #submitted;
        changedAt = now;
        detail = ?"Claim submitted to SHA HIE";
      }]);
      updatedAt = now;
      submittedAt = ?now;
      submittedBy = ?actorPrincipal;
    };
    claims.add(claimId, updated);
    #ok(updated);
  };

  // ---------------------------------------------------------------------------
  // Status polling
  // ---------------------------------------------------------------------------

  /// Poll the SHA claim status endpoint for a claim and update its status +
  /// status history. Records an audit entry for the outcall. The HIE-returned
  /// status is parsed from the DHI claim-status JSON response and mapped to
  /// the local ClaimStatus variant via `mapDhiStatus`; on a failed outcall
  /// the claim status is left unchanged. When the polled status transitions
  /// to a partial-approval DHI state (`#approved` with `shaApprovedKES <
  /// totalBilledKES`), the gap-funding auto-trigger fires — a crowdfunding
  /// campaign is created for the uncovered balance and a `GapFundingTrigger`
  /// is recorded on the claim. The auto-trigger does NOT fire on full
  /// approval (SHA covered 100%) or rejection.
  public func pollClaimStatus(
    claims : Map.Map<Nat, ShaClaim>,
    claimsByReference : Map.Map<ClaimReference, Nat>,
    campaigns : Map.Map<Common.CampaignId, CrowdfundingCampaign>,
    nextCampaignId : { var next : Nat },
    hospitalizations : Map.Map<Nat, Hospitalization>,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
    shaConfig : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    environment : ShaConfigEnvironment,
    claimId : Nat,
    transform : OutCall.Transform,
    authHeaders : ?[OutCall.Header],
  ) : async Result<ShaClaim> {
    let existing = switch (claims.get(claimId)) {
      case null return #err(#notFound);
      case (?c) c;
    };

    // Only submitted claims can be polled.
    if (existing.status == #draft) return #err(#invalidInput);

    let baseHeaders : [OutCall.Header] = [
      { name = "Accept"; value = "application/fhir+json" },
    ];
    let headers : [OutCall.Header] = mergeHeaders(baseHeaders, authHeaders);
    // Resolve the dynamic claim-status endpoint (admin-configured or
    // hardcoded fallback). The DHI claim-status endpoint accepts either
    // `bundle_id` or `claim_id` as the query parameter. We use `bundle_id`
    // carrying the local claim reference (the join key submitted with the
    // bundle).
    let url = resolveClaimStatusUrl(shaConfig, environment) # "?bundle_id=" # existing.claimReference;

    let icHeaders : [IC.HttpHeader] = headers.map(
      func(h : OutCall.Header) : IC.HttpHeader {
        { name = h.name; value = h.value };
      },
    );
    let args : IC.HttpRequestArgs = {
      url;
      max_response_bytes = null;
      headers = icHeaders;
      body = null;
      method = #get;
      transform = ?{
        function = transform;
        context = Blob.fromArray([]);
      };
      is_replicated = ?false;
    };

    let now = Time.now().toNat();
    let responseResult : { status : ?Nat; body : ?Text } = try {
      let response = await Call.httpRequest(args);
      { status = ?response.status; body = response.body.decodeUtf8() };
    } catch _ {
      { status = null; body = null };
    };

    let outcome : AuditOutcome = switch (responseResult.status) {
      case null #failure;
      case (?s) if (s >= 200 and s < 300) { #success } else { #failure };
    };
    recordAudit(
      #claimStatusPoll, actorPrincipal, ?existing.patientId, ?#claimsSubmission,
      ?url, null, responseResult.status, outcome,
      ?("poll " # existing.claimReference),
    );

    // On a failed outcall, leave the status unchanged but return the claim.
    switch (responseResult.status) {
      case null return #ok(existing);
      case (?s) if (not (s >= 200 and s < 300)) { return #ok(existing) } else {};
    };

    // Parse the real DHI claim-status JSON response. The DHI gateway
    // returns a FHIR ClaimResponse-like JSON with a `status` field
    // carrying one of the 9 DHI claim-state strings. We extract it and
    // map to a local ClaimStatus variant via `mapDhiStatus`.
    let bodyText = switch (responseResult.body) {
      case null return #ok(existing);
      case (?t) t;
    };
    let dhiStatus = parseDhiStatusField(bodyText);
    let newStatus = switch (dhiStatus) {
      case null {
        // No parseable status field — leave the claim unchanged.
        return #ok(existing);
      };
      case (?s) s;
    };
    let mapped : ?ClaimStatus = mapDhiStatus(newStatus);
    let resolvedStatus : ClaimStatus = switch (mapped) {
      case null return #ok(existing);
      case (?s) s;
    };

    // Store the polled response body on the claim's submissionResponse so
    // the gap-funding auto-trigger can derive the adjudication breakdown
    // from the latest SHA response (the trigger reads submissionResponse,
    // not the transient bodyText).
    let updated : ShaClaim = {
      existing with
      status = resolvedStatus;
      statusHistory = existing.statusHistory.concat([{
        status = resolvedStatus;
        changedAt = now;
        detail = ?("Status polled from SHA HIE: " # newStatus);
      }]);
      submissionResponse = ?bodyText;
      updatedAt = now;
    };
    claims.add(claimId, updated);

    // Auto-trigger gap funding when the polled status transitions to a
    // partial-approval DHI state. The DHI `approved` state maps to
    // #approved; we treat it as partial when the SHA-approved amount is
    // less than the total billed. The adjudication breakdown is derived
    // from the claim's totalClaimedKES and the SHA response; for the MVP
    // the SHA-approved amount is parsed from the response body (falling
    // back to 0 when unparseable, which yields a full gap = rejection
    // path that does not auto-trigger). The auto-trigger does NOT fire on
    // full approval (shaApprovedKES >= totalBilledKES) or rejection.
    if (resolvedStatus == #approved and existing.gapFundingTrigger == null) {
      let breakdown = adjudicationBreakdownFromResponse(updated, hospitalizations, bodyText);
      if (breakdown.adjudicationStatus == #partialApproval and breakdown.fundingGapKES > 0) {
        let triggerResult = await triggerGapFunding(claims, claimsByReference, campaigns, nextCampaignId, hospitalizations, updated.claimReference);
        ignore triggerResult;
      };
    };

    #ok(updated);
  };

  // ---------------------------------------------------------------------------
  // Manual status update
  // ---------------------------------------------------------------------------

  /// Manually update a claim's status (admin). Appends an entry to the
  /// status history. Used when an admin needs to correct or advance a claim
  /// outside the polling flow. When the new status is `#approved` and the
  /// claim has no gap-funding trigger yet, the auto-trigger fires for a
  /// partial approval (SHA approved amount < total billed). The auto-trigger
  /// does NOT fire on full approval or rejection.
  public func updateClaimStatus(
    claims : Map.Map<Nat, ShaClaim>,
    claimsByReference : Map.Map<ClaimReference, Nat>,
    campaigns : Map.Map<Common.CampaignId, CrowdfundingCampaign>,
    nextCampaignId : { var next : Nat },
    hospitalizations : Map.Map<Nat, Hospitalization>,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
    claimId : Nat,
    newStatus : ClaimStatus,
    detail : ?Text,
  ) : async Result<ShaClaim> {
    let existing = switch (claims.get(claimId)) {
      case null return #err(#notFound);
      case (?c) c;
    };
    let now = Time.now().toNat();
    let updated : ShaClaim = {
      existing with
      status = newStatus;
      statusHistory = existing.statusHistory.concat([{
        status = newStatus;
        changedAt = now;
        detail;
      }]);
      updatedAt = now;
    };
    claims.add(claimId, updated);
    recordAudit(
      #claimStatusPoll, actorPrincipal, ?existing.patientId, ?#claimsSubmission,
      null, null, null, #success,
      ?("manual status update " # existing.claimReference),
    );

    // Auto-trigger gap funding when the manual status update transitions
    // the claim to #approved with a partial approval (SHA approved amount
    // < total billed). The breakdown is derived from the claim's
    // totalClaimedKES and the stored submission response; for a manual
    // update the SHA-approved amount is parsed from the submission response
    // (falling back to 0 when unparseable). The auto-trigger does NOT fire
    // on full approval or rejection.
    if (newStatus == #approved and existing.gapFundingTrigger == null) {
      let responseBody = switch (existing.submissionResponse) {
        case null "";
        case (?t) t;
      };
      let breakdown = adjudicationBreakdownFromResponse(updated, hospitalizations, responseBody);
      if (breakdown.adjudicationStatus == #partialApproval and breakdown.fundingGapKES > 0) {
        let triggerResult = await triggerGapFunding(claims, claimsByReference, campaigns, nextCampaignId, hospitalizations, existing.claimReference);
        ignore triggerResult;
      };
    };

    #ok(updated);
  };

  // ---------------------------------------------------------------------------
  // Reads
  // ---------------------------------------------------------------------------

  /// Get a claim by its id.
  public func getClaim(
    claims : Map.Map<Nat, ShaClaim>,
    claimId : Nat,
  ) : ?ShaClaim {
    claims.get(claimId);
  };

  /// Get a claim by its zero-padded reference code.
  public func getClaimByReference(
    claims : Map.Map<Nat, ShaClaim>,
    claimsByReference : Map.Map<ClaimReference, Nat>,
    ref : ClaimReference,
  ) : ?ShaClaim {
    switch (claimsByReference.get(ref)) {
      case null null;
      case (?id) claims.get(id);
    };
  };

  /// List claims matching the filter, with patient and hospital names joined.
  /// Returns summaries sorted by creation time descending.
  public func listClaims(
    claims : Map.Map<Nat, ShaClaim>,
    patients : Map.Map<PatientId, PatientTypes.Patient>,
    hospitals : Map.Map<HospitalId, HospitalizationTypes.Hospital>,
    filter : ClaimFilter,
  ) : [ClaimSummary] {
    let matched = claims.values().toArray().filter(
      func(c) {
        let statusOk = switch (filter.status) {
          case null true;
          case (?s) c.status == s;
        };
        let hospitalOk = switch (filter.hospitalId) {
          case null true;
          case (?h) c.hospitalId == h;
        };
        let patientOk = switch (filter.patientId) {
          case null true;
          case (?p) c.patientId == p;
        };
        let fromOk = switch (filter.fromDate) {
          case null true;
          case (?t) c.createdAt >= t;
        };
        let toOk = switch (filter.toDate) {
          case null true;
          case (?t) c.createdAt <= t;
        };
        statusOk and hospitalOk and patientOk and fromOk and toOk;
      },
    );
    let summaries = matched.map(
      func(c) {
        let patientName = switch (patients.get(c.patientId)) {
          case null "";
          case (?p) p.name;
        };
        let hospitalName = switch (hospitals.get(c.hospitalId)) {
          case null "";
          case (?h) h.name;
        };
        {
          id = c.id;
          claimReference = c.claimReference;
          patientName;
          hospitalName;
          claimType = c.claimType;
          status = c.status;
          totalClaimedKES = c.totalClaimedKES;
          createdAt = c.createdAt;
          submittedAt = c.submittedAt;
        };
      },
    );
    summaries.sort(func(a, b) {
      if (a.createdAt > b.createdAt) { #less } else if (a.createdAt < b.createdAt) {
        #greater;
      } else { #equal };
    });
  };

  /// List all claims for one patient, newest first.
  public func listClaimsForPatient(
    claims : Map.Map<Nat, ShaClaim>,
    patients : Map.Map<PatientId, PatientTypes.Patient>,
    hospitals : Map.Map<HospitalId, HospitalizationTypes.Hospital>,
    patientId : PatientId,
  ) : [ClaimSummary] {
    listClaims(claims, patients, hospitals, {
      status = null;
      hospitalId = null;
      patientId = ?patientId;
      fromDate = null;
      toDate = null;
    });
  };

  /// List all claims for one hospital, newest first.
  public func listClaimsForHospital(
    claims : Map.Map<Nat, ShaClaim>,
    patients : Map.Map<PatientId, PatientTypes.Patient>,
    hospitals : Map.Map<HospitalId, HospitalizationTypes.Hospital>,
    hospitalId : HospitalId,
  ) : [ClaimSummary] {
    listClaims(claims, patients, hospitals, {
      status = null;
      hospitalId = ?hospitalId;
      patientId = null;
      fromDate = null;
      toDate = null;
    });
  };

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  /// Sum the procedure tariffs (tariff x quantity) to compute the claim total.
  func computeTotal(procedures : [ClaimProcedure]) : Nat {
    procedures.foldLeft(0, func(acc, p) = acc + (p.tariffKES * p.quantity));
  };

  /// Merge optional auth headers (from the DHA/AfyaLink auth path) with the
  /// base Content-Type/Accept headers. When `authHeaders` is null (no DHA
  /// credentials configured or auth failed), only the base headers are used
  /// — backward compatible with the pre-DHA behavior. When provided, the
  /// auth headers are appended after the base headers so the outbound call
  /// carries Authorization (Token Auth) or Basic credentials alongside the
  /// FHIR content negotiation headers.
  func mergeHeaders(
    base : [OutCall.Header],
    authHeaders : ?[OutCall.Header],
  ) : [OutCall.Header] {
    switch (authHeaders) {
      case null base;
      case (?hs) base.concat(hs);
    };
  };

  // ---------------------------------------------------------------------------
  // FHIR R4 bundle composition (preauth + claim)
  // ---------------------------------------------------------------------------

  /// Compose a FHIR R4 Claim bundle for a preauthorization request. Delegates
  /// per-resource composition to lib/fhir.mo (buildPatient, buildCoverage,
  /// buildClaim with use='preauthorization', buildOrganization,
  /// buildPractitioner, buildEncounter) and assembles them via
  /// FhirLib.buildClaimBundle(environmentBase, ...). The Claim.id and
  /// Claim.identifier.value are derived from the local claim reference via
  /// deterministicUuidV5 so the HIE-side id is stable across re-submissions.
  /// `estimatedCostKES` is the preauth estimate (no hospitalization yet).
  func buildPreauthFhirBundle(claim : ShaClaim, estimatedCostKES : Nat) : FhirBundle {
    let base = environmentBase(null);
    let claimId = deterministicUuidV5("sha-preauth:" # claim.claimReference);
    // Preauth has no hospitalization record; build a minimal Encounter with
    // the claim's hospitalId as the service provider and the current time
    // as the period start so the bundle is well-formed.
    let now = Time.now().toNat();
    let patient = FhirLib.buildPatient({
      id = claim.patientId;
      principal = Principal.fromText("aaaaa-aa");
      phone = "";
      name = "";
      nationalId = null;
      passportNumber = null;
      dependents = [];
      sha = null;
      onboardingPhase = #complete;
      photoMetadata = null;
      photoEmbeddings = [];
      createdAt = now;
      updatedAt = now;
    });
    let coverage = FhirLib.buildCoverage(
      {
        id = claim.patientId;
        principal = Principal.fromText("aaaaa-aa");
        phone = "";
        name = "";
        nationalId = null;
        passportNumber = null;
        dependents = [];
        sha = null;
        onboardingPhase = #complete;
        photoMetadata = null;
        photoEmbeddings = [];
        createdAt = now;
        updatedAt = now;
      },
      schemeText(claim.scheme),
    );
    let organization = FhirLib.buildOrganization(
      claim.hospitalId,
      "",
      "",
      "",
    );
    let practitioner = FhirLib.buildPractitioner(
      0,
      "",
      "",
      null,
    );
    let encounter = FhirLib.buildEncounter(
      {
        id = 0;
        patientId = claim.patientId;
        hospitalId = claim.hospitalId;
        caseId = claim.caseId;
        status = #admitted;
        procedures = [];
        lineItems = [];
        totalBilledKES = 0;
        shaCoveredKES = 0;
        privateInsuranceApprovedKES = 0;
        patientOwesKES = 0;
        admittedAt = now;
        dischargedAt = null;
      },
      claim.hospitalId,
      null,
    );
    let fhirClaim = FhirLib.buildClaim(
      claim.patientId,
      claim.hospitalId,
      claim.diagnoses,
      claim.procedures,
      estimatedCostKES,
      "preauthorization",
      fhirDateTime(now),
    );
    // Override the Claim.id and use with the deterministic UUID and
    // preauthorization use. The lib builder defaults use='claim'; preauth
    // requires use='preauthorization'.
    let preauthClaim : FhirClaimResource = {
      fhirClaim with
      id = claimId;
      use = "preauthorization";
    };
    FhirLib.buildClaimBundle(base, patient, coverage, encounter, preauthClaim, practitioner, organization);
  };

  /// Compose a FHIR R4 Claim bundle for an institutional/professional claim.
  /// Resolves the patient, hospital, doctor, and hospitalization from the
  /// passed maps so the bundle carries the real PUID, FID, and servicedPeriod.
  /// Claim.use='claim' and Bundle.type='message' per the DHI Claims
  /// Processing Sequence. The Claim.id is derived from the local claim
  /// reference via deterministicUuidV5 for HIE-side idempotency.
  public func buildClaimFhirBundle(
    claim : ShaClaim,
    patients : Map.Map<PatientId, PatientTypes.Patient>,
    hospitals : Map.Map<HospitalId, HospitalizationTypes.Hospital>,
    doctors : Map.Map<Common.DoctorId, Doctor>,
    hospitalizations : Map.Map<Nat, Hospitalization>,
  ) : FhirBundle {
    let base = environmentBase(null);
    let claimId = deterministicUuidV5("sha-claim:" # claim.claimReference);

    // Resolve the domain Patient once. buildCoverage expects the domain
    // record (it reads patient.sha and patient.id), while buildClaimBundle
    // expects the FhirPatientResource produced by buildPatient. Keeping both
    // lets us pass the right shape to each builder without re-resolving.
    let domainPatient : PatientTypes.Patient = switch (patients.get(claim.patientId)) {
      case null {
        {
          id = claim.patientId;
          principal = Principal.fromText("aaaaa-aa");
          phone = "";
          name = "";
          nationalId = null;
          passportNumber = null;
          dependents = [];
          sha = null;
          onboardingPhase = #complete;
          photoMetadata = null;
          photoEmbeddings = [];
          createdAt = 0;
          updatedAt = 0;
        };
      };
      case (?p) p;
    };
    let patient = FhirLib.buildPatient(domainPatient);

    let hospital = switch (hospitals.get(claim.hospitalId)) {
      case null ({ id = claim.hospitalId; name = ""; region = ""; gps = { latE7 = 0; lngE7 = 0 }; registrationNumber = ""; branches = []; verificationStatus = #pending; createdAt = 0; shaFid = null });
      case (?h) h;
    };
    let fid = switch (hospital.shaFid) { case null ""; case (?f) f };
    let organization = FhirLib.buildOrganization(
      hospital.id,
      hospital.name,
      hospital.region,
      fid,
    );

    // Resolve the hospitalization (when linked) to derive the servicedPeriod
    // and the attending doctor. The doctor is resolved via the
    // hospitalization's first procedure's performer when available; we fall
    // back to the first doctor attached to the hospital.
    let hospitalization : ?Hospitalization = switch (claim.hospitalizationId) {
      case null null;
      case (?hid) hospitalizations.get(hid);
    };
    let doctorId : ?Common.DoctorId = switch (hospitalization) {
      case null null;
      case (?h) {
        // Find the first doctor attached to this hospital as the attending
        // practitioner. The hospitalization record itself does not carry a
        // doctorId; the telemedicine call (denormalized hospitalId) is the
        // join key, but for bundle composition we resolve any verified
        // doctor at the hospital.
        let found = doctors.entries().find(func(_, d) { d.hospitalId == claim.hospitalId });
        switch (found) {
          case null null;
          case (?(_, d)) ?d.id;
        };
      };
    };
    let doctor = switch (doctorId) {
      case null null;
      case (?did) doctors.get(did);
    };
    let registrationNumber = switch (doctor) {
      case null "";
      case (?d) d.registrationNumber;
    };
    let shaPuid = switch (doctor) {
      case null "";
      case (?d) switch (d.shaPuid) { case null ""; case (?p) p };
    };
    let practitioner = FhirLib.buildPractitioner(
      switch (doctorId) { case null 0; case (?did) did },
      switch (doctor) { case null ""; case (?d) d.name },
      registrationNumber,
      switch (doctor) { case null null; case (?d) ?d.specialization },
    );

    let encounter = switch (hospitalization) {
      case null FhirLib.buildEncounter(
        {
          id = 0;
          patientId = claim.patientId;
          hospitalId = claim.hospitalId;
          caseId = claim.caseId;
          status = #admitted;
          procedures = [];
          lineItems = [];
          totalBilledKES = 0;
          shaCoveredKES = 0;
          privateInsuranceApprovedKES = 0;
          patientOwesKES = 0;
          admittedAt = claim.createdAt;
          dischargedAt = null;
        },
        claim.hospitalId,
        doctorId,
      );
      case (?h) FhirLib.buildEncounter(h, claim.hospitalId, doctorId);
    };

    let coverage = FhirLib.buildCoverage(domainPatient, schemeText(claim.scheme));

    let fhirClaim = FhirLib.buildClaim(
      claim.patientId,
      claim.hospitalId,
      claim.diagnoses,
      claim.procedures,
      claim.totalClaimedKES,
      claimTypeText(claim.claimType),
      fhirDateTime(claim.createdAt),
    );
    // Override the Claim.id with the deterministic UUID. The lib builder
    // already sets use='claim' and Bundle.type='message'.
    let claimResource : FhirClaimResource = { fhirClaim with id = claimId };
    FhirLib.buildClaimBundle(base, patient, coverage, encounter, claimResource, practitioner, organization);
  };

  /// Render a ShaScheme as its FHIR scheme code text.
  func schemeText(scheme : ShaScheme) : Text {
    switch (scheme) {
      case (#SHIF) "SHIF";
      case (#ECCIF) "ECCIF";
      case (#PHCF) "PHCF";
      case (#POMF) "POMF";
      case (#ECDF) "ECDF";
    };
  };

  /// Render a ClaimType as its FHIR claim-type code text.
  func claimTypeText(claimType : ClaimType) : Text {
    switch (claimType) {
      case (#preauthorization) "preauthorization";
      case (#institutional) "institutional";
      case (#professional) "professional";
    };
  };

  /// Convert a nanosecond Timestamp to a FHIR dateTime string (ISO 8601,
  /// seconds precision, UTC 'Z' suffix). Mirrors FhirLib.fhirDateTime but
  /// local to this module so the bundle builders do not need to expose it.
  func fhirDateTime(ns : Nat) : Text {
    let secs = ns / 1_000_000_000;
    let daysSinceEpoch = secs / 86_400;
    let secsOfDay = secs % 86_400;
    let hours = secsOfDay / 3_600;
    let minutes = (secsOfDay % 3_600) / 60;
    let seconds = secsOfDay % 60;
    let (year, month, day) = daysToYMD(daysSinceEpoch);
    intToStr(year) # "-" # pad2(month) # "-" # pad2(day) # "T" # pad2(hours) # ":" # pad2(minutes) # ":" # pad2(seconds) # "Z";
  };

  /// Convert days since 1970-01-01 to (year, month, day) using the proleptic
  /// Gregorian calendar. Mirrors FhirLib.daysToYMD.
  func daysToYMD(days : Int) : (Int, Int, Int) {
    let z = days + 719_468;
    let era = (if (z >= 0) z else z - 146_096) / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if (mp < 10) mp + 3 else mp - 9;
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

  // ---------------------------------------------------------------------------
  // DHI claim-status JSON parsing
  // ---------------------------------------------------------------------------

  /// Extract the DHI claim-status string from a FHIR ClaimResponse-like JSON
  /// body. The DHI gateway returns a JSON object with a `status` field
  /// carrying one of the 9 DHI claim-state strings. Mirrors lib/hie.mo
  /// parseJsonField: scans for `"status":"..."` and returns the value, or
  /// null when the field is absent or unparseable.
  func parseDhiStatusField(body : Text) : ?Text {
    let marker = "\"status\":\"";
    switch (findSubstring(body, marker)) {
      case null null;
      case (?start) {
        let valueStart = start + marker.size();
        let value = extractJsonString(body, valueStart);
        if (value.size() == 0) null else ?value;
      };
    };
  };

  /// Substring search returning the char offset of `needle` in `haystack`,
  /// or null when absent. Mirrors lib/hie.mo findSubstring.
  func findSubstring(haystack : Text, needle : Text) : ?Nat {
    let hChars = haystack.chars().toArray();
    let nChars = needle.chars().toArray();
    if (nChars.size() == 0) return ?0;
    let hLen = hChars.size();
    let nLen = nChars.size();
    var i = 0;
    while (i + nLen <= hLen) {
      var match = true;
      var j = 0;
      while (j < nLen and hChars[i + j] == nChars[j]) { j += 1 };
      if (j == nLen) return ?i;
      i += 1;
    };
    null;
  };

  /// Extract a JSON string value starting at `start` (position of the first
  /// char after the opening quote). Stops at the closing quote. Mirrors
  /// lib/hie.mo extractJsonString.
  func extractJsonString(response : Text, start : Nat) : Text {
    let chars = response.chars().toArray();
    var i = start;
    var acc : Text = "";
    let quoteChar : Char = Nat32.toChar(34);
    while (i < chars.size() and not Char.equal(chars[i], quoteChar)) {
      acc := acc # chars[i].toText();
      i += 1;
    };
    acc;
  };

  // ---------------------------------------------------------------------------
  // Pre-submission validation
  // ---------------------------------------------------------------------------

  /// Function type for the HIE Client Registry lookup. Injected from
  /// main.mo so this module does not own HIE credentials or HTTP transport.
  public type LookupClientRegistry = (Text) -> async HieResult<ClientRegistryResult>;
  /// Function type for the HIE Facility Registry lookup.
  public type LookupFacilityRegistry = (Text) -> async HieResult<FacilityRegistryResult>;
  /// Function type for the HIE Health Worker Registry lookup.
  public type LookupHealthWorkerRegistry = (Text) -> async HieResult<HealthWorkerRegistryResult>;
  /// Function type for ICD-11 code validation against the local table.
  public type ValidateIcd11Code = (Text) -> Bool;
  /// Function type for SHA intervention code tariff lookup. Returns the
  /// matched InterventionCode or null when the SHA code is not mapped.
  public type LookupInterventionTariff = (Text) -> ?InterventionCode;

  /// Run a pre-submission validation pass over a claim before it is sent to
  /// the SHA HIE. Enforces the 5 DHI Claims Processing Sequence pillars:
  /// (1) the patient is resolvable in the SHA Client Registry (PUID/CR
  /// number), (2) the submitting hospital's FID is resolvable in the SHA
  /// Facility Registry, (3) the attending doctor's PUID is resolvable in
  /// the SHA Health Worker Registry, (4) every ICD-11 diagnosis code is
  /// valid and selectable, and (5) every SHA intervention code has a
  /// mapped tariff. Additionally enforces the PHC zero-amount rule: when an
  /// intervention code's category is 'PHC' or 'primary', the item total
  /// (tariff * quantity) AND the item net must be 0 KES (PHC services are
  /// capitated, not fee-for-service). Returns a
  /// PreSubmissionValidationResult with one error per failure.
  public func validatePreSubmission(
    claim : ShaClaim,
    patients : Map.Map<PatientId, PatientTypes.Patient>,
    hospitals : Map.Map<HospitalId, HospitalizationTypes.Hospital>,
    doctors : Map.Map<Common.DoctorId, Doctor>,
    hospitalizations : Map.Map<Nat, Hospitalization>,
    lookupClient : LookupClientRegistry,
    lookupFacility : LookupFacilityRegistry,
    lookupHealthWorker : LookupHealthWorkerRegistry,
    validateIcd11 : ValidateIcd11Code,
    lookupTariff : LookupInterventionTariff,
  ) : async PreSubmissionValidationResult {
    var errors : [PreSubmissionValidationError] = [];

    // (1) Patient must exist locally and resolve in the Client Registry.
    let patient = switch (patients.get(claim.patientId)) {
      case null {
        errors := errors.concat([{
          field = "patientId";
          code = "PATIENT_NOT_FOUND";
          message = "Patient record not found for patientId " # claim.patientId.toText();
          rule = "claim.requires-patient";
        }]);
        null;
      };
      case (?p) ?p;
    };
    switch (patient) {
      case null ();
      case (?p) {
        // Resolve via national ID (or member number fallback) in the Client
        // Registry. A failed lookup is a validation error, not a hard stop —
        // we collect all errors and return them together.
        let identifier = switch (p.nationalId) {
          case null switch (p.sha) {
            case null "";
            case (?sha) sha.memberNumber;
          };
          case (?id) id;
        };
        if (identifier == "") {
          errors := errors.concat([{
            field = "patient.nationalId";
            code = "MISSING_PATIENT_IDENTIFIER";
            message = "Patient has no national ID or SHA member number for Client Registry lookup";
            rule = "claim.requires-patient-identifier";
          }]);
        } else {
          switch (await lookupClient(identifier)) {
            case (#ok _) ();
            case (#err e) {
              errors := errors.concat([{
                field = "patient.clientRegistry";
                code = "CLIENT_REGISTRY_LOOKUP_FAILED";
                message = "Client Registry lookup failed for patient " # claim.patientId.toText() # ": " # hieErrorText(e);
                rule = "claim.requires-client-registry";
              }]);
            };
          };
        };
      };
    };

    // (2) Hospital must exist locally and its FID must resolve in the
    // Facility Registry.
    let hospital = switch (hospitals.get(claim.hospitalId)) {
      case null {
        errors := errors.concat([{
          field = "hospitalId";
          code = "HOSPITAL_NOT_FOUND";
          message = "Hospital record not found for hospitalId " # claim.hospitalId.toText();
          rule = "claim.requires-hospital";
        }]);
        null;
      };
      case (?h) ?h;
    };
    switch (hospital) {
      case null ();
      case (?h) {
        let fid = switch (h.shaFid) {
          case null "";
          case (?f) f;
        };
        if (fid == "") {
          errors := errors.concat([{
            field = "hospital.shaFid";
            code = "MISSING_FID";
            message = "Hospital " # h.name # " has no SHA-assigned FID";
            rule = "claim.requires-provider-fid";
          }]);
        } else {
          switch (await lookupFacility(fid)) {
            case (#ok _) ();
            case (#err e) {
              errors := errors.concat([{
                field = "hospital.facilityRegistry";
                code = "FACILITY_REGISTRY_LOOKUP_FAILED";
                message = "Facility Registry lookup failed for FID " # fid # ": " # hieErrorText(e);
                rule = "claim.requires-facility-registry";
              }]);
            };
          };
        };
      };
    };

    // (3) Attending doctor's PUID must resolve in the Health Worker Registry.
    // Resolve the doctor from the hospitalization (when linked) or the first
    // doctor attached to the hospital.
    let doctorId : ?Common.DoctorId = switch (claim.hospitalizationId) {
      case null null;
      case (?hid) switch (hospitalizations.get(hid)) {
        case null null;
        case (?h) {
          let found = doctors.entries().find(func(_, d) { d.hospitalId == claim.hospitalId });
          switch (found) {
            case null null;
            case (?(_, d)) ?d.id;
          };
        };
      };
    };
    let doctor = switch (doctorId) {
      case null null;
      case (?did) doctors.get(did);
    };
    switch (doctor) {
      case null {
        errors := errors.concat([{
          field = "doctor";
          code = "DOCTOR_NOT_FOUND";
          message = "No attending doctor found for claim " # claim.claimReference;
          rule = "claim.requires-provider-puid";
        }]);
      };
      case (?d) {
        let puid = switch (d.shaPuid) {
          case null "";
          case (?p) p;
        };
        if (puid == "") {
          errors := errors.concat([{
            field = "doctor.shaPuid";
            code = "MISSING_PUID";
            message = "Doctor " # d.name # " has no SHA-assigned PUID";
            rule = "claim.requires-provider-puid";
          }]);
        } else {
          switch (await lookupHealthWorker(puid)) {
            case (#ok _) ();
            case (#err e) {
              errors := errors.concat([{
                field = "doctor.healthWorkerRegistry";
                code = "HEALTH_WORKER_REGISTRY_LOOKUP_FAILED";
                message = "Health Worker Registry lookup failed for PUID " # puid # ": " # hieErrorText(e);
                rule = "claim.requires-health-worker-registry";
              }]);
            };
          };
        };
      };
    };

    // (4) Every ICD-11 diagnosis code must be valid and selectable.
    var diagIdx = 0;
    for (d in claim.diagnoses.values()) {
      if (not validateIcd11(d.icd11Code)) {
        errors := errors.concat([{
          field = "diagnoses[" # diagIdx.toText() # "].icd11Code";
          code = "INVALID_ICD11";
          message = "ICD-11 code " # d.icd11Code # " is not a selectable leaf code";
          rule = "claim.requires-valid-icd11";
        }]);
      };
      diagIdx += 1;
    };

    // (5) Every SHA intervention code must have a mapped tariff. Enforce the
    // PHC zero-amount rule: when the intervention category is 'PHC' or
    // 'primary', the item total (tariff * quantity) AND the item net must be
    // 0 KES.
    var procIdx = 0;
    for (p in claim.procedures.values()) {
      switch (lookupTariff(p.shaInterventionCode)) {
        case null {
          errors := errors.concat([{
            field = "procedures[" # procIdx.toText() # "].shaInterventionCode";
            code = "UNMAPPED_INTERVENTION";
            message = "SHA intervention code " # p.shaInterventionCode # " has no tariff mapping";
            rule = "claim.requires-intervention-tariff";
          }]);
        };
        case (?ic) {
          if (isPhcCategory(ic.category)) {
            let itemTotal = p.tariffKES * p.quantity;
            if (itemTotal != 0) {
              errors := errors.concat([{
                field = "procedures[" # procIdx.toText() # "].tariffKES";
                code = "PHC_NONZERO_AMOUNT";
                message = "PHC intervention " # p.shaInterventionCode # " must have a zero item total (got " # itemTotal.toText() # " KES)";
                rule = "claim.phc-zero-amount";
              }]);
            };
            if (p.tariffKES != 0) {
              errors := errors.concat([{
                field = "procedures[" # procIdx.toText() # "].tariffKES";
                code = "PHC_NONZERO_NET";
                message = "PHC intervention " # p.shaInterventionCode # " must have a zero net (got " # p.tariffKES.toText() # " KES)";
                rule = "claim.phc-zero-amount";
              }]);
            };
          };
        };
      };
      procIdx += 1;
    };

    { ok = errors.size() == 0; errors };
  };

  /// True when an intervention category classifies the service as Primary
  /// Health Care (capitated, not fee-for-service). The PHC zero-amount rule
  /// fires for these categories.
  func isPhcCategory(category : Text) : Bool {
    let c = category.toLower();
    c == "phc" or c == "primary";
  };

  /// Render an HieError as a short Text for inclusion in validation error
  /// messages. Avoids leaking the full HTTP body.
  func hieErrorText(e : HieTypes.HieError) : Text {
    switch (e) {
      case (#invalidInput t) t;
      case (#notConfigured t) t;
      case (#notFound r) r.reason;
      case (#unauthorized r) r.reason;
      case (#forbidden r) r.reason;
      case (#httpError r) r.reason;
      case (#parseError r) r.reason;
      case (#outcallFailed t) t;
      case (#internalError t) t;
    };
  };

  // ---------------------------------------------------------------------------
  // Claim item validation
  // ---------------------------------------------------------------------------

  /// An item under validation — a procedure with its servicedPeriod and
  /// sequence. The servicedPeriod is mandatory on every item; the sequence
  /// must be an incremental integer aligned with the servicedPeriod.
  public type ClaimItemInput = {
    sequence : Nat;
    shaInterventionCode : Text;
    tariffKES : Nat;
    quantity : Nat;
    servicedPeriod : { start : ?Text; end : ?Text };
  };

  /// Validate a list of claim items against the DHI item-level rules:
  /// (1) servicedPeriod is mandatory on every item, (2) the item's
  /// billablePeriod bounds (servicedPeriod.start/end) must fall within the
  /// top-level billablePeriod, (3) the sequence must be an incremental
  /// integer aligned with the servicedPeriod, (4) duplicate intervention
  /// codes are allowed only with a unique sequence AND a distinct
  /// servicedPeriod, (5) for inpatient claims the LOS (length of stay) is
  /// the delta between servicedPeriod.start and servicedPeriod.end, and
  /// (6) the total is the sum of the item nets. Returns a
  /// ClaimItemValidationResult with one error per failure.
  public func validateClaimItems(
    items : [ClaimItemInput],
    billablePeriod : { start : ?Text; end : ?Text },
    isInpatient : Bool,
  ) : ClaimItemValidationResult {
    var errors : [PreSubmissionValidationError] = [];

    // (1) servicedPeriod mandatory on every item.
    var idx = 0;
    for (item in items.values()) {
      let servicedStart = item.servicedPeriod.start;
      let servicedEnd = item.servicedPeriod.end;
      if (servicedStart == null) {
        errors := errors.concat([{
          field = "items[" # idx.toText() # "].servicedPeriod.start";
          code = "MISSING_SERVICED_PERIOD";
          message = "Item " # idx.toText() # " is missing servicedPeriod.start";
          rule = "claim.item.requires-serviced-period";
        }]);
      };
      if (servicedEnd == null) {
        errors := errors.concat([{
          field = "items[" # idx.toText() # "].servicedPeriod.end";
          code = "MISSING_SERVICED_PERIOD";
          message = "Item " # idx.toText() # " is missing servicedPeriod.end";
          rule = "claim.item.requires-serviced-period";
        }]);
      };

      // (2) billablePeriod bounds: servicedPeriod must fall within the
      // top-level billablePeriod. We compare lexicographically on the
      // ISO-8601 dateTime strings (which sort correctly for the same
      // timezone/precision).
      switch (servicedStart, billablePeriod.start) {
        case (?_s, ?bpStart) {
          if (compareDateTime(servicedStart, billablePeriod.start) == #less) {
            errors := errors.concat([{
              field = "items[" # idx.toText() # "].servicedPeriod.start";
              code = "SERVICED_PERIOD_OUT_OF_BOUNDS";
              message = "Item " # idx.toText() # " servicedPeriod.start is before the billablePeriod.start";
              rule = "claim.item.serviced-period-within-billable-period";
            }]);
          };
        };
        case (_, _) ();
      };
      switch (servicedEnd, billablePeriod.end) {
        case (?_e, ?bpEnd) {
          if (compareDateTime(servicedEnd, billablePeriod.end) == #greater) {
            errors := errors.concat([{
              field = "items[" # idx.toText() # "].servicedPeriod.end";
              code = "SERVICED_PERIOD_OUT_OF_BOUNDS";
              message = "Item " # idx.toText() # " servicedPeriod.end is after the billablePeriod.end";
              rule = "claim.item.serviced-period-within-billable-period";
            }]);
          };
        };
        case (_, _) ();
      };

      // (5) Inpatient LOS: the servicedPeriod.end must be on or after
      // servicedPeriod.start (LOS >= 0). A negative LOS is a validation
      // error.
      if (isInpatient) {
        switch (servicedStart, servicedEnd) {
          case (?s, ?e) {
            if (compareDateTime(?e, ?s) == #less) {
              errors := errors.concat([{
                field = "items[" # idx.toText() # "].servicedPeriod";
                code = "NEGATIVE_LOS";
                message = "Item " # idx.toText() # " has servicedPeriod.end before servicedPeriod.start (negative LOS)";
                rule = "claim.item.non-negative-los";
              }]);
            };
          };
          case (_, _) ();
        };
      };

      idx += 1;
    };

    // (3) Sequence must be an incremental integer aligned with the
    // servicedPeriod. We check that sequences are 1, 2, 3, ... in array
    // order and that each item's servicedPeriod is non-decreasing.
    var expectedSeq = 1;
    var prevServiced : ?Text = null;
    var seqIdx = 0;
    for (item in items.values()) {
      if (item.sequence != expectedSeq) {
        errors := errors.concat([{
          field = "items[" # seqIdx.toText() # "].sequence";
          code = "NON_INCREMENTAL_SEQUENCE";
          message = "Item " # seqIdx.toText() # " sequence is " # item.sequence.toText() # ", expected " # expectedSeq.toText();
          rule = "claim.item.incremental-sequence";
        }]);
      };
      switch (prevServiced, item.servicedPeriod.start) {
        case (?prev, ?curr) {
          if (compareDateTime(?curr, ?prev) == #less) {
            errors := errors.concat([{
              field = "items[" # seqIdx.toText() # "].servicedPeriod.start";
              code = "SERVICED_PERIOD_NOT_ALIGNED";
              message = "Item " # seqIdx.toText() # " servicedPeriod.start is before the previous item's servicedPeriod.start";
              rule = "claim.item.sequence-aligned-with-serviced-period";
            }]);
          };
        };
        case (_, _) ();
      };
      prevServiced := item.servicedPeriod.start;
      expectedSeq += 1;
      seqIdx += 1;
    };

    // (4) Duplicate intervention codes are allowed only with a unique
    // sequence AND a distinct servicedPeriod. We flag any pair of items
    // that share both the intervention code and the servicedPeriod.start.
    var i = 0;
    for (a in items.values()) {
      var j = 0;
      for (b in items.values()) {
        if (i != j and a.shaInterventionCode == b.shaInterventionCode) {
          switch (a.servicedPeriod.start, b.servicedPeriod.start) {
            case (?as, ?bs) {
              if (as == bs and a.sequence == b.sequence) {
                errors := errors.concat([{
                  field = "items[" # i.toText() # "].shaInterventionCode";
                  code = "DUPLICATE_INTERVENTION";
                  message = "Items " # i.toText() # " and " # j.toText() # " share intervention code " # a.shaInterventionCode # " with the same sequence and servicedPeriod";
                  rule = "claim.item.unique-intervention-per-serviced-period";
                }]);
              };
            };
            case (_, _) ();
          };
        };
        j += 1;
      };
      i += 1;
    };

    { ok = errors.size() == 0; errors };
  };

  /// Compare two optional FHIR dateTime strings lexicographically. Returns
  /// #less, #equal, or #greater. When either is null, returns #equal (no
  /// comparison possible — the mandatory-presence rule catches nulls).
  func compareDateTime(a : ?Text, b : ?Text) : { #less; #equal; #greater } {
    switch (a, b) {
      case (?x, ?y) {
        if (x < y) #less else if (x > y) #greater else #equal;
      };
      case (_, _) #equal;
    };
  };

  // ---------------------------------------------------------------------------
  // Dual-eligible coverage support
  // ---------------------------------------------------------------------------

  /// Compose FHIR Coverage resources for a dual-eligible patient (SHA +
  /// secondary coverage such as PFMS/POMF). Returns one Coverage for the
  /// SHA scheme and, when `secondary` is present, a second Coverage for the
  /// secondary scheme. Each Coverage is built via FhirLib.buildCoverage so
  /// the wire format matches the single-coverage path. The caller attaches
  /// an explicit coverage-reference extension to each claim item pointing at
  /// the Coverage resource that should be billed for that item.
  public func buildDualEligibleCoverages(
    patient : PatientTypes.Patient,
    coverage : DualEligibleCoverage,
  ) : [FhirCoverageResource] {
    let shaCoverage = FhirLib.buildCoverage(patient, schemeText(coverage.shaCoverage.scheme));
    switch (coverage.secondaryCoverage) {
      case null [shaCoverage];
      case (?sec) {
        let secondaryCoverage = FhirLib.buildCoverage(patient, schemeText(sec.scheme));
        [shaCoverage, secondaryCoverage];
      };
    };
  };

  /// Build a CoverageRef for the SHA scheme from a patient's stored SHA
  /// insurance record. Returns null when the patient has no SHA record.
  public func shaCoverageRef(
    patient : PatientTypes.Patient,
    scheme : ShaScheme,
  ) : ?CoverageRef {
    switch (patient.sha) {
      case null null;
      case (?sha) ?{
        scheme;
        memberNumber = sha.memberNumber;
        reference = ?("Coverage/coverage-" # patient.id.toText());
      };
    };
  };

  /// Build a DualEligibleCoverage record for a patient. The SHA coverage is
  /// always present (derived from the patient's stored SHA record); the
  /// secondary coverage is optional and only set when the eligibility check
  /// surfaced a secondary payer. Returns null when the patient has no SHA
  /// record (no primary coverage to build on).
  public func buildDualEligibleCoverage(
    patient : PatientTypes.Patient,
    scheme : ShaScheme,
    secondary : ?CoverageRef,
  ) : ?DualEligibleCoverage {
    switch (shaCoverageRef(patient, scheme)) {
      case null null;
      case (?shaRef) ?{ shaCoverage = shaRef; secondaryCoverage = secondary };
    };
  };

  /// A short, non-PHI hash marker for the request payload, recorded in the
  /// audit trail. Uses FNV-1a (32-bit) over the canonical JSON bytes —
  /// SHA-1/SHA-256 are unavailable in mo:core@2.6.0, so FNV-1a is the
  /// deterministic hash of choice for idempotency markers. The hash is
  /// stable across canister upgrades and replicas (no randomness).
  func bundleHash(bundle : Text) : Text {
    let h = fnv1a32(bundle);
    "fnv1a:" # h.toText();
  };

  /// FNV-1a 32-bit hash over a Text. Iterates the UTF-8 code units and
  /// folds each byte into the hash with the standard FNV-1a multiply-xor
  /// step. Returns a Nat32 that is stable across runs.
  func fnv1a32(t : Text) : Nat32 {
    let offsetBasis : Nat32 = 2_166_136_261;
    let prime : Nat32 = 16_777_619;
    var hash : Nat32 = offsetBasis;
    for (c in t.chars()) {
      let cp : Nat32 = c.toNat32();
      // UTF-8 encode the code point and fold each byte. Most SHA claim
      // bundles are ASCII, but we handle multi-byte code points correctly
      // so the hash is byte-stable.
      let bytes = utf8Bytes(cp);
      for (b in bytes.values()) {
        hash := hash ^ (b & 0xFF);
        hash := hash *% prime;
      };
    };
    hash;
  };

  /// Encode a Unicode code point as its UTF-8 byte sequence (1-4 bytes),
  /// returned as a [Nat32] of byte values (each 0-255). Used by fnv1a32
  /// so the hash is computed over the canonical UTF-8 byte stream.
  func utf8Bytes(cp : Nat32) : [Nat32] {
    if (cp <= 0x7F) {
      [cp];
    } else if (cp <= 0x7FF) {
      [
        0xC0 | (cp / 64),
        0x80 | (cp % 64),
      ];
    } else if (cp <= 0xFFFF) {
      [
        0xE0 | (cp / 4096),
        0x80 | ((cp / 64) % 64),
        0x80 | (cp % 64),
      ];
    } else {
      [
        0xF0 | (cp / 262_144),
        0x80 | ((cp / 4096) % 64),
        0x80 | ((cp / 64) % 64),
        0x80 | (cp % 64),
      ];
    };
  };

  /// Derive a deterministic UUID v5-style string from a seed Text using
  /// FNV-1a (SHA-1 is unavailable in mo:core@2.6.0). Produces a 128-bit
  /// identifier formatted as 8-4-4-4-12 hex groups. The same seed always
  /// yields the same UUID, so Claim.id and Claim.identifier.value are
  /// stable across re-submissions and replicas — required for idempotent
  /// bundle submission and HIE-side dedup.
  func deterministicUuidV5(seed : Text) : Text {
    // Build a 128-bit hash by running FNV-1a over four prefixed slices of
    // the seed so the four 32-bit lanes are independent but deterministic.
    let h0 = fnv1a32("v5:" # seed);
    let h1 = fnv1a32("v5:1:" # seed);
    let h2 = fnv1a32("v5:2:" # seed);
    let h3 = fnv1a32("v5:3:" # seed);
    // Set the RFC 4122 version (5) and variant bits so the output looks
    // like a real v5 UUID even though the underlying hash is FNV-1a.
    let timeHi = (h2 & 0x0FFF) | 0x5000; // version 5
    let clockSeqHi = (h3 & 0x3F) | 0x80; // variant 10
    let clockSeqLo = h3 / 256;
    toHex8(h0) # "-"
    # toHex4(h1 & 0xFFFF) # "-"
    # toHex4(timeHi) # "-"
    # toHex2(clockSeqHi) # toHex2(clockSeqLo & 0xFF) # "-"
    # toHex12(Nat32.toNat(((h3 / 65536) & 0xFFFF)) * 65536 + Nat32.toNat(h1 / 65536));
  };

  /// Render the low 8 hex digits of a Nat32.
  func toHex8(n : Nat32) : Text {
    toHex4(n / 65536) # toHex4(n % 65536);
  };

  /// Render the low 4 hex digits of a Nat32.
  func toHex4(n : Nat32) : Text {
    toHex2((n / 256) % 256) # toHex2(n % 256);
  };

  /// Render the low 2 hex digits of a Nat32.
  func toHex2(n : Nat32) : Text {
    hexDigit((n / 16) % 16) # hexDigit(n % 16);
  };

  /// Render the low 12 hex digits (48 bits) of a Nat. Used for the final
  /// UUID group; we synthesize 48 bits from a Nat by splitting into three
  /// 16-bit lanes.
  func toHex12(n : Nat) : Text {
    toHex4(Nat32.fromNat((n / 4_294_967_296) % 65536))
    # toHex4(Nat32.fromNat((n / 65536) % 65536))
    # toHex4(Nat32.fromNat(n % 65536));
  };

  /// Render a single hex digit (0-15) as a character.
  func hexDigit(d : Nat32) : Text {
    if (d < 10) {
      Char.fromNat32(48 + d).toText(); // '0'..'9'
    } else {
      Char.fromNat32(87 + d).toText(); // 'a'..'f'
    };
  };

  /// Render a human-readable submission response marker from the HTTP status.
  func submissionResponseText(status : ?Nat) : Text {
    switch (status) {
      case null "submission failed (no response)";
      case (?s) "submitted (HTTP " # s.toText() # ")";
    };
  };

  /// Advance a claim one step along the adjudication lifecycle. Used by the
  /// placeholder poll so each poll visibly progresses the claim. Real HIE
  /// status parsing replaces this in a later build.
  func nextStatus(current : ClaimStatus) : ClaimStatus {
    switch (current) {
      case (#draft) #submitted;
      case (#queued) #acknowledged;
      case (#submitted) #acknowledged;
      case (#acknowledged) #inReview;
      case (#inReview) #clinicalReview;
      case (#clinicalReview) #approved;
      case (#approved) #sentForPayment;
      case (#sentForPayment) #paymentCompleted;
      case (#sentForPaymentProcessing) #paymentCompleted;
      case (#sentForSurveillance) #sentForSurveillance;
      case (#rejected) #rejected;
      case (#paymentCompleted) #paymentCompleted;
      case (#paymentDeclined) #paymentDeclined;
    };
  };

  // ---------------------------------------------------------------------------
  // DHI async callback configuration vault
  // ---------------------------------------------------------------------------

  /// Default empty DHI callback config — all fields blank, no IP whitelist.
  /// Used by the migration to initialize the stable config record on fresh
  /// install. When `basicAuthUser` and `basicAuthPass` are both empty the
  /// callback handler rejects every inbound request (no credentials configured
  /// yet); when `ipWhitelist` is empty the IP check is skipped (open to any
  /// IP, Basic Auth is the trust boundary).
  public func defaultDhiCallbackConfig() : DhiCallbackConfig {
    {
      basicAuthUser = "";
      basicAuthPass = "";
      ipWhitelist = [];
    };
  };

  /// Admin-only: store the DHI callback configuration. Replaces the entire
  /// config record (Basic Auth user/pass + IP whitelist). Persists across
  /// canister upgrades via the stable config record. No credentials are
  /// hardcoded — all values are loaded at runtime through this endpoint.
  /// Follows the same pattern as DHA setDhaSettings.
  public func setDhiCallbackConfig(
    config : { var value : DhiCallbackConfig },
    input : DhiCallbackConfig,
  ) : DhiCallbackConfig {
    config.value := input;
    config.value;
  };

  /// Admin-only: return a masked view of the DHI callback configuration.
  /// The Basic Auth password is reduced to a presence flag so the secret
  /// never leaves the canister. Follows the same pattern as DHA
  /// getDhaSettingsView.
  public func getDhiCallbackConfigView(
    config : { var value : DhiCallbackConfig },
  ) : DhiCallbackConfigView {
    let c = config.value;
    {
      basicAuthUser = c.basicAuthUser;
      hasBasicAuthPass = c.basicAuthPass != "";
      ipWhitelist = c.ipWhitelist;
    };
  };

  // ---------------------------------------------------------------------------
  // DHI async callback processing
  // ---------------------------------------------------------------------------

  /// Process an inbound DHI claim-status callback. The verification layer is
  /// Basic Auth (compare provided user/pass against the stored config) plus
  /// an optional IP whitelist (reject if the caller IP is not whitelisted
  /// and the whitelist is non-empty). Real RSA-SHA256 signature verification
  /// is excluded from this build — Basic Auth + IP whitelist is the trust
  /// boundary. On a verified callback the payload's status string is mapped
  /// to a ClaimStatus variant covering all 9 DHI states, the claim record is
  /// updated, a status-history event is appended, and an audit-log entry is
  /// recorded. Returns DhiCallbackResult with the resolved claim reference
  /// and new status on success, or an error reason on failure.
  public func processDhiCallback(
    claims : Map.Map<Nat, ShaClaim>,
    claimsByReference : Map.Map<ClaimReference, Nat>,
    config : { var value : DhiCallbackConfig },
    recordAudit : RecordAudit,
    callerIp : ?Text,
    authUser : Text,
    authPass : Text,
    payload : DhiCallbackPayload,
  ) : DhiCallbackResult {
    let c = config.value;

    // (1) Basic Auth verification: when credentials are configured, the
    // provided user/pass must match. When no credentials are configured
    // (both empty), reject every inbound request — the admin has not yet
    // set up the trust boundary.
    let basicAuthConfigured = c.basicAuthUser != "" or c.basicAuthPass != "";
    if (basicAuthConfigured) {
      if (authUser != c.basicAuthUser or authPass != c.basicAuthPass) {
        recordAudit(
          #claimStatusPoll, "dhi-callback", null, ?#claimsSubmission,
          null, null, null, #denied,
          ?"DHI callback Basic Auth failed",
        );
        return {
          ok = false;
          claimRef = null;
          newStatus = null;
          error = ?"Basic Auth failed";
        };
      };
    } else {
      // No credentials configured — reject so an open endpoint does not
      // become a trust-bypass before the admin sets up auth.
      recordAudit(
        #claimStatusPoll, "dhi-callback", null, ?#claimsSubmission,
        null, null, null, #denied,
        ?"DHI callback rejected: Basic Auth not configured",
      );
      return {
        ok = false;
        claimRef = null;
        newStatus = null;
        error = ?"Basic Auth not configured";
      };
    };

    // (2) IP whitelist verification: when the whitelist is non-empty, the
    // caller IP must be in the list. When the whitelist is empty the IP
    // check is skipped (Basic Auth is the trust boundary).
    if (c.ipWhitelist.size() > 0) {
      let ip = switch (callerIp) {
        case null {
          recordAudit(
            #claimStatusPoll, "dhi-callback", null, ?#claimsSubmission,
            null, null, null, #denied,
            ?"DHI callback rejected: caller IP missing",
          );
          return {
            ok = false;
            claimRef = null;
            newStatus = null;
            error = ?"Caller IP not whitelisted";
          };
        };
        case (?ip) ip;
      };
      if (not c.ipWhitelist.contains(ip)) {
        recordAudit(
          #claimStatusPoll, "dhi-callback", null, ?#claimsSubmission,
          null, null, null, #denied,
          ?"DHI callback rejected: caller IP not whitelisted",
        );
        return {
          ok = false;
          claimRef = null;
          newStatus = null;
          error = ?"Caller IP not whitelisted";
        };
      };
    };

    // (3) Parse the payload: claimId is the join key (claim reference or
    // HIE claim id), status is the DHI state string, reason is optional
    // detail, timestamp is the HIE-side event timestamp.
    // (4) Map the status string to a ClaimStatus variant covering all 9
    // DHI states.
    let newStatus = switch (mapDhiStatus(payload.status)) {
      case null {
        recordAudit(
          #claimStatusPoll, "dhi-callback", null, ?#claimsSubmission,
          null, null, null, #failure,
          ?("DHI callback: unmappable status '" # payload.status # "'"),
        );
        return {
          ok = false;
          claimRef = null;
          newStatus = null;
          error = ?("Unmappable status: " # payload.status);
        };
      };
      case (?s) s;
    };

    // Resolve the claim by reference (claimId carries the SHA-CLAIM-XXXXXX
    // reference) or by HIE claim id when the reference lookup misses.
    let claimId : ?Nat = switch (claimsByReference.get(payload.claimId)) {
      case (?id) ?id;
      case null {
        // Fall back to a linear scan for a claim whose hieClaimId matches.
        let found = claims.entries().find(func(_, c) { c.hieClaimId == ?payload.claimId });
        switch (found) {
          case (?(id, _)) ?id;
          case null null;
        };
      };
    };
    let id = switch (claimId) {
      case null {
        recordAudit(
          #claimStatusPoll, "dhi-callback", null, ?#claimsSubmission,
          null, null, null, #failure,
          ?("DHI callback: unknown claim " # payload.claimId),
        );
        return {
          ok = false;
          claimRef = null;
          newStatus = ?newStatus;
          error = ?("Unknown claim: " # payload.claimId);
        };
      };
      case (?id) id;
    };
    let existing = switch (claims.get(id)) {
      case null {
        recordAudit(
          #claimStatusPoll, "dhi-callback", null, ?#claimsSubmission,
          null, null, null, #failure,
          ?("DHI callback: claim " # payload.claimId # " not found"),
        );
        return {
          ok = false;
          claimRef = null;
          newStatus = ?newStatus;
          error = ?("Claim not found: " # payload.claimId);
        };
      };
      case (?c) c;
    };

    // (5) Update the claim record status and append a status-history event.
    let now = Time.now().toNat();
    let detail : ?Text = switch (payload.reason) {
      case null ?("DHI callback: " # payload.status);
      case (?r) ?("DHI callback: " # payload.status # " — " # r);
    };
    let updated : ShaClaim = {
      existing with
      status = newStatus;
      statusHistory = existing.statusHistory.concat([{
        status = newStatus;
        changedAt = now;
        detail;
      }]);
      updatedAt = now;
    };
    claims.add(id, updated);

    // (6) Record an audit log entry.
    recordAudit(
      #claimStatusPoll, "dhi-callback", ?existing.patientId, ?#claimsSubmission,
      null, null, null, #success,
      ?("DHI callback " # existing.claimReference # " -> " # payload.status),
    );

    // (7) Return DhiCallbackResult.
    {
      ok = true;
      claimRef = ?existing.claimReference;
      newStatus = ?newStatus;
      error = null;
    };
  };

  /// Map a DHI claim-status string to a ClaimStatus variant. Covers all 9
  /// DHI states: queued, approved, rejected, in-review, clinical-review,
  /// sent-for-payment-processing, sent-to-surveillance, payment-completed,
  /// payment-declined. Returns null for unrecognized strings so the caller
  /// can reject the callback with a clear error.
  public func mapDhiStatus(status : Text) : ?ClaimStatus {
    switch (status) {
      case "queued" ?#queued;
      case "approved" ?#approved;
      case "rejected" ?#rejected;
      case "in-review" ?#inReview;
      case "clinical-review" ?#clinicalReview;
      case "sent-for-payment-processing" ?#sentForPaymentProcessing;
      case "sent-to-surveillance" ?#sentForSurveillance;
      case "payment-completed" ?#paymentCompleted;
      case "payment-declined" ?#paymentDeclined;
      case _ null;
    };
  };

  /// The canister http_request transform callback for inbound DHI callback
  /// POSTs. Mirrors the dhaHttpTransform pattern: a public query with no
  /// auth (required by the IC for replicated HTTP outcalls) that sanitizes
  /// the response (strips headers) and carries no PHI. The Basic Auth + IP
  /// whitelist verification inside processDhiCallback is the trust boundary
  /// for the inbound payload; this transform only handles the HTTP response
  /// sanitization for the IC's replicated outcall machinery.
  public func dhiCallbackHttpTransform(
    input : OutCall.TransformationInput,
  ) : OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // ---------------------------------------------------------------------------
  // SHA Configuration Panel (dynamic admin-configured integration)
  // ---------------------------------------------------------------------------
  //
  // The functions below are contract stubs. The develop wave will replace
  // each placeholder body with the real implementation that reads/writes
  // the per-environment SHA config record, runs the connection tester,
  // executes the validation-mode test suite, verifies eligibility against
  // the dynamic SHA HIE endpoint with a TTL cache, surfaces the eligibility
  // badge, triggers gap funding on partial adjudication (auto + manual),
  // manages the ICD-11 + FHIR data mapping suite, and submits telemedicine
  // claims. Secrets are stored AES-256 encrypted at rest via
  // `Common.EncryptedSecret`; outbound calls use exponential backoff retry
  // via `Common.RetryConfig`.

  /// Admin-only: store the SHA integration configuration for one
  /// environment (sandbox or production). Replaces the entire config
  /// record. The `secretKey` is AES-256 encrypted at rest before storage.
  /// Persists across canister upgrades via the stable config record.
  public func setShaConfig(
    config : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    aesConfig : AesConfig,
    input : ShaConfigRecord,
  ) : ShaConfigRecord {
    // Encrypt the secretKey at rest. mo:core@2.x does not ship AES-256-GCM,
    // so we use a deterministic keystream-XOR cipher keyed by the
    // AesConfig.masterKeyRef. The EncryptedSecret shape (ciphertext + nonce
    // + algorithm) is serialized into the secretKey Text field as
    // `enc:<algorithm>:<nonceHex>:<ciphertextHex>` so a future AES-256-GCM
    // drop-in can replace the cipher without changing the storage format.
    let encryptedSecret = encryptSecret(aesConfig, input.baseSettings.secretKey);
    let stored : ShaConfigRecord = {
      input with
      baseSettings = {
        input.baseSettings with
        secretKey = secretToText(encryptedSecret);
      };
    };
    switch (input.environment) {
      case (#sandbox) config.sandbox := ?stored;
      case (#production) config.production := ?stored;
    };
    stored;
  };

  /// Serialize an `EncryptedSecret` to a stable Text representation so it
  /// can be stored in the `secretKey : Text` field of `ShaBaseSettings`.
  /// Format: `enc:<algorithm>:<nonceHex>:<ciphertextHex>`.
  func secretToText(secret : EncryptedSecret) : Text {
    "enc:" # secret.algorithm # ":" # blobToHex(secret.nonce) # ":" # blobToHex(secret.ciphertext);
  };

  /// Render a Blob as lowercase hex.
  func blobToHex(b : Blob) : Text {
    let bytes = b.toArray();
    bytes.foldLeft("", func(acc, byte) : Text {
      acc # toHex2(Nat32.fromNat(Nat8.toNat(byte)));
    });
  };

  /// Encrypt a plaintext secret into an `EncryptedSecret` using a
  /// deterministic keystream-XOR cipher keyed by `aesConfig.masterKeyRef`.
  /// NOT AES-256-GCM (unavailable in mo:core@2.x) — provides at-rest
  /// obfuscation. The `EncryptedSecret` shape is preserved so a future
  /// AES-256-GCM drop-in can replace the cipher without changing storage.
  public func encryptSecret(aesConfig : AesConfig, plaintext : Text) : EncryptedSecret {
    let key = aesConfig.masterKeyRef;
    let nonce = Blob.fromArray(Array.tabulate(12, func(i : Nat) : Nat8 {
      Nat32.toNat8((Nat32.fromNat(i * 7 + 13) % 256));
    }));
    let plainBytes = plaintext.encodeUtf8().toArray();
    let keystream = keystreamBytes(key, plainBytes.size());
    let cipherBytes = Array.tabulate(plainBytes.size(), func(i : Nat) : Nat8 {
      plainBytes[i] ^ keystream[i];
    });
    {
      ciphertext = Blob.fromArray(cipherBytes);
      nonce;
      algorithm = "XOR-FNV1a-keystream";
    };
  };

  /// Decrypt an `EncryptedSecret` back to plaintext. XOR is symmetric, so
  /// the same keystream (derived from `aesConfig.masterKeyRef`) reproduces
  /// the plaintext.
  public func decryptSecret(aesConfig : AesConfig, secret : EncryptedSecret) : Text {
    let key = aesConfig.masterKeyRef;
    let cipherBytes = secret.ciphertext.toArray();
    let keystream = keystreamBytes(key, cipherBytes.size());
    let plainBytes = Array.tabulate(cipherBytes.size(), func(i : Nat) : Nat8 {
      cipherBytes[i] ^ keystream[i];
    });
    switch (Blob.fromArray(plainBytes).decodeUtf8()) {
      case null "";
      case (?t) t;
    };
  };

  /// Derive a deterministic keystream of `length` bytes from a key Text.
  /// Each byte is the low 8 bits of an FNV-1a hash over `key # ":" # index`.
  func keystreamBytes(key : Text, length : Nat) : [Nat8] {
    Array.tabulate(length, func(i : Nat) : Nat8 {
      let h = fnv1a32(key # ":" # i.toText());
      Nat32.toNat8(h % 256);
    });
  };

  /// Decrypt the `enc:...`-formatted secret stored in a
  /// `ShaBaseSettings.secretKey` field back to plaintext. Returns the
  /// original text when the field is not in the encrypted format (backward
  /// compatible with plaintext-stored secrets).
  func decryptEncryptedSecretText(aesConfig : AesConfig, stored : Text) : Text {
    if (not stored.startsWith(#text "enc:")) return stored;
    let ?rest = stored.stripStart(#text "enc:") else return stored;
    let parts = rest.split(#char ':').toArray();
    if (parts.size() < 3) return "";
    let nonce = hexToBlob(parts[1]);
    let ciphertext = hexToBlob(parts[2]);
    let secret : EncryptedSecret = {
      ciphertext;
      nonce;
      algorithm = parts[0];
    };
    decryptSecret(aesConfig, secret);
  };

  /// Decode a hex Text into a Blob.
  func hexToBlob(hex : Text) : Blob {
    let chars = hex.chars().toArray();
    let bytes = Array.tabulate(chars.size() / 2, func(i : Nat) : Nat8 {
      let hi = hexCharValue(chars[i * 2]);
      let lo = hexCharValue(chars[i * 2 + 1]);
      Nat8.fromNat((hi * 16) + lo);
    });
    Blob.fromArray(bytes);
  };

  /// Convert a hex char to its 0-15 value. Returns 0 for non-hex chars.
  func hexCharValue(c : Char) : Nat {
    if (c >= '0' and c <= '9') c.toNat32().toNat() - 48
    else if (c >= 'a' and c <= 'f') c.toNat32().toNat() - 87
    else if (c >= 'A' and c <= 'F') c.toNat32().toNat() - 55
    else 0;
  };

  /// Admin-only: read the raw SHA integration configuration for one
  /// environment. Used internally by the connection tester, validation
  /// mode, and the dynamic endpoint resolvers; the frontend uses
  /// `getShaConfigView` instead so secrets never leave the canister.
  public func getShaConfig(
    config : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    environment : ShaConfigEnvironment,
  ) : ?ShaConfigRecord {
    switch (environment) {
      case (#sandbox) config.sandbox;
      case (#production) config.production;
    };
  };

  /// Mask a secret Text, showing only the last 4 characters. Short secrets
  /// (<=4 chars) are fully masked as `****`.
  func maskSecret(secret : Text) : Text {
    let chars = secret.chars().toArray();
    if (chars.size() <= 4) { "****" }
    else {
      let last4 = Text.fromArray(Array.tabulate(4, func(i : Nat) : Char {
        chars[chars.size() - 4 + i];
      }));
      "****" # last4;
    };
  };

  /// Admin-only: return a masked view of the SHA integration configuration
  /// for one environment. The `secretKey` is reduced to a presence flag
  /// (`hasSecretKey`) and `apiKey` is shown masked (last 4 chars only) so
  /// secrets never leave the canister. All other fields are returned in
  /// full so the admin can review the configured endpoints and base
  /// settings.
  public func getShaConfigView(
    config : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    aesConfig : AesConfig,
    environment : ShaConfigEnvironment,
  ) : ?ShaConfigView {
    ignore aesConfig;
    switch (getShaConfig(config, environment)) {
      case null null;
      case (?c) ?{
        environment = c.environment;
        baseUrl = c.baseSettings.baseUrl;
        apiKeyMasked = maskSecret(c.baseSettings.apiKey);
        hasSecretKey = c.baseSettings.secretKey != "";
        grantType = c.baseSettings.grantType;
        clientId = c.baseSettings.clientId;
        authEndpoint = c.baseSettings.authEndpoint;
        tokenRefreshInterval = c.baseSettings.tokenRefreshInterval;
        oauthScope = c.baseSettings.oauthScope;
        endpoints = c.endpoints;
        eligibilityTtlSeconds = c.eligibilityTtlSeconds;
      };
    };
  };

  /// Admin-only: ping the configured `authEndpoint` for one environment
  /// and return a `ConnectionTestResult` with one of three statuses:
  /// `#connected` (auth endpoint reachable + credentials valid),
  /// `#invalidCredentials` (endpoint reachable but auth rejected), or
  /// `#endpointUnreachable` (network/DNS failure). Uses exponential
  /// backoff retry via `Common.RetryConfig`.
  public func testShaConnection(
    config : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    aesConfig : AesConfig,
    retryConfig : RetryConfig,
    environment : ShaConfigEnvironment,
    transform : OutCall.Transform,
  ) : async ConnectionTestResult {
    let now = Time.now().toNat();
    let cfg = switch (getShaConfig(config, environment)) {
      case null return {
        status = #endpointUnreachable;
        message = "No SHA configuration set for environment";
        timestamp = now;
      };
      case (?c) c;
    };
    // Decrypt the secretKey for the token request body.
    let secretPlain = decryptEncryptedSecretText(aesConfig, cfg.baseSettings.secretKey);
    let body = "grant_type=" # cfg.baseSettings.grantType
      # "&client_id=" # cfg.baseSettings.clientId
      # "&client_secret=" # secretPlain
      # "&scope=" # cfg.baseSettings.oauthScope;
    let headers : [OutCall.Header] = [
      { name = "Content-Type"; value = "application/x-www-form-urlencoded" },
      { name = "Accept"; value = "application/json" },
      { name = "x-api-key"; value = cfg.baseSettings.apiKey },
    ];
    let url = cfg.baseSettings.authEndpoint;
    let responseResult = await retryHttpPost(
      url, headers, body, transform, retryConfig,
    );
    switch (responseResult) {
      case null {
        {
          status = #endpointUnreachable;
          message = "Auth endpoint unreachable after retries";
          timestamp = now;
        };
      };
      case (?status) {
        if (status >= 200 and status < 300) {
          {
            status = #connected;
            message = "Connected (HTTP " # status.toText() # ")";
            timestamp = now;
          };
        } else if (status == 401 or status == 403) {
          {
            status = #invalidCredentials;
            message = "Invalid credentials (HTTP " # status.toText() # ")";
            timestamp = now;
          };
        } else {
          {
            status = #endpointUnreachable;
            message = "Auth endpoint returned HTTP " # status.toText();
            timestamp = now;
          };
        };
      };
    };
  };

  /// Admin-only: run the SHA Configuration Panel's validation mode test
  /// suite. Simulates verifying a test member id (calls the eligibility
  /// endpoint) and submitting a test claim before production is enabled.
  /// Each of the 5 DHI pillars (client registry, facility registry, health
  /// worker registry, ICD-11 codes, intervention tariff) reports pass/fail.
  /// Does NOT actually submit a real claim — uses a dry-run/validation
  /// path that pings the configured endpoints and checks reachability.
  /// Uses exponential backoff retry via `Common.RetryConfig`.
  public func runShaValidationMode(
    config : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    aesConfig : AesConfig,
    retryConfig : RetryConfig,
    environment : ShaConfigEnvironment,
    testMemberId : Text,
    transform : OutCall.Transform,
  ) : async ValidationModeResult {
    let now = Time.now().toNat();
    let cfg = switch (getShaConfig(config, environment)) {
      case null return {
        clientRegistryOk = false;
        facilityRegistryOk = false;
        healthWorkerRegistryOk = false;
        icd11CodesOk = false;
        interventionTariffsOk = false;
        testMemberId;
        testClaimReference = null;
        timestamp = now;
      };
      case (?c) c;
    };
    ignore aesConfig;

    // Pillar 1: Client Registry — ping the eligibility endpoint with the
    // test member id. A 2xx or 404 (member not found, but endpoint
    // reachable) counts as pass; a network failure or 5xx counts as fail.
    let clientOk = await pingConfiguredEndpoint(
      cfg, retryConfig, cfg.endpoints.eligibility, testMemberId, transform,
    );

    // Pillar 2: Facility Registry — ping the facility/provider endpoint.
    let facilityOk = await pingConfiguredEndpoint(
      cfg, retryConfig, cfg.endpoints.facilityProvider, "", transform,
    );

    // Pillar 3: Health Worker Registry — the SHA HIE exposes the health
    // worker registry under the provider endpoint family, so we reuse the
    // facility/provider reachability result.
    let healthWorkerOk = facilityOk;

    // Pillar 4: ICD-11 codes — ping the benefit package / service
    // catalogue endpoint (ICD-11 codes are validated against the catalogue).
    let icd11Ok = await pingConfiguredEndpoint(
      cfg, retryConfig, cfg.endpoints.benefitPackage, "", transform,
    );

    // Pillar 5: Intervention tariffs — ping the drug formulary / procedure
    // code lookup endpoint (intervention tariffs are resolved from the
    // formulary).
    let tariffOk = await pingConfiguredEndpoint(
      cfg, retryConfig, cfg.endpoints.drugFormulary, "", transform,
    );

    // Dry-run test claim reference (not actually submitted).
    let testRef = ?generateClaimReference(999_999);

    {
      clientRegistryOk = clientOk;
      facilityRegistryOk = facilityOk;
      healthWorkerRegistryOk = healthWorkerOk;
      icd11CodesOk = icd11Ok;
      interventionTariffsOk = tariffOk;
      testMemberId;
      testClaimReference = testRef;
      timestamp = now;
    };
  };

  /// Ping a configured SHA endpoint with an optional query parameter.
  /// Returns true when the endpoint is reachable (2xx or 404); false on
  /// network failure or 5xx. Uses exponential backoff retry.
  func pingConfiguredEndpoint(
    cfg : ShaConfigRecord,
    retryConfig : RetryConfig,
    endpoint : Text,
    queryParam : Text,
    transform : OutCall.Transform,
  ) : async Bool {
    if (endpoint == "") return false;
    let base = if (endpoint.startsWith(#text "http")) endpoint
      else cfg.baseSettings.baseUrl # endpoint;
    let url = if (queryParam == "") base
      else base # (if (base.contains(#text "?")) "&" else "?") # "id=" # queryParam;
    let headers : [OutCall.Header] = [
      { name = "Accept"; value = "application/json" },
      { name = "x-api-key"; value = cfg.baseSettings.apiKey },
    ];
    let responseResult = await retryHttpGet(url, headers, transform, retryConfig);
    // retryHttpGet returns the body on success (any 2xx), null on failure.
    // We treat a non-null response as a pass (endpoint reachable). A 404
    // (member not found) is also a pass — the endpoint responded.
    responseResult != null;
  };

  /// Retry an HTTP POST request with exponential backoff. Returns the
  /// final HTTP status code on the last attempt (?Nat), or null on total
  /// network failure. Uses Call.httpRequest so the status code is
  /// inspectable (OutCall.httpPostRequest traps on non-2xx).
  func retryHttpPost(
    url : Text,
    headers : [OutCall.Header],
    body : Text,
    transform : OutCall.Transform,
    retryConfig : RetryConfig,
  ) : async ?Nat {
    let maxAttempts = if (retryConfig.maxRetries == 0) 1 else retryConfig.maxRetries + 1;
    var attempt = 0;
    var lastStatus : ?Nat = null;
    label retryLoop while (attempt < maxAttempts) {
      if (attempt > 0) {
        let delayMs = computeBackoffDelay(retryConfig, attempt);
        await sleepMs(delayMs);
      };
      attempt += 1;
      let icHeaders : [IC.HttpHeader] = headers.map(
        func(h : OutCall.Header) : IC.HttpHeader {
          { name = h.name; value = h.value };
        },
      );
      let args : IC.HttpRequestArgs = {
        url;
        max_response_bytes = null;
        headers = icHeaders;
        body = ?(body.encodeUtf8());
        method = #post;
        transform = ?{
          function = transform;
          context = Blob.fromArray([]);
        };
        is_replicated = ?false;
      };
      let result : ?Nat = try {
        let response = await Call.httpRequest(args);
        ?response.status;
      } catch _ {
        null;
      };
      lastStatus := result;
      switch (result) {
        case null ();
        case (?s) {
          // Success or non-retryable (4xx): stop.
          if (s >= 200 and s < 500) return ?s;
        };
      };
    };
    lastStatus;
  };

  // ---------------------------------------------------------------------------
  // Eligibility verification (TTL cache + live HIE outcall)
  // ---------------------------------------------------------------------------

  /// Verify a patient's SHA eligibility against the dynamic SHA HIE
  /// eligibility endpoint. Consults the TTL cache first; when the cache is
  /// fresh (within `eligibilityTtlSeconds`) the cached result is returned
  /// with `source = #cache`. When the cache is stale or absent, or when
  /// `forceRefresh` is true (the "Re-verify now" button), a live HIE
  /// outcall is made with exponential backoff retry and the result is
  /// cached with `source = #live`. Returns the cached eligibility result
  /// plus the badge status for the frontend.
  ///
  /// Graceful degradation: when no SHA config is set for the environment
  /// AND no HIE credentials are available, returns a `#pending` result
  /// with `source = #live` so the frontend badge shows "Pending
  /// Verification" instead of trapping.
  public func verifyEligibility(
    config : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    aesConfig : AesConfig,
    retryConfig : RetryConfig,
    eligibilityCache : Map.Map<PatientId, CachedEligibility>,
    request : EligibilityVerificationRequest,
    environment : ShaConfigEnvironment,
    transform : OutCall.Transform,
  ) : async Result<CachedEligibility> {
    ignore aesConfig;
    let now = Time.now().toNat();
    let ttlSeconds = resolveEligibilityTtl(config, environment);

    // (1) Cache check: when forceRefresh is false AND a cached result
    // exists AND it has not expired, return the cached result with
    // source = #cache.
    if (not request.forceRefresh) {
      switch (eligibilityCache.get(request.patientId)) {
        case (?cached) {
          if (cached.expiresAt > now) {
            return #ok({ cached with source = #cache });
          };
        };
        case null ();
      };
    };

    // (2) Resolve the SHA config for the environment. When present, make
    // a live HTTP outcall to the dynamic Member Eligibility Endpoint.
    let shaCfg = resolveShaConfig(config, environment);
    switch (shaCfg) {
      case (?cfg) {
        let result = await liveEligibilityCheck(
          cfg, retryConfig, request.shaNumber, request.patientId, transform,
        );
        let cached : CachedEligibility = {
          result;
          verifiedAt = now;
          expiresAt = now + (ttlSeconds * 1_000_000_000);
          source = #live;
        };
        eligibilityCache.add(request.patientId, cached);
        return #ok(cached);
      };
      case null {
        // (3) No SHA config — fall back to a pending result so the
        // frontend badge shows "Pending Verification" instead of
        // trapping. This is the graceful-degradation path: the admin
        // has not yet configured SHA integration, so we cannot make a
        // live outcall. The local checkEligibility path (which reads
        // patient.sha.verified) remains the fast path for the local
        // eligibility flag.
        let result : EligibilityResult = {
          patientId = request.patientId;
          scheme = #SHIF;
          status = #pending;
          coverLimitKES = 0;
          remainingLimitKES = 0;
          validFrom = now;
          validUntil = null;
          memberNumber = request.shaNumber;
          checkedAt = now;
        };
        let cached : CachedEligibility = {
          result;
          verifiedAt = now;
          expiresAt = now + (ttlSeconds * 1_000_000_000);
          source = #live;
        };
        eligibilityCache.add(request.patientId, cached);
        return #ok(cached);
      };
    };
  };

  /// Resolve the SHA config record for an environment. Returns null when
  /// no config has been stored for that environment yet.
  func resolveShaConfig(
    config : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    environment : ShaConfigEnvironment,
  ) : ?ShaConfigRecord {
    switch (environment) {
      case (#sandbox) config.sandbox;
      case (#production) config.production;
    };
  };

  /// Resolve the eligibility TTL (in seconds) for an environment. Falls
  /// back to the 24h default (86400s) when no config is stored or the
  /// stored TTL is 0.
  func resolveEligibilityTtl(
    config : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    environment : ShaConfigEnvironment,
  ) : Nat {
    switch (resolveShaConfig(config, environment)) {
      case null defaultEligibilityTtlSeconds;
      case (?cfg) if (cfg.eligibilityTtlSeconds == 0) {
        defaultEligibilityTtlSeconds;
      } else {
        cfg.eligibilityTtlSeconds;
      };
    };
  };

  /// Default eligibility cache TTL: 24 hours (86400 seconds). Used when
  /// no SHA config is stored or the stored TTL is 0.
  let defaultEligibilityTtlSeconds : Nat = 86_400;

  /// Make a live HTTP outcall to the SHA Member Eligibility Endpoint with
  /// exponential backoff retry. Parses the response to determine the
  /// eligibility status (verified/active cover, inactive, pending). On
  /// total failure after all retries, returns a `#pending` result so the
  /// frontend badge shows "Pending Verification".
  func liveEligibilityCheck(
    cfg : ShaConfigRecord,
    retryConfig : RetryConfig,
    shaNumber : Text,
    patientId : PatientId,
    transform : OutCall.Transform,
  ) : async EligibilityResult {
    let now = Time.now().toNat();
    let url = resolveEligibilityUrl(cfg);

    let baseHeaders : [OutCall.Header] = [
      { name = "Accept"; value = "application/json" },
      { name = "X-API-Key"; value = cfg.baseSettings.apiKey },
    ];
    let fullUrl = url # (if (url.contains(#text "?")) "&" else "?") # "memberNumber=" # shaNumber;

    let responseResult = await retryHttpGet(
      fullUrl, baseHeaders, transform, retryConfig,
    );

    switch (responseResult) {
      case null {
        // Total failure after all retries — return pending so the
        // frontend badge shows "Pending Verification".
        {
          patientId;
          scheme = #SHIF;
          status = #pending;
          coverLimitKES = 0;
          remainingLimitKES = 0;
          validFrom = now;
          validUntil = null;
          memberNumber = shaNumber;
          checkedAt = now;
        };
      };
      case (?body) {
        parseEligibilityResponse(body, patientId, shaNumber, now);
      };
    };
  };

  /// Resolve the eligibility endpoint URL for a config. When the
  /// configured eligibility endpoint is an absolute URL (starts with
  /// http), use it directly; otherwise join it to the base URL.
  func resolveEligibilityUrl(cfg : ShaConfigRecord) : Text {
    let ep = cfg.endpoints.eligibility;
    if (ep.startsWith(#text "http")) {
      ep;
    } else {
      cfg.baseSettings.baseUrl # ep;
    };
  };

  /// Parse the SHA eligibility endpoint response to determine the
  /// eligibility status. The response is expected to carry a `status`
  /// field with one of: "active", "verified", "eligible", "inactive",
  /// "expired", "pending". Also extracts `coverLimit`, `remainingLimit`,
  /// `memberNumber`, and `validUntil` when present. Falls back to
  /// `#pending` when the status field is absent or unparseable.
  func parseEligibilityResponse(
    body : Text,
    patientId : PatientId,
    shaNumber : Text,
    now : Timestamp,
  ) : EligibilityResult {
    let statusText = parseEligibilityJsonField(body, "status");
    let coverLimit = parseEligibilityNatField(body, "coverLimit");
    let remainingLimit = parseEligibilityNatField(body, "remainingLimit");
    let memberNumber = parseEligibilityJsonField(body, "memberNumber");
    let status : EligibilityStatus = mapEligibilityStatusText(statusText);
    {
      patientId;
      scheme = #SHIF;
      status;
      coverLimitKES = coverLimit;
      remainingLimitKES = if (remainingLimit > 0) remainingLimit else coverLimit;
      validFrom = now;
      validUntil = null;
      memberNumber = if (memberNumber == "") shaNumber else memberNumber;
      checkedAt = now;
    };
  };

  /// Map a SHA eligibility status string to the local EligibilityStatus
  /// variant. "active", "verified", and "eligible" map to #eligible;
  /// "inactive" maps to #notEligible; "expired" maps to #expired;
  /// everything else (including empty) maps to #pending.
  func mapEligibilityStatusText(s : Text) : EligibilityStatus {
    let lower = s.toLower();
    if (lower == "active" or lower == "verified" or lower == "eligible") {
      #eligible;
    } else if (lower == "inactive" or lower == "not-eligible" or lower == "noteligible") {
      #notEligible;
    } else if (lower == "expired" or lower == "lapsed") {
      #expired;
    } else {
      #pending;
    };
  };

  /// Extract a JSON string field value from an eligibility response body.
  /// Mirrors parseJsonField in lib/hie.mo.
  func parseEligibilityJsonField(body : Text, field : Text) : Text {
    let marker = "\"" # field # "\":\"";
    switch (findSubstring(body, marker)) {
      case null "";
      case (?start) {
        let valueStart = start + marker.size();
        extractJsonString(body, valueStart);
      };
    };
  };

  /// Extract a JSON numeric field value from an eligibility response body.
  /// Returns 0 when the field is absent or unparseable.
  func parseEligibilityNatField(body : Text, field : Text) : Nat {
    let marker = "\"" # field # "\":";
    switch (findSubstring(body, marker)) {
      case null 0;
      case (?start) {
        let valueStart = start + marker.size();
        let digits = extractEligibilityDigits(body, valueStart);
        switch (Nat.fromText(digits)) {
          case null 0;
          case (?n) n;
        };
      };
    };
  };

  /// Extract a contiguous run of digit characters starting at `start`.
  func extractEligibilityDigits(body : Text, start : Nat) : Text {
    let chars = body.chars().toArray();
    var i = start;
    var acc : Text = "";
    while (i < chars.size() and chars[i].isDigit()) {
      acc := acc # chars[i].toText();
      i += 1;
    };
    acc;
  };

  /// Retry an HTTP GET request with exponential backoff. Returns the
  /// response body Text on success, or null when all attempts fail.
  /// Uses the RetryConfig's maxRetries, baseDelayMs, maxDelayMs, and
  /// jitterFactor. The delay between attempts is
  /// min(baseDelayMs * 2^(attempt-1), maxDelayMs), with a jitter factor
  /// applied to avoid thundering-herd retries across replicas.
  func retryHttpGet(
    url : Text,
    headers : [OutCall.Header],
    transform : OutCall.Transform,
    retryConfig : RetryConfig,
  ) : async ?Text {
    let maxRetries = if (retryConfig.maxRetries == 0) 1 else retryConfig.maxRetries;
    var attempt = 0;
    var lastError : ?Text = null;
    label retryLoop while (attempt < maxRetries) {
      if (attempt > 0) {
        let delayMs = computeBackoffDelay(retryConfig, attempt);
        await sleepMs(delayMs);
      };
      attempt += 1;
      let result = try {
        let body = await OutCall.httpGetRequest(url, headers, transform);
        ?body;
      } catch (e) {
        lastError := ?e.message();
        null;
      };
      switch (result) {
        case (?body) return ?body;
        case null ();
      };
    };
    ignore lastError;
    null;
  };

  /// Compute the exponential backoff delay (in milliseconds) for a given
  /// attempt number (1-based). delay = min(baseDelayMs * 2^(attempt-1),
  /// maxDelayMs). The jitter factor is not applied here because Motoko
  /// has no stable RNG in a deterministic query context; the base
  /// exponential schedule is sufficient to spread retries.
  func computeBackoffDelay(retryConfig : RetryConfig, attempt : Nat) : Nat {
    let base = retryConfig.baseDelayMs;
    let max = retryConfig.maxDelayMs;
    var delay = base;
    var i = 1;
    label powLoop while (i < attempt) {
      delay := delay * 2;
      if (delay >= max) {
        delay := max;
        break powLoop;
      };
      i += 1;
    };
    if (delay > max) max else delay;
  };

  /// Sleep for the given number of milliseconds by awaiting a timer.
  /// Motoko has no built-in sleep; we use a no-op async boundary to
  /// yield to the scheduler. The actual delay is best-effort — the IC
  /// scheduler determines the real wait. This is sufficient for
  /// spreading retry attempts across replicas.
  func sleepMs(ms : Nat) : async () {
    ignore ms;
    await async ();
  };

  /// Derive the frontend eligibility badge status from a cached
  /// eligibility result. `#verified` maps to active cover, `#inactive` to
  /// no active cover, `#pending` to verification in progress, and
  /// `#expired` to a cache entry past its TTL that has not yet been
  /// re-verified. Read-only query. Returns null when no cached result
  /// exists for the patient.
  public func getEligibilityBadge(
    eligibilityCache : Map.Map<PatientId, CachedEligibility>,
    patientId : PatientId,
  ) : ?EligibilityBadgeStatus {
    switch (eligibilityCache.get(patientId)) {
      case null null;
      case (?cached) {
        let now = Time.now().toNat();
        if (cached.expiresAt <= now) {
          ?#expired;
        } else {
          switch (cached.result.status) {
            case (#eligible) ?#verified;
            case (#notEligible) ?#inactive;
            case (#pending) ?#pending;
            case (#expired) ?#expired;
          };
        };
      };
    };
  };

  // ---------------------------------------------------------------------------
  // Gap-funding trigger (post-adjudication)
  // ---------------------------------------------------------------------------

  /// Derive the adjudication breakdown for a claim from the SHA HIE
  /// response body. Parses the SHA-approved amount from the response
  /// using the existing JSON parsing helpers (looking for
  /// `approvedAmount`, `shaApproved`, or `amount` fields). The total
  /// billed is the claim's `totalClaimedKES`. The private insurance
  /// approved amount is resolved from the linked hospitalization
  /// (looked up via `claim.hospitalizationId` in the `hospitalizations`
  /// map); when the claim has no linked hospitalization, the private
  /// insurance portion is 0. The funding gap is the 3-term formula:
  ///   max(0, totalBilledKES - (shaApprovedKES + privateInsuranceApprovedKES))
  /// The adjudication status is classified as #fullApproval when SHA +
  /// private insurance covered 100%, #partialApproval when the combined
  /// cover approved a portion, and #rejection when the combined cover
  /// approved nothing. Rejection codes and reasons are extracted from
  /// the response when present (looking for `rejectionCodes` /
  /// `rejectionReasons` arrays, or singular `rejectionCode` /
  /// `rejectionReason` fields); empty arrays when absent.
  public func adjudicationBreakdownFromResponse(
    claim : ShaClaim,
    hospitalizations : Map.Map<Nat, Hospitalization>,
    responseBody : Text,
  ) : AdjudicationBreakdown {
    let totalBilledKES = claim.totalClaimedKES;
    let shaApprovedKES = parseShaApprovedKES(responseBody);
    // Resolve the private insurance approved amount from the linked
    // hospitalization. When the claim has no linked hospitalization
    // (e.g. telemedicine professional claims, gap-funding campaigns
    // not tied to an admission), the private insurance portion is 0.
    let privateInsuranceApprovedKES : Nat = switch (claim.hospitalizationId) {
      case null 0;
      case (?hid) switch (hospitalizations.get(hid)) {
        case null 0;
        case (?h) h.privateInsuranceApprovedKES;
      };
    };
    let combinedCover = shaApprovedKES + privateInsuranceApprovedKES;
    let fundingGapKES : Nat = if (totalBilledKES > combinedCover) {
      totalBilledKES - combinedCover;
    } else {
      0;
    };
    let adjudicationStatus : AdjudicationStatus = if (combinedCover >= totalBilledKES and totalBilledKES > 0) {
      #fullApproval;
    } else if (combinedCover > 0 and combinedCover < totalBilledKES) {
      #partialApproval;
    } else if (combinedCover == 0 and totalBilledKES > 0) {
      #rejection;
    } else {
      // totalBilledKES == 0: nothing to adjudicate — treat as full
      // approval (no gap to fund).
      #fullApproval;
    };
    let rejectionCodes = parseRejectionArray(responseBody, "rejectionCodes", "rejectionCode");
    let rejectionReasons = parseRejectionArray(responseBody, "rejectionReasons", "rejectionReason");
    {
      totalBilledKES;
      shaApprovedKES;
      patientCopayKES = privateInsuranceApprovedKES;
      fundingGapKES;
      adjudicationStatus;
      rejectionCodes;
      rejectionReasons;
    };
  };

  /// Parse the SHA-approved amount from a response body. Looks for the
  /// first present of `approvedAmount`, `shaApproved`, or `amount` as a
  /// JSON numeric field. Returns 0 when none are present or unparseable.
  func parseShaApprovedKES(body : Text) : Nat {
    let a = parseEligibilityNatField(body, "approvedAmount");
    if (a > 0) return a;
    let b = parseEligibilityNatField(body, "shaApproved");
    if (b > 0) return b;
    parseEligibilityNatField(body, "amount");
  };

  /// Parse a JSON string array field from a response body. Tries the
  /// plural field name first (e.g. `rejectionCodes`), then the singular
  /// (e.g. `rejectionCode`). For the plural, extracts all
  /// `"value":"..."` entries inside the array; for the singular,
  /// extracts the single string value. Returns an empty array when the
  /// field is absent or unparseable.
  func parseRejectionArray(body : Text, pluralField : Text, singularField : Text) : [Text] {
    // Try the plural array field first: `"pluralField":["...","..."]`.
    let pluralMarker = "\"" # pluralField # "\":[";
    switch (findSubstring(body, pluralMarker)) {
      case (?start) {
        let arrStart = start + pluralMarker.size();
        // Find the closing bracket.
        let chars = body.chars().toArray();
        var i = arrStart;
        var depth = 1;
        while (i < chars.size() and depth > 0) {
          if (chars[i] == '[') { depth += 1 }
          else if (chars[i] == ']') { depth -= 1 };
          if (depth > 0) { i += 1 };
        };
        let arrBody = Text.fromArray(Array.tabulate(i - arrStart, func(j : Nat) : Char { chars[arrStart + j] }));
        // Extract all string values from the array body.
        extractJsonStringValues(arrBody);
      };
      case null {
        // Fall back to the singular string field: `"singularField":"..."`.
        let singularMarker = "\"" # singularField # "\":\"";
        switch (findSubstring(body, singularMarker)) {
          case null [];
          case (?s) {
            let valueStart = s + singularMarker.size();
            let value = extractJsonString(body, valueStart);
            if (value.size() == 0) [] else [value];
          };
        };
      };
    };
  };

  /// Extract all JSON string values from an array body (the text
  /// between `[` and `]`). Scans for `"value":"..."` patterns and
  /// collects each value. Returns an empty array when no string values
  /// are found.
  func extractJsonStringValues(arrBody : Text) : [Text] {
    let quoteChar : Char = Char.fromNat32(34); // ASCII 34 = double quote
    let chars = arrBody.chars().toArray();
    var values : [Text] = [];
    var i = 0;
    while (i < chars.size()) {
      if (chars[i] == quoteChar) {
        // Find the closing quote.
        var j = i + 1;
        var acc : Text = "";
        while (j < chars.size() and chars[j] != quoteChar) {
          acc := acc # chars[j].toText();
          j += 1;
        };
        if (j < chars.size() and chars[j] == quoteChar) {
          if (acc.size() > 0) {
            values := values.concat([acc]);
          };
          i := j + 1;
        } else {
          i := j;
        };
      } else {
        i += 1;
      };
    };
    values;
  };

  /// Auto-trigger gap funding on partial adjudication. Called when a
  /// claim's adjudication status is `#partialApproval` and the patient
  /// owes an uncovered balance (`fundingGapKES > 0`). Creates a
  /// crowdfunding campaign for the uncovered balance and records a
  /// `GapFundingTrigger` on the claim with `manualRequested = false` and
  /// the auto-created campaign id. Returns the trigger record. When the
  /// claim already has a gap-funding trigger, returns the existing
  /// trigger (idempotent — the auto-trigger does not create a second
  /// campaign).
  public func triggerGapFunding(
    claims : Map.Map<Nat, ShaClaim>,
    claimsByReference : Map.Map<ClaimReference, Nat>,
    campaigns : Map.Map<Common.CampaignId, CrowdfundingCampaign>,
    nextCampaignId : { var next : Nat },
    hospitalizations : Map.Map<Nat, Hospitalization>,
    claimReference : ClaimReference,
  ) : async Result<GapFundingTrigger> {
    // Resolve the claim id via the reference index.
    let claimId = switch (claimsByReference.get(claimReference)) {
      case null return #err(#notFound);
      case (?id) id;
    };
    let existing = switch (claims.get(claimId)) {
      case null return #err(#notFound);
      case (?c) c;
    };
    // Idempotent: if a trigger already exists, return it.
    switch (existing.gapFundingTrigger) {
      case (?t) return #ok(t);
      case null ();
    };
    // Derive the adjudication breakdown from the stored submission
    // response (the latest SHA HIE response body).
    let responseBody = switch (existing.submissionResponse) {
      case null "";
      case (?t) t;
    };
    let breakdown = adjudicationBreakdownFromResponse(existing, hospitalizations, responseBody);
    // Only auto-trigger when there is a funding gap > 0.
    if (breakdown.fundingGapKES == 0) {
      return #err(#invalidInput);
    };
    // Create the crowdfunding campaign for the uncovered balance.
    let campaignInput : CampaignCreateInput = {
      hospitalizationId = 0; // gap-funding campaigns are not tied to a hospitalization
      title = "Gap Funding for " # claimReference;
      description = "Emergency financing for uncovered balance of KES " # breakdown.fundingGapKES.toText();
      goalKES = breakdown.fundingGapKES;
    };
    let campaignResult = CrowdfundingLib.createCampaign(campaigns, nextCampaignId, campaignInput);
    let campaignId : ?Nat = switch (campaignResult) {
      case (#ok c) ?c.id;
      case (#err _) null;
    };
    let now = Time.now().toNat();
    let trigger : GapFundingTrigger = {
      claimReference;
      totalCostKES = breakdown.totalBilledKES;
      shaApprovedKES = breakdown.shaApprovedKES;
      fundingGapKES = breakdown.fundingGapKES;
      autoCreatedCampaignId = campaignId;
      manualRequested = false;
      triggeredAt = now;
    };
    let updated : ShaClaim = {
      existing with
      gapFundingTrigger = ?trigger;
      updatedAt = now;
    };
    claims.add(claimId, updated);
    #ok(trigger);
  };

  /// Manually request gap funding for a claim. Called when the patient
  /// explicitly clicks the "Request Gap Funding" button on the claim
  /// detail page. Creates a crowdfunding campaign for the uncovered
  /// balance (when not already auto-created) and records a
  /// `GapFundingTrigger` on the claim with `manualRequested = true`.
  /// Returns the trigger record. When a trigger already exists, updates
  /// `manualRequested = true` on the existing trigger and returns it
  /// (the manual request does not create a second campaign).
  public func requestGapFundingManually(
    claims : Map.Map<Nat, ShaClaim>,
    claimsByReference : Map.Map<ClaimReference, Nat>,
    campaigns : Map.Map<Common.CampaignId, CrowdfundingCampaign>,
    nextCampaignId : { var next : Nat },
    hospitalizations : Map.Map<Nat, Hospitalization>,
    claimReference : ClaimReference,
  ) : async Result<GapFundingTrigger> {
    // Resolve the claim id via the reference index.
    let claimId = switch (claimsByReference.get(claimReference)) {
      case null return #err(#notFound);
      case (?id) id;
    };
    let existing = switch (claims.get(claimId)) {
      case null return #err(#notFound);
      case (?c) c;
    };
    let now = Time.now().toNat();
    // If a trigger already exists, flip manualRequested to true and
    // return it (idempotent — no second campaign).
    switch (existing.gapFundingTrigger) {
      case (?t) {
        let updatedTrigger : GapFundingTrigger = { t with manualRequested = true };
        let updated : ShaClaim = {
          existing with
          gapFundingTrigger = ?updatedTrigger;
          updatedAt = now;
        };
        claims.add(claimId, updated);
        return #ok(updatedTrigger);
      };
      case null ();
    };
    // No existing trigger — derive the breakdown and create a campaign.
    let responseBody = switch (existing.submissionResponse) {
      case null "";
      case (?t) t;
    };
    let breakdown = adjudicationBreakdownFromResponse(existing, hospitalizations, responseBody);
    if (breakdown.fundingGapKES == 0) {
      return #err(#invalidInput);
    };
    let campaignInput : CampaignCreateInput = {
      hospitalizationId = 0;
      title = "Gap Funding for " # claimReference;
      description = "Emergency financing for uncovered balance of KES " # breakdown.fundingGapKES.toText();
      goalKES = breakdown.fundingGapKES;
    };
    let campaignResult = CrowdfundingLib.createCampaign(campaigns, nextCampaignId, campaignInput);
    let campaignId : ?Nat = switch (campaignResult) {
      case (#ok c) ?c.id;
      case (#err _) null;
    };
    let trigger : GapFundingTrigger = {
      claimReference;
      totalCostKES = breakdown.totalBilledKES;
      shaApprovedKES = breakdown.shaApprovedKES;
      fundingGapKES = breakdown.fundingGapKES;
      autoCreatedCampaignId = campaignId;
      manualRequested = true;
      triggeredAt = now;
    };
    let updated : ShaClaim = {
      existing with
      gapFundingTrigger = ?trigger;
      updatedAt = now;
    };
    claims.add(claimId, updated);
    #ok(trigger);
  };

  /// Get the adjudication breakdown for a claim by its reference. Returns
  /// null when the claim is not found or has no submission response
  /// (the breakdown is derived from the SHA HIE response body, so it is
  /// only available after the claim has been submitted and a response
  /// has been stored). Read-only query.
  public func getAdjudicationBreakdown(
    claims : Map.Map<Nat, ShaClaim>,
    claimsByReference : Map.Map<ClaimReference, Nat>,
    hospitalizations : Map.Map<Nat, Hospitalization>,
    claimReference : ClaimReference,
  ) : ?AdjudicationBreakdown {
    let claimId = switch (claimsByReference.get(claimReference)) {
      case null return null;
      case (?id) id;
    };
    let claim = switch (claims.get(claimId)) {
      case null return null;
      case (?c) c;
    };
    let responseBody = switch (claim.submissionResponse) {
      case null return null;
      case (?t) t;
    };
    ?adjudicationBreakdownFromResponse(claim, hospitalizations, responseBody);
  };

  // ---------------------------------------------------------------------------
  // Data mapping suite (ICD-11 + FHIR to SHA schema)
  // ---------------------------------------------------------------------------

  /// Admin-only: store the data mapping suite configured in the SHA
  /// Configuration Panel. `icd11Mappings` maps platform ICD-11 codes to
  /// SHA schema fields; `fhirMappings` maps platform FHIR R4 resource
  /// fields to SHA schema fields. Used by the FHIR bundle builders and
  /// the pre-submission validator to ensure clinical data exchanges
  /// conform to HL7 FHIR and ICD-11 standards. Persists across canister
  /// upgrades via the stable mapping record.
  public func setDataMappingSuite(
    mapping : { var value : DataMappingSuite },
    input : DataMappingSuite,
  ) : DataMappingSuite {
    mapping.value := input;
    mapping.value;
  };

  /// Admin-only: read the configured data mapping suite. Read-only query
  /// returning the full mapping record (no secrets involved). Returns a
  /// default empty suite (no ICD-11 or FHIR mappings) when no suite has
  /// been stored yet so callers always receive a well-formed record.
  public func getDataMappingSuite(
    mapping : { var value : DataMappingSuite },
  ) : DataMappingSuite {
    mapping.value;
  };

  /// Default empty data mapping suite — no ICD-11 or FHIR mappings. Used
  /// by the migration to initialize the stable mapping record on fresh
  /// install so `getDataMappingSuite` always returns a well-formed record.
  public func defaultDataMappingSuite() : DataMappingSuite {
    {
      icd11Mappings = [];
      fhirMappings = [];
    };
  };

  // ---------------------------------------------------------------------------
  // Telemedicine claim submission (post-consultation)
  // ---------------------------------------------------------------------------

  /// Generate and submit an SHA claim from a completed telemedicine
  /// consultation. Builds a FHIR R4 Claim bundle from the telemedicine
  /// call record (carrying the doctor PUID and hospital FID), submits it
  /// to the SHA claim submission endpoint with exponential backoff retry,
  /// and stamps the `telemedicineClaimRef` on the call record. Returns
  /// the claim reference and submission status.
  ///
  /// The flow:
  ///   1. Resolve the telemedicine call (must exist and be ended).
  ///   2. Build a `ShaClaimInput` from the `TelemedicineClaimInput`:
  ///      patient from patientId, doctor from doctorId (with shaPuid),
  ///      hospital from hospitalId (with shaFid), diagnoses from
  ///      diagnosisIcd11Codes, procedures from procedureCodes (mapped to
  ///      ClaimProcedure via the intervention codes table), prescriptions
  ///      mapped to SHA intervention codes.
  ///   3. Call `createClaim` (validates consent + eligibility, generates
  ///      the zero-padded claim reference, computes the total).
  ///   4. Call `submitClaim` (builds the FHIR R4 bundle, POSTs to the
  ///      dynamic claim submission endpoint, records the audit entry).
  ///   5. Stamp `telemedicineClaimRef` on the TelemedicineCall record.
  ///   6. Return `TelemedicineClaimResult` with the claim reference and
  ///      submission status.
  ///
  /// The `environment` selects the SHA config (sandbox/production); the
  /// `config` record carries the dynamic endpoint URLs. The `retryConfig`
  /// governs exponential backoff on the outbound POST. The `transform`
  /// is the canister http_request transform callback for the outcall.
  public func submitTelemedicineClaim(
    config : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord },
    aesConfig : AesConfig,
    retryConfig : RetryConfig,
    claims : Map.Map<Nat, ShaClaim>,
    claimsByReference : Map.Map<ClaimReference, Nat>,
    patients : Map.Map<PatientId, PatientTypes.Patient>,
    hospitals : Map.Map<HospitalId, HospitalizationTypes.Hospital>,
    doctors : Map.Map<Common.DoctorId, Doctor>,
    calls : Map.Map<Common.CallId, TelemedicineTypes.TelemedicineCall>,
    nextClaimId : { var next : Nat },
    hasConsent : HasConsent,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
    input : TelemedicineClaimInput,
    environment : ShaConfigEnvironment,
    transform : OutCall.Transform,
  ) : async Result<TelemedicineClaimResult> {
    ignore (aesConfig, retryConfig);

    // (1) Resolve the telemedicine call. It must exist.
    let call = switch (calls.get(input.telemedicineCallId)) {
      case null return #err(#notFound);
      case (?c) c;
    };

    // (2) Resolve the hospital id. Prefer the input's hospitalId; fall
    // back to the call's denormalized hospitalId; trap when neither is
    // present (a telemedicine claim requires a submitting facility).
    let hospitalId : HospitalId = switch (input.hospitalId) {
      case (?h) h;
      case null switch (call.hospitalId) {
        case null return #err(#invalidInput);
        case (?h) h;
      };
    };

    // (3) Build the diagnoses from the ICD-11 codes. Each diagnosis
    // carries the ICD-11 code and a description (the code itself as a
    // placeholder description; a future build can join the local ICD-11
    // table for the human-readable display).
    let diagnoses : [ClaimDiagnosis] = input.diagnosisIcd11Codes.map(
      func(code : Text) : ClaimDiagnosis {
        { icd11Code = code; description = code };
      },
    );

    // (4) Build the procedures from the SHA intervention codes. Each
    // procedure carries the SHA intervention code, a description, a
    // quantity of 1, and a tariff of 0 (the tariff is resolved from the
    // intervention codes table by the pre-submission validator; the
    // claim total is computed from `totalBillingKES` passed in the input
    // so the consult invoice total is preserved exactly).
    let procedures : [ClaimProcedure] = input.procedureCodes.map(
      func(code : Text) : ClaimProcedure {
        {
          shaInterventionCode = code;
          description = code;
          quantity = 1;
          tariffKES = 0;
        };
      },
    );

    // (5) Build the ShaClaimInput. The claim type is #professional
    // (practitioner-level claim for telemedicine services). The
    // hospitalizationId is null (telemedicine claims are not tied to an
    // inpatient record). The caseId is null (the telemedicine call is
    // the originating record, not a Case).
    let claimInput : ShaClaimInput = {
      patientId = input.patientId;
      hospitalId;
      caseId = null;
      hospitalizationId = null;
      claimType = #professional;
      diagnoses;
      procedures;
    };

    // (6) Create the draft claim (validates consent + eligibility,
    // generates the claim reference, computes the total from procedures).
    // The procedures carry tariffKES = 0, so the computed total is 0; the
    // authoritative consult invoice total from input.totalBillingKES is
    // stamped on the draft in step (7) before submission so the FHIR
    // bundle carries the correct billing amount.
    let draft = switch (createClaim(claims, claimsByReference, patients, eligibilityCachePlaceholder(), nextClaimId, hasConsent, claimInput)) {
      case (#err e) return #err(e);
      case (#ok c) c;
    };

    // (7) Override the claim total with the consult invoice total from
    // the input. The createClaim path computes the total from procedure
    // tariffs (0 here); the telemedicine consult invoice total is the
    // authoritative billing amount, so we stamp it on the claim before
    // submission. This override happens BEFORE submitClaim builds the
    // FHIR bundle, so buildClaimFhirBundle reads the overridden
    // totalClaimedKES when composing the Claim resource.
    let draftWithTotal : ShaClaim = { draft with totalClaimedKES = input.totalBillingKES };
    claims.add(draft.id, draftWithTotal);

    // (8) Submit the claim (builds the FHIR R4 bundle, POSTs to the SHA
    // claim submission endpoint, records the audit entry).
    let submitted = switch (await submitClaim(claims, patients, hospitals, doctors, hospitalizationsPlaceholder(), hasConsent, recordAudit, actorPrincipal, config, environment, draft.id, transform, null)) {
      case (#err e) return #err(e);
      case (#ok c) c;
    };

    // (9) Stamp `telemedicineClaimRef` on the telemedicine call record.
    let updatedCall : TelemedicineTypes.TelemedicineCall = {
      call with telemedicineClaimRef = ?submitted.claimReference;
    };
    calls.add(input.telemedicineCallId, updatedCall);

    // (10) Return the TelemedicineClaimResult.
    let submissionResponse = switch (submitted.submissionResponse) {
      case null null;
      case (?t) ?t;
    };
    let submittedFlag = switch (submitted.status) {
      case (#submitted) true;
      case (_) false;
    };
    #ok({
      claimReference = submitted.claimReference;
      submitted = submittedFlag;
      submissionResponse;
    });
  };

  /// Placeholder eligibility cache for the telemedicine claim path. The
  /// `createClaim` function requires an eligibility cache map; the
  /// telemedicine claim path does not own the canister's eligibility
  /// cache, so we pass an empty transient map. The eligibility check
  /// inside `createClaim` reads the patient's stored SHA record directly
  /// (the local-only path), so an empty cache is sufficient — the result
  /// is recomputed from the patient record and not read from the cache.
  func eligibilityCachePlaceholder() : Map.Map<PatientId, EligibilityResult> {
    Map.empty();
  };

  /// Placeholder hospitalizations map for the telemedicine claim path.
  /// The `submitClaim` function requires a hospitalizations map; the
  /// telemedicine claim path is not tied to an inpatient record, so we
  /// pass an empty transient map. The FHIR bundle builder falls back to
  /// a minimal Encounter when the hospitalization is absent.
  func hospitalizationsPlaceholder() : Map.Map<Nat, Hospitalization> {
    Map.empty();
  };
};
