// Facility onboarding domain types.
//
// Self-service integration portal for hospitals, clinics, and pharmacies to
// plug into the Phelp Health Interoperability Hub. A signed-in
// service-provider user walks a 3-step wizard:
//
//   Step A — Facility Identification: enter MFL/FID code; the system
//     auto-queries the Kenya HIE Facility Registry to populate the official
//     facility name, level, and address.
//   Step B — Integration Endpoints: collect the outgoing webhook URL and
//     the HMIS API base endpoint + bearer auth key, plus the adapter mode
//     (Level 1 Direct FHIR R4 API, Level 2 Portal Mode, Level 3 Pre-built
//     Connector).
//   Step C — Auto-Ping & Handshake: a lightweight FHIR CapabilityStatement
//     / ping check against the entered endpoint. Validates HTTPS-only
//     outbound, SSL certificate validity, and API response time before
//     saving. A green status indicator is shown on success; a red
//     indicator with a reason is shown on failure. A visible security /
//     compliance badge confirms the SSL-validated HTTPS connection.
//
// Onboarding is open to any signed-in service-provider user — no new
// facility admin role is introduced. AccessControl.isAdmin(state, principal)
// remains the admin check; the onboarding endpoints only require a
// non-anonymous caller (the mixin enforces caller != anonymous).
//
// This module holds the cross-cutting types shared by
// lib/facility-onboarding.mo and mixins/facility-onboarding-api.mo.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Unique identifier for an onboarded facility record.
  public type FacilityOnboardingId = Nat;

  /// The principal of the signed-in service-provider user who onboarded
  /// the facility. Onboarding is open to any signed-in service-provider
  /// user; this field scopes the dashboard listing to the caller.
  public type OnboardedBy = Principal;

  /// Adapter mode selected during Step B and persisted with the facility
  /// record. Mirrors the three connection levels in the user request:
  ///   - #directFhir   : Level 1 — Direct FHIR R4 API (OpenMRS / KeHMIS /
  ///                     custom HMIS). The hospital keys in their FHIR
  ///                     base URL + API keys.
  ///   - #portalMode   : Level 2 — Phelp Portal dashboard. Facilities
  ///                     without an API endpoint opt into in-app
  ///                     orders/referrals; claims are pushed to SHA on
  ///                     their behalf.
  ///   - #prebuiltConnector : Level 3 — Pre-built connectors with
  ///                     drop-down presets (OpenMRS, KeHMIS, Smart
  ///                     Applications) that auto-apply pre-configured
  ///                     mapping rules when selected with an API token.
  public type AdapterMode = {
    #directFhir;
    #portalMode;
    #prebuiltConnector;
  };

  /// Pre-built connector preset for Level 3. Selected from a drop-down;
  /// the system applies the pre-configured mapping rules automatically.
  public type ConnectorPreset = {
    #openmrs;
    #kehmis;
    #smartApplications;
    #custom;
  };

  /// Connection status of an onboarded facility, derived from the most
  /// recent handshake result. Drives the green/red status indicator on
  /// the dashboard and detail view.
  public type ConnectionStatus = {
    #connected;      // green — last handshake succeeded
    #disconnected;   // red — last handshake failed
    #unverified;     // no handshake has been run yet
  };

  /// Result of a Step A Facility Registry lookup by MFL/FID code.
  /// Populated from the Kenya HIE Facility Registry
  /// (GET /v2/facility-search?facility-fid=...). Mirrors
  /// HieTypes.FacilityRegistryResult but is owned by the onboarding
  /// domain so the wizard has a single Step A result type.
  public type FacilityRegistryLookup = {
    fid : Text;
    facilityName : Text;
    facilityLevel : Text;
    region : Text;
    kephLevel : Text;
    verifiedAt : Timestamp;
  };

  /// Result of a Step C handshake ping against the entered endpoint.
  /// Captures the SSL/HTTPS validation outcome, the HTTP status (0 when
  /// the outcall itself failed before a response), the response time in
  /// milliseconds, and a short reason Text for the red indicator on
  /// failure. `sslValidated` drives the visible security/compliance
  /// badge on the handshake result.
  public type HandshakeResult = {
    success : Bool;
    httpsValid : Bool;
    sslValidated : Bool;
    httpStatus : Nat;
    responseTimeMs : Nat;
    reason : Text;
    checkedAt : Timestamp;
  };

  /// Input payload for Step B — the integration endpoints and adapter
  /// mode collected from the wizard. `webhookUrl` is the outgoing URL
  /// where Phelp Health sends patient telemetry / referrals /
  /// prescriptions; `hmisApiBaseUrl` is the hospital's internal FHIR/REST
  /// endpoint; `hmisApiKey` is the bearer token used to query doctor
  /// availability or post billing charges. `connectorPreset` is required
  /// when adapterMode = #prebuiltConnector and ignored otherwise.
  public type IntegrationEndpointsInput = {
    webhookUrl : Text;
    hmisApiBaseUrl : Text;
    hmisApiKey : Text;
    adapterMode : AdapterMode;
    connectorPreset : ?ConnectorPreset;
  };

  /// Masked view of the integration endpoints for the detail view. The
  /// HMIS API key is never returned in full — only a presence flag and a
  /// masked prefix are surfaced. The webhook URL and HMIS API base URL
  /// are returned in full so the user can verify they entered the right
  /// endpoints.
  public type IntegrationEndpointsView = {
    webhookUrl : Text;
    hmisApiBaseUrl : Text;
    hmisApiKeyPresent : Bool;
    hmisApiKeyMasked : Text;
    adapterMode : AdapterMode;
    connectorPreset : ?ConnectorPreset;
  };

  /// The full onboarded facility record, persisted in stable storage.
  /// `mflCode` is the MFL/FID code entered at Step A; `registryLookup`
  /// holds the official name/level/address pulled from the Kenya HIE
  /// Facility Registry; `endpoints` holds the Step B inputs (with the
  /// raw HMIS API key — never surfaced to non-admin callers); `status`
  /// is the current connection status derived from `lastHandshake`;
  /// `lastHandshake` is the most recent Step C handshake result;
  /// `onboardedBy` is the signed-in service-provider user who created
  /// the record; `createdAt` / `updatedAt` are the audit timestamps.
  public type FacilityOnboarding = {
    id : FacilityOnboardingId;
    mflCode : Text;
    registryLookup : ?FacilityRegistryLookup;
    endpoints : IntegrationEndpointsInput;
    status : ConnectionStatus;
    lastHandshake : ?HandshakeResult;
    onboardedBy : OnboardedBy;
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  /// Dashboard list item — a slim view of an onboarded facility for the
  /// dashboard listing. Carries name, MFL code, level, adapter mode, and
  /// connection status. The detail view fetches the full record by id.
  public type FacilityOnboardingSummary = {
    id : FacilityOnboardingId;
    mflCode : Text;
    facilityName : Text;
    facilityLevel : Text;
    adapterMode : AdapterMode;
    status : ConnectionStatus;
    lastHandshakeAt : ?Timestamp;
  };

  /// Input for creating a new onboarded facility from the wizard. The
  /// caller is the signed-in service-provider user; `onboardedBy` is
  /// taken from the caller principal inside the lib, not from this
  /// input, so a client cannot spoof ownership.
  public type FacilityOnboardingInput = {
    mflCode : Text;
    registryLookup : ?FacilityRegistryLookup;
    endpoints : IntegrationEndpointsInput;
  };

  /// Input for editing an existing facility's endpoints from the detail
  /// view. A re-handshake is run on save to refresh the status indicator.
  public type FacilityOnboardingEditInput = {
    endpoints : IntegrationEndpointsInput;
  };
};
