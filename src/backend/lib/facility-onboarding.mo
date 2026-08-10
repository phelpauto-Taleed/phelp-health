// Facility onboarding domain logic.
//
// Implements the self-service integration portal for hospitals, clinics,
// and pharmacies to plug into the Phelp Health Interoperability Hub.
// Reuses the existing HIE credential vault + HTTP outcall pattern from
// lib/hie.mo for the Step A Facility Registry lookup and the Step C
// handshake ping, and the existing FHIR R4 builders from lib/fhir.mo
// for the lightweight CapabilityStatement ping body.
//
// SECURITY: the HMIS API key (endpoints.hmisApiKey) is NEVER logged,
// returned to non-admin callers, or included in error messages. Only
// the masked view (IntegrationEndpointsView) is exposed to non-admin
// surfaces; the full record is admin-only.
//
// Onboarding is open to any signed-in service-provider user — no new
// facility admin role is introduced. The mixin enforces caller !=
// anonymous; AccessControl.isAdmin remains the admin check for the
// full-record views.

import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Char "mo:core/Char";
import Float "mo:core/Float";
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
import ComplianceTypes "../types/compliance";
import FacilityOnboardingTypes "../types/facility-onboarding";
import HospitalizationTypes "../types/hospitalization";
import HieTypes "../types/hie";
import HieLib "../lib/hie";

