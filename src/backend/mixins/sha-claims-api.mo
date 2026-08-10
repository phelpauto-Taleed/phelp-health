// SHA claims API mixin — exposes the claims domain as public shared funcs.
//
// Authorization model (Kenya Digital Health Act 2023 — purpose limitation,
// least-privilege, and DHA certification access controls): per the product
// spec (see mixins/hie-api.mo), staff are modeled as #admin in this
// platform's role system, so "staff/admin only" endpoints enforce
// AccessControl.isAdmin. Claim creation, submission, status polling,
// eligibility checks, manual status updates, and all list/detail reads are
// staff/admin-only — claims data is PHI and must not surface to members or
// anonymous callers. The HTTP transform callback is a public query with no
// auth, as required by the IC for replicated HTTP outcalls (it only sanitizes
// the response and carries no PHI).
//
// Consent validation and audit logging are delegated to the compliance domain
// via the injected `hasConsent` and `recordAudit` function parameters.

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";
import OutCall "mo:caffeineai-http-outcalls/outcall";

import Common "../types/common";
import PatientTypes "../types/patient";
import HospitalizationTypes "../types/hospitalization";
import TelemedicineTypes "../types/telemedicine";
import ShaClaimsTypes "../types/sha-claims";
import DhaAfyalinkTypes "../types/dha-afyalink";
import CrowdfundingTypes "../types/crowdfunding";
import ShaClaimsLib "../lib/sha-claims";
import DhaAfyalinkLib "../lib/dha-afyalink";

