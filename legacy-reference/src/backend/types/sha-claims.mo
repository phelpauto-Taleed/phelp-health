// SHA claims domain types.
//
// This domain implements the Social Health Authority (SHA) claims lifecycle
// for the phelp.ai health platform, integrating with the SHA HIE API per the
// Kenya Digital Health Act 2023, Kenya Core FHIR IG, and DHA certification
// requirements. It covers:
//
//   - Eligibility verification across SHA schemes (SHIF, ECCIF, PCIF, POMF, ECDF)
//     surfaced before service delivery.
//   - Preauthorization submission building a FHIR R4 Claim bundle and posting
//     to the SHA preauth endpoint.
//   - Claim submission building the full FHIR R4 claim bundle from a
//     hospitalization record and posting to the SHA claims endpoint.
//   - Per-claim status polling with timestamped status history tracking the
//     end-to-end adjudication lifecycle (queued → approved → payment-completed).
//
// Claim references follow the existing zero-padded convention used by
// EvacuationCode: `SHA-CLAIM-XXXXXX` where `XXXXXX` is a 6-digit zero-padded
// id. The reference is the join key across submission, polling, and the claims
// list/detail views.
//
// Out of scope (deferred per build exclusion contract): production DHA
// certification submission/go-live, async claim status callback URL config,
// Patient Summary KPS FHIR document generation, ePrescription/lab FHIR
// submission, automated consent expiry reminders, and bulk claim
// submission/reconciliation.

import Common "common";

