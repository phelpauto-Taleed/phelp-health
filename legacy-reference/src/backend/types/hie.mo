// Health Information Exchange (HIE) integration domain types.
// Covers SHA HIE OAuth2 credential vault, registry lookups (Client,
// Facility, Health Worker), ICD-11 code search, SHA intervention code
// mapping, and per-environment integration health monitoring.
// Compliance: Kenya Digital Health Act 2023, Kenya Core FHIR IG, DHA.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;

  /// Richer HIE-specific error variant. Carries the HTTP status code
  /// (Nat16, 0 when the failure was not an HTTP response) and a short
  /// reason Text so the frontend can display 401/403/5xx distinctly
  /// instead of a bare #internalError. Replaces the bare Common.Error
  /// usage on all HIE Result-returning methods.
  public type HieError = {
    /// Validation of the caller-supplied input failed (empty identifier,
    /// empty credentials, etc.). No HTTP call was made.
    #invalidInput : Text;
    /// No credentials are configured for the requested environment.
    #notConfigured : Text;
    /// The lookup target was not found in the registry (HTTP 404 or
    /// empty parse). `httpStatus` is 0 when the failure was a parse miss.
    #notFound : { httpStatus : Nat16; reason : Text };
    /// Authentication failed (HTTP 401) — token missing, expired, or
    /// rejected by the SHA gateway.
    #unauthorized : { httpStatus : Nat16; reason : Text };
    /// The caller is forbidden from this resource (HTTP 403).
    #forbidden : { httpStatus : Nat16; reason : Text };
    /// The SHA gateway returned a non-2xx status we do not map to a
    /// more specific variant (4xx other than 401/403/404, or any 5xx).
    #httpError : { httpStatus : Nat16; reason : Text };
    /// The response body could not be parsed into the expected registry
    /// record shape. `httpStatus` carries the response status when the
    /// parse failure was on a 2xx body, 0 otherwise.
    #parseError : { httpStatus : Nat16; reason : Text };
    /// The HTTP outcall itself failed (network/replication error) before
    /// a response was received. No HTTP status is available.
    #outcallFailed : Text;
    /// Catch-all for unexpected internal failures.
    #internalError : Text;
  };

  /// HIE-domain Result alias using the richer HieError variant.
  public type Result<T> = Common.Result<T, HieError>;

  /// Target SHA HIE environment. Credentials and registry endpoints are
  /// scoped per environment so sandbox/UAT traffic never crosses production.
  public type HieEnvironment = {
    #sandbox;
    #uat;
    #production;
  };

  /// Cached OAuth2 bearer token for an environment. Supports cached token
  /// reuse in the develop wave: a lookup checks the cached token's
  /// expiresAt before refreshing.
  public type TokenInfo = {
    accessToken : Text;
    expiresAt : Timestamp;
  };

  /// OAuth2 client credentials for the SHA HIE API, stored per environment.
  /// `accessToken` / `tokenExpiresAt` / `lastRefreshAt` track the current
  /// bearer token lifecycle for proactive refresh and health monitoring.
  public type HieCredentials = {
    environment : HieEnvironment;
    clientId : Text;
    clientSecret : Text;
    tokenUrl : Text;
    apiBaseUrl : Text;
    accessToken : ?Text;
    tokenExpiresAt : ?Timestamp;
    lastRefreshAt : ?Timestamp;
  };

  /// Client Registry lookup result. Resolves a patient's SHA CR (Client
  /// Registry) number and UPI (Unique Personal Identifier) from a national
  /// ID or member number. Cached against the patient record after lookup.
  public type ClientRegistryResult = {
    crNumber : Text;
    upi : Text;
    nationalId : Text;
    memberNumber : Text;
    fullName : Text;
    dateOfBirth : Text;
    gender : ?Text;
    verifiedAt : Timestamp;
  };

  /// Facility Registry lookup result. Validates and stores the submitting
  /// facility's FID (Facility ID), facility level, region, and KEPH level.
  public type FacilityRegistryResult = {
    fid : Text;
    facilityName : Text;
    facilityLevel : Text;
    region : Text;
    kephLevel : Text;
    verifiedAt : Timestamp;
  };

  /// Health Worker Registry lookup result. Validates a practitioner's PUID
  /// (Practitioner Unique ID) against registered doctors before claim
  /// submission.
  public type HealthWorkerRegistryResult = {
    puid : Text;
    practitionerName : Text;
    registrationNumber : Text;
    specialization : ?Text;
    facilityFid : ?Text;
    verifiedAt : Timestamp;
  };

  /// A single ICD-11 diagnosis code entry. `isSelectable` flags whether the
  /// code is a leaf node selectable by clinicians during SHA visits; non-leaf
  /// codes (chapters/blocks) are returned for navigation only.
  public type Icd11Code = {
    code : Text;
    display : Text;
    chapter : ?Text;
    block : ?Text;
    category : ?Text;
    isSelectable : Bool;
  };

  /// ICD-11 code search response. `queryText` echoes the search term, `results`
  /// holds the matched codes, and `total` is the full match count (may exceed
  /// `results.size()` when paginated).
  public type Icd11SearchResult = {
    queryText : Text;
    results : [Icd11Code];
    total : Nat;
  };

  /// SHA intervention code mapping entry. Links a local service to its SHA
  /// code with the preauth-required flag and reimbursement tariff in KES.
  public type InterventionCode = {
    id : Nat;
    localServiceName : Text;
    shaCode : Text;
    shaDescription : Text;
    preauthRequired : Bool;
    tariffKES : Nat;
    category : Text;
  };

  /// Input payload for creating/updating an intervention code mapping.
  /// Excludes the server-assigned `id`.
  public type InterventionCodeInput = {
    localServiceName : Text;
    shaCode : Text;
    shaDescription : Text;
    preauthRequired : Bool;
    tariffKES : Nat;
    category : Text;
  };

  /// Per-environment HIE integration health snapshot. Surfaces the last
  /// token refresh, last successful registry call, and last claim submission
  /// outcome for the integration health monitor. This is the backend
  /// canonical shape — frontend types must align to this, not the reverse.
  public type HieHealthStatus = {
    environment : HieEnvironment;
    lastTokenRefresh : ?Timestamp;
    lastSuccessfulRegistryCall : ?Timestamp;
    lastClaimSubmissionOutcome : ?Text;
    lastClaimSubmissionAt : ?Timestamp;
    isReachable : Bool;
  };

  /// Discriminator for registry lookup requests.
  public type RegistryLookupType = {
    #client;
    #facility;
    #healthWorker;
  };

  /// Registry lookup request payload. `identifier` is the search key —
  /// national ID or member number for #client, FID for #facility, PUID or
  /// registration number for #healthWorker.
  public type RegistryLookupRequest = {
    lookupType : RegistryLookupType;
    identifier : Text;
  };
};
