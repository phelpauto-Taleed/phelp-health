// SHA & Pharmacy DHI Integration Dashboard public API mixin.
//
// Exposes the 13 DHI dashboard endpoints as public canister methods. Each
// endpoint delegates to the corresponding DhiDashboardLib function, passing
// the actor-scope stable state that is injected as explicit mixin parameters
// (matching the pattern of ShaClaimsApi, HieApi, DoctorWorkspaceApi, etc. —
// Motoko mixins CANNOT reference enclosing-actor stable variables or methods
// by name, so every composed state binding and HTTP transform callback must be
// passed in). The only DHI-specific stable state is the demo seed store; every
// other parameter is shared state owned by the composition root and already
// in scope at the include site in main.mo (after the ShaClaimsApi, HieApi,
// DhaAfyalinkApi, PreAuthApi, PharmacyApi, MpesaDarajaApi, and
// EmergencyAdmissionApi includes, which define the HTTP transform callbacks
// this mixin reuses).
//
// Out of scope (deferred per build exclusion contract): real-time
// adjudication push updates, bulk claim export and CSV/PDF ledger
// download.

import Map "mo:core/Map";

import OutCall "mo:caffeineai-http-outcalls/outcall";

import Common "../types/common";
import PatientTypes "../types/patient";
import HospitalizationTypes "../types/hospitalization";
import TelemedicineTypes "../types/telemedicine";
import ShaClaimsTypes "../types/sha-claims";
import HieTypes "../types/hie";
import PharmacyTypes "../types/pharmacy";
import PreAuthTypes "../types/preauth";
import DhaAfyalinkTypes "../types/dha-afyalink";
import MarketingHubTypes "../types/marketing-hub";
import ComplianceTypes "../types/compliance";

import DhiDashboardTypes "../types/dhi-dashboard";
import DhiDashboardLib "../lib/dhi-dashboard";
import DhaAfyalinkLib "../lib/dha-afyalink";
import ShaClaimsLib "../lib/sha-claims";