module {
  public type PatientId = Common.PatientId;
  public type HospitalId = Common.HospitalId;
  public type CaseId = Common.CaseId;
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// A unique SHA claim reference code, formatted `SHA-CLAIM-XXXXXX` where
  /// `XXXXXX` is a 6-digit zero-padded id. Generated when a claim or
  /// preauthorization is created and surfaced as the join key across
  /// submission, status polling, and the claims list/detail views. Follows the
  /// same zero-padded convention as EvacuationCode (`EVAC-XXXXXX`).
  public type ClaimReference = Text;

  /// SHA insurance scheme under which a patient is covered. Each scheme has
  /// its own coverage rules and limits; eligibility is verified per scheme
  /// before service delivery.
  ///
  /// NOTE: `#PHCF` (Primary Healthcare Fund) is the correct DHA naming for
  /// the Level 2 & Level 3 outpatient fund. This variant was previously
  /// tagged `#PCIF` (Primary Care Insurance Fund) — the rename to `#PHCF`
  /// is a migration-safe variant rename: existing stored `#PCIF` values
  /// are migrated to `#PHCF` by the migration chain, and the lib layer
  /// encodes `#PHCF` as the wire-format string "PHCF" for SHA HIE
  /// transmission.
  public type ShaScheme = {
    #SHIF; // Social Health Insurance Fund — primary national scheme
    #ECCIF; // Emergency, Chronic & Critical Illness Fund
    #PHCF; // Primary Healthcare Fund — Level 2 & 3 outpatient services
    #POMF; // Public Officers Medical Fund
    #ECDF; // Emergency & Critical Disease Fund (legacy alias of ECCIF)
  };

  /// Eligibility outcome for a patient under a given SHA scheme. Surfaced
  /// before service delivery so facilities can confirm coverage limits.
  public type EligibilityStatus = {
    #eligible; // active coverage, within limits
    #notEligible; // no active coverage under this scheme
    #pending; // verification in progress with the SHA HIE
    #expired; // coverage was valid but has lapsed
  };

  /// Result of an eligibility check against the SHA HIE for one patient +
  /// scheme. Carries the coverage window, the cover limit, the remaining
  /// limit at check time, and the SHA member number. `checkedAt` is the
  /// timestamp of the most recent verification.
  public type EligibilityResult = {
    patientId : PatientId;
    scheme : ShaScheme;
    status : EligibilityStatus;
    coverLimitKES : Nat;
    remainingLimitKES : Nat;
    validFrom : Timestamp;
    validUntil : ?Timestamp;
    memberNumber : Text;
    checkedAt : Timestamp;
  };

  /// The kind of SHA claim being submitted. Determines the FHIR R4 bundle
  /// composition and the target SHA endpoint.
  public type ClaimType = {
    #preauthorization; // pre-service authorization request
    #institutional; // facility/inpatient claim from a hospitalization
    #professional; // practitioner-level claim for professional services
  };

  /// End-to-end adjudication status of an SHA claim. Tracked per claim with a
  /// timestamped history so the claims list/detail views can show the full
  /// lifecycle. Status transitions are driven by polling the SHA HIE and by
  /// async DHI callback webhooks. The 9 DHI claim states are all
  /// represented: #queued, #approved, #rejected, #inReview (in-review),
  /// #clinicalReview (clinical-review), #sentForPaymentProcessing
  /// (sent-for-payment-processing), #sentForSurveillance
  /// (sent-to-surveillance), #paymentCompleted (payment-completed),
  /// #paymentDeclined (payment-declined). The remaining variants (#draft,
  /// #submitted, #acknowledged, #sentForPayment) cover the local pre-HIE and
  /// intermediate payment-forwarding states.
  public type ClaimStatus = {
    #draft; // created locally, not yet submitted
    #queued; // accepted by HIE, awaiting processing
    #submitted; // sent to the SHA claims endpoint
    #acknowledged; // HIE has acknowledged receipt
    #inReview; // under administrative review (DHI: in-review)
    #clinicalReview; // under clinical review (DHI: clinical-review)
    #approved; // claim approved for payment
    #rejected; // claim rejected
    #sentForPayment; // approved claim forwarded to payment (legacy alias)
    #sentForPaymentProcessing; // DHI: sent-for-payment-processing
    #sentForSurveillance; // DHI: sent-to-surveillance
    #paymentCompleted; // payment disbursed (DHI: payment-completed)
    #paymentDeclined; // payment declined after approval (DHI: payment-declined)
  };

  /// One entry in a claim's status history. Each status transition appends an
  /// entry so the full adjudication timeline is preserved for audit and the
  /// claims detail view.
  public type ClaimStatusHistoryEntry = {
    status : ClaimStatus;
    changedAt : Timestamp;
    detail : ?Text;
  };

  /// A diagnosis on a claim, coded with ICD-11 (the WHO coding standard
  /// adopted by the Kenya Core FHIR IG).
  public type ClaimDiagnosis = {
    icd11Code : Text;
    description : Text;
  };

  /// A procedure/intervention on a claim, coded with the SHA intervention
  /// code and tariff. `tariffKES * quantity` contributes to the claim total.
  public type ClaimProcedure = {
    shaInterventionCode : Text;
    description : Text;
    quantity : Nat;
    tariffKES : Nat;
  };

  /// An SHA claim record. Created locally in `#draft`, then submitted to the
  /// SHA HIE for adjudication. `claimReference` is the zero-padded
  /// `SHA-CLAIM-XXXXXX` join key. `fhirBundleJson` holds the serialized FHIR
  /// R4 bundle at submission time; `submissionResponse` holds the HIE
  /// response; `hieClaimId` is the HIE-assigned identifier once acknowledged.
  /// `statusHistory` preserves the full adjudication timeline.
  /// `gapFundingTrigger` carries the gap-funding trigger record created when
  /// the claim is partially approved and the patient owes an uncovered
  /// balance; null until the auto-trigger fires or the patient manually
  /// requests gap funding.
  public type ShaClaim = {
    id : Nat;
    claimReference : ClaimReference;
    patientId : PatientId;
    hospitalId : HospitalId;
    caseId : ?CaseId;
    hospitalizationId : ?Nat;
    claimType : ClaimType;
    scheme : ShaScheme;
    diagnoses : [ClaimDiagnosis];
    procedures : [ClaimProcedure];
    totalClaimedKES : Nat;
    status : ClaimStatus;
    statusHistory : [ClaimStatusHistoryEntry];
    fhirBundleJson : ?Text;
    submissionResponse : ?Text;
    hieClaimId : ?Text;
    gapFundingTrigger : ?GapFundingTrigger;
    createdAt : Timestamp;
    updatedAt : Timestamp;
    submittedAt : ?Timestamp;
    submittedBy : ?Text;
  };

  /// Input to create and submit an institutional or professional SHA claim.
  /// `totalClaimedKES` is computed from `procedures` (tariff × quantity) at
  /// creation time. `hospitalizationId` links the claim to a hospitalization
  /// record when the claim originates from one.
  public type ShaClaimInput = {
    patientId : PatientId;
    hospitalId : HospitalId;
    caseId : ?CaseId;
    hospitalizationId : ?Nat;
    claimType : ClaimType;
    diagnoses : [ClaimDiagnosis];
    procedures : [ClaimProcedure];
  };

  /// Input to create and submit a preauthorization request. Preauth is
  /// submitted before service delivery, so it carries an estimated cost
  /// rather than a computed total and is not tied to a hospitalization.
  public type PreauthInput = {
    patientId : PatientId;
    hospitalId : HospitalId;
    caseId : ?CaseId;
    diagnoses : [ClaimDiagnosis];
    procedures : [ClaimProcedure];
    estimatedCostKES : Nat;
  };

  /// Filter criteria for the claims list view. All fields are optional; when
  /// a field is `null` it is not used to filter. Multiple set fields are
  /// AND-combined. Filters are URL-persisted on the frontend.
  public type ClaimFilter = {
    status : ?ClaimStatus;
    hospitalId : ?HospitalId;
    patientId : ?PatientId;
    fromDate : ?Timestamp;
    toDate : ?Timestamp;
  };

  /// Lightweight summary of a claim for list views. Carries the
  /// human-readable patient and hospital names (resolved server-side) plus
  /// the key fields needed for filtering and navigation to the detail view.
  public type ClaimSummary = {
    id : Nat;
    claimReference : ClaimReference;
    patientName : Text;
    hospitalName : Text;
    claimType : ClaimType;
    status : ClaimStatus;
    totalClaimedKES : Nat;
    createdAt : Timestamp;
    submittedAt : ?Timestamp;
  };

  /// Configuration for the async DHI claim-status callback webhook. The HIE
  /// POSTs status updates to the canister's callback endpoint; this config
  /// gates those callbacks with Basic Auth credentials and an IP whitelist.
  /// Stored as stable state and surfaced masked via `DhiCallbackConfigView`.
  public type DhiCallbackConfig = {
    basicAuthUser : Text;
    basicAuthPass : Text;
    ipWhitelist : [Text];
  };

  /// Masked view of `DhiCallbackConfig` returned to the frontend. The Basic
  /// Auth password is reduced to a presence flag so the secret never leaves
  /// the canister.
  public type DhiCallbackConfigView = {
    basicAuthUser : Text;
    hasBasicAuthPass : Bool;
    ipWhitelist : [Text];
  };

  /// Payload POSTed by the SHA HIE to the async DHI callback webhook. The
  /// `status` field is a free-text DHI state string (one of the 9 DHI claim
  /// states) that the handler maps to a `ClaimStatus` variant. `reason` is
  /// an optional human-readable detail (e.g. rejection reason). `timestamp`
  /// is the HIE-side event timestamp as an ISO-8601 string.
  public type DhiCallbackPayload = {
    claimId : Text;
    bundleId : ?Text;
    status : Text;
    reason : ?Text;
    timestamp : Text;
  };

  /// Result of handling a DHI callback. On `ok` the `claimRef` is the
  /// resolved SHA claim reference and `newStatus` is the `ClaimStatus` the
  /// payload's `status` string was mapped to; on failure `error` carries
  /// the reason (auth failure, unknown claim, unmappable status).
  public type DhiCallbackResult = {
    ok : Bool;
    claimRef : ?Text;
    newStatus : ?ClaimStatus;
    error : ?Text;
  };

  /// One error from a pre-submission validation pass. `field` is the
  /// dotted path of the offending field (e.g. `procedures[0].tariffKES`),
  /// `code` is a stable machine-readable error code (e.g. `MISSING_PUID`),
  /// `message` is a human-readable explanation, and `rule` names the
  /// validation rule that fired (e.g. `claim.requires-provider-puid`).
  public type PreSubmissionValidationError = {
    field : Text;
    code : Text;
    message : Text;
    rule : Text;
  };

  /// Result of a pre-submission validation pass over a claim before it is
  /// sent to the SHA HIE. `ok` is true only when `errors` is empty. The
  /// validation rules cover provider unique identifiers (PUID/FID/pharmacy
  /// ID), ICD-11 diagnosis codes, SHA intervention codes, and tariff totals.
  public type PreSubmissionValidationResult = {
    ok : Bool;
    errors : [PreSubmissionValidationError];
  };

  /// Result of an item-level validation pass over a single claim item
  /// (diagnosis or procedure). Mirrors `PreSubmissionValidationResult` so
  /// the frontend can render per-item validation feedback in the claim
  /// builder UI.
  public type ClaimItemValidationResult = {
    ok : Bool;
    errors : [PreSubmissionValidationError];
  };

  /// Reference to a coverage scheme attached to a claim item. `scheme` is
  /// the SHA scheme, `memberNumber` is the member number on that scheme, and
  /// `reference` is an optional coverage reference (e.g. FHIR Coverage.id)
  /// resolved from the HIE.
  public type CoverageRef = {
    scheme : ShaScheme;
    memberNumber : Text;
    reference : ?Text;
  };

  /// Dual-eligible coverage attached to a claim item when a patient is
  /// covered under both an SHA scheme and a secondary scheme. The SHA
  /// coverage is always present; `secondaryCoverage` is optional and only
  /// set when the eligibility check surfaced a secondary payer.
  public type DualEligibleCoverage = {
    shaCoverage : CoverageRef;
    secondaryCoverage : ?CoverageRef;
  };

  // ---------------------------------------------------------------------------
  // SHA Configuration Panel (dynamic admin-configured integration)
  // ---------------------------------------------------------------------------

  /// SHA integration environment toggle. Admins configure credentials and
  /// endpoints separately for sandbox and production so production traffic
  /// is gated until validation passes in sandbox.
  public type ShaConfigEnvironment = {
    #sandbox;
    #production;
  };

  /// Base SHA integration settings keyed in by the admin. `baseUrl` is the
  /// SHA HIE root URL, `apiKey` and `secretKey` (client secret) are the
  /// OAuth2 client credentials, `grantType` is the OAuth2 grant (default
  /// "client_credentials"), `clientId` is the registered OAuth2 client id,
  /// `authEndpoint` is the token endpoint, `tokenRefreshInterval` is the
  /// access-token TTL in seconds, and `oauthScope` is the requested OAuth2
  /// scope string. Secrets (`secretKey`) are stored AES-256 encrypted at
  /// rest via `Common.EncryptedSecret`.
  public type ShaBaseSettings = {
    baseUrl : Text;
    apiKey : Text;
    secretKey : Text;
    grantType : Text;
    clientId : Text;
    authEndpoint : Text;
    tokenRefreshInterval : Nat;
    oauthScope : Text;
  };

  /// The 7 dynamic SHA endpoint URLs the admin configures per environment.
  /// Each maps to a core SHA HIE workflow: eligibility verification,
  /// facility/provider verification, benefit package & service catalogue
  /// lookup, pre-authorization request, claim submission, claim status /
  /// remittance inquiry, and drug formulary / procedure code lookup. All
  /// are relative to `ShaBaseSettings.baseUrl` when absolute, or absolute
  /// URLs when the admin overrides the default path.
  public type ShaEndpointConfig = {
    eligibility : Text;
    facilityProvider : Text;
    benefitPackage : Text;
    preAuth : Text;
    claimSubmission : Text;
    claimStatus : Text;
    drugFormulary : Text;
  };

  /// Per-environment SHA configuration record. Carries the base settings,
  /// the 7 dynamic endpoint URLs, and `eligibilityTtlSeconds` (the
  /// configurable cache TTL for eligibility verification results; default
  /// 86400 = 24h, admin-configurable). Stored per environment in stable
  /// state and surfaced masked via `ShaConfigView`.
  public type ShaConfigRecord = {
    environment : ShaConfigEnvironment;
    baseSettings : ShaBaseSettings;
    endpoints : ShaEndpointConfig;
    eligibilityTtlSeconds : Nat;
  };

  /// Masked view of `ShaConfigRecord` returned to the frontend. The
  /// `secretKey` is reduced to a presence flag (`hasSecretKey`) so the
  /// secret never leaves the canister; `apiKey` is shown masked (last 4
  /// chars only). All other fields are returned in full so the admin can
  /// review the configured endpoints and base settings.
  public type ShaConfigView = {
    environment : ShaConfigEnvironment;
    baseUrl : Text;
    apiKeyMasked : Text;
    hasSecretKey : Bool;
    grantType : Text;
    clientId : Text;
    authEndpoint : Text;
    tokenRefreshInterval : Nat;
    oauthScope : Text;
    endpoints : ShaEndpointConfig;
    eligibilityTtlSeconds : Nat;
  };

  /// Result of the "Test Connection" button in the SHA Configuration
  /// Panel. Pings the configured `authEndpoint` and returns one of three
  /// statuses: `#connected` (auth endpoint reachable + credentials valid),
  /// `#invalidCredentials` (endpoint reachable but auth rejected), or
  /// `#endpointUnreachable` (network/DNS failure). `message` carries a
  /// human-readable detail; `timestamp` is when the test ran.
  public type ConnectionTestResult = {
    status : { #connected; #invalidCredentials; #endpointUnreachable };
    message : Text;
    timestamp : Timestamp;
  };

  /// Result of the SHA Configuration Panel's validation mode. Runs an
  /// automated test suite that simulates verifying a test member id and
  /// submitting a test claim before production is enabled. Each of the 5
  /// DHI pillars (client registry, facility registry, health worker
  /// registry, ICD-11 codes, intervention tariffs) reports pass/fail.
  /// `testMemberId` is the member id used for the simulated eligibility
  /// check; `testClaimReference` is the reference of the simulated test
  /// claim.
  public type ValidationModeResult = {
    clientRegistryOk : Bool;
    facilityRegistryOk : Bool;
    healthWorkerRegistryOk : Bool;
    icd11CodesOk : Bool;
    interventionTariffsOk : Bool;
    testMemberId : Text;
    testClaimReference : ?Text;
    timestamp : Timestamp;
  };

  // ---------------------------------------------------------------------------
  // Eligibility cache (TTL-based, admin-configurable)
  // ---------------------------------------------------------------------------

  /// Source of a cached eligibility result. `#cache` means the result was
  /// served from the TTL cache without an HIE outcall; `#live` means the
  /// result was freshly fetched from the SHA HIE eligibility endpoint.
  public type EligibilityCacheSource = {
    #cache;
    #live;
  };

  /// A cached eligibility verification result. Wraps the
  /// `EligibilityResult` with `verifiedAt` (when the live check ran),
  /// `expiresAt` (verifiedAt + eligibilityTtlSeconds), and `source`
  /// (cache vs live). The cache is consulted before service delivery so
  /// repeated eligibility checks within the TTL do not re-hit the HIE.
  public type CachedEligibility = {
    result : EligibilityResult;
    verifiedAt : Timestamp;
    expiresAt : Timestamp;
    source : EligibilityCacheSource;
  };

  /// Request to verify a patient's SHA eligibility. `shaNumber` is the
  /// member's SHA registration number, `patientId` is the local patient
  /// record id, and `forceRefresh` bypasses the TTL cache and forces a
  /// live HIE outcall (the "Re-verify now" button).
  public type EligibilityVerificationRequest = {
    shaNumber : Text;
    patientId : PatientId;
    forceRefresh : Bool;
  };

  /// Frontend badge status derived from a `CachedEligibility`. `#verified`
  /// maps to active cover, `#inactive` to no active cover, `#pending` to
  /// verification in progress, and `#expired` to a cache entry past its
  /// TTL that has not yet been re-verified.
  public type EligibilityBadgeStatus = {
    #verified;
    #inactive;
    #pending;
    #expired;
  };

  // ---------------------------------------------------------------------------
  // Gap-funding trigger (post-adjudication)
  // ---------------------------------------------------------------------------

  /// Adjudication outcome classification for a claim. `#fullApproval`
  /// means SHA covered 100% of the billed total; `#partialApproval` means
  /// SHA approved a portion and the patient owes a co-pay / funding gap;
  /// `#rejection` means SHA rejected the claim entirely. `rejectionCodes`
  /// and `rejectionReasons` carry the SHA rejection detail when present.
  public type AdjudicationStatus = {
    #fullApproval;
    #partialApproval;
    #rejection;
  };

  /// Financial breakdown of a claim's adjudication. `totalBilledKES` is
  /// the claim total submitted to SHA; `shaApprovedKES` is the amount SHA
  /// approved; `patientCopayKES` is the patient's co-pay portion;
  /// `fundingGapKES` is the uncovered balance (totalBilledKES -
  /// shaApprovedKES - patientCopayKES) that triggers gap funding;
  /// `adjudicationStatus` classifies the outcome; `rejectionCodes` and
  /// `rejectionReasons` carry SHA's rejection detail when rejected.
  public type AdjudicationBreakdown = {
    totalBilledKES : Nat;
    shaApprovedKES : Nat;
    patientCopayKES : Nat;
    fundingGapKES : Nat;
    adjudicationStatus : AdjudicationStatus;
    rejectionCodes : [Text];
    rejectionReasons : [Text];
  };

  /// Gap-funding trigger record created when a claim is partially
  /// approved and the patient owes an uncovered balance. `claimReference`
  /// is the SHA claim join key; `totalCostKES`, `shaApprovedKES`, and
  /// `fundingGapKES` mirror the adjudication breakdown; `autoCreatedCampaignId`
  /// is the crowdfunding campaign id auto-created on partial adjudication
  /// (null when the patient chose the manual "Request Gap Funding" button
  /// instead); `manualRequested` is true when the patient explicitly
  /// requested gap funding via the manual button; `triggeredAt` is when
  /// the trigger fired. Stored on the `ShaClaim` via the `gapFundingTrigger`
  /// field.
  public type GapFundingTrigger = {
    claimReference : ClaimReference;
    totalCostKES : Nat;
    shaApprovedKES : Nat;
    fundingGapKES : Nat;
    autoCreatedCampaignId : ?Nat;
    manualRequested : Bool;
    triggeredAt : Timestamp;
  };

  // ---------------------------------------------------------------------------
  // Data mapping suite (ICD-11 + FHIR to SHA schema)
  // ---------------------------------------------------------------------------

  /// Transform type for a data mapping rule. `#direct` copies the source
  /// field value to the SHA field as-is; `#mapCode` translates a local
  /// code to the SHA code via a lookup table; `#concat` concatenates
  /// multiple source fields into the SHA field.
  public type DataMappingTransformType = {
    #direct;
    #mapCode;
    #concat;
  };

  /// One rule mapping a platform system field to a SHA schema field.
  /// `systemField` is the dotted path in the platform's data model (e.g.
  /// `patient.nationalId`), `shaField` is the target SHA schema field
  /// (e.g. `member.memberNumber`), `fhirPath` is the FHIRPath expression
  /// into the FHIR R4 resource (e.g. `Patient.identifier.value`), and
  /// `transformType` selects the transform applied.
  public type DataMappingRule = {
    systemField : Text;
    shaField : Text;
    fhirPath : Text;
    transformType : DataMappingTransformType;
  };

  /// The data mapping suite configured by the admin in the SHA
  /// Configuration Panel. `icd11Mappings` maps platform ICD-11 codes to
  /// SHA schema fields; `fhirMappings` maps platform FHIR R4 resource
  /// fields to SHA schema fields. Used by the FHIR bundle builders and
  /// the pre-submission validator to ensure clinical data exchanges
  /// conform to HL7 FHIR and ICD-11 standards.
  public type DataMappingSuite = {
    icd11Mappings : [DataMappingRule];
    fhirMappings : [DataMappingRule];
  };
};