module {
  public type FacilityOnboardingId = FacilityOnboardingTypes.FacilityOnboardingId;
  public type FacilityOnboarding = FacilityOnboardingTypes.FacilityOnboarding;
  public type FacilityOnboardingSummary = FacilityOnboardingTypes.FacilityOnboardingSummary;
  public type FacilityOnboardingInput = FacilityOnboardingTypes.FacilityOnboardingInput;
  public type FacilityOnboardingEditInput = FacilityOnboardingTypes.FacilityOnboardingEditInput;
  public type FacilityRegistryLookup = FacilityOnboardingTypes.FacilityRegistryLookup;
  public type HandshakeResult = FacilityOnboardingTypes.HandshakeResult;
  public type IntegrationEndpointsInput = FacilityOnboardingTypes.IntegrationEndpointsInput;
  public type IntegrationEndpointsView = FacilityOnboardingTypes.IntegrationEndpointsView;
  public type ConnectionStatus = FacilityOnboardingTypes.ConnectionStatus;
  public type AdapterMode = FacilityOnboardingTypes.AdapterMode;
  public type Result<T> = FacilityOnboardingTypes.Result<T>;

  public type HieCredentials = HieTypes.HieCredentials;
  public type HieEnvironment = HieTypes.HieEnvironment;

  /// Function type for the HIE domain's audit recorder. Injected from
  /// main.mo so every onboarding-bound registry lookup and handshake
  /// ping is captured in the tamper-evident audit trail. Mirrors
  /// HieLib.RecordAudit and ShaClaimsLib.RecordAudit so the same
  /// callback can be shared across the HIE, claims, and onboarding
  /// domains.
  public type RecordAudit = (
    ComplianceTypes.AuditAction, Text, ?Common.PatientId, ?ComplianceTypes.ConsentPurpose, ?Text, ?Text, ?Nat, ComplianceTypes.AuditOutcome, ?Text,
  ) -> ();

  // HTTPS scheme prefix used for the HTTPS-only outbound validation.
  let httpsPrefix = "https://";

  // Maximum acceptable handshake response time (ms). A successful HTTP
  // response that exceeds this threshold is still considered "connected"
  // but the reason field notes the slow response so the UI can flag it.
  let slowResponseThresholdMs = 10_000;

  /// Step A — look up a facility by MFL/FID code in the Kenya HIE
  /// Facility Registry. Reuses the existing HIE credential vault +
  /// HTTP outcall pattern from lib/hie.mo (HieLib.lookupFacilityRegistry)
  /// so the onboarding wizard does not re-implement the registry lookup.
  /// Returns the official facility name, level, region, and KEPH level
  /// so the wizard can auto-populate the Step A fields and prove the
  /// facility is legitimate under the Ministry of Health.
  public func lookupFacilityByMfl(
    hieCredentials : Map.Map<Text, HieCredentials>,
    environment : HieEnvironment,
    mflCode : Text,
    transform : OutCall.Transform,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
  ) : async Result<FacilityRegistryLookup> {
    if (mflCode == "") {
      return #err(#invalidInput);
    };
    let hieResult = await HieLib.lookupFacilityRegistry(
      hieCredentials, environment, mflCode, transform, recordAudit, actorPrincipal,
    );
    switch (hieResult) {
      case (#err e) {
        // Map the richer HieError variants to the common Error set so
        // the onboarding Result stays a Common.Result<_, Common.Error>.
        let commonErr : Common.Error = switch (e) {
          case (#invalidInput _) #invalidInput;
          case (#notConfigured _) #internalError;
          case (#notFound _) #notFound;
          case (#unauthorized _) #unauthorized;
          case (#forbidden _) #forbidden;
          case (#httpError _) #internalError;
          case (#parseError _) #internalError;
          case (#outcallFailed _) #internalError;
          case (#internalError _) #internalError;
        };
        #err(commonErr);
      };
      case (#ok r) {
        #ok({
          fid = r.fid;
          facilityName = r.facilityName;
          facilityLevel = r.facilityLevel;
          region = r.region;
          kephLevel = r.kephLevel;
          verifiedAt = r.verifiedAt;
        });
      };
    };
  };

  /// Step C — run a lightweight FHIR CapabilityStatement / ping check
  /// against the entered endpoint. Validates HTTPS-only outbound (rejects
  /// non-https URLs), SSL certificate validity (the IC HTTPS outcall
  /// validates the certificate chain — a failed outcall is treated as an
  /// SSL failure), and API response time before saving. Returns a
  /// HandshakeResult carrying the success flag, HTTPS/SSL validation
  /// outcome, HTTP status, response time in ms, and a short reason for
  /// the red indicator on failure. The `sslValidated` flag drives the
  /// visible security/compliance badge on the handshake result.
  public func runHandshake(
    endpoints : IntegrationEndpointsInput,
    transform : OutCall.Transform,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
  ) : async HandshakeResult {
    let nowNs = Int.abs(Time.now());
    // The handshake pings the HMIS API base URL with a FHIR
    // CapabilityStatement GET. The webhook URL is validated for HTTPS
    // but not pinged (it is an inbound-style endpoint Phelp Health
    // pushes to, not one we GET from).
    let baseUrl = endpoints.hmisApiBaseUrl;
    let httpsValid = startsWithHttps(baseUrl);
    let webhookHttpsValid = startsWithHttps(endpoints.webhookUrl);
    if (not httpsValid) {
      recordAudit(
        #registryLookup, actorPrincipal, null, null, ?baseUrl,
        null, null, #failure, ?"hmisApiBaseUrl must use HTTPS",
      );
      return {
        success = false;
        httpsValid = false;
        sslValidated = false;
        httpStatus = 0;
        responseTimeMs = 0;
        reason = "HMIS API base URL must use HTTPS";
        checkedAt = nowNs;
      };
    };
    if (endpoints.webhookUrl != "" and not webhookHttpsValid) {
      recordAudit(
        #registryLookup, actorPrincipal, null, null, ?endpoints.webhookUrl,
        null, null, #failure, ?"webhookUrl must use HTTPS",
      );
      return {
        success = false;
        httpsValid = false;
        sslValidated = false;
        httpStatus = 0;
        responseTimeMs = 0;
        reason = "Webhook URL must use HTTPS";
        checkedAt = nowNs;
      };
    };
    // Portal-mode facilities have no live HMIS endpoint to ping — treat
    // the handshake as a no-op success so the wizard can still save the
    // record. The SSL badge is not applicable (no outbound call).
    if (endpoints.adapterMode == #portalMode) {
      recordAudit(
        #registryLookup, actorPrincipal, null, null, ?baseUrl,
        null, null, #success, ?"portal mode — no outbound handshake",
      );
      return {
        success = true;
        httpsValid = true;
        sslValidated = true;
        httpStatus = 200;
        responseTimeMs = 0;
        reason = "Portal mode: no outbound endpoint to validate";
        checkedAt = nowNs;
      };
    };
    // Build the FHIR CapabilityStatement ping URL. Most FHIR servers
    // expose the CapabilityStatement at /metadata relative to the base
    // URL. We normalize the base URL (strip trailing slash) and append
    // /metadata.
    let pingUrl = normalizeBaseUrl(baseUrl) # "/metadata";
    let headers : [IC.HttpHeader] = [
      { name = "Accept"; value = "application/fhir+json" },
      { name = "User-Agent"; value = "caffeine.ai" },
    ];
    // Attach the bearer token when one was supplied.
    let authHeaders : [IC.HttpHeader] = if (endpoints.hmisApiKey == "") {
      headers;
    } else {
      headers.concat([
        { name = "Authorization"; value = "Bearer " # endpoints.hmisApiKey },
      ]);
    };
    let args : IC.HttpRequestArgs = {
      url = pingUrl;
      max_response_bytes = null;
      headers = authHeaders;
      body = null;
      method = #get;
      transform = ?{
        function = transform;
        context = Blob.fromArray([]);
      };
      is_replicated = ?false;
    };
    let startNs = Int.abs(Time.now());
    let httpResponse = try {
      await Call.httpRequest(args);
    } catch (e) {
      // The IC HTTPS outcall validates the SSL certificate chain. A trap
      // here means the SSL handshake failed or the host was unreachable.
      let reason = "handshake outcall failed: " # e.message();
      recordAudit(
        #registryLookup, actorPrincipal, null, null, ?pingUrl,
        null, null, #failure, ?reason,
      );
      return {
        success = false;
        httpsValid = true;
        sslValidated = false;
        httpStatus = 0;
        responseTimeMs = 0;
        reason = "SSL validation or network failure";
        checkedAt = nowNs;
      };
    };
    let endNs = Int.abs(Time.now());
    let responseTimeMs = natDiffMs(startNs, endNs);
    let status = httpResponse.status;
    // A successful 2xx response means the endpoint is reachable over a
    // validated HTTPS connection. The IC HTTPS outcall only returns a
    // response when the SSL chain validated, so sslValidated = true on
    // any returned response.
    let sslValidated = true;
    let success = status >= 200 and status < 300;
    let reason = if (success) {
      if (responseTimeMs > slowResponseThresholdMs) {
        "Connected (slow response)";
      } else {
        "Connected to Phelp Health Interoperability Hub";
      };
    } else {
      "HTTP " # Nat64.fromNat(status).toText() # " from endpoint";
    };
    let outcome : ComplianceTypes.AuditOutcome = if (success) #success else #failure;
    recordAudit(
      #registryLookup, actorPrincipal, null, null, ?pingUrl,
      null, ?status, outcome, ?reason,
    );
    {
      success;
      httpsValid = true;
      sslValidated;
      httpStatus = status;
      responseTimeMs;
      reason;
      checkedAt = nowNs;
    };
  };

  /// Create a new onboarded facility record from the wizard. The caller
  /// principal is recorded as `onboardedBy`; a client cannot spoof
  /// ownership. Runs a handshake against the entered endpoints before
  /// saving so the initial `status` reflects the live connection state.
  /// Returns the created record on success.
  public func createFacilityOnboarding(
    facilities : Map.Map<FacilityOnboardingId, FacilityOnboarding>,
    nextId : { var next : Nat },
    input : FacilityOnboardingInput,
    onboardedBy : Principal,
    transform : OutCall.Transform,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
  ) : async Result<FacilityOnboarding> {
    if (input.mflCode == "") {
      return #err(#invalidInput);
    };
    if (not validateEndpoints(input.endpoints)) {
      return #err(#invalidInput);
    };
    let handshake = await runHandshake(input.endpoints, transform, recordAudit, actorPrincipal);
    let id = nextId.next;
    nextId.next := id + 1;
    let nowNs = Int.abs(Time.now());
    let status : ConnectionStatus = statusFromHandshake(handshake);
    let record : FacilityOnboarding = {
      id;
      mflCode = input.mflCode;
      registryLookup = input.registryLookup;
      endpoints = input.endpoints;
      status;
      lastHandshake = ?handshake;
      onboardedBy;
      createdAt = nowNs;
      updatedAt = nowNs;
    };
    facilities.add(id, record);
    #ok(record);
  };

  /// List all facilities a signed-in service-provider user has onboarded.
  /// Scoped to the caller principal — a user only sees their own
  /// onboarded facilities. Returns slim summaries for the dashboard
  /// listing (name, MFL code, level, adapter mode, connection status).
  public func listMyFacilities(
    facilities : Map.Map<FacilityOnboardingId, FacilityOnboarding>,
    onboardedBy : Principal,
  ) : [FacilityOnboardingSummary] {
    let mine = Array.fromIter(facilities.values()).filter(func(f : FacilityOnboarding) : Bool {
      Principal.equal(f.onboardedBy, onboardedBy);
    });
    mine.map(func(f : FacilityOnboarding) : FacilityOnboardingSummary {
      let name = switch (f.registryLookup) { case null ""; case (?r) r.facilityName };
      let level = switch (f.registryLookup) { case null ""; case (?r) r.facilityLevel };
      let lastHandshakeAt = switch (f.lastHandshake) { case null null; case (?h) ?h.checkedAt };
      {
        id = f.id;
        mflCode = f.mflCode;
        facilityName = name;
        facilityLevel = level;
        adapterMode = f.endpoints.adapterMode;
        status = f.status;
        lastHandshakeAt;
      };
    });
  };

  /// Get a single onboarded facility by id. Returns the full record
  /// (admin-only callers) or null when the caller is not the owner and
  /// not an admin. The mixin enforces the access check; this lib
  /// function performs the lookup and ownership filter.
  public func getFacilityOnboarding(
    facilities : Map.Map<FacilityOnboardingId, FacilityOnboarding>,
    id : FacilityOnboardingId,
    caller : Principal,
    isAdmin : Bool,
  ) : ?FacilityOnboarding {
    switch (facilities.get(id)) {
      case null null;
      case (?f) {
        if (isAdmin or Principal.equal(f.onboardedBy, caller)) {
          ?f;
        } else {
          null;
        };
      };
    };
  };

  /// Edit an existing facility's endpoints from the detail view. A
  /// re-handshake is run on save to refresh the status indicator. Only
  /// the owner or an admin can edit. Returns the updated record on
  /// success.
  public func updateFacilityEndpoints(
    facilities : Map.Map<FacilityOnboardingId, FacilityOnboarding>,
    id : FacilityOnboardingId,
    input : FacilityOnboardingEditInput,
    caller : Principal,
    isAdmin : Bool,
    transform : OutCall.Transform,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
  ) : async Result<FacilityOnboarding> {
    if (not validateEndpoints(input.endpoints)) {
      return #err(#invalidInput);
    };
    let existing = switch (facilities.get(id)) {
      case null return #err(#notFound);
      case (?f) f;
    };
    if (not (isAdmin or Principal.equal(existing.onboardedBy, caller))) {
      return #err(#forbidden);
    };
    let handshake = await runHandshake(input.endpoints, transform, recordAudit, actorPrincipal);
    let nowNs = Int.abs(Time.now());
    let status : ConnectionStatus = statusFromHandshake(handshake);
    let updated : FacilityOnboarding = {
      existing with
      endpoints = input.endpoints;
      status;
      lastHandshake = ?handshake;
      updatedAt = nowNs;
    };
    facilities.add(id, updated);
    #ok(updated);
  };

  /// Re-run the handshake / "Test Connection" action on a facility to
  /// refresh the status indicator. Updates `lastHandshake` and `status`
  /// on the stored record. Only the owner or an admin can re-run. Returns
  /// the new HandshakeResult.
  public func testConnection(
    facilities : Map.Map<FacilityOnboardingId, FacilityOnboarding>,
    id : FacilityOnboardingId,
    caller : Principal,
    isAdmin : Bool,
    transform : OutCall.Transform,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
  ) : async Result<HandshakeResult> {
    let existing = switch (facilities.get(id)) {
      case null return #err(#notFound);
      case (?f) f;
    };
    if (not (isAdmin or Principal.equal(existing.onboardedBy, caller))) {
      return #err(#forbidden);
    };
    let handshake = await runHandshake(existing.endpoints, transform, recordAudit, actorPrincipal);
    let nowNs = Int.abs(Time.now());
    let status : ConnectionStatus = statusFromHandshake(handshake);
    let updated : FacilityOnboarding = {
      existing with
      status;
      lastHandshake = ?handshake;
      updatedAt = nowNs;
    };
    facilities.add(id, updated);
    #ok(handshake);
  };

  /// Return a masked view of the integration endpoints for the detail
  /// view. The HMIS API key is never returned in full — only a presence
  /// flag and a masked prefix are surfaced. The webhook URL and HMIS API
  /// base URL are returned in full so the user can verify the endpoints.
  public func maskEndpoints(endpoints : IntegrationEndpointsInput) : IntegrationEndpointsView {
    let keyPresent = endpoints.hmisApiKey != "";
    let masked = if (keyPresent) {
      maskKey(endpoints.hmisApiKey);
    } else {
      "";
    };
    {
      webhookUrl = endpoints.webhookUrl;
      hmisApiBaseUrl = endpoints.hmisApiBaseUrl;
      hmisApiKeyPresent = keyPresent;
      hmisApiKeyMasked = masked;
      adapterMode = endpoints.adapterMode;
      connectorPreset = endpoints.connectorPreset;
    };
  };

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  /// True when the URL starts with the HTTPS scheme. Used for the
  /// HTTPS-only outbound validation on both the webhook URL and the
  /// HMIS API base URL.
  func startsWithHttps(url : Text) : Bool {
    url.startsWith(#text httpsPrefix);
  };

  /// Normalize a base URL by stripping a single trailing slash so we
  /// can safely append "/metadata" for the FHIR CapabilityStatement ping.
  func normalizeBaseUrl(url : Text) : Text {
    if (url.endsWith(#text "/")) {
      switch (url.stripEnd(#text "/")) {
        case (?stripped) stripped;
        case null url;
      };
    } else {
      url;
    };
  };

  /// Validate the integration endpoints input. The HMIS API base URL is
  /// required for direct-FHIR and prebuilt-connector modes; the webhook
  /// URL is optional but when supplied must be HTTPS. Portal mode skips
  /// the HMIS base URL requirement (no outbound endpoint to ping).
  func validateEndpoints(endpoints : IntegrationEndpointsInput) : Bool {
    if (endpoints.adapterMode == #portalMode) {
      // Portal mode: webhook URL optional, HMIS base URL optional.
      // Only validate HTTPS when supplied.
      let webhookOk = endpoints.webhookUrl == "" or startsWithHttps(endpoints.webhookUrl);
      let hmisOk = endpoints.hmisApiBaseUrl == "" or startsWithHttps(endpoints.hmisApiBaseUrl);
      webhookOk and hmisOk;
    } else {
      // Direct FHIR / prebuilt connector: HMIS base URL required and HTTPS.
      let hmisOk = endpoints.hmisApiBaseUrl != "" and startsWithHttps(endpoints.hmisApiBaseUrl);
      let webhookOk = endpoints.webhookUrl == "" or startsWithHttps(endpoints.webhookUrl);
      let presetOk = if (endpoints.adapterMode == #prebuiltConnector) {
        switch (endpoints.connectorPreset) {
          case null false;
          case (?_) true;
        };
      } else {
        true;
      };
      hmisOk and webhookOk and presetOk;
    };
  };

  /// Derive the ConnectionStatus from a HandshakeResult. Used by
  /// createFacilityOnboarding, updateFacilityEndpoints, and testConnection.
  func statusFromHandshake(handshake : HandshakeResult) : ConnectionStatus {
    if (handshake.success) #connected else #disconnected;
  };

  /// Mask an HMIS API key for the detail view. Returns the first 4
  /// characters followed by "••••" and the last 2 characters when the
  /// key is long enough; otherwise returns "••••" so the key is never
  /// surfaced in full.
  func maskKey(key : Text) : Text {
    let chars = key.chars().toArray();
    let len = chars.size();
    if (len <= 6) {
      "••••";
    } else {
      let prefix = chars[0].toText() # chars[1].toText() # chars[2].toText() # chars[3].toText();
      let last1 = chars[len - 2].toText();
      let last2 = chars[len - 1].toText();
      prefix # "••••" # last1 # last2;
    };
  };

  /// Compute the millisecond difference between two nanosecond timestamps.
  /// Used for the handshake response time measurement.
  func natDiffMs(startNs : Nat, endNs : Nat) : Nat {
    let diff = if (endNs >= startNs) endNs - startNs else 0;
    diff / 1_000_000;
  };

  // ---------------------------------------------------------------------------
  // Hospital branch reorder + main-branch management
  // ---------------------------------------------------------------------------

  /// Update the `sortOrder` of a single branch within a hospital's branches
  /// array. The branch is identified by its `id` (when set) or by name
  /// (when `id` is null). The hospital record is rewritten in place with
  /// the updated branches array. Returns the updated hospital or null
  /// when the hospital or branch was not found.
  public func updateBranchOrder(
    hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
    hospitalId : Common.HospitalId,
    branchId : ?Nat,
    branchName : Text,
    sortOrder : Nat,
  ) : ?HospitalizationTypes.Hospital {
    let hospital = switch (hospitals.get(hospitalId)) {
      case null return null;
      case (?h) h;
    };
    let updatedBranches = hospital.branches.map(func(b : Common.BranchEntry) : Common.BranchEntry {
      let matches = switch (branchId) {
        case null b.name == branchName;
        case (?id) {
          switch (b.id) {
            case null false;
            case (?bid) bid == id;
          };
        };
      };
      if (matches) { { b with sortOrder } } else b;
    });
    // Confirm at least one branch was matched; if none matched, return null
    // so the caller can surface a not-found error.
    let anyMatched = updatedBranches.any(func(b : Common.BranchEntry) : Bool {
      switch (branchId) {
        case null b.name == branchName and b.sortOrder == sortOrder;
        case (?id) {
          switch (b.id) {
            case null false;
            case (?bid) bid == id and b.sortOrder == sortOrder;
          };
        };
      };
    });
    if (not anyMatched) { return null };
    let updated : HospitalizationTypes.Hospital = {
      hospital with
      branches = updatedBranches;
    };
    hospitals.add(hospitalId, updated);
    ?updated;
  };

  /// Set the main branch of a hospital. Clears `isMainBranch` on every
  /// other branch of that hospital first, then sets `isMainBranch = true`
  /// on the identified branch. The branch is identified by `id` (when
  /// set) or by name (when `id` is null). Returns the updated hospital
  /// or null when the hospital or branch was not found.
  public func setMainBranch(
    hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
    hospitalId : Common.HospitalId,
    branchId : ?Nat,
    branchName : Text,
  ) : ?HospitalizationTypes.Hospital {
    let hospital = switch (hospitals.get(hospitalId)) {
      case null return null;
      case (?h) h;
    };
    var found = false;
    let updatedBranches = hospital.branches.map(func(b : Common.BranchEntry) : Common.BranchEntry {
      let matches = switch (branchId) {
        case null b.name == branchName;
        case (?id) {
          switch (b.id) {
            case null false;
            case (?bid) bid == id;
          };
        };
      };
      if (matches) {
        found := true;
        { b with isMainBranch = true };
      } else {
        // Clear isMainBranch on every other branch.
        if (b.isMainBranch) { { b with isMainBranch = false } } else b;
      };
    });
    if (not found) { return null };
    let updated : HospitalizationTypes.Hospital = {
      hospital with
      branches = updatedBranches;
    };
    hospitals.add(hospitalId, updated);
    ?updated;
  };

  // ---------------------------------------------------------------------------
  // DMS coordinate conversion
  // ---------------------------------------------------------------------------

  /// Convert a DMS coordinate to a signed decimal degree. The formula is
  /// `degrees + minutes/60 + seconds/3600`, negated for S/W hemispheres.
  /// Used by the facility-onboarding wizard to convert DMS entry (common
  /// on Kenyan facility registration documents) to the decimal lat/lng
  /// representation used by the rest of the platform.
  public func dmsToDecimal(dms : Common.DmsCoordinate) : Float {
    let decimal = dms.degrees.toFloat() + (dms.minutes.toFloat() / 60.0) + (dms.seconds.toFloat() / 3600.0);
    switch (dms.hemisphere) {
      case (#north) decimal;
      case (#east) decimal;
      case (#south) 0.0 - decimal;
      case (#west) 0.0 - decimal;
    };
  };

  /// Convert a signed decimal degree to a DMS coordinate. `isLat` selects
  /// the hemisphere vocabulary (N/S for latitude, E/W for longitude). The
  /// decimal is split into integer degrees and the fractional part
  /// multiplied up to minutes and seconds. The hemisphere is derived from
  /// the sign of the decimal (negative → S/W).
  public func decimalToDms(decimal : Float, isLat : Bool) : Common.DmsCoordinate {
    let absVal = if (decimal < 0.0) { 0.0 - decimal } else decimal;
    let degrees = Float.floor(absVal);
    let fracDeg = absVal - degrees;
    let minutesFloat = fracDeg * 60.0;
    let minutes = Float.floor(minutesFloat);
    let secondsFloat = (minutesFloat - minutes) * 60.0;
    let seconds = Float.floor(secondsFloat + 0.5); // round to nearest whole second
    let hemisphere : Common.Hemisphere = if (isLat) {
      if (decimal < 0.0) #south else #north;
    } else {
      if (decimal < 0.0) #west else #east;
    };
    {
      degrees = Int.abs(degrees.toInt());
      minutes = Int.abs(minutes.toInt());
      seconds = Int.abs(seconds.toInt());
      hemisphere;
    };
  };

  // ---------------------------------------------------------------------------
  // County / sub-county / ward lookup
  // ---------------------------------------------------------------------------

  /// List the cached counties. Sourced from the locationCache stable map
  /// when KMHFL data has been cached; returns an empty array otherwise so
  /// the wizard falls back to manual entry (per the user preference that
  /// KMHFL lookup failure must not block submission).
  public func getCountCounties(
    locationCache : Map.Map<Text, [Text]>,
  ) : [Text] {
    switch (locationCache.get("counties")) {
      case null [];
      case (?c) c;
    };
  };

  /// List the cached sub-counties for a county. Sourced from the
  /// locationCache stable map keyed by "county:<name>"; returns an empty
  /// array when the county is not cached so the wizard falls back to
  /// manual entry.
  public func getSubCounties(
    locationCache : Map.Map<Text, [Text]>,
    county : Text,
  ) : [Text] {
    switch (locationCache.get("county:" # county)) {
      case null [];
      case (?s) s;
    };
  };

  /// List the cached wards for a county + sub-county. Sourced from the
  /// locationCache stable map keyed by "county:<county>:sub:<subCounty>";
  /// returns an empty array when the sub-county is not cached so the
  /// wizard falls back to manual entry.
  public func getWards(
    locationCache : Map.Map<Text, [Text]>,
    county : Text,
    subCounty : Text,
  ) : [Text] {
    switch (locationCache.get("county:" # county # ":sub:" # subCounty)) {
      case null [];
      case (?w) w;
    };
  };
};