mixin (
  dhiDemoSeed : DhiDashboardLib.DhiDemoSeedStore,
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  eligibilityCache : Map.Map<Common.PatientId, ShaClaimsTypes.EligibilityResult>,
  icd11Codes : Map.Map<Text, HieTypes.Icd11Code>,
  interventionCodes : Map.Map<Nat, HieTypes.InterventionCode>,
  shaCodeIndex : Map.Map<Text, Nat>,
  preAuthRequests : Map.Map<Text, PreAuthTypes.PreAuthRequest>,
  nextPreAuthId : { var next : Nat },
  pharmacyDispenses : Map.Map<Nat, PharmacyTypes.PharmacyDispense>,
  shaClaims : Map.Map<Nat, ShaClaimsTypes.ShaClaim>,
  claimsByReference : Map.Map<ShaClaimsTypes.ClaimReference, Nat>,
  hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
  doctors : Map.Map<Common.DoctorId, TelemedicineTypes.Doctor>,
  hospitalizations : Map.Map<Common.HospitalizationId, HospitalizationTypes.Hospitalization>,
  auditLog : Map.Map<Nat, ComplianceTypes.AuditLogEntry>,
  auditNext : { var next : Nat },
  dhaSettings : { var value : DhaAfyalinkTypes.DhaSettings },
  dhaHttpTransform : OutCall.Transform,
  darajaCredentials : { var value : MarketingHubTypes.DarajaCredentials },
  darajaOAuthToken : { var value : ?MarketingHubTypes.OAuthTokenCache },
  darajaHttpTransform : OutCall.Transform,
  emergencyAdmissionHttpTransform : OutCall.Transform,
  shaConfig : { var sandbox : ?ShaClaimsTypes.ShaConfigRecord; var production : ?ShaClaimsTypes.ShaConfigRecord },
  shaClaimsHttpTransform : OutCall.Transform,
  hasConsent : ShaClaimsLib.HasConsent,
  recordAudit : ShaClaimsLib.RecordAudit,
) {
  /// Resolve the full System State Bar payload (patient context card +
  /// fund coverage badges + system connectivity indicator) for the
  /// active patient. Composes the existing ShaClaimsLib eligibility
  /// checks + DhaAfyalinkLib health-check path.
  public shared ({ caller }) func getDhiSystemState(
    role : DhiDashboardTypes.DhiRole,
    patientId : ?DhiDashboardTypes.PatientId,
  ) : async DhiDashboardTypes.DhiSystemState {
    ignore caller;
    await DhiDashboardLib.getDhiSystemState(
      dhiDemoSeed, role, patientId, patients, eligibilityCache,
      dhaSettings, dhaHttpTransform,
    );
  };

  /// Search ICD-11 diagnostic codes for the Doctor panel's auto-complete
  /// field. Delegates to the existing HieLib.searchIcd11 via the lib.
  /// `public shared func` (not `query`) because the lib lazily seeds the
  /// ICD-11 table and returns an async result.
  public shared ({ caller }) func searchDhiIcd11(searchQuery : Text) : async [DhiDashboardTypes.DhiIcd11SearchResult] {
    ignore caller;
    await DhiDashboardLib.searchDhiIcd11(searchQuery, icd11Codes);
  };

  /// Calculate the live SHA tariff for the Doctor panel's prescription
  /// grid. Aggregates PharmacyLib.lookupTariff per line via the existing
  /// shaCodeIndex.
  public shared ({ caller }) func calculateDhiTariff(lines : [DhiDashboardTypes.DhiPrescriptionLine]) : async DhiDashboardTypes.DhiTariffCalculation {
    ignore caller;
    await DhiDashboardLib.calculateDhiTariff(lines, interventionCodes, shaCodeIndex);
  };

  /// Request a pre-authorization for a medication requiring ECCIF or
  /// prior authorization. Composes into PreAuthTypes.PreAuthInput and
  /// delegates to PreAuthLib.createPreAuth.
  public shared ({ caller }) func requestDhiPreAuth(request : DhiDashboardTypes.DhiPreAuthRequest) : async DhiDashboardTypes.Result<DhiDashboardTypes.PreAuthRequest> {
    ignore caller;
    await DhiDashboardLib.requestDhiPreAuth(request, preAuthRequests, nextPreAuthId);
  };

  /// Look up an active MedicationRequest by QR code or CR-ID for the
  /// Pharmacy panel. Resolves via the existing pharmacy / SHA claims
  /// paths.
  public shared ({ caller }) func lookupDhiMedicationRequest(
    lookup : DhiDashboardTypes.DhiMedicationRequestLookup,
  ) : async DhiDashboardTypes.Result<DhiDashboardTypes.DhiDispenseVerification> {
    ignore caller;
    await DhiDashboardLib.lookupDhiMedicationRequest(
      lookup, dhiDemoSeed, pharmacyDispenses, interventionCodes, shaCodeIndex,
    );
  };

  /// Verify a pharmacy dispense via the patient authentication modal.
  /// Routes to the existing biometric verify / MpesaDarajaLib STK push /
  /// guardian / payer-override paths based on the auth method. The
  /// public signature does not carry the optional biometric / STK push
  /// inputs, so null is passed for both (the lib handles null
  /// gracefully by returning not-verified).
  public shared ({ caller }) func verifyDhiDispense(
    method : DhiDashboardTypes.DhiAuthMethod,
    verification : DhiDashboardTypes.DhiDispenseVerification,
  ) : async DhiDashboardTypes.DhiAuthResult {
    ignore caller;
    await DhiDashboardLib.verifyDhiDispense(
      method, verification, patients, auditLog, auditNext,
      null, emergencyAdmissionHttpTransform,
      darajaCredentials, darajaOAuthToken, null, darajaHttpTransform,
    );
  };

  /// Generate a digital receipt upon successful patient authentication.
  /// Composes the dispense verification + auth result into a
  /// DhiDigitalReceipt.
  public shared ({ caller }) func generateDhiReceipt(
    verification : DhiDashboardTypes.DhiDispenseVerification,
    authResult : DhiDashboardTypes.DhiAuthResult,
  ) : async DhiDashboardTypes.DhiDigitalReceipt {
    ignore caller;
    await DhiDashboardLib.generateDhiReceipt(verification, authResult);
  };

  /// Preview the FHIR R4 bundle for the Claims panel's accordion. Composes
  /// the existing ShaClaimsLib.buildClaimFhirBundle +
  /// FhirLib.fhirBundleToJson. `public shared func` (not `query`) because
  /// the lib call is async.
  public shared ({ caller }) func previewDhiFhirBundle(claimId : DhiDashboardTypes.ClaimReference) : async DhiDashboardTypes.Result<DhiDashboardTypes.DhiFhirBundlePreview> {
    ignore caller;
    await DhiDashboardLib.previewDhiFhirBundle(
      claimId, shaClaims, claimsByReference, patients, hospitals, doctors, hospitalizations,
    );
  };

  /// Run the pre-flight validation engine over a FHIR bundle. Composes
  /// the existing ShaClaimsTypes.PreSubmissionValidationResult, mapping
  /// errors/warnings to DhiValidationIssue. `public shared func` (not
  /// `query`) because the lib call is async.
  public shared ({ caller }) func validateDhiFhirBundle(claimId : DhiDashboardTypes.ClaimReference) : async DhiDashboardTypes.DhiValidationResult {
    ignore caller;
    await DhiDashboardLib.validateDhiFhirBundle(
      claimId, shaClaims, claimsByReference, patients, hospitals, doctors, hospitalizations,
      interventionCodes, shaCodeIndex,
    );
  };

  /// Get the Claims Tracking Ledger (real + demo rows, with `isDemo`
  /// flagging the demo rows). Composes the existing ShaClaimsLib claims
  /// list + the demo seed data. `public shared func` (not `query`)
  /// because the lib call is async.
  public shared ({ caller }) func getDhiClaimLedger() : async DhiDashboardTypes.DhiClaimLedger {
    ignore caller;
    await DhiDashboardLib.getDhiClaimLedger(dhiDemoSeed, shaClaims);
  };

  /// Re-submit a claim. Delegates to the existing ShaClaimsLib.submitClaim
  /// HTTP outcall path. Resolves DHA/AfyaLink auth headers (Token Auth
  /// primary, Basic Auth fallback) via DhaAfyalinkLib.dhaAuthHeaders,
  /// mirroring the ShaClaimsApi mixin's private resolveDhaAuthHeaders.
  /// Uses the #sandbox environment (the safe default; the public
  /// signature does not expose environment selection).
  public shared ({ caller }) func resubmitDhiClaim(claimId : DhiDashboardTypes.ClaimReference) : async DhiDashboardTypes.Result<DhiDashboardTypes.ClaimReference> {
    let actorText = caller.toText();
    let dhaHeaders = await DhaAfyalinkLib.dhaAuthHeaders(dhaSettings, dhaHttpTransform);
    let authHeaders : ?[OutCall.Header] = if (dhaHeaders.size() == 0) null else ?dhaHeaders;
    await DhiDashboardLib.resubmitDhiClaim(
      claimId, shaClaims, claimsByReference, patients, hospitals, doctors, hospitalizations,
      hasConsent, recordAudit, actorText, shaConfig, #sandbox, shaClaimsHttpTransform, authHeaders,
    );
  };

  /// Seed the demo data for first-load demonstration. Seeds the demo
  /// patients, prescriptions, claims, and coverage scenarios — clearly
  /// flagged as demo and isolated from real records. Seeds only when
  /// the demo seed store is empty and never overwrites real claims.
  public shared ({ caller }) func seedDhiDemoData() : async DhiDashboardTypes.DhiDemoSeedStatus {
    ignore caller;
    await DhiDashboardLib.seedDhiDemoData(dhiDemoSeed);
  };

  /// Get the status of the demo seed data store (seeded flag, seeded
  /// timestamp, demo claim count). `public shared func` (not `query`)
  /// because the lib call is async.
  public shared ({ caller }) func getDhiDemoSeedStatus() : async DhiDashboardTypes.DhiDemoSeedStatus {
    ignore caller;
    await DhiDashboardLib.getDhiDemoSeedStatus(dhiDemoSeed);
  };
};