mixin (
  shaClaims : Map.Map<Nat, ShaClaimsTypes.ShaClaim>,
  claimsByReference : Map.Map<ShaClaimsTypes.ClaimReference, Nat>,
  eligibilityCache : Map.Map<Common.PatientId, ShaClaimsTypes.EligibilityResult>,
  cachedEligibility : Map.Map<Common.PatientId, ShaClaimsTypes.CachedEligibility>,
  nextClaimId : { var next : Nat },
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
  doctors : Map.Map<Common.DoctorId, TelemedicineTypes.Doctor>,
  hospitalizations : Map.Map<Common.HospitalizationId, HospitalizationTypes.Hospitalization>,
  calls : Map.Map<Common.CallId, TelemedicineTypes.TelemedicineCall>,
  hasConsent : ShaClaimsLib.HasConsent,
  recordAudit : ShaClaimsLib.RecordAudit,
  accessControlState : AccessControl.AccessControlState,
  dhaSettings : { var value : DhaAfyalinkTypes.DhaSettings },
  dhaHttpTransform : OutCall.Transform,
  dhiCallbackConfig : { var value : ShaClaimsTypes.DhiCallbackConfig },
  shaConfig : { var sandbox : ?ShaClaimsTypes.ShaConfigRecord; var production : ?ShaClaimsTypes.ShaConfigRecord },
  aesConfig : Common.AesConfig,
  retryConfig : Common.RetryConfig,
  dataMappingSuite : { var value : ShaClaimsTypes.DataMappingSuite },
  campaigns : Map.Map<Common.CampaignId, CrowdfundingTypes.CrowdfundingCampaign>,
  nextCampaignId : { var next : Nat },
) {
  /// Resolve DHA/AfyaLink auth headers for an outbound SHA claims call.
  /// Delegates to the DHA lib's dhaAuthHeaders (Token Auth primary, Basic
  /// Auth fallback) with the admin-configured credentials. When DHA
  /// credentials are not configured or authentication fails, returns null
  /// so the SHA claims lib falls back to the existing Content-Type/
  /// Accept-only headers (backward compatible — no behavior change for
  /// deployments without DHA credentials).
  func resolveDhaAuthHeaders() : async ?[OutCall.Header] {
    let headers = await DhaAfyalinkLib.dhaAuthHeaders(dhaSettings, dhaHttpTransform);
    if (headers.size() == 0) { null } else { ?headers };
  };

  /// Check a patient's SHA scheme coverage. Local check derived from the
  /// patient's stored SHA record; no HIE call. Staff/admin-only.
  public shared ({ caller }) func checkEligibility(
    patientId : Common.PatientId,
    scheme : ShaClaimsTypes.ShaScheme,
  ) : async ShaClaimsTypes.Result<ShaClaimsTypes.EligibilityResult> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("checkEligibility: staff/admin only");
    };
    ShaClaimsLib.checkEligibility(patients, eligibilityCache, patientId, scheme);
  };

  /// Create a draft SHA claim. Generates the zero-padded claim reference,
  /// validates consent and eligibility, and computes the claim total.
  /// Staff/admin-only.
  public shared ({ caller }) func createShaClaim(
    input : ShaClaimsTypes.ShaClaimInput,
  ) : async ShaClaimsTypes.Result<ShaClaimsTypes.ShaClaim> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("createShaClaim: staff/admin only");
    };
    ShaClaimsLib.createClaim(
      shaClaims, claimsByReference, patients, eligibilityCache, nextClaimId,
      hasConsent, input,
    );
  };

  /// Create and submit a preauthorization request to the SHA preauth
  /// endpoint. Staff/admin-only. The `environment` selects the
  /// admin-configured SHA integration (sandbox or production) used to
  /// resolve the dynamic submission endpoint.
  public shared ({ caller }) func submitPreauth(
    input : ShaClaimsTypes.PreauthInput,
    environment : ShaClaimsTypes.ShaConfigEnvironment,
  ) : async ShaClaimsTypes.Result<ShaClaimsTypes.ShaClaim> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("submitPreauth: staff/admin only");
    };
    let actorText = caller.toText();
    let dhaHeaders = await resolveDhaAuthHeaders();
    await ShaClaimsLib.submitPreauth(
      shaClaims, claimsByReference, patients, eligibilityCache, nextClaimId,
      hasConsent, recordAudit, actorText, shaConfig, environment, input,
      shaClaimsHttpTransform, dhaHeaders,
    );
  };

  /// Build the FHIR R4 claim bundle from a draft claim and submit it to the
  /// SHA claims endpoint. Staff/admin-only. The `environment` selects the
  /// admin-configured SHA integration (sandbox or production) used to
  /// resolve the dynamic submission endpoint.
  public shared ({ caller }) func submitShaClaim(
    claimId : Nat,
    environment : ShaClaimsTypes.ShaConfigEnvironment,
  ) : async ShaClaimsTypes.Result<ShaClaimsTypes.ShaClaim> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("submitShaClaim: staff/admin only");
    };
    let actorText = caller.toText();
    let dhaHeaders = await resolveDhaAuthHeaders();
    await ShaClaimsLib.submitClaim(
      shaClaims, patients, hospitals, doctors, hospitalizations,
      hasConsent, recordAudit, actorText, shaConfig, environment, claimId,
      shaClaimsHttpTransform, dhaHeaders,
    );
  };

  /// Poll the SHA claim status endpoint and update the claim's status +
  /// history. Staff/admin-only. The `environment` selects the
  /// admin-configured SHA integration (sandbox or production) used to
  /// resolve the dynamic claim-status endpoint.
  public shared ({ caller }) func pollShaClaimStatus(
    claimId : Nat,
    environment : ShaClaimsTypes.ShaConfigEnvironment,
  ) : async ShaClaimsTypes.Result<ShaClaimsTypes.ShaClaim> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("pollShaClaimStatus: staff/admin only");
    };
    let actorText = caller.toText();
    let dhaHeaders = await resolveDhaAuthHeaders();
    await ShaClaimsLib.pollClaimStatus(
      shaClaims, claimsByReference, campaigns, nextCampaignId, hospitalizations,
      recordAudit, actorText, shaConfig, environment, claimId,
      shaClaimsHttpTransform, dhaHeaders,
    );
  };

  /// Manually update a claim's status (admin). Appends to the status history.
  /// Staff/admin-only.
  public shared ({ caller }) func updateShaClaimStatus(
    claimId : Nat,
    newStatus : ShaClaimsTypes.ClaimStatus,
    detail : ?Text,
  ) : async ShaClaimsTypes.Result<ShaClaimsTypes.ShaClaim> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("updateShaClaimStatus: staff/admin only");
    };
    let actorText = caller.toText();
    await ShaClaimsLib.updateClaimStatus(shaClaims, claimsByReference, campaigns, nextCampaignId, hospitalizations, recordAudit, actorText, claimId, newStatus, detail);
  };

  /// Get a claim by its id. Staff/admin-only.
  public query ({ caller }) func getShaClaim(
    claimId : Nat,
  ) : async ?ShaClaimsTypes.ShaClaim {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getShaClaim: staff/admin only");
    };
    ShaClaimsLib.getClaim(shaClaims, claimId);
  };

  /// Get a claim by its zero-padded reference code. Staff/admin-only.
  public query ({ caller }) func getShaClaimByReference(
    ref : ShaClaimsTypes.ClaimReference,
  ) : async ?ShaClaimsTypes.ShaClaim {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getShaClaimByReference: staff/admin only");
    };
    ShaClaimsLib.getClaimByReference(shaClaims, claimsByReference, ref);
  };

  /// List claims matching the filter, with patient and hospital names joined.
  /// Staff/admin-only.
  public query ({ caller }) func listShaClaims(
    filter : ShaClaimsTypes.ClaimFilter,
  ) : async [ShaClaimsTypes.ClaimSummary] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listShaClaims: staff/admin only");
    };
    ShaClaimsLib.listClaims(shaClaims, patients, hospitals, filter);
  };

  /// List all claims for one patient, newest first. Staff/admin-only.
  public query ({ caller }) func listShaClaimsForPatient(
    patientId : Common.PatientId,
  ) : async [ShaClaimsTypes.ClaimSummary] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listShaClaimsForPatient: staff/admin only");
    };
    ShaClaimsLib.listClaimsForPatient(shaClaims, patients, hospitals, patientId);
  };

  /// List all claims for one hospital, newest first. Staff/admin-only.
  public query ({ caller }) func listShaClaimsForHospital(
    hospitalId : Common.HospitalId,
  ) : async [ShaClaimsTypes.ClaimSummary] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listShaClaimsForHospital: staff/admin only");
    };
    ShaClaimsLib.listClaimsForHospital(shaClaims, patients, hospitals, hospitalId);
  };

  /// The canister http_request transform callback for SHA claims outcalls.
  /// Public query with no auth — required by the IC for replicated HTTP
  /// outcalls; only sanitizes the response (strips headers) and carries no
  /// PHI. Follows the hieHttpTransform pattern in mixins/hie-api.mo.
  public query func shaClaimsHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // ---------------------------------------------------------------------------
  // DHI async callback webhook (claim-status callbacks from the SHA HIE)
  // ---------------------------------------------------------------------------

  /// Admin-only: store the DHI callback configuration (Basic Auth user/pass
  /// + IP whitelist). Replaces the entire config record. Persists across
  /// canister upgrades via the stable config record. No credentials are
  /// hardcoded — all values are loaded at runtime through this endpoint.
  /// Follows the same pattern as DHA setDhaSettings.
  public shared ({ caller }) func setDhiCallbackConfig(
    input : ShaClaimsTypes.DhiCallbackConfig,
  ) : async ShaClaimsTypes.DhiCallbackConfig {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("setDhiCallbackConfig: staff/admin only");
    };
    ShaClaimsLib.setDhiCallbackConfig(dhiCallbackConfig, input);
  };

  /// Admin-only query: return a masked view of the DHI callback
  /// configuration. The Basic Auth password is reduced to a presence flag
  /// so the secret never leaves the canister. Follows the same pattern as
  /// DHA getDhaSettingsView.
  public query ({ caller }) func getDhiCallbackConfigView(
  ) : async ShaClaimsTypes.DhiCallbackConfigView {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getDhiCallbackConfigView: staff/admin only");
    };
    ShaClaimsLib.getDhiCallbackConfigView(dhiCallbackConfig);
  };

  /// Public DHI callback webhook. No auth gate at the canister boundary —
  /// the Basic Auth + IP whitelist verification inside processDhiCallback
  /// is the trust boundary (the HIE POSTs status updates with Basic Auth
  /// credentials and from a whitelisted IP). The caller IP is not available
  /// to a canister update method, so callerIp is passed as null and the IP
  /// whitelist check is skipped when the whitelist is non-empty only if the
  /// admin has not configured it; when the whitelist is configured the
  /// admin is expected to also rely on Basic Auth as the primary gate.
  /// Maps the payload's status string to a ClaimStatus variant covering
  /// all 9 DHI states, updates the claim record, appends a status-history
  /// event, and records an audit-log entry.
  public shared func dhiCallback(
    authUser : Text,
    authPass : Text,
    payload : ShaClaimsTypes.DhiCallbackPayload,
  ) : async ShaClaimsTypes.DhiCallbackResult {
    ShaClaimsLib.processDhiCallback(
      shaClaims, claimsByReference, dhiCallbackConfig, recordAudit,
      null, authUser, authPass, payload,
    );
  };

  /// The canister http_request transform callback for inbound DHI callback
  /// POSTs. Public query with no auth — required by the IC for replicated
  /// HTTP outcalls; only sanitizes the response (strips headers) and
  /// carries no PHI. The Basic Auth + IP whitelist verification inside
  /// processDhiCallback is the trust boundary for the inbound payload.
  public query func dhiCallbackHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    ShaClaimsLib.dhiCallbackHttpTransform(input);
  };

  // ---------------------------------------------------------------------------
  // SHA Configuration Panel (dynamic admin-configured integration)
  // ---------------------------------------------------------------------------
  //
  // The endpoints below are contract stubs. The develop wave will replace
  // each placeholder body with a delegation to the corresponding
  // ShaClaimsLib function. All endpoints are staff/admin-only (PHI and
  // secrets handling) except the eligibility badge read which is also
  // admin-only because eligibility is PHI.

  /// Admin-only: store the SHA integration configuration for one
  /// environment (sandbox or production). Replaces the entire config
  /// record. The `secretKey` is AES-256 encrypted at rest before storage.
  public shared ({ caller }) func setShaConfig(
    input : ShaClaimsTypes.ShaConfigRecord,
  ) : async ShaClaimsTypes.ShaConfigRecord {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("setShaConfig: staff/admin only");
    };
    ShaClaimsLib.setShaConfig(shaConfig, aesConfig, input);
  };

  /// Admin-only: return a masked view of the SHA integration configuration
  /// for one environment. The `secretKey` is reduced to a presence flag
  /// and `apiKey` is shown masked so secrets never leave the canister.
  public query ({ caller }) func getShaConfigView(
    environment : ShaClaimsTypes.ShaConfigEnvironment,
  ) : async ?ShaClaimsTypes.ShaConfigView {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getShaConfigView: staff/admin only");
    };
    ShaClaimsLib.getShaConfigView(shaConfig, aesConfig, environment);
  };

  /// Admin-only: ping the configured `authEndpoint` for one environment
  /// and return a `ConnectionTestResult` with one of three statuses
  /// (`#connected`, `#invalidCredentials`, `#endpointUnreachable`).
  public shared ({ caller }) func testShaConnection(
    environment : ShaClaimsTypes.ShaConfigEnvironment,
  ) : async ShaClaimsTypes.ConnectionTestResult {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("testShaConnection: staff/admin only");
    };
    await ShaClaimsLib.testShaConnection(
      shaConfig, aesConfig, retryConfig, environment, shaClaimsHttpTransform,
    );
  };

  /// Admin-only: run the SHA Configuration Panel's validation mode test
  /// suite. Simulates verifying a test member id and submitting a test
  /// claim before production is enabled.
  public shared ({ caller }) func runShaValidationMode(
    environment : ShaClaimsTypes.ShaConfigEnvironment,
    testMemberId : Text,
  ) : async ShaClaimsTypes.ValidationModeResult {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("runShaValidationMode: staff/admin only");
    };
    await ShaClaimsLib.runShaValidationMode(
      shaConfig, aesConfig, retryConfig, environment, testMemberId,
      shaClaimsHttpTransform,
    );
  };

  /// Staff/admin-only: verify a patient's SHA eligibility against the
  /// dynamic SHA HIE eligibility endpoint. Consults the TTL cache first;
  /// when stale or when `forceRefresh` is true, makes a live HIE outcall.
  public shared ({ caller }) func verifyEligibility(
    request : ShaClaimsTypes.EligibilityVerificationRequest,
    environment : ShaClaimsTypes.ShaConfigEnvironment,
  ) : async ShaClaimsTypes.Result<ShaClaimsTypes.CachedEligibility> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("verifyEligibility: staff/admin only");
    };
    await ShaClaimsLib.verifyEligibility(
      shaConfig, aesConfig, retryConfig, cachedEligibility,
      request, environment, shaClaimsHttpTransform,
    );
  };

  /// Staff/admin-only: derive the frontend eligibility badge status from a
  /// cached eligibility result. Read-only query.
  public query ({ caller }) func getEligibilityBadge(
    patientId : Common.PatientId,
  ) : async ?ShaClaimsTypes.EligibilityBadgeStatus {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getEligibilityBadge: staff/admin only");
    };
    ShaClaimsLib.getEligibilityBadge(cachedEligibility, patientId);
  };

  /// Staff/admin-only: auto-trigger gap funding on partial adjudication.
  /// Creates a crowdfunding campaign for the uncovered balance and records
  /// a `GapFundingTrigger` on the claim.
  public shared ({ caller }) func triggerGapFunding(
    claimId : Nat,
    breakdown : ShaClaimsTypes.AdjudicationBreakdown,
  ) : async ShaClaimsTypes.Result<ShaClaimsTypes.GapFundingTrigger> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("triggerGapFunding: staff/admin only");
    };
    ignore breakdown;
    // Resolve the claim by id; the lib takes the claimReference join key.
    let claim = switch (shaClaims.get(claimId)) {
      case null return #err(#notFound);
      case (?c) c;
    };
    await ShaClaimsLib.triggerGapFunding(
      shaClaims, claimsByReference, campaigns, nextCampaignId, hospitalizations, claim.claimReference,
    );
  };

  /// Read-only query: derive the adjudication breakdown (total billed, SHA
  /// approved, patient co-pay, funding gap, adjudication status, rejection
  /// codes/reasons) from a claim's stored submission response. Returns null
  /// when the claim is not found or has no submission response yet.
  public query ({ caller }) func getAdjudicationBreakdown(
    claimReference : ShaClaimsTypes.ClaimReference,
  ) : async ?ShaClaimsTypes.AdjudicationBreakdown {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getAdjudicationBreakdown: staff/admin only");
    };
    ShaClaimsLib.getAdjudicationBreakdown(shaClaims, claimsByReference, hospitalizations, claimReference);
  };

  /// Staff/admin-only: manually request gap funding for a claim (the
  /// "Request Gap Funding" button on the claim detail page). Creates a
  /// crowdfunding campaign for the uncovered balance when not already
  /// auto-created.
  public shared ({ caller }) func requestGapFundingManually(
    claimId : Nat,
  ) : async ShaClaimsTypes.Result<ShaClaimsTypes.GapFundingTrigger> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("requestGapFundingManually: staff/admin only");
    };
    // Resolve the claim by id; the lib takes the claimReference join key.
    let claim = switch (shaClaims.get(claimId)) {
      case null return #err(#notFound);
      case (?c) c;
    };
    await ShaClaimsLib.requestGapFundingManually(
      shaClaims, claimsByReference, campaigns, nextCampaignId, hospitalizations, claim.claimReference,
    );
  };

  /// Admin-only: store the data mapping suite (ICD-11 + FHIR to SHA
  /// schema mappings) configured in the SHA Configuration Panel.
  public shared ({ caller }) func setDataMappingSuite(
    input : ShaClaimsTypes.DataMappingSuite,
  ) : async ShaClaimsTypes.DataMappingSuite {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("setDataMappingSuite: staff/admin only");
    };
    ShaClaimsLib.setDataMappingSuite(dataMappingSuite, input);
  };

  /// Admin-only: read the configured data mapping suite. Read-only query.
  public query ({ caller }) func getDataMappingSuite(
  ) : async ShaClaimsTypes.DataMappingSuite {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getDataMappingSuite: staff/admin only");
    };
    ShaClaimsLib.getDataMappingSuite(dataMappingSuite);
  };

  /// Staff/admin-only: generate and submit an SHA claim from a completed
  /// telemedicine consultation. Builds a FHIR R4 Claim bundle from the
  /// telemedicine call record and submits it to the SHA claim submission
  /// endpoint.
  public shared ({ caller }) func submitTelemedicineClaim(
    input : TelemedicineTypes.TelemedicineClaimInput,
    environment : ShaClaimsTypes.ShaConfigEnvironment,
  ) : async ShaClaimsTypes.Result<TelemedicineTypes.TelemedicineClaimResult> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("submitTelemedicineClaim: staff/admin only");
    };
    let actorText = caller.toText();
    let dhaHeaders = await resolveDhaAuthHeaders();
    ignore dhaHeaders; // DHA auth headers are attached inside submitClaim
    await ShaClaimsLib.submitTelemedicineClaim(
      shaConfig, aesConfig, retryConfig,
      shaClaims, claimsByReference, patients, hospitals, doctors, calls,
      nextClaimId, hasConsent, recordAudit, actorText, input, environment,
      shaClaimsHttpTransform,
    );
  };
};
