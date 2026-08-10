import Debug "mo:core/Debug";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Text "mo:core/Text";

import MixinViews "mo:caffeineai-data-viewer/MixinViews";
import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import MixinObjectStorage "mo:caffeineai-object-storage/Mixin";
import OQL "mo:caffeineai-oql";
import Expose "mo:caffeineai-oql/Expose";
import MapEntity "mo:caffeineai-oql/MapEntity";
import Entity "mo:caffeineai-oql/Entity";
import TextValue "mo:caffeineai-oql/TextValue";
import BoolValue "mo:caffeineai-oql/BoolValue";
import NatValue "mo:caffeineai-oql/NatValue";
import IntValue "mo:caffeineai-oql/IntValue";
import PrincipalValue "mo:caffeineai-oql/PrincipalValue";
import FloatValue "mo:caffeineai-oql/FloatValue";
import Nat8Value "mo:caffeineai-oql/Nat8Value";
import OutCall "mo:caffeineai-http-outcalls/outcall";
import Stripe "mo:caffeineai-stripe/stripe";

import Common "types/common";
import PatientTypes "types/patient";
import TriageTypes "types/triage";
import AiConfigTypes "types/ai-config";
import TelemedicineTypes "types/telemedicine";
import AttachmentTypes "types/attachment";
import AmbulanceTypes "types/ambulance";
import PharmacyTypes "types/pharmacy";
import HospitalizationTypes "types/hospitalization";
import CrowdfundingTypes "types/crowdfunding";
import DepositRequestTypes "types/deposit-request";
import CaseTypes "types/case";
import ErpTypes "types/erp";
import SubscriptionTypes "types/subscription";
import RegistrationTypes "types/registration";
import ChatTypes "types/chat";
import AuthRegistrationTypes "types/auth-registration";
import AuthCredentialsTypes "types/auth-credentials";
import AuthCredentialsLib "lib/auth-credentials";
import AmbulanceBillingTypes "types/ambulance-billing";
import ShaClaimsTypes "types/sha-claims";
import ComplianceTypes "types/compliance";
import HieTypes "types/hie";
import FhirTypes "types/fhir";
import SettlementTypes "types/settlement";
import Icrc2Ledger "types/icrc2-ledger";
import DhaAfyalinkTypes "types/dha-afyalink";
import FacilityOnboardingTypes "types/facility-onboarding";
import StaffApprovalAuditTypes "types/staff-approval-audit";
import EmergencyAdmissionTypes "types/emergency-admission";
import PatientPhotoTypes "types/patient-photo";
import DeveloperFeedbackTypes "types/developer-feedback";
import SeoContentTypes "types/seo-content";
import MarketingHubTypes "types/marketing-hub";
import ReferralTypes "types/referrals";
import DoctorReviewTypes "types/doctor-reviews";
import DoctorSchedulingTypes "types/doctor-scheduling";
import SessionManagementTypes "types/session-management";
import FacilityImportTypes "types/facility-import";
import AmbulanceReplayTypes "types/ambulance-replay";
import NotificationTypes "types/notifications";
import PreAuthTypes "types/preauth";
import DoctorWorkspaceTypes "types/doctor-workspace";
import DhiDashboardTypes "types/dhi-dashboard";
import DataVaultTriageComplianceTypes "types/data-vault-triage-compliance";

import ComplianceLib "lib/compliance";
import ShaClaimsLib "lib/sha-claims";
import HieLib "lib/hie";
import DhaAfyalinkLib "lib/dha-afyalink";
import PharmacyLib "lib/pharmacy";
import FacilityOnboardingLib "lib/facility-onboarding";
import HttpRetry "lib/http-retry";
import AesEncryption "lib/aes-encryption";
import TelemedicineLib "lib/telemedicine";
import MarketingLib "lib/marketing";
import BlogAdminLib "lib/blog-admin";
import DarajaLib "lib/mpesa-daraja";
import BufferLib "lib/buffer";
import AiProviderStatusLib "lib/ai-provider-status";
import ReferralLib "lib/referrals";
import DoctorReviewLib "lib/doctor-reviews";
import DoctorSchedulingLib "lib/doctor-scheduling";
import SessionManagementLib "lib/session-management";
import FacilityImportLib "lib/facility-import";
import AmbulanceReplayLib "lib/ambulance-replay";
import NotificationLib "lib/notifications";
import PreAuthLib "lib/preauth";
import DhiDashboardLib "lib/dhi-dashboard";

import PatientApi "mixins/patient-api";
import TriageApi "mixins/triage-api";
import AiConfigApi "mixins/ai-config-api";
import TelemedicineApi "mixins/telemedicine-api";
import AmbulanceApi "mixins/ambulance-api";
import PharmacyApi "mixins/pharmacy-api";
import HospitalizationApi "mixins/hospitalization-api";
import FacilitiesApi "mixins/facilities-api";
import CrowdfundingApi "mixins/crowdfunding-api";
import DepositRequestApi "mixins/deposit-request-api";
import CaseApi "mixins/case-api";
import ErpApi "mixins/erp-api";
import SubscriptionApi "mixins/subscription-api";
import RegistrationApi "mixins/registration-api";
import ChatApi "mixins/chat-api";
import HelpApi "mixins/help-assistant-api";
import AuthRegistrationApi "mixins/auth-registration-api";
import AuthCredentialsApi "mixins/auth-credentials-api";
import StaffApprovalApi "mixins/staff-approval-api";
import AmbulanceBillingApi "mixins/ambulance-billing-api";
import ShaClaimsApi "mixins/sha-claims-api";
import ComplianceApi "mixins/compliance-api";
import HieApi "mixins/hie-api";
import SettlementApi "mixins/settlement-api";
import DhaAfyalinkApi "mixins/dha-afyalink-api";
import FacilityOnboardingApi "mixins/facility-onboarding-api";
import StaffApprovalAuditApi "mixins/staff-approval-audit-api";
import EmergencyAdmissionApi "mixins/emergency-admission-api";
import DeveloperFeedbackApi "mixins/developer-feedback-api";
import SeoContentApi "mixins/seo-content-api";
import MarketingApi "mixins/marketing-api";
import BlogAdminApi "mixins/blog-admin-api";
import MpesaDarajaApi "mixins/mpesa-daraja-api";
import BufferApi "mixins/buffer-api";
import AiProviderStatusApi "mixins/ai-provider-status-api";
import AuthAndScalingApi "mixins/auth-and-scaling-api";
import ReferralApi "mixins/referrals-api";
import DoctorReviewApi "mixins/doctor-reviews-api";
import DoctorSchedulingApi "mixins/doctor-scheduling-api";
import SessionManagementApi "mixins/session-management-api";
import FacilityImportApi "mixins/facility-import-api";
import AmbulanceReplayApi "mixins/ambulance-replay-api";
import NotificationApi "mixins/notifications-api";
import PreAuthApi "mixins/preauth-api";
import FhirApi "mixins/fhir-api";
import DoctorWorkspaceApi "mixins/doctor-workspace-api";
import DhiDashboardApi "mixins/dhi-dashboard-api";
import DataVaultTriageComplianceApi "mixins/data-vault-triage-compliance-api";
import EpisodeTypes "types/episode";
import RiderTypes "types/rider";
import AdherenceTypes "types/adherence";
import EpisodeLib "lib/episode";
import RiderLib "lib/rider";
import AdherenceLib "lib/adherence";
import EpisodeApi "mixins/episode-api";
import RiderApi "mixins/rider-api";
import AdherenceApi "mixins/adherence-api";
import SystemHealthApi "mixins/system-health-api";

actor {
  // --- Platform auth (existing) ---
  let accessControlState : AccessControl.AccessControlState;
  // --- FHIR Claim Bundle digital signatures (DHA/SHA pathway) ---
  // claimSignatures is the shared stable map keyed by SHA claim id holding
  // the attending doctor + billing supervisor digital signatures required
  // by the Kenya DHA/SHA pathway before a FHIR Claim Bundle is transmitted
  // to the SHA Claims Management Engine. The FhirApi mixin owns the public
  // sign / signature-status endpoints; lib/fhir.mo serializes the signatures
  // into the FHIR Bundle JSON. Declared here (early, right after
  // accessControlState) so the FhirApi include below can receive it.
  let claimSignatures : Map.Map<Nat, [FhirTypes.Signature]>;
  // --- Secondary SHA intervention-code index ---
  // shaCodeIndex is the secondary shaCode → intervention id index that
  // replaces the linear scan in lib/pharmacy.mo lookupTariff and
  // lib/hie.mo getInterventionCode. Keyed by the SHA intervention code
  // Text; the value is the interventionCodes Map key (Nat). Declared here
  // (early) so the HieApi and PharmacyApi includes can receive it.
  let shaCodeIndex : Map.Map<Text, Nat>;
  include MixinViews();
  include MixinAuthorization(accessControlState, null);
  // --- FHIR Claim Bundle digital-signature API (DHA/SHA pathway) ---
  // Exposes the public signClaimBundle / getClaimSignatures endpoints
  // required by the Kenya DHA/SHA pathway: the attending doctor and the
  // hospital billing supervisor must both digitally sign the Claim Bundle
  // before it is transmitted to the SHA Claims Management Engine. The
  // signatures are stored in the shared claimSignatures stable map
  // (declared above) and serialized into the FHIR Bundle JSON by
  // lib/fhir.mo. Authorization: any non-anonymous authenticated caller may
  // sign (the frontend gates which role a given user may sign as); the
  // signature-status query is open to any authenticated caller.
  include FhirApi(claimSignatures, accessControlState);
  // --- Platform object storage (existing) ---
  // Provides the _immutableObjectStorageCreateCertificate platform method
  // required by the @caffeineai/object-storage frontend package to upload
  // patient profile photos off-chain. The backend stores only the
  // Storage.ExternalBlob reference (Blob) on the patient record; the actual
  // bytes live off-chain. Required by the emergency-admission domain's
  // storePatientPhoto flow.
  include MixinObjectStorage();

  // --- Patient domain ---
  let patients : Map.Map<Common.PatientId, PatientTypes.Patient>;
  let patientsByPrincipal : Map.Map<Principal, Common.PatientId>;
  let nextPatientId : { var next : Nat };
  include PatientApi(patients, patientsByPrincipal, nextPatientId, accessControlState);

  // --- AI provider configuration (OpenAI / ChatGPT integration) ---
  // Admin-configured AI provider credentials (provider + API key + model)
  // stored in a single mutable record so the lib/mixin can mutate it by
  // reference. All fields are Text and empty by default — no secrets are
  // hardcoded anywhere in source; the admin populates them at runtime
  // through the admin screen. The settings persist across canister upgrades
  // via the stable record. When the apiKey is empty the triage engine
  // surfaces an actionable `aiError` on the follow-up and diagnosis results
  // ("Please configure a valid OpenAI API key in Settings to activate the AI
  // Agent") and produces no follow-up or diagnosis — there is no keyword
  // fallback and no offline-mode banner. OpenAI (ChatGPT) is the supported
  // triage AI path (lib/triage.mo → api.openai.com/v1/chat/completions);
  // `#anthropic` and `#google` are retained for forward-compatibility but
  // are not wired to a transport in this build.
  // Declared BEFORE the Triage domain so aiConfig is in scope when the
  // TriageApi include resolves its aiConfig parameter.
  let aiConfig : { var value : TriageTypes.AiConfig };
  include AiConfigApi(aiConfig, accessControlState);

  // --- Triage domain ---
  let triageSessions : Map.Map<Common.TriageSessionId, TriageTypes.TriageSession>;
  let nextTriageSessionId : { var next : Nat };
  include TriageApi(triageSessions, nextTriageSessionId, aiConfig, accessControlState, patientsByPrincipal);

  // --- Settlement domain state (declared early so the hospitalization,
  // crowdfunding, subscription, and ambulance-billing mixins can route
  // value movement through the single settlement interface) ---
  // The single seam in front of all value movement: deposits, pulls,
  // payouts, top-ups, and allowance grants/revokes all flow through
  // these functions and are recorded as SettlementTransactions so the
  // pool is fully auditable. Value is modeled against the ICRC-2 token
  // standard; custody and signing stay native (canister / Internet
  // Identity) with no Web2 key-broker in the value path. Settlements
  // are triggered by auditable domain events, not manual admin clicks.
  let settlementTransactions : Map.Map<Nat, SettlementTypes.SettlementTransaction>;
  let nextSettlementTransactionId : { var next : Nat };
  let settlementAllowances : Map.Map<Nat, SettlementTypes.AllowanceRecord>;
  let nextSettlementAllowanceId : { var next : Nat };
  let settlementPool : {
    var totalContributedKES : Nat;
    var totalPaidOutKES : Nat;
    var totalToppedUpKES : Nat;
    var currentBalanceKES : Nat;
    var lastUpdated : Nat;
  };
  let settlementAssetStatus : {
    var assetType : SettlementTypes.SettlementAssetType;
    var ledgerCanisterId : ?Text;
    var icrc2Enabled : Bool;
    var ready : Bool;
  };
  transient let settlementLedger : ?Icrc2Ledger.Ledger = null;
  // Shared settlement context bundle passed by reference into every
  // domain lib that routes value movement through the settlement
  // interface. Built once from the stable settlement maps + ledger.
  transient let settlementCtx : {
    transactions : Map.Map<Nat, SettlementTypes.SettlementTransaction>;
    nextTransactionId : { var next : Nat };
    allowances : Map.Map<Nat, SettlementTypes.AllowanceRecord>;
    nextAllowanceId : { var next : Nat };
    pool : {
      var totalContributedKES : Nat;
      var totalPaidOutKES : Nat;
      var totalToppedUpKES : Nat;
      var currentBalanceKES : Nat;
      var lastUpdated : Nat;
    };
    assetStatus : {
      var assetType : SettlementTypes.SettlementAssetType;
      var ledgerCanisterId : ?Text;
      var icrc2Enabled : Bool;
      var ready : Bool;
    };
    ledger : ?Icrc2Ledger.Ledger;
  } = {
    transactions = settlementTransactions;
    nextTransactionId = nextSettlementTransactionId;
    allowances = settlementAllowances;
    nextAllowanceId = nextSettlementAllowanceId;
    pool = settlementPool;
    assetStatus = settlementAssetStatus;
    ledger = settlementLedger;
  };

  // --- Hospitalization domain (declared before Telemedicine because the
  // telemedicine mixin references the hospitals map at include time) ---
  let hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>;
  let hospitalizations : Map.Map<Common.HospitalizationId, HospitalizationTypes.Hospitalization>;
  let nextHospitalId : { var next : Nat };
  let nextHospitalizationId : { var next : Nat };
  // Cases map is declared here (before the Case domain section) so it can be
  // shared with the Hospitalization and Telemedicine mixins, which need it
  // for the hospital-perspective doctor activity / SHA billing views and the
  // admin doctor panel.
  let cases : Map.Map<Common.CaseId, CaseTypes.Case>;
  let caseEvents : Map.Map<Nat, Common.CaseEvent>;
  let nextCaseId : { var next : Nat };
  let nextCaseEventId : { var next : Nat };
  // Doctors map is declared here (before the HospitalizationApi include and
  // before the Telemedicine domain section) so it can be shared with the
  // Hospitalization mixin, which needs it for the hospital-perspective SHA
  // billing view that joins doctor activity to billable cases.
  let doctors : Map.Map<Common.DoctorId, TelemedicineTypes.Doctor>;
  include HospitalizationApi(
    hospitals, hospitalizations, cases, doctors,
    nextHospitalId, nextHospitalizationId,
    patientsByPrincipal, patients, ?settlementCtx,
    accessControlState,
  );

  // --- Telemedicine domain ---
  let calls : Map.Map<Common.CallId, TelemedicineTypes.TelemedicineCall>;
  let prescriptions : Map.Map<Common.PrescriptionId, TelemedicineTypes.Prescription>;
  let escalations : Map.Map<Nat, TelemedicineTypes.EscalationRequest>;
  // Doctor-hospital attachment map (multi-hospital model). Keyed by the
  // composite (doctorId, hospitalId) pair so a doctor can be attached to a
  // given hospital at most once. The TelemedicineLib.AttachmentKey compare
  // function (defined in lib/telemedicine.mo) supplies the ordering. The
  // primary `hospitalId` on each Doctor record is the backward-compat
  // single-hospital reference; this map is the source of truth for
  // per-attachment status and branchName across all of a doctor's
  // hospitals. Initialized to an empty map by the migration chain (no
  // legacy attachments to carry over).
  let attachments : Map.Map<TelemedicineLib.AttachmentKey, AttachmentTypes.DoctorHospitalAttachment>;
  let nextDoctorId : { var next : Nat };
  let nextCallId : { var next : Nat };
  let nextPrescriptionId : { var next : Nat };
  let nextEscalationId : { var next : Nat };
  // --- SHA integration stable state (shared by ShaClaimsApi and the
  // telemedicine eligibility + claim-submission callbacks below) ---
  // cachedEligibility wraps each EligibilityResult with verifiedAt /
  // expiresAt / source so the TTL cache (default 24h, admin-configurable
  // via shaConfig.eligibilityTtlSeconds) is consulted before service
  // delivery and the "Re-verify now" button can force a live HIE outcall.
  let cachedEligibility : Map.Map<Common.PatientId, ShaClaimsTypes.CachedEligibility>;
  // shaConfig holds the admin-keyed sandbox + production SHA integration
  // settings (base URL, API key, secret, OAuth2 grant/client/scope, 7
  // dynamic endpoint URLs, eligibility TTL). null until the admin
  // configures each environment in the SHA Configuration Panel.
  let shaConfig : { var sandbox : ?ShaClaimsTypes.ShaConfigRecord; var production : ?ShaClaimsTypes.ShaConfigRecord };
  // aesConfig references the platform master key used for AES-256
  // encryption at rest of SHA API keys / client secrets. The master key
  // itself lives in the platform key vault; only the stable reference
  // identifier is persisted.
  let aesConfig : Common.AesConfig;
  // retryConfig governs exponential backoff on outbound SHA HIE HTTP
  // outcalls (eligibility, preauth, claim submission, claim status poll).
  // Defaults: 3 retries, 1000ms base, 30000ms cap, 0.1 jitter.
  let retryConfig : Common.RetryConfig;
  // dataMappingSuite carries the admin-configured ICD-11 → SHA and
  // FHIR R4 → SHA schema mapping rules used by the FHIR bundle builders
  // and the pre-submission validator. Empty until the admin maps codes.
  let dataMappingSuite : { var value : ShaClaimsTypes.DataMappingSuite };

  // --- Ambulance domain ---
  let ambulances : Map.Map<Common.AmbulanceId, AmbulanceTypes.Ambulance>;
  let dispatches : Map.Map<Nat, AmbulanceTypes.AmbulanceDispatch>;
  let dispatchStatusEvents : Map.Map<Nat, AmbulanceTypes.DispatchStatusEvent>;
  let preAdmissions : Map.Map<Nat, AmbulanceTypes.PreAdmissionNotification>;
  let bedBoard : Map.Map<Common.HospitalId, AmbulanceTypes.BedAvailability>;
  let nextAmbulanceId : { var next : Nat };
  let nextDispatchId : { var next : Nat };
  let nextDispatchStatusEventId : { var next : Nat };
  let nextPreAdmissionId : { var next : Nat };
  include AmbulanceApi(
    ambulances, dispatches, dispatchStatusEvents, preAdmissions, bedBoard,
    nextAmbulanceId, nextDispatchId, nextDispatchStatusEventId, nextPreAdmissionId,
    accessControlState, patientsByPrincipal,
  );

  // --- Pharmacy domain ---
  // Stable maps and counters are declared here (before the FacilitiesApi
  // include, which needs `pharmacies` in scope). The PharmacyApi include
  // and the pharmacyCreateClaim callback are declared AFTER the SHA claims
  // domain section because the callback bridges into the SHA claims domain
  // (shaClaims, claimsByReference, eligibilityCache, claimNext, hasConsent).
  let pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>;
  let pharmacyAllocations : Map.Map<Nat, PharmacyTypes.PharmacyAllocation>;
  let pharmacyDispenses : Map.Map<Nat, PharmacyTypes.PharmacyDispense>;
  let nextPharmacyId : { var next : Nat };
  let nextAllocationId : { var next : Nat };
  let nextDispenseId : { var next : Nat };

  // --- Facilities domain (unified directory + geospatial suggestions) ---
  // Reuses the existing hospitals + pharmacies storage (no new stable maps)
  // to expose facility counts, nearest-hospital suggestions, and
  // nearest-pharmacy suggestions with simple hours filters. Declared after
  // the Pharmacy domain so the pharmacies map is in scope.
  include FacilitiesApi(hospitals, pharmacies);

  // --- SEO content domain (public crawlable articles, FAQs, regional dirs) ---
  // Stores bilingual (EN/SW) articles, FAQ items, and regional directory
  // configurations for the Phelp Health Resource Center. All query methods
  // are public (no auth) so the content can be crawled for SEO. The
  // listHospitalsByRegion / listAmbulancesByRegion queries reuse the existing
  // hospitals + ambulances maps (no new facility storage) to power the
  // auto-generated regional landing pages (/hospitals/<region-slug>,
  // /ambulance/<region-slug>). Declared after the Facilities + Ambulance
  // domains so the hospitals + ambulances bindings are in scope.
  let seoArticles : Map.Map<SeoContentTypes.ArticleId, SeoContentTypes.Article>;
  let seoRegions : Map.Map<Text, SeoContentTypes.RegionalDirectory>;
  include SeoContentApi(seoArticles, seoRegions, hospitals, ambulances);

  // --- Data Vault, Triage Tokenization & Compliance Content domain ---
  // Three additive capabilities required by the ODPC / DPA 2019 /
  // Digital Health Act 2023 / SHA compliance build:
  //   (1) Data Vault & API Hosting configuration — the Super Admin
  //       "Data Vault & API Hosting Settings" 5th tab inside the existing
  //       Developer Suite. Holds the environment selector (Local Kenya
  //       vs AWS Cape Town), the primary API endpoint URL, the AWS
  //       region, the non-editable AES-256 encryption badge text, and
  //       the X-App-Client-Key (encrypted at rest via
  //       lib/aes-encryption.mo). Persists across canister upgrades so
  //       settings survive reload and are retrievable by Super Admins.
  //   (2) Triage tokenization — the PII-stripped payload sent to
  //       external AI endpoints. The backend automatically strips all
  //       PII (names, national IDs, phone numbers) before any external
  //       AI outcall, sending only tokenized Age, Gender, Symptoms, and
  //       Vital Signs. Tokenization is enforced as the only behavior —
  //       no admin toggle, no opt-out, no setting to disable it.
  //   (3) Compliance & Regulation content — bilingual (EN/SW)
  //       compliance documentation seeded/persisted in the backend so
  //       it is editable and survives reloads. Rendered ABOVE the
  //       existing category grid on the public Resource Center page
  //       (/resources).
  // This domain is purely additive — it does NOT modify the existing
  // triage OpenAI key handling (lib/triage.mo, lib/ai-config.mo,
  // tryAiDiagnosis empty-key check), the existing red-flag screening
  // short-circuit, or the existing auth-credentials types. It only
  // ADDS new stable fields and new public functions.
  //
  // dataVaultConfig holds the admin-configured Data Vault & API Hosting
  // settings in a single mutable record so the lib/mixin can mutate it
  // by reference (mirrors aiConfig / dhaSettings / stripeConfig).
  // Initialized to { var value = null } by the migration chain — there
  // is no legacy Data Vault config (the domain is new). The lib layer
  // (lib/data-vault-triage-compliance.mo) populates it via setConfig /
  // generateClientApiKey; the mixin
  // (mixins/data-vault-triage-compliance-api.mo) exposes the public
  // API. The clientApiKey is the X-App-Client-Key encrypted at rest via
  // lib/aes-encryption.mo (EncryptedSecret — ciphertext + nonce +
  // algorithm); the plaintext key NEVER leaves the canister.
  //
  // complianceDocs holds the bilingual (EN/SW) compliance & regulation
  // documents rendered ABOVE the existing category grid on the public
  // Resource Center page. These are REFERENCE CONTENT (not user data),
  // so they are stored in a TRANSIENT (non-stable) Map that is
  // reconstructed on every canister (re)start from the seedComplianceDocs
  // function in lib/data-vault-triage-compliance.mo. Moving them OUT of
  // stable storage removes the ComplianceDoc type from the
  // motoko:stable-types Wasm custom section, reducing the total custom
  // sections below the 1048576-byte deploy limit. No user data is lost —
  // the seed function is idempotent and re-populates the same four
  // compliance cards on every upgrade. nextComplianceDocId is the Nat
  // id counter for the complianceDocs Map; it is also transient and
  // re-initialized to { var next = 1 } on every (re)start so the
  // re-seeded docs get ids 1..N just like the first install.
  //
  // The mixin receives the dataVaultConfig record, the complianceDocs
  // map + nextComplianceDocId counter, the platform aesConfig (the
  // master key reference used by lib/aes-encryption.mo to encrypt the
  // client API key at rest), and the accessControlState (admin gate for
  // the Data Vault config endpoints). The compliance content endpoints
  // (listComplianceDocs / getComplianceDocBySlug) are public (no auth)
  // so the Resource Center page can render the compliance cards and the
  // detail view is crawlable. Both query functions call seedComplianceDocs
  // before reading so the Map is populated on first access if empty.
  let dataVaultConfig : { var value : ?DataVaultTriageComplianceTypes.DataVaultConfig };
  // complianceDocs + nextComplianceDocId are stable (persisted across
  // upgrades), matching the deployed 20260802 signature. Reference content
  // is seeded once via seedComplianceDocs and then preserved durably.
  let complianceDocs : Map.Map<Nat, DataVaultTriageComplianceTypes.ComplianceDoc>;
  let nextComplianceDocId : { var next : Nat };
  // The DataVaultTriageComplianceApi include is placed AFTER the
  // Compliance domain section (below) so it can receive the shared
  // auditLog + auditNext state declared there. testApiGatewayConnection
  // and routeTokenizedPayload write #credentialAccess
  // AuditLogEntry records (with a `data-vault:` detail prefix) into the same
  // tamper-evident audit trail used by the SHA/HIE actions.

  // --- Crowdfunding domain ---
  // stripeConfig holds the admin-configured Stripe credentials (secret
  // key + allowed countries) used by the crowdfunding domain to generate
  // live card-contribution Checkout Sessions for deficit campaigns. null
  // until the admin configures it via setStripeConfiguration; when null,
  // createCampaignFromDeficit falls back to a relative shareable route.
  // Wrapped in a mutable record so the lib/mixin can mutate it by
  // reference (mirrors aiConfig / dhaSettings). Declared here (before the
  // CrowdfundingApi include) so it is in scope when the include resolves
  // its stripeConfig parameter. Initialized to { var value = null } by
  // the migration chain.
  let stripeConfig : { var value : ?Stripe.StripeConfiguration };
  let campaigns : Map.Map<Common.CampaignId, CrowdfundingTypes.CrowdfundingCampaign>;
  let contributions : Map.Map<Nat, Common.Contribution>;
  let nextCampaignId : { var next : Nat };
  let nextContributionId : { var next : Nat };

  // --- Stripe configuration + HTTP transform (crowdfunding card
  // contributions) ---
  // stripeHttpTransform is the public query transform callback required
  // by the IC for replicated HTTP outcalls to the Stripe API. Mirrors
  // shaClaimsHttpTransform: public query with no auth — only sanitizes
  // the response (strips headers) and carries no PHI. Passed by
  // reference into the CrowdfundingApi include above so
  // createCampaignFromDeficit can hand it to Stripe.createCheckoutSession.
  public query func stripeHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // Stripe library requires the canister's Candid interface to expose a
  // public query transform callback named exactly `transform` (the
  // IC-resolvable canonical name) for HTTP outcall response
  // transformation. The other domain transforms
  // (shaClaimsHttpTransform, dhaHttpTransform, triageHttpTransform,
  // hieHttpTransform, marketingHttpTransform,
  // facilityOnboardingHttpTransform, emergencyAdmissionHttpTransform,
  // dhaAfyalinkHttpTransform, mpesaDarajaHttpTransform,
  // bufferHttpTransform, helpAssistantHttpTransform) use distinct names
  // and work for their own outcalls, but the Stripe library specifically
  // references `transform`. stripeHttpTransform above is still passed by
  // value to CrowdfundingApi as the transform argument; this `transform`
  // func is what the IC needs for Stripe outcall response transformation.
  public query func transform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  /// True when the admin has configured Stripe credentials (secretKey +
  /// allowed countries) via setStripeConfiguration. When false, the
  /// crowdfunding deficit flow falls back to a relative shareable route
  /// instead of a live Stripe Checkout Session.
  public query func isStripeConfigured() : async Bool {
    switch (stripeConfig.value) { case null false; case _ true };
  };

  /// Admin-only: store the Stripe configuration (secretKey +
  /// allowedCountries) used to generate live card-contribution Checkout
  /// Sessions for deficit campaigns. Replaces the entire config record.
  /// Persists across canister upgrades via the stable record. No
  /// credentials are hardcoded — all values are loaded at runtime
  /// through this endpoint.
  public shared ({ caller }) func setStripeConfiguration(
    config : Stripe.StripeConfiguration,
  ) : async Common.Result<(), Common.Error> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      return #err(#unauthorized);
    };
    stripeConfig.value := ?config;
    #ok;
  };

  // --- Stripe Checkout Session actor methods (Candid interface
  // requirement) ---
  // The caffeineai-stripe library requires the canister's Candid interface
  // to expose `createCheckoutSession` and `getStripeSessionStatus` as
  // public actor methods. These thin wrappers delegate to the Stripe
  // library's module functions, forwarding the admin-configured
  // stripeConfig, the caller principal, the transform callback, and the
  // caller-supplied parameters. They are the public surface the Stripe
  // library binds against; the crowdfunding domain (lib/crowdfunding.mo)
  // calls Stripe.createCheckoutSession directly with the same shape.

  /// Create a Stripe Checkout Session for live card contributions.
  /// Delegates to Stripe.createCheckoutSession with the admin-configured
  /// stripeConfig, the calling principal (buyer), the line items, the
  /// success/cancel URLs, and the stripeHttpTransform callback. Returns
  /// the Stripe Checkout Session URL (Text). Traps if Stripe is not
  /// configured — callers should gate on isStripeConfigured() first.
  public shared ({ caller }) func createCheckoutSession(
    items : [Stripe.ShoppingItem],
    successUrl : Text,
    cancelUrl : Text,
  ) : async Text {
    let ?config = stripeConfig.value else Runtime.trap("Stripe not configured");
    await Stripe.createCheckoutSession(
      config,
      caller,
      items,
      successUrl,
      cancelUrl,
      stripeHttpTransform,
    );
  };

  /// Query the status of a Stripe Checkout Session. Delegates to
  /// Stripe.getSessionStatus with the admin-configured stripeConfig, the
  /// session id, and the stripeHttpTransform callback. Returns the
  /// StripeSessionStatus variant (#completed / #failed) from the Stripe
  /// library. Traps if Stripe is not configured.
  public shared func getStripeSessionStatus(
    sessionId : Text,
  ) : async Stripe.StripeSessionStatus {
    let ?config = stripeConfig.value else Runtime.trap("Stripe not configured");
    await Stripe.getSessionStatus(
      config,
      sessionId,
      stripeHttpTransform,
    );
  };

  // --- Patient deposit request domain ---
  // depositRequests is the MOU-compliant tabulated patient deposit
  // request table keyed by a zero-padded Text id (e.g. "DEP-000001").
  // Each request itemizes the estimated costs (length of stay, surgical
  // / intensive care, auxiliary services, deductible / out-of-pocket
  // insurance gap) and tracks the #requested → #partiallyPaid →
  // #fullyCovered lifecycle. It is distinct from settlement.mo's
  // `deposit` (ICRC-2 token movement): this is the patient-facing
  // deposit *request* record, not a value movement. Declared after the
  // Crowdfunding domain so the deposit-request deficit view can sit
  // alongside the crowdfunding deficit trigger in the member
  // hospitalization UI. nextDepositRequestId feeds the zero-padded id
  // generator.
  let depositRequests : Map.Map<Text, DepositRequestTypes.DepositRequest>;
  let nextDepositRequestId : { var next : Nat };
  include DepositRequestApi(depositRequests, nextDepositRequestId, accessControlState);

  // --- Case handling domain ---
  // (cases / caseEvents / nextCaseId / nextCaseEventId declared above with
  // the Hospitalization domain so they can be shared with the
  // Hospitalization and Telemedicine mixins.)
  include CaseApi(cases, caseEvents, nextCaseId, nextCaseEventId, accessControlState, patientsByPrincipal);

  // --- ERP / HRMS domain ---
  let employees : Map.Map<Common.EmployeeId, ErpTypes.Employee>;
  let payroll : Map.Map<Nat, ErpTypes.PayrollRecord>;
  let benefits : Map.Map<Nat, ErpTypes.Benefit>;
  let performanceReviews : Map.Map<Nat, ErpTypes.PerformanceReview>;
  let ledger : Map.Map<Nat, ErpTypes.LedgerEntry>;
  let budgets : Map.Map<Nat, ErpTypes.Budget>;
  let marketingCampaigns : Map.Map<Nat, ErpTypes.MarketingCampaign>;
  let salesTargets : Map.Map<Nat, ErpTypes.SalesTarget>;
  let salesClients : Map.Map<Nat, ErpTypes.SalesClient>;
  let kraFilings : Map.Map<Nat, ErpTypes.KRATaxFiling>;
  let nextEmployeeId : { var next : Nat };
  let nextPayrollId : { var next : Nat };
  let nextBenefitId : { var next : Nat };
  let nextReviewId : { var next : Nat };
  let nextLedgerId : { var next : Nat };
  let nextBudgetId : { var next : Nat };
  let nextMarketingCampaignId : { var next : Nat };
  let nextSalesTargetId : { var next : Nat };
  let nextSalesClientId : { var next : Nat };
  let nextKraFilingId : { var next : Nat };
  include ErpApi(
    employees, payroll, benefits, performanceReviews, ledger, budgets,
    marketingCampaigns, salesTargets, salesClients, kraFilings,
    nextEmployeeId, nextPayrollId, nextBenefitId, nextReviewId,
    nextLedgerId, nextBudgetId, nextMarketingCampaignId,
    nextSalesTargetId, nextSalesClientId, nextKraFilingId,
    accessControlState,
  );

  // --- Subscription domain ---
  let subscriptions : Map.Map<Common.SubscriptionId, SubscriptionTypes.Subscription>;
  let subscriptionsByPatient : Map.Map<Common.PatientId, Common.SubscriptionId>;
  let nextSubscriptionId : { var next : Nat };
  include SubscriptionApi(subscriptions, subscriptionsByPatient, nextSubscriptionId, ?settlementCtx, accessControlState);

  // --- Registration domain (Get Started gate: member / provider / staff) ---
  // memberCredentials is declared here (before the RegistrationApi include)
  // so registerMember can store a MemberCredential after patient creation.
  // The same binding is shared with the AuthCredentialsApi include below.
  // staffApprovalAuditLog + staffApprovalAuditNextId are declared here
  // (before the RegistrationApi include) so approveStaffRegistration /
  // rejectStaffRegistration can append #approve / #reject audit entries to
  // the tamper-evident staff-approval audit trail. The same bindings are
  // shared with the StaffApprovalAuditApi include further below.
  let memberCredentials : Map.Map<Text, AuthCredentialsTypes.MemberCredential>;
  let staffRegistrationRequests : Map.Map<Common.StaffRequestId, RegistrationTypes.StaffRegistrationRequest>;
  let nextStaffRequestId : { var next : Nat };
  let staffApprovalAuditLog : Map.Map<Nat, StaffApprovalAuditTypes.StaffApprovalAuditEntry>;
  let staffApprovalAuditNextId : { var next : Nat };
  include RegistrationApi(
    patients, patientsByPrincipal, nextPatientId,
    doctors, pharmacies, hospitals, ambulances, attachments,
    nextDoctorId, nextPharmacyId, nextHospitalId, nextAmbulanceId,
    staffRegistrationRequests, nextStaffRequestId,
    accessControlState, employees, nextEmployeeId,
    memberCredentials,
    staffApprovalAuditLog, staffApprovalAuditNextId,
  );

  // --- Chat domain (single shared inbox helpdesk) ---
  // All logged-in users can open a chat from any page; all staff (admin,
  // customer service) see every customer conversation in one shared inbox.
  let chatConversations : Map.Map<ChatTypes.ConversationId, ChatTypes.ChatConversation>;
  let chatConversationsByPrincipal : Map.Map<Principal, ChatTypes.ConversationId>;
  let nextChatConversationId : { var next : Nat };
  include ChatApi(chatConversations, chatConversationsByPrincipal, nextChatConversationId, accessControlState);

  // --- Help assistant domain (AI help assistant for Phelp Health app/help) ---
  // Purely additive: a single public method `askHelpAssistant(message)`
  // returning Result<Text, Text>. Callable by ANY caller including anonymous
  // (signed-out users on /, /signin, /register need to ask the assistant
  // before signing in). No authentication is enforced. The assistant reuses
  // the Caffeine AI provider pattern (http-outcalls against api.caffeine.ai)
  // and is scoped to Phelp Health app/help questions only — general
  // health/symptom questions are declined and the user is redirected to the
  // Dr. Love (triage). NOTE: the triage AI path now uses
  // OpenAI (ChatGPT) against api.openai.com (lib/triage.mo); the
  // help-assistant feature continues to use Caffeine AI via the same
  // `mo:caffeineai-http-outcalls/outcall` transport primitive — the two
  // features are independent. Does NOT touch the existing chat methods or
  // types.
  include HelpApi(aiConfig);

  // --- Auth-registration domain (master credential + duplicate guards) ---
  // masterRoleSelections persists the master account's per-principal active
  // role so the role-switcher state survives across sessions. The mixin also
  // receives the patient and pharmacy maps for duplicate phone/national-ID
  // checks during member and provider registration.
  let masterRoleSelections : Map.Map<Principal, AuthRegistrationTypes.MasterRoleSelection>;
  include AuthRegistrationApi(masterRoleSelections, patients, pharmacies);

  // --- Marketing Hub domain (Super Admin Marketing & Social Media Hub) ---
  // AI-generated social posts (Twitter / Facebook / LinkedIn), a content
  // calendar, blog article admin CRUD (parallel marketingArticles Map —
  // NOT the seeded seoArticles Map so the read-only seeded patient guides
  // are not broken), M-Pesa Daraja credential vault + STK push + callback,
  // Buffer credential vault + push, and the AI Provider Status diagnostic
  // card. All admin-write endpoints are super-admin only (guardSuperAdmin
  // — Antony James nationalId 22932481 via recognizeMaster + isMaster).
  // The public-read listPublishedArticles / getPublishedArticleBySlug
  // endpoints remain open so the /resources hub can render published
  // marketing articles alongside the seeded patient guides.
  //
  // Declared after the Auth-registration domain so masterRoleSelections
  // (the super-admin gate source) is in scope. The darajaCredentials and
  // bufferCredentials records are mutable { var value : ... } so the
  // lib/mixin can mutate them by reference (mirrors aiConfig /
  // dhaSettings). darajaTransactions is keyed by the Daraja
  // CheckoutRequestID (Text) so the asynchronous callback can correlate
  // to the STK push request. bufferPushResults is keyed by an internal
  // Nat id.
  let marketingPosts : Map.Map<Nat, MarketingHubTypes.SocialPost>;
  let nextMarketingPostId : { var next : Nat };
  let calendarEntries : Map.Map<Nat, MarketingHubTypes.CalendarEntry>;
  let nextCalendarEntryId : { var next : Nat };
  let marketingArticles : Map.Map<Nat, MarketingHubTypes.MarketingArticle>;
  let nextMarketingArticleId : { var next : Nat };
  let darajaCredentials : { var value : MarketingHubTypes.DarajaCredentials };
  let darajaTransactions : Map.Map<Text, MarketingHubTypes.DarajaTransaction>;
  // --- M-Pesa Daraja webhook events (Validation / Confirmation / Ratiba) ---
  // receiptNotifications is the in-app receipt table keyed by a Nat id.
  // Each ReceiptNotification belongs to a member (keyed by normalized
  // phone) and is visible to the member via listMyReceipts. NO email/SMS
  // is sent (per user instruction) — the receipt is in-app only.
  // darajaValidationEvents is keyed by the Daraja ThirdPartyTransID (or
  // a synthesized fallback) so the validation webhook can store every
  // inbound Safaricom validation payload for audit. darajaRatibaEvents
  // is keyed by the Daraja transaction id (or a synthesized fallback)
  // so the ratiba callback can store every standing order lifecycle
  // event for audit. nextReceiptId feeds the receipt id generator.
  let receiptNotifications : Map.Map<Nat, MarketingHubTypes.ReceiptNotification>;
  let darajaValidationEvents : Map.Map<Text, MarketingHubTypes.DarajaValidationEvent>;
  let darajaRatibaEvents : Map.Map<Text, MarketingHubTypes.DarajaRatibaEvent>;
  let nextReceiptId : { var next : Nat };
  // --- M-Pesa Daraja OAuth token cache + Ratiba standing orders ---
  // darajaOAuthToken is the single mutable record holding the cached
  // Daraja OAuth bearer token (accessToken + expiresAt). The lib layer
  // requests a fresh token from the Daraja OAuth endpoint when the
  // cached token is older than 50 minutes, then stores it here so every
  // Daraja call (STK push, Ratiba create / cancel / query) reuses the
  // same bearer. One token per canister since all Daraja calls share
  // the same consumerKey / consumerSecret. standingOrders is the
  // M-Pesa Ratiba standing order table keyed by the member's normalized
  // phone (Text) so the create / cancel / query endpoints can look up
  // the standing order by phone. Each record holds the Daraja standing
  // order id, lifecycle status, weekly amount, account reference, and
  // timestamps. Declared here (in the M-Pesa Daraja section) so the
  // MpesaDarajaApi include can receive them.
  let darajaOAuthToken : { var value : ?MarketingHubTypes.OAuthTokenCache };
  let standingOrders : Map.Map<Text, MarketingHubTypes.StandingOrder>;
  let bufferCredentials : { var value : MarketingHubTypes.BufferCredentials };
  let bufferPushResults : Map.Map<Nat, MarketingHubTypes.BufferPushResult>;
  let nextBufferPushId : { var next : Nat };
  // --- Weekly content calendar (Marketing Hub) ---
  // weeklyCalendarEntries is the weekly content calendar keyed by a Text
  // id. Each entry holds a date, platform, topic, the linked articleId,
  // and a draft / scheduled / published status. nextWeeklyCalendarEntryId
  // feeds the id generator. Declared here (in the Marketing Hub section)
  // so the MarketingApi include can receive them.
  let weeklyCalendarEntries : Map.Map<Text, MarketingHubTypes.WeeklyCalendarEntry>;
  let nextWeeklyCalendarEntryId : { var next : Nat };
  include MarketingApi(
    marketingPosts, nextMarketingPostId,
    calendarEntries, nextCalendarEntryId,
    bufferPushResults, nextBufferPushId,
    aiConfig, bufferCredentials,
    masterRoleSelections,
  );
  include BlogAdminApi(
    marketingArticles, nextMarketingArticleId,
    masterRoleSelections,
    bufferPushResults, nextBufferPushId, bufferCredentials, bufferHttpTransform,
  );
  include MpesaDarajaApi(
    darajaCredentials, darajaTransactions,
    darajaOAuthToken, standingOrders,
    masterRoleSelections,
    receiptNotifications, darajaValidationEvents, darajaRatibaEvents,
    nextReceiptId,
    subscriptions, subscriptionsByPatient,
    patients, memberCredentials, patientsByPrincipal,
  );
  include BufferApi(
    bufferCredentials,
    masterRoleSelections,
  );
  include AiProviderStatusApi(
    aiConfig,
    masterRoleSelections,
  );

  // --- Staff-approval domain (bootstrap auto-grant for Antony James) ---
  // Closes the fresh-canister bootstrap gap: AccessControl has no bootstrap
  // admin, so the very first admin must be auto-granted. Antony James
  // (master credential, phone +254713053152, national ID 22932481) is the
  // designated super-admin approver. On his first sign-in, when
  // recognizeMaster returns #master with the linked principal matching the
  // caller AND the supplied national ID equals 22932481, his principal is
  // auto-granted UserRole #admin. After bootstrap he lands on the
  // AdminPanel (the existing staff approval queue) and can approve/reject
  // ALL pending staff registrations across every staff role. Any admin he
  // approves for a #admin staff role inherits approval authority and can
  // act on the queue independently. This mixin owns ONLY the bootstrap
  // entry point; the existing approveStaffRegistration /
  // rejectStaffRegistration / listPendingStaffRegistrations /
  // getMyStaffRegistration methods (registration domain) are reused
  // unchanged.
  include StaffApprovalApi(masterRoleSelections, accessControlState);

  // --- Staff-approval audit domain (audit log + super-admin revoke) ---
  // Tamper-evident audit trail for every staff-approval action
  // (approve / reject / revoke), mirroring the compliance AuditLogEntry
  // pattern (Map.Map<Nat, AuditLogEntry> + nextId counter + recordAuditEntry
  // append + listAuditEntries filter). The audit log is append-only and
  // surfaced on the separate /admin/approval-audit page via
  // listStaffApprovalAuditLog (returns all entries newest-first; no
  // filtering — the build contract excludes filter/search by approver,
  // target, role, or date range).
  //
  // revokeAdminAuthority is the super-admin-only (Antony James via
  // recognizeMaster + nationalId 22932481 gate) revocation of a target
  // admin's authority. Revoked admins are demoted back to pending
  // (UserRole reset to #user written directly to accessControlState
  // .userRoles, mirroring the bootstrap auto-grant pattern since
  // AccessControl has no revokeRole; staff registration status reset to
  // #pending), NOT fully removed, so they can be re-approved later. A
  // #revoke StaffApprovalAuditEntry is appended on success.
  //
  // The approve/reject audit-append wiring happens inside the registration
  // domain's approveStaffRegistration / rejectStaffRegistration (which
  // receive staffApprovalAuditLog + staffApprovalAuditNextId as additional
  // parameters from this composition root). The staffApprovalAuditLog and
  // staffApprovalAuditNextId bindings are declared in the Registration
  // domain section above so they are in scope for the RegistrationApi
  // include; the StaffApprovalAuditApi include below reuses the same
  // bindings.
  include StaffApprovalAuditApi(
    staffApprovalAuditLog, staffApprovalAuditNextId,
    staffRegistrationRequests, accessControlState, masterRoleSelections,
  );

  // --- Auth-credentials domain (phone + password member authentication) ---
  // Internet Identity has been removed from the registration and sign-in
  // flows; members now sign in with phone + password. The National ID is
  // the default password when the member does not supply a custom one at
  // registration time. Passwords are NEVER stored in plaintext — only a
  // derived hash is persisted on the MemberCredential record.
  //
  // memberCredentials (declared in the Registration domain section above so
  // registerMember can store a credential after patient creation) is keyed
  // by phone so the auth store can hydrate a signed-in member from phone +
  // password. passwordResetTokens is keyed by the opaque single-use reset
  // token secret. nextResetTokenSeed feeds the token generator.
  //
  // sessions is the server-side session table keyed by phone. On successful
  // signInWithPassword a SessionRecord (token, principal, role, patientId,
  // name, nationalId, credentialKind, issuedAt, lastActivityAt, expiresAt)
  // is stored keyed by the normalized phone. The opaque session token is
  // returned to the frontend so it can be stored in a persistent secure
  // cookie and presented to validateSession on every subsequent boot to
  // hydrate the authenticated user across devices, refreshes, and restarts.
  // One session per phone: a single user has one active session across all
  // devices. expiresAt is a 90-day ROLLING expiry refreshed on every
  // validateSession call so active users never get logged out. signOut
  // deletes the record so the cookie becomes invalid. nextSessionTokenSeed
  // feeds the session token generator (monotonically increasing counter so
  // two tokens issued in the same nanosecond for the same phone still
  // differ). The sessions table is stable so it survives canister upgrade.
  let passwordResetTokens : Map.Map<Text, AuthCredentialsTypes.ResetToken>;
  let nextResetTokenSeed : { var next : Nat };
  let sessions : Map.Map<Text, AuthCredentialsTypes.SessionRecord>;
  let nextSessionTokenSeed : { var next : Nat };
  include AuthCredentialsApi(
    memberCredentials, passwordResetTokens, nextResetTokenSeed, patients,
    pharmacies, staffRegistrationRequests,
    sessions, nextSessionTokenSeed,
  );

  // --- Ambulance billing domain (rate cards + evacuation bills) ---
  // Each ambulance owner sets a rate card; when a dispatch completes a bill
  // is generated with a unique evacuation tracking code. Payment status is
  // tracked here; actual settlement is out of scope.
  let rateCards : Map.Map<Common.AmbulanceId, AmbulanceBillingTypes.RateCard>;
  let bills : Map.Map<Nat, AmbulanceBillingTypes.EvacuationBill>;
  let billsByCode : Map.Map<AmbulanceBillingTypes.EvacuationCode, Nat>;
  let nextBillId : { var next : Nat };
  include AmbulanceBillingApi(rateCards, bills, billsByCode, nextBillId, dispatches, ?settlementCtx);

  // --- Compliance domain (consent registry, audit log, DSAR) ---
  // Kenya Digital Health Act 2023 compliance layer: per-purpose consent
  // registry, tamper-evident audit log for every HIE-bound data action, and
  // data-subject access requests. The audit log is shared with the SHA claims
  // domain via the recordAudit function literal passed into ShaClaimsApi
  // below, so every claim submission/poll is captured in the same trail.
  let consents : Map.Map<Nat, ComplianceTypes.ConsentRecord>;
  let auditLog : Map.Map<Nat, ComplianceTypes.AuditLogEntry>;
  let dsars : Map.Map<Nat, ComplianceTypes.DataSubjectAccessRequest>;
  let consentNext : { var next : Nat };
  let auditNext : { var next : Nat };
  let dsarNext : { var next : Nat };
  include ComplianceApi(
    consents, auditLog, dsars, consentNext, auditNext, dsarNext,
    accessControlState, patientsByPrincipal, patients,
  );

  // --- Data Vault, Triage Tokenization & Compliance Content API ---
  // Included here (after the Compliance domain section) so the shared
  // auditLog + auditNext state declared above is in scope. The mixin's
  // testApiGatewayConnection and routeTokenizedPayload public functions
  // forward caller.toText() as actorPrincipal and write
  // #credentialAccess AuditLogEntry records (with a `data-vault:` detail
  // prefix) into the same tamper-evident audit trail used by the SHA/HIE actions.
  include DataVaultTriageComplianceApi(
    dataVaultConfig, complianceDocs, nextComplianceDocId,
    aesConfig, accessControlState,
    auditLog, auditNext,
  );

  // --- Crowdfunding domain (deficit-triggered campaigns + Stripe card
  // contributions) ---
  // include CrowdfundingApi is placed here (after stripeHttpTransform is
  // defined above and after the consents declaration in the Compliance
  // domain) to avoid M0016 forward-reference errors: the mixin's
  // parameters reference both stripeHttpTransform (public query func
  // declared in the Stripe section) and consents (declared in the
  // Compliance section). All let-bound state (campaigns, contributions,
  // nextCampaignId, nextContributionId, stripeConfig) is declared in
  // their respective sections above and is in scope here.
  include CrowdfundingApi(campaigns, contributions, nextCampaignId, nextContributionId, ?settlementCtx, accessControlState, patientsByPrincipal, hospitalizations, patients, stripeConfig, stripeHttpTransform, consents);

  // --- Emergency admission domain (facial recognition retrieval) ---
  // Hospital Emergency Facial Recognition Admission: a hospital triage
  // staff member captures a face photo of an unconscious or unidentified
  // emergency patient, the backend invokes a face-matching AI service via
  // the http-outcalls extension to compare the captured embedding against
  // registered patient photo embeddings, and on a confidence match above
  // the threshold (>85%) retrieves the matched patient's critical health
  // file and generates an HL7 FHIR Encounter bundle (type Emergency) for
  // fast-track admission into the hospital EMR. An optional biometric
  // confirmation flow lets hospitals/pharmacies verify a patient's
  // identity via camera-based face-match before sensitive actions.
  //
  // The shared audit log + counter (declared in the Compliance domain
  // section above) are injected so every emergency facial lookup,
  // fast-track admission, and biometric confirmation event is captured
  // in the same tamper-evident audit trail with the operator PUID +
  // Facility MFL Code + timestamp for Kenya Digital Health Act
  // compliance. The HTTP outcall transform is the public query func
  // defined by the EmergencyAdmissionApi mixin below
  // (emergencyAdmissionHttpTransform), declared here as a forward
  // reference so the mixin include can pass it in (same pattern as
  // facilityOnboardingHttpTransform above).
  include EmergencyAdmissionApi(
    patients, accessControlState, auditLog, auditNext,
    emergencyAdmissionHttpTransform,
  );

  // --- Developer-feedback domain (Employee Feedback Engine + Improvement
  // Hub + Feature Drafts + Developer Notes) ---
  // Three persisted collections owned by this domain:
  //   - feedbackSubmissions: employee-submitted system improvement requests
  //     keyed by Text id. Status lifecycle Pending -> Reviewed / Approved /
  //     Dismissed. Admin-only list/review/edit; submitter sees their own.
  //   - featureDrafts: compiled Caffeine prompts saved by the Super Admin
  //     for re-copy/edit/delete, keyed by Text id, owner-scoped.
  //   - developerNotes: notes drafted in the Live Developer Drawer overlay
  //     while testing in the Super Admin split-screen UI, keyed by Text id,
  //     owner-scoped.
  // The super-admin gate reuses the existing Antony James nationalId
  // 22932481 / isMaster pattern from lib/staff-approval-audit.mo (the
  // linked master principal in masterRoleSelections + the supplied
  // nationalId). AccessControl.isAdmin is the secondary admin gate for
  // non-super-admin admins acting on the queue. The split-screen
  // multi-window simulator, real-time cross-window state sync, cross-pane
  // event log, saved layout presets, and the in-developer chat command
  // console are explicitly excluded by the build contract.
  let feedbackSubmissions : Map.Map<Text, DeveloperFeedbackTypes.FeedbackSubmission>;
  let featureDrafts : Map.Map<Text, DeveloperFeedbackTypes.FeedbackDraft>;
  let developerNotes : Map.Map<Text, DeveloperFeedbackTypes.DeveloperNote>;
  include DeveloperFeedbackApi(
    feedbackSubmissions, featureDrafts, developerNotes,
    accessControlState, masterRoleSelections,
  );

  // --- HIE domain (SHA HIE integration: credentials, registries, ICD-11) ---
  // OAuth2 credential vault per environment, Client/Facility/Health Worker
  // registry lookups via HTTP outcalls, local ICD-11 code search, SHA
  // intervention code mapping, and per-environment integration health
  // monitoring. The ICD-11 code table is seeded on actor init below.
  //
  // The shared `recordAudit` callback (declared just above this section) is
  // injected into the HIE mixin so every HIE-bound registry lookup and token
  // refresh is captured in the same tamper-evident audit trail as the SHA
  // claims domain.
  let hieCredentials : Map.Map<Text, HieTypes.HieCredentials>;
  let interventionCodes : Map.Map<Nat, HieTypes.InterventionCode>;
  // icd11Codes is stable (persisted across upgrades), matching the
  // deployed 20260802 signature. The ICD-11 code table is seeded once via
  // HieLib.seedIcd11Codes() and then preserved durably; no user data is
  // lost across upgrades. Stable fields carry no initializer — initial
  // values come from the migration chain.
  let icd11Codes : Map.Map<Text, HieTypes.Icd11Code>;
  let interventionNext : { var next : Nat };
  // Wrap the compliance lib's consent check so the HIE and claims domains
  // stay decoupled from compliance storage.
  transient let hasConsent : ShaClaimsLib.HasConsent = func(patientId, purpose) {
    ComplianceLib.hasConsent(consents, patientId, purpose);
  };
  // Wrap the compliance lib's audit recorder so every HIE-bound action
  // (registry lookup, token refresh, claim submission/poll) is appended to
  // the shared audit log. Shared by the HIE and SHA claims domains below.
  transient let recordAudit : ShaClaimsLib.RecordAudit = func(
    action, actorPrincipal, patientId, purpose, endpoint, hash, responseStatus, outcome, detail,
  ) {
    ComplianceLib.recordAuditEntry(
      auditLog, auditNext, action, actorPrincipal, patientId, purpose, endpoint, hash,
      responseStatus, outcome, detail,
    );
  };
  include HieApi(
    hieCredentials, interventionCodes, icd11Codes, interventionNext,
    accessControlState, recordAudit,
  );

  // --- DHA/AfyaLink domain (admin-configured credential vault + /callback) ---
  // Admin-configured DHA/AfyaLink credentials (Client ID, Client Secret,
  // Basic Auth agent/username/password, RSA public/private key pair) stored
  // in a single mutable record so the lib/mixin can mutate it by reference.
  // All fields are Text and empty by default — no credentials are hardcoded
  // anywhere in source; the admin populates them at runtime through the
  // admin screen. The settings persist across canister upgrades via the
  // stable record. The /callback endpoint receives inbound DHA/AfyaLink
  // notifications, verifies the RSA signature against the stored RSA public
  // key, and records verified notifications in the notification history
  // (unsigned or signature-mismatched payloads are rejected with an
  // audit-log entry and are NOT stored). Outbound calls use Token Auth
  // (clientId + clientSecret) as the primary path with Basic Auth
  // (agent/username/password) as the fallback.
  //
  // This DHA section is declared BEFORE the SHA claims domain so the
  // dhaHttpTransform public query func (defined by this mixin) is in scope
  // when the ShaClaimsApi include below resolves DHA auth headers for
  // outbound SHA claims calls. dhaSettings is declared here and shared with
  // the ShaClaimsApi include further below.
  let dhaSettings : { var value : DhaAfyalinkTypes.DhaSettings };
  let dhaNotifications : Map.Map<Nat, DhaAfyalinkTypes.DhaNotificationRecord>;
  let nextDhaNotificationId : { var next : Nat };
  include DhaAfyalinkApi(
    dhaSettings, dhaNotifications, nextDhaNotificationId, accessControlState,
  );

  // --- SHA claims domain (claim lifecycle) ---
  // Eligibility verification, preauth + claim submission to the SHA HIE API,
  // and per-claim status polling. Consent validation and audit logging are
  // delegated to the compliance domain via the shared hasConsent and
  // recordAudit function literals (declared in the HIE domain section above)
  // so every HIE-bound action is consent-gated and captured in the
  // tamper-evident audit trail. The shaClaimsHttpTransform callback is
  // defined inside the mixin (public query) and passed to the lib's outcalls.
  //
  // dhaSettings (declared in the DHA/AfyaLink section above) and
  // dhaHttpTransform (the public query transform defined by the
  // DhaAfyalinkApi mixin included above) are passed in so every outbound
  // preauth/claim/poll call resolves DHA/AfyaLink auth headers (Token Auth
  // primary, Basic Auth fallback) from the admin-configured credentials.
  let shaClaims : Map.Map<Nat, ShaClaimsTypes.ShaClaim>;
  let claimsByReference : Map.Map<ShaClaimsTypes.ClaimReference, Nat>;
  let eligibilityCache : Map.Map<Common.PatientId, ShaClaimsTypes.EligibilityResult>;
  let claimNext : { var next : Nat };
  // --- Doctor workspace: structured SOAP notes + one-click FHIR bundle
  // submissions ---
  // soapNotes holds the structured SOAP notes (ICD-11 tagging, SHA
  // intervention code selection, e-prescriptions, digital signatures).
  // claimSubmissions holds the one-click FHIR R4 bundle submission
  // records (preview JSON snapshot + HIE response). Both are keyed by Nat
  // ids assigned from nextSoapNoteId / nextClaimSubmissionId. The
  // DoctorWorkspaceApi mixin reads/writes both collections and bridges
  // the one-click submit to the existing ShaClaimsLib.submitClaim HTTP
  // outcall via the SHA claims dependencies passed in below.
  let soapNotes : Map.Map<Nat, DoctorWorkspaceTypes.SoapNote>;
  let claimSubmissions : Map.Map<Nat, DoctorWorkspaceTypes.ClaimSubmission>;
  let nextSoapNoteId : { var next : Nat };
  let nextClaimSubmissionId : { var next : Nat };
  // DHI async callback webhook configuration (Basic Auth user/pass + IP
  // whitelist). Admin-configured at runtime via setDhiCallbackConfig; no
  // credentials are hardcoded. Persists across canister upgrades via the
  // stable record. The dhiCallback public endpoint is the trust boundary
  // for inbound SHA HIE claim-status callbacks — Basic Auth + IP whitelist
  // verification inside processDhiCallback gates every inbound payload.
  let dhiCallbackConfig : { var value : ShaClaimsTypes.DhiCallbackConfig };
  include ShaClaimsApi(
    shaClaims, claimsByReference, eligibilityCache, cachedEligibility, claimNext,
    patients, hospitals, doctors, hospitalizations, calls, hasConsent, recordAudit, accessControlState,
    dhaSettings, dhaHttpTransform, dhiCallbackConfig,
    shaConfig, aesConfig, retryConfig, dataMappingSuite,
    campaigns, nextCampaignId,
  );

  // --- Doctor workspace API include (declared after the SHA claims domain
  // so the one-click submit can bridge into the existing SHA HIE outcall) ---
  // The DoctorWorkspaceApi mixin exposes the structured SOAP note surface
  // (ICD-11 tagging, SHA intervention code selection, e-prescriptions,
  // digital signatures) and the one-click FHIR R4 bundle submission. The
  // submitClaimBundle flow transmits the FHIR bundle to the SHA HIE via the
  // existing ShaClaimsLib.submitClaim HTTP outcall.
  //
  // `shaClaimsHttpTransform` is the public query transform defined by the
  // ShaClaimsApi mixin above (in scope after the include). The mixin's
  // private `resolveDhaAuthHeaders` is NOT in scope here, so we declare a
  // standalone binding that mirrors the mixin's private impl (delegates to
  // DhaAfyalinkLib.dhaAuthHeaders with the canister's dhaSettings +
  // dhaHttpTransform). This keeps the DoctorWorkspaceApi mixin signature
  // unchanged and the SHA outcall path identical to the ShaClaimsApi path.
  // Named distinctly from the ShaClaimsApi mixin's private
  // resolveDhaAuthHeaders to avoid M0051 duplicate-definition in the actor
  // block (the include pulls that private binding into the same scope).
  transient let doctorWorkspaceDhaAuthHeaders = func() : async ?[OutCall.Header] {
    let headers = await DhaAfyalinkLib.dhaAuthHeaders(dhaSettings, dhaHttpTransform);
    if (headers.size() == 0) { null } else { ?headers };
  };
  include DoctorWorkspaceApi(
    soapNotes, claimSubmissions, nextSoapNoteId, nextClaimSubmissionId,
    doctors, calls, hospitalizations, patients, hospitals, accessControlState,
    shaClaims, claimsByReference, eligibilityCache, claimNext,
    hasConsent, recordAudit, shaConfig,
    shaClaimsHttpTransform, doctorWorkspaceDhaAuthHeaders,
  );

  // --- Telemedicine eligibility gate + claim-submission callbacks ---
  // `isEligible` is the local-only SHA scheme coverage check bound to the
  // canister's patient + eligibility cache state. Injected into the
  // TelemedicineApi so the completeVisit flow can gate on active SHA cover
  // without coupling to SHA claims storage.
  transient let isEligible = func(pid : Common.PatientId) : Bool {
    switch (ShaClaimsLib.checkEligibility(patients, eligibilityCache, pid, #SHIF)) {
      case (#ok result) { result.status == #eligible };
      case (#err _) { false };
    }
  };

  // `submitTelemedicine` is the async claim-submission callback bound to
  // ShaClaimsLib.submitTelemedicineClaim with the canister's SHA claims
  // state. Injected into the TelemedicineApi so the completeVisit flow can
  // generate + submit an SHA claim from the consult record without
  // coupling to SHA claims storage. Uses #sandbox environment and the
  // shaClaimsHttpTransform callback defined by the ShaClaimsApi mixin.
  transient let submitTelemedicine = func(input : TelemedicineTypes.TelemedicineClaimInput) : async TelemedicineTypes.Result<TelemedicineTypes.TelemedicineClaimResult> {
    await ShaClaimsLib.submitTelemedicineClaim(
      shaConfig, aesConfig, retryConfig,
      shaClaims, claimsByReference, patients, hospitals, doctors, calls, claimNext,
      hasConsent, recordAudit, "telemedicine-complete-visit",
      input, #sandbox, shaClaimsHttpTransform,
    )
  };

  include TelemedicineApi(
    doctors, calls, prescriptions, escalations,
    patients, patientsByPrincipal, hospitals, cases, interventionCodes,
    attachments,
    nextDoctorId, nextCallId, nextPrescriptionId, nextEscalationId,
    accessControlState, isEligible, submitTelemedicine,
  );

  // --- Pharmacy API include (declared after the SHA claims domain so the
  // pharmacyCreateClaim callback can bridge into the SHA claims domain) ---
  // Pharmacy billing auto-builds an SHA claim directly from the dispense
  // record (medication + SHA intervention code + servicedPeriod) with the
  // pharmacy as the billing organization. The createClaim callback builds a
  // ShaClaimInput from the dispense fields and calls ShaClaimsLib.createClaim,
  // returning the claimReference on success. Pharmacy-originated claims have
  // no hospital, so hospitalId is set to the sentinel 0 (the SHA claims domain
  // treats hospitalId as a required Nat on ShaClaimInput; pharmacy billing is
  // a professional claim with the pharmacy as the billing org, not a
  // hospital-attached institutional claim).
  transient let pharmacyCreateClaim : PharmacyLib.CreateClaimFromDispense = func(
    pharmacyId : Common.PharmacyId,
    shaPharmacyId : ?Text,
    patientId : Common.PatientId,
    medicationName : Text,
    shaInterventionCode : Text,
    quantity : Nat,
    servicedPeriodStart : Nat,
    servicedPeriodEnd : Nat,
  ) : async PharmacyTypes.Result<Text> {
    ignore (pharmacyId, shaPharmacyId, servicedPeriodStart, servicedPeriodEnd);
    let procedure : ShaClaimsTypes.ClaimProcedure = {
      shaInterventionCode;
      description = medicationName;
      quantity;
      tariffKES = 0;
    };
    let input : ShaClaimsTypes.ShaClaimInput = {
      patientId;
      hospitalId = 0;
      caseId = null;
      hospitalizationId = null;
      claimType = #professional;
      diagnoses = [];
      procedures = [procedure];
    };
    let result : ShaClaimsTypes.Result<ShaClaimsTypes.ShaClaim> =
      ShaClaimsLib.createClaim(
        shaClaims, claimsByReference, patients, eligibilityCache, claimNext, hasConsent, input,
      );
    switch (result) {
      case (#ok claim) #ok(claim.claimReference);
      case (#err e) #err(e);
    };
  };
  include PharmacyApi(
    pharmacies, pharmacyAllocations, pharmacyDispenses,
    nextPharmacyId, nextAllocationId, nextDispenseId,
    interventionCodes, shaCodeIndex, accessControlState, pharmacyCreateClaim,
  );

  // --- Facility onboarding domain (self-service integration portal) ---
  // Hospitals, clinics, and pharmacies plug into the Phelp Health
  // Interoperability Hub via a 3-step wizard: (A) MFL/FID lookup against
  // the Kenya HIE Facility Registry, (B) integration endpoints + adapter
  // mode collection, (C) auto-ping & handshake with HTTPS/SSL validation.
  // Onboarding is open to any signed-in service-provider user — no new
  // facility admin role is introduced. AccessControl.isAdmin remains the
  // admin check for the full-record views. The shared `recordAudit`
  // callback (declared in the HIE domain section above) is injected so
  // every onboarding-bound registry lookup and handshake ping is captured
  // in the tamper-evident audit trail. The HTTP outcall transform is the
  // public query func defined by the FacilityOnboardingApi mixin below
  // (facilityOnboardingHttpTransform), declared here as a forward
  // reference so the mixin include can pass it in.
  let facilityOnboardings : Map.Map<FacilityOnboardingTypes.FacilityOnboardingId, FacilityOnboardingTypes.FacilityOnboarding>;
  let nextFacilityOnboardingId : { var next : Nat };
  include FacilityOnboardingApi(
    facilityOnboardings, nextFacilityOnboardingId,
    hieCredentials, accessControlState, recordAudit,
    facilityOnboardingHttpTransform,
  );

  // --- Auth & scaling domain (persistent session hydration + duplicate
  // account guards + role-based dashboard routing) ---
  // Wired AFTER the Facility onboarding domain so all required stable maps
  // are in scope: sessions (Auth-credentials section), patients (Patient
  // domain), pharmacies (Pharmacy domain), staffRegistrationRequests
  // (Registration domain), icd11Codes + interventionCodes (HIE domain), and
  // facilityOnboardings (Facility onboarding domain above). The mixin owns
  // the post-registration session hydration, stale-auth-state clearing, and
  // duplicate-account (phone/email) guard surface required by the
  // registration-loop fix.
  include AuthAndScalingApi(
    sessions, patients, pharmacies, staffRegistrationRequests,
    icd11Codes, interventionCodes, facilityOnboardings,
  );

  // --- Referrals domain (inter-doctor specialist referrals) ---
  // Doctors refer patients to other doctors for specialist consultation,
  // with a priority (routine / urgent / emergency) and a tracked
  // lifecycle (pending → accepted / declined → completed). Keyed by a
  // Text id; the nextReferralId counter feeds the id generator.
  let referrals : Map.Map<Text, ReferralTypes.Referral>;
  let nextReferralId : { var next : Nat };
  include ReferralApi(referrals, nextReferralId);

  // --- Doctor reviews domain (patient-submitted ratings + summaries) ---
  // Members submit one review per consultation (linked by consultationId),
  // rating the doctor 1-5 with optional free-text. The aggregate
  // DoctorRatingSummary is computed on demand over the reviews map.
  let doctorReviews : Map.Map<Text, DoctorReviewTypes.DoctorReview>;
  let nextDoctorReviewId : { var next : Nat };
  include DoctorReviewApi(doctorReviews, nextDoctorReviewId, calls);

  // --- Doctor scheduling domain (availability slots + appointments) ---
  // Doctors publish availability slots (open / booked / completed);
  // patients request appointments against open slots
  // (requested / confirmed / cancelled). The lib enforces one
  // appointment per slot and reverts the slot to #open on cancellation.
  let availabilitySlots : Map.Map<Text, DoctorSchedulingTypes.AvailabilitySlot>;
  let appointmentRequests : Map.Map<Text, DoctorSchedulingTypes.AppointmentRequest>;
  let nextAvailabilitySlotId : { var next : Nat };
  let nextAppointmentRequestId : { var next : Nat };
  include DoctorSchedulingApi(
    availabilitySlots, appointmentRequests,
    nextAvailabilitySlotId, nextAppointmentRequestId,
  );

  // --- Session management domain (activity events + recovery) ---
  // Instruments the session lifecycle beyond the auth-credentials
  // SessionRecord: per-session activity events (login / logout / refresh
  // / revoke) for audit and the member security dashboard, and
  // password-reset / account-recovery request tracking. The
  // SessionRecord itself lives in the auth-credentials domain; this
  // domain adds the activity event log and the recovery request table.
  let sessionActivityEvents : Map.Map<Text, SessionManagementTypes.SessionActivityEvent>;
  let nextSessionActivityEventId : { var next : Nat };
  let sessionManagementRecords : Map.Map<Text, SessionManagementTypes.SessionRecord>;
  let nextSessionManagementId : { var next : Nat };
  let sessionRecoveryRequests : Map.Map<Text, SessionManagementTypes.SessionRecoveryRequest>;
  let nextRecoveryRequestId : { var next : Nat };
  // Dr. Love online status toggle (admin-only). Wrapped in a mutable
  // record so the SessionManagementApi mixin can mutate it by reference
  // (var parameters are pass-by-value; records are shared by reference).
  // Initialized to { var online = false } by the migration chain.
  let drLoveOnlineStatus : { var online : Bool };

  // --- Facility import domain (bulk CSV / spreadsheet upload) ---
  // Admin-only bulk import of hospitals / pharmacies / ambulances. The
  // lib parses the uploaded rows, creates / updates facility records in
  // the shared hospitals / pharmacies / ambulances maps, and returns an
  // ImportResult summarizing the outcome. No new facility storage —
  // reuses the existing domain maps.
  include FacilityImportApi(hospitals, nextHospitalId, pharmacies, nextPharmacyId, ambulances, nextAmbulanceId);

  // --- Ambulance replay domain (completed trip replays) ---
  // Builds a TripReplay (ordered route points + fare breakdown) from a
  // completed dispatch and the linked evacuation bill, surfaced on the
  // trip-history detail page so the admin / patient can replay the trip
  // on a map. Keyed by a Text tripId.
  let tripReplays : Map.Map<Text, AmbulanceReplayTypes.TripReplay>;
  include AmbulanceReplayApi(tripReplays);

  // --- Notifications domain (email notification log) ---
  // Outbound patient / staff notifications sent through the email
  // extension (the only available channel in this build — SMS / WhatsApp
  // gateways are excluded by the build contract). Each sent notification
  // is recorded with channel, subject, body, delivery status, and a
  // link back to the related entity. Keyed by a Text id.
  let notificationLogs : Map.Map<Text, NotificationTypes.NotificationLog>;
  let nextNotificationId : { var next : Nat };
  include NotificationApi(notificationLogs, nextNotificationId);
  // --- Session management API include (declared AFTER notificationLogs /
  // nextNotificationId so all 10 mixin parameters are in scope) ---
  // The mixin receives the session-management records + counters, the
  // activity event log + counter, the recovery request table + counter,
  // the shared notification log + counter (for the admin maintenance-
  // notice email helper), the Dr. Love online status toggle, and the
  // AccessControl state (admin gate for the online-status toggle).
  include SessionManagementApi(
    sessionManagementRecords, nextSessionManagementId,
    sessionActivityEvents, nextSessionActivityEventId,
    sessionRecoveryRequests, nextRecoveryRequestId,
    notificationLogs, nextNotificationId,
    drLoveOnlineStatus, accessControlState,
  );

  // --- Pre-authorization domain (SHA preauth lifecycle) ---
  // SHA pre-authorization requests for high-cost investigations (CT,
  // MRI), planned surgeries, and specialized inpatient admissions,
  // submitted to SHA prior to procedure execution per the DHA/SHA
  // pathway. Tracked through pending → approved / denied with a
  // decision reason and timestamps. Keyed by a Text id.
  let preAuthRequests : Map.Map<Text, PreAuthTypes.PreAuthRequest>;
  let nextPreAuthId : { var next : Nat };
  include PreAuthApi(preAuthRequests, nextPreAuthId);

  // --- SHA & Pharmacy DHI Integration Dashboard (new in this build) ---
  // Enterprise-grade 3-panel workspace for Doctors, Pharmacists, and
  // Hospital Billing Managers ensuring end-to-end compliance with the
  // Kenya Digital Health Act (2023) and SHA eClaims FHIR R4 standards.
  // The dashboard COMPOSES existing domain state (shaClaims, preauths,
  // icd11Codes, pharmacy tariffs, FHIR builders, DHA connectivity,
  // M-Pesa, biometric verify) rather than duplicating it — the only
  // DHI-specific stable state is the demo seed store, which holds the
  // seeded demo patients / prescriptions / claims / coverage scenarios
  // (clearly flagged as demo and isolated from real records). Declared
  // right after the PreAuthApi include so the DhiDashboardApi include
  // can compose the SHA / HIE / pharmacy / preauth state already in
  // scope above. Out of scope (deferred per build exclusion contract):
  // real-time adjudication push updates, bulk claim export and CSV/PDF
  // ledger download.
  let dhiDemoSeed : DhiDashboardLib.DhiDemoSeedStore;
  include DhiDashboardApi(
    dhiDemoSeed,
    patients, eligibilityCache,
    icd11Codes, interventionCodes, shaCodeIndex,
    preAuthRequests, nextPreAuthId,
    pharmacyDispenses,
    shaClaims, claimsByReference,
    hospitals, doctors, hospitalizations,
    auditLog, auditNext,
    dhaSettings, dhaHttpTransform,
    darajaCredentials, darajaOAuthToken, darajaHttpTransform,
    emergencyAdmissionHttpTransform,
    shaConfig, shaClaimsHttpTransform,
    hasConsent, recordAudit,
  );

  // --- Settlement domain (single settlement interface, ICRC-2-aware) ---
  // The single seam in front of all value movement: deposits, pulls,
  // payouts, top-ups, and allowance grants/revokes all flow through
  // these functions and are recorded as SettlementTransactions so the
  // pool is fully auditable. Value is modeled against the ICRC-2 token
  // standard; custody and signing stay native (canister / Internet
  // Identity) with no Web2 key-broker in the value path. Settlements
  // are triggered by auditable domain events, not manual admin clicks.
  //
  // The settlement state (settlementTransactions,
  // nextSettlementTransactionId, settlementAllowances,
  // nextSettlementAllowanceId, settlementPool, settlementAssetStatus,
  // settlementLedger) and the shared settlementCtx bundle are declared
  // early in the Settlement domain state section above so the
  // hospitalization, crowdfunding, subscription, and ambulance-billing
  // mixins can route value movement through the single settlement
  // interface. The SettlementApi include here wires the public
  // settlement endpoints to those same stable maps.
  include SettlementApi(
    settlementTransactions, nextSettlementTransactionId,
    settlementAllowances, nextSettlementAllowanceId,
    settlementPool, settlementAssetStatus, settlementLedger,
    accessControlState,
  );

  // --- Episode / Rider / Adherence domains (transient, in-memory) ---
  // These maps reuse existing Case + Prescription records as the
  // Episode-UUID carrier and model Rider/Delivery as transient state that
  // does NOT survive canister upgrades (deliveries are short-lived). No new
  // stable types or migrations are introduced.
  transient let episodeLinks : Map.Map<Common.CaseId, EpisodeTypes.EpisodeLink> = Map.empty();
  transient let prescriptionQrPins : Map.Map<Common.PrescriptionId, EpisodeTypes.PrescriptionQrPin> = Map.empty();
  transient let riders : Map.Map<RiderTypes.RiderId, RiderTypes.Rider> = Map.empty();
  transient let deliveries : Map.Map<RiderTypes.DeliveryId, RiderTypes.DeliveryRequest> = Map.empty();
  transient let deliveryHandovers : Map.Map<RiderTypes.DeliveryId, RiderTypes.DeliveryHandover> = Map.empty();
  transient let adherenceSchedules : Map.Map<AdherenceTypes.AdherenceScheduleId, AdherenceTypes.AdherenceSchedule> = Map.empty();
  transient let postCareCheckIns : Map.Map<AdherenceTypes.PostCareCheckInId, AdherenceTypes.PostCareCheckIn> = Map.empty();
  transient let refillPrompts : Map.Map<AdherenceTypes.RefillPromptId, AdherenceTypes.RefillPrompt> = Map.empty();
  transient let nextRiderId : { var next : Nat } = { var next = 0 };
  transient let nextDeliveryId : { var next : Nat } = { var next = 0 };
  transient let nextAdherenceScheduleId : { var next : Nat } = { var next = 0 };
  transient let nextPostCareCheckInId : { var next : Nat } = { var next = 0 };
  transient let nextRefillPromptId : { var next : Nat } = { var next = 0 };
  include EpisodeApi(
    cases, nextCaseId, triageSessions, calls, prescriptions,
    pharmacyDispenses, deliveries, episodeLinks, prescriptionQrPins,
    patientsByPrincipal, accessControlState, nextPrescriptionId,
  );
  include RiderApi(
    riders, nextRiderId, deliveries, nextDeliveryId,
    deliveryHandovers, masterRoleSelections,
  );
  include AdherenceApi(
    adherenceSchedules, nextAdherenceScheduleId,
    postCareCheckIns, nextPostCareCheckInId,
    refillPrompts, nextRefillPromptId,
    patientsByPrincipal,
  );

  // --- System Health Check & Self-Healing Agent (Super Admin) ---
  // Wires the SystemHealthApi mixin into the actor's public surface so
  // runSystemHealthCheck / recordSystemHealthRepair /
  // getSystemHealthRepairHistory reach the .did file and the Wasm module's
  // exported methods. The mixin reuses the shared V148 auditLog
  // (Map.Map<Nat, ComplianceTypes.AuditLogEntry>, declared in the
  // Compliance domain section above) and auditNext counter by reference
  // — NO new stable types, NO new migration files, NO mops.toml changes.
  // accessControlState (declared at the top of the actor) gates every
  // endpoint via AccessControl.isAdmin. Repair entries are persisted as
  // standard AuditLogEntry rows with the #credentialAccess action and a
  // `system-health:` detail prefix, mirroring the Data Vault V168
  // `data-vault:` prefix pattern.
  include SystemHealthApi(
    accessControlState, auditLog, auditNext,
    consents, patients, stripeConfig, aiConfig, dataVaultConfig,
  );

  // --- OQL: Data Intelligence (required) ---
  // Expose primary stored collections as queryable entities.
  // Manual mode is used throughout because every domain record carries
  // option/variant/nested-record/array fields that OQL auto-derivation
  // cannot handle. Each .payload extracts a primitive Value (Text/Nat/Bool);
  // non-primitive fields are stringified or sentinel-encoded.

  // Helpers to collapse non-primitive fields into OQL Value primitives.
  func optText(t : ?Text) : Text = switch t { case null ""; case (?v) v };
  func optNat(n : ?Nat) : Nat = switch n { case null 0; case (?v) v };
  func optInt(n : ?Int) : Int = switch n { case null 0; case (?v) v };
  func principalText(p : Principal) : Text = p.toText();
  func optPrincipalText(p : ?Principal) : Text =
    switch p { case null ""; case (?v) v.toText() };
  func geoLat(g : Common.GeoPoint) : Int = g.latE7;
  func geoLng(g : Common.GeoPoint) : Int = g.lngE7;
  // Optional GeoPoint accessors: return 0 when the location is null so the
  // OQL ambulance entity can expose currentLocationLatE7/LngE7 as primitive
  // Int payloads without breaking on the now-optional ?GeoPoint.
  func optGeoLat(g : ?Common.GeoPoint) : Int = switch g { case null 0; case (?v) v.latE7 };
  func optGeoLng(g : ?Common.GeoPoint) : Int = switch g { case null 0; case (?v) v.lngE7 };
  func onboardingPhaseText(p : Common.OnboardingPhase) : Text =
    switch p { case (#phase1) "phase1"; case (#phase2) "phase2"; case (#complete) "complete" };
  func verificationStatusText(s : Common.VerificationStatus) : Text =
    switch s { case (#pending) "pending"; case (#verified) "verified"; case (#rejected) "rejected"; case (#suspended) "suspended" };
  func ambulanceStatusText(s : AmbulanceTypes.AmbulanceStatus) : Text =
    switch s { case (#available) "available"; case (#dispatched) "dispatched"; case (#enRoute) "enRoute"; case (#onScene) "onScene"; case (#arrived) "arrived"; case (#transporting) "transporting"; case (#offline) "offline" };
  func dispatchStatusText(s : AmbulanceTypes.DispatchStatus) : Text =
    switch s { case (#broadcasting) "broadcasting"; case (#accepted) "accepted"; case (#enRoute) "enRoute"; case (#arrived) "arrived"; case (#transporting) "transporting"; case (#completed) "completed"; case (#autoAssigned) "autoAssigned"; case (#canceled) "canceled" };
  func caseSeverityText(s : AmbulanceTypes.CaseSeverity) : Text =
    switch s { case (#low) "low"; case (#moderate) "moderate"; case (#severe) "severe"; case (#critical) "critical" };
  func hospitalizationStatusText(s : HospitalizationTypes.HospitalizationStatus) : Text =
    switch s { case (#admitted) "admitted"; case (#inTreatment) "inTreatment"; case (#discharged) "discharged"; case (#transferred) "transferred" };
  func campaignStatusText(s : CrowdfundingTypes.CampaignStatus) : Text =
    switch s { case (#open) "open"; case (#funded) "funded"; case (#closed) "closed"; case (#expired) "expired" };
  func depositRequestStatusText(s : DepositRequestTypes.DepositRequestStatus) : Text =
    switch s { case (#requested) "requested"; case (#partiallyPaid) "partiallyPaid"; case (#fullyCovered) "fullyCovered" };
  func soapNoteStatusText(s : DoctorWorkspaceTypes.SoapNoteStatus) : Text =
    switch s { case (#draft) "draft"; case (#signed) "signed"; case (#amended) "amended" };
  func claimSubmissionStatusText(s : DoctorWorkspaceTypes.ClaimSubmissionStatus) : Text =
    switch s { case (#draft) "draft"; case (#previewed) "previewed"; case (#submitted) "submitted"; case (#accepted) "accepted"; case (#rejected) "rejected" };
  func caseStatusText(s : Common.CaseStatus) : Text =
    switch s { case (#open) "open"; case (#inProgress) "inProgress"; case (#escalated) "escalated"; case (#transferred) "transferred"; case (#discharged) "discharged" };
  func healthcareRoleText(r : Common.HealthcareRole) : Text =
    switch r { case (#patient) "patient"; case (#doctor) "doctor"; case (#case_handler) "case_handler"; case (#ceo) "ceo"; case (#hr) "hr"; case (#accountant) "accountant"; case (#marketing) "marketing"; case (#sales) "sales" };
  func subscriptionStatusText(s : Common.SubscriptionStatus) : Text =
    switch s { case (#active) "active"; case (#pastDue) "pastDue"; case (#canceled) "canceled"; case (#trialing) "trialing"; case (#incomplete) "incomplete"; case (#lapsed) "lapsed" };
  func paymentChannelText(c : Common.PaymentChannel) : Text =
    switch c { case (#stripe) "stripe"; case (#mpesaRatiba) "mpesaRatiba"; case (#kenyaCoin) "kenyaCoin"; case (#ipay) "ipay"; case (#flutterwave) "flutterwave"; case (#pesapal) "pesapal"; case (#airtelMoney) "airtelMoney"; case (#tkash) "tkash" };
  func languageText(l : Common.Language) : Text =
    switch l { case (#english) "english"; case (#swahili) "swahili" };
  func severityText(s : Common.Severity) : Text =
    switch s { case (#low) "low"; case (#moderate) "moderate"; case (#severe) "severe" };
  func severityTierText(s : TriageTypes.SeverityTier) : Text =
    switch s { case (#green) "green"; case (#amber) "amber"; case (#red) "red" };
  func callModalityText(m : TelemedicineTypes.CallModality) : Text =
    switch m { case (#video) "video"; case (#voice) "voice"; case (#ivr) "ivr" };
  func dispatchTriggerText(t : AmbulanceTypes.DispatchTrigger) : Text =
    switch t { case (#patient) "patient"; case (#doctor) "doctor"; case (#caseHandler) "caseHandler" };
  func salesClientStatusText(s : ErpTypes.SalesClient) : Text =
    switch (s.status) { case (#prospective) "prospective"; case (#onboarded) "onboarded"; case (#churned) "churned" };
  func kraFilingStatusText(k : ErpTypes.KRATaxFiling) : Text =
    switch (k.status) { case (#draft) "draft"; case (#filed) "filed"; case (#paid) "paid" };
  func optFloat(f : ?Float) : Float = switch f { case null 0.0; case (?v) v };
  func staffRoleText(r : Common.StaffRole) : Text =
    switch r { case (#caseHandler) "caseHandler"; case (#ceo) "ceo"; case (#hr) "hr"; case (#accountant) "accountant"; case (#marketing) "marketing"; case (#sales) "sales"; case (#admin) "admin" };
  func staffRegistrationStatusText(s : RegistrationTypes.StaffRegistrationStatus) : Text =
    switch s { case (#pending) "pending"; case (#approved) "approved"; case (#rejected) "rejected" };
  func staffApprovalActionText(a : StaffApprovalAuditTypes.StaffApprovalAction) : Text =
    switch a { case (#approve) "approve"; case (#reject) "reject"; case (#revoke) "revoke" };
  func chatCategoryText(c : ChatTypes.ChatCategory) : Text =
    switch c { case (#registration) "registration"; case (#billing) "billing"; case (#dispatch) "dispatch"; case (#general) "general" };
  func chatAuthorText(a : ChatTypes.ChatAuthor) : Text =
    switch a { case (#customer) "customer"; case (#staff) "staff" };
  func masterRoleText(r : AuthRegistrationTypes.MasterRole) : Text =
    switch r { case (#member) "member"; case (#driver) "driver"; case (#admin) "admin"; case (#customerService) "customerService" };
  func credentialKindText(k : AuthCredentialsTypes.CredentialKind) : Text =
    switch k { case (#member) "member"; case (#provider) "provider"; case (#staff) "staff" };
  func dispatchStatusEventStatusText(s : AmbulanceTypes.DispatchStatus) : Text =
    dispatchStatusText(s);
  func billLineKindText(k : AmbulanceBillingTypes.BillLineKind) : Text =
    switch k { case (#baseFare) "baseFare"; case (#distance) "distance"; case (#nightSurcharge) "nightSurcharge"; case (#emergencySurcharge) "emergencySurcharge"; case (#waitingSurcharge) "waitingSurcharge" };
  func paymentStatusText(s : AmbulanceBillingTypes.PaymentStatus) : Text =
    switch s { case (#pending) "pending"; case (#partial) "partial"; case (#paid) "paid" };
  // --- SHA HIE / compliance variant encoders ---
  func consentPurposeText(p : ComplianceTypes.ConsentPurpose) : Text =
    switch p { case (#claimsSubmission) "claimsSubmission"; case (#sharedHealthRecord) "sharedHealthRecord"; case (#research) "research" };
  func consentStatusText(s : ComplianceTypes.ConsentStatus) : Text =
    switch s { case (#granted) "granted"; case (#revoked) "revoked"; case (#expired) "expired" };
  func auditActionText(a : ComplianceTypes.AuditAction) : Text =
    switch a {
      case (#consentGrant) "consentGrant";
      case (#consentRevoke) "consentRevoke";
      case (#registryLookup) "registryLookup";
      case (#claimSubmission) "claimSubmission";
      case (#claimStatusPoll) "claimStatusPoll";
      case (#eligibilityCheck) "eligibilityCheck";
      case (#preauthSubmission) "preauthSubmission";
      case (#credentialAccess) "credentialAccess";
      case (#dataSubjectAccess) "dataSubjectAccess";
    };
  func auditOutcomeText(o : ComplianceTypes.AuditOutcome) : Text =
    switch o { case (#success) "success"; case (#failure) "failure"; case (#denied) "denied" };
  func dsarStatusText(s : ComplianceTypes.DSARStatus) : Text =
    switch s { case (#pending) "pending"; case (#fulfilled) "fulfilled"; case (#denied) "denied" };
  func hieEnvironmentText(e : HieTypes.HieEnvironment) : Text =
    switch e { case (#sandbox) "sandbox"; case (#uat) "uat"; case (#production) "production" };
  func shaSchemeText(s : ShaClaimsTypes.ShaScheme) : Text =
    switch s { case (#SHIF) "SHIF"; case (#ECCIF) "ECCIF"; case (#PHCF) "PHCF"; case (#POMF) "POMF"; case (#ECDF) "ECDF" };
  func eligibilityStatusText(s : ShaClaimsTypes.EligibilityStatus) : Text =
    switch s { case (#eligible) "eligible"; case (#notEligible) "notEligible"; case (#pending) "pending"; case (#expired) "expired" };
  func claimTypeText(t : ShaClaimsTypes.ClaimType) : Text =
    switch t { case (#preauthorization) "preauthorization"; case (#institutional) "institutional"; case (#professional) "professional" };
  func claimStatusText(s : ShaClaimsTypes.ClaimStatus) : Text =
    switch s {
      case (#draft) "draft";
      case (#queued) "queued";
      case (#submitted) "submitted";
      case (#acknowledged) "acknowledged";
      case (#inReview) "inReview";
      case (#clinicalReview) "clinicalReview";
      case (#approved) "approved";
      case (#rejected) "rejected";
      case (#sentForPayment) "sentForPayment";
      case (#sentForPaymentProcessing) "sentForPaymentProcessing";
      case (#sentForSurveillance) "sentForSurveillance";
      case (#paymentCompleted) "paymentCompleted";
      case (#paymentDeclined) "paymentDeclined";
    };
  // --- SHA Configuration Panel + gap-funding + data-mapping variant encoders ---
  func shaConfigEnvironmentText(e : ShaClaimsTypes.ShaConfigEnvironment) : Text =
    switch e { case (#sandbox) "sandbox"; case (#production) "production" };
  func eligibilityCacheSourceText(s : ShaClaimsTypes.EligibilityCacheSource) : Text =
    switch s { case (#cache) "cache"; case (#live) "live" };
  func adjudicationStatusText(s : ShaClaimsTypes.AdjudicationStatus) : Text =
    switch s { case (#fullApproval) "fullApproval"; case (#partialApproval) "partialApproval"; case (#rejection) "rejection" };
  func dataMappingTransformTypeText(t : ShaClaimsTypes.DataMappingTransformType) : Text =
    switch t { case (#direct) "direct"; case (#mapCode) "mapCode"; case (#concat) "concat" };
  func connectionTestStatusText(s : ShaClaimsTypes.ConnectionTestResult) : Text =
    switch (s.status) { case (#connected) "connected"; case (#invalidCredentials) "invalidCredentials"; case (#endpointUnreachable) "endpointUnreachable" };
  // Per-table authorization for the cachedEligibility OQL entity: the patient
  // (resolved via patientsByPrincipal) sees only their own eligibility cache
  // rows, admins (AccessControl.isAdmin) see every row. The owner column
  // (patientId) arrives as #nat(patientId). Mirrors the access rule already
  // enforced by the lib/mixin (getEligibility, verifyEligibility) so OQL
  // scoping matches the shared-function authorization exactly.
  func canSeeCachedEligibility(caller : Principal, owner : OQL.Value) : Bool =
    AccessControl.isAdmin(accessControlState, caller) or
    (switch (patientsByPrincipal.get(caller)) {
       case null false;
       case (?pid) owner == #nat(pid);
     });
  // --- Settlement domain variant encoders ---
  func settlementOperationText(o : SettlementTypes.OperationType) : Text =
    switch o { case (#deposit) "deposit"; case (#pull) "pull"; case (#payOut) "payOut"; case (#topUp) "topUp"; case (#allowanceGrant) "allowanceGrant"; case (#allowanceRevoke) "allowanceRevoke" };
  func settlementOutcomeText(o : SettlementTypes.SettlementOutcome) : Text =
    switch o { case (#success) "success"; case (#failed) "failed"; case (#pending) "pending" };
  func allowanceScheduleText(s : SettlementTypes.AllowanceSchedule) : Text =
    switch s { case (#weekly) "weekly"; case (#monthly) "monthly"; case (#oneTime) "oneTime" };
  func allowanceStatusText(s : SettlementTypes.AllowanceStatus) : Text =
    switch s { case (#active) "active"; case (#revoked) "revoked"; case (#lapsed) "lapsed" };
  func settlementAssetTypeText(t : SettlementTypes.SettlementAssetType) : Text =
    switch t { case (#placeholder) "placeholder"; case (#stablecoin) "stablecoin" };
  func blobText(b : ?Blob) : Text =
    switch b { case null ""; case (?v) debug_show (v) };
  // --- DHA/AfyaLink domain variant encoders ---
  func dhaAuthMethodText(m : DhaAfyalinkTypes.DhaAuthMethod) : Text =
    switch m { case (#tokenAuth) "tokenAuth"; case (#basicAuth) "basicAuth" };
  // --- Facility onboarding domain variant encoders ---
  func facilityAdapterModeText(m : FacilityOnboardingTypes.AdapterMode) : Text =
    switch m { case (#directFhir) "directFhir"; case (#portalMode) "portalMode"; case (#prebuiltConnector) "prebuiltConnector" };
  func facilityConnectorPresetText(p : ?FacilityOnboardingTypes.ConnectorPreset) : Text =
    switch p { case null ""; case (?v) switch v { case (#openmrs) "openmrs"; case (#kehmis) "kehmis"; case (#smartApplications) "smartApplications"; case (#custom) "custom" } };
  func facilityConnectionStatusText(s : FacilityOnboardingTypes.ConnectionStatus) : Text =
    switch s { case (#connected) "connected"; case (#disconnected) "disconnected"; case (#unverified) "unverified" };
  // --- Developer-feedback domain variant encoders ---
  func feedbackCategoryText(c : DeveloperFeedbackTypes.FeedbackCategory) : Text =
    switch c { case (#uiUx) "uiUx"; case (#logicBug) "logicBug"; case (#shaClaimFailure) "shaClaimFailure"; case (#speed) "speed"; case (#other) "other" };
  func feedbackStatusText(s : DeveloperFeedbackTypes.FeedbackStatus) : Text =
    switch s { case (#pending) "pending"; case (#reviewed) "reviewed"; case (#approved) "approved"; case (#dismissed) "dismissed" };
  func noteCategoryText(c : DeveloperFeedbackTypes.NoteCategory) : Text =
    switch c { case (#bug) "bug"; case (#flowCorrection) "flowCorrection"; case (#enhancement) "enhancement"; case (#integration) "integration" };
  // --- SEO content domain variant encoder ---
  func seoCategoryText(c : SeoContentTypes.ArticleCategory) : Text =
    switch c { case (#hospitalEmergency) "hospitalEmergency"; case (#shaFunding) "shaFunding"; case (#telemedicineTriage) "telemedicineTriage"; case (#pharmacyDiagnostics) "pharmacyDiagnostics"; case (#patientGuide) "patientGuide" };
  // --- Data Vault, Triage Tokenization & Compliance Content domain variant encoder ---
  func complianceDocCategoryText(c : DataVaultTriageComplianceTypes.ComplianceDocCategory) : Text =
    switch c { case (#dpa2019) "dpa2019"; case (#digitalHealthAct2023) "digitalHealthAct2023"; case (#shaPrivacy) "shaPrivacy"; case (#aiTriageGovernance) "aiTriageGovernance" };
  // --- Marketing Hub domain variant encoders ---
  func socialPlatformText(p : MarketingHubTypes.SocialPlatform) : Text =
    switch p { case (#twitter) "twitter"; case (#facebook) "facebook"; case (#linkedin) "linkedin" };
  func socialPostStatusText(s : MarketingHubTypes.SocialPostStatus) : Text =
    switch s { case (#draft) "draft"; case (#scheduled) "scheduled"; case (#published) "published" };
  func darajaEnvironmentText(e : MarketingHubTypes.DarajaEnvironment) : Text =
    switch e { case (#sandbox) "sandbox"; case (#production) "production" };
  // --- M-Pesa Daraja Ratiba + receipt variant encoders ---
  func ratibaEventTypeText(t : MarketingHubTypes.RatibaEventType) : Text =
    switch t {
      case (#creationSuccess) "creationSuccess";
      case (#creationFailure) "creationFailure";
      case (#renewalSuccess) "renewalSuccess";
      case (#renewalFailure) "renewalFailure";
      case (#cancellation) "cancellation";
      case (#unknown) "unknown";
    };
  func receiptSourceText(s : { #confirmation; #ratiba; #stkCallback }) : Text =
    switch s { case (#confirmation) "confirmation"; case (#ratiba) "ratiba"; case (#stkCallback) "stkCallback" };
  func standingOrderStatusText(s : MarketingHubTypes.StandingOrderStatus) : Text =
    switch s {
      case (#active) "active";
      case (#paused) "paused";
      case (#cancelled) "cancelled";
      case (#declined) "declined";
      case (#fallbackStk) "fallbackStk";
    };
  // --- Referrals domain variant encoders ---
  func referralPriorityText(p : ReferralTypes.ReferralPriority) : Text =
    switch p { case (#routine) "routine"; case (#urgent) "urgent"; case (#emergency) "emergency" };
  func referralStatusText(s : ReferralTypes.ReferralStatus) : Text =
    switch s { case (#pending) "pending"; case (#accepted) "accepted"; case (#declined) "declined"; case (#completed) "completed" };
  // --- Doctor reviews domain variant encoders ---
  // (DoctorReview carries only primitive fields: id, doctorId, memberId,
  // rating : Nat8, reviewText, consultationId, createdAt — no variants.)
  // --- Doctor scheduling domain variant encoders ---
  func slotStatusText(s : DoctorSchedulingTypes.SlotStatus) : Text =
    switch s { case (#open) "open"; case (#booked) "booked"; case (#completed) "completed" };
  func appointmentStatusText(s : DoctorSchedulingTypes.AppointmentStatus) : Text =
    switch s { case (#requested) "requested"; case (#confirmed) "confirmed"; case (#cancelled) "cancelled" };
  // --- Session management domain variant encoders ---
  func sessionEventTypeText(e : SessionManagementTypes.SessionEventType) : Text =
    switch e { case (#login) "login"; case (#logout) "logout"; case (#refresh) "refresh"; case (#revoke) "revoke" };
  // --- Notifications domain variant encoders ---
  func notificationChannelText(c : NotificationTypes.NotificationChannel) : Text =
    switch c { case (#email) "email"; case (#sms) "sms" };
  func notificationStatusText(s : NotificationTypes.NotificationStatus) : Text =
    switch s { case (#queued) "queued"; case (#sent) "sent"; case (#failed) "failed" };
  // --- Pre-authorization domain variant encoders ---
  func preAuthProcedureTypeText(t : PreAuthTypes.PreAuthProcedureType) : Text =
    switch t { case (#investigation) "investigation"; case (#surgery) "surgery"; case (#admission) "admission" };
  func preAuthStatusText(s : PreAuthTypes.PreAuthStatus) : Text =
    switch s { case (#pending) "pending"; case (#approved) "approved"; case (#denied) "denied" };
  // Per-table authorization for the facilityOnboardings OQL entity: the
  // owner (onboardedBy) sees their own rows, admins (AccessControl.isAdmin)
  // see every row. The owner column arrives as #text(principal.toText()).
  // Mirrors the access rule already enforced by the lib/mixin (getFacilityOnboarding,
  // updateFacilityEndpoints, testConnection) so OQL scoping matches the
  // shared-function authorization exactly.
  func canSeeFacilityOnboarding(caller : Principal, owner : OQL.Value) : Bool =
    AccessControl.isAdmin(accessControlState, caller) or owner == #text(caller.toText());

  include Expose({
    entities = [
      patients.toEntityManual("patient", "Patient", "id")
        .payload("id", func p = p.id)
        .payload("principal", func p = principalText(p.principal))
        .payload("phone", func p = p.phone)
        .payload("name", func p = p.name)
        .payload("nationalId", func p = optText(p.nationalId))
        .payload("passportNumber", func p = optText(p.passportNumber))
        .payload("dependentsCount", func p = p.dependents.size())
        .payload("shaMemberNumber", func p { switch (p.sha) { case null ""; case (?s) s.memberNumber } })
        .payload("shaCoverLimitKES", func p { switch (p.sha) { case null 0; case (?s) s.coverLimitKES } })
        .payload("shaVerified", func p { switch (p.sha) { case null false; case (?s) s.verified } })
        .payload("onboardingPhase", func p = onboardingPhaseText(p.onboardingPhase))
        // --- Patient profile photo (object-storage reference + facial embedding) ---
        // hasPhoto is a Bool flag so the Data Intelligence agent can answer
        // "which patients have a profile photo" without traversing the
        // nested ?PhotoMetadata. photoContentType / photoFilename /
        // photoCapturedAt expose the metadata fields that render the photo
        // on the patient ID badge, profile view, and hospital encounter
        // summaries. The blob bytes themselves are NOT surfaced (they live
        // off-chain via the object-storage extension); only the metadata
        // needed for display and the embeddingsCount for facial-recognition
        // coverage questions are exposed. photoMetadata is the canonical
        // presence signal — hasPhoto is its queryable mirror.
        .payload("hasPhoto", func p { p.photoMetadata != null })
        .payload("photoContentType", func p { switch (p.photoMetadata) { case null ""; case (?m) m.contentType } })
        .payload("photoFilename", func p { switch (p.photoMetadata) { case null ""; case (?m) m.filename } })
        .payload("photoCapturedAt", func p { switch (p.photoMetadata) { case null 0; case (?m) m.capturedAt } })
        .payload("photoEmbeddingsCount", func p = p.photoEmbeddings.size())
        .payload("createdAt", func p = p.createdAt)
        .payload("updatedAt", func p = p.updatedAt)
        .ownedBy("principal")
        .controllerOrScoped()
        .build(),
      doctors.toEntityManual("doctor", "Doctor", "id")
        .payload("id", func d = d.id)
        .payload("principal", func d = optPrincipalText(d.principal))
        .payload("name", func d = d.name)
        .payload("registrationNumber", func d = d.registrationNumber)
        .payload("hospitalId", func d = d.hospitalId)
        .edge("hospitalId", "hospital")
        .payload("branchName", func d = optText(d.branchName))
        .payload("hospitalIdsCount", func d = d.hospitalIds.size())
        .payload("region", func d = d.region)
        .payload("specialization", func d = d.specialization)
        .payload("shaPuid", func d = optText(d.shaPuid))
        .payload("verificationStatus", func d = verificationStatusText(d.verificationStatus))
        .payload("createdAt", func d = d.createdAt)
        .payload("isOnline", func d { switch (d.availability) { case null false; case (?a) a.isOnline } })
        .payload("currentCallCount", func d { switch (d.availability) { case null 0; case (?a) a.currentCallCount } })
        .public_()
        .build(),
      // --- Doctor-hospital attachments (multi-hospital model, public) ---
      // The attachments map is keyed by the composite AttachmentKey
      // {doctorId, hospitalId}, so the row identity lives in the key, not a
      // single field on the value. Use OQL.Entity.manual over .entries() and
      // synthesize a composite Text primary key "doctorId:hospitalId" so each
      // (doctor, hospital) pair is its own queryable row. Both doctorId and
      // hospitalId are promoted as payloads + edges so queries can traverse
      // "attachment.doctorId.name" and "attachment.hospitalId.name". The
      // status field is encoded via verificationStatusText (AttachmentStatus
      // is an alias for Common.VerificationStatus). Public-readable to mirror
      // the listDoctors / listDoctorAttachments shared functions, which are
      // already public (no caller auth). branchName is the optional branch
      // within the hospital the doctor is attached to.
      OQL.Entity.manual<(TelemedicineLib.AttachmentKey, AttachmentTypes.DoctorHospitalAttachment)>(
        "doctorHospitalAttachment",
        func() = attachments.entries(),
        "DoctorHospitalAttachment",
        "key",
      )
        .payload("key", func((k, _)) = k.doctorId.toText() # ":" # k.hospitalId.toText())
        .payload("doctorId", func((k, _)) = k.doctorId)
        .edge("doctorId", "doctor")
        .payload("hospitalId", func((k, _)) = k.hospitalId)
        .edge("hospitalId", "hospital")
        .payload("branchName", func((_, v)) = optText(v.branchName))
        .payload("status", func((_, v)) = verificationStatusText(v.status))
        .payload("attachedAt", func((_, v)) = v.attachedAt)
        .public_()
        .build(),
      ambulances.toEntityManual("ambulance", "Ambulance", "id")
        .payload("id", func a = a.id)
        .payload("unitId", func a = a.unitId)
        .payload("driverName", func a = a.driverName)
        .payload("attendantName", func a = a.attendantName)
        .payload("registrationPlate", func a = a.registrationPlate)
        .payload("currentLocationLatE7", func a = optGeoLat(a.currentLocation))
        .payload("currentLocationLngE7", func a = optGeoLng(a.currentLocation))
        .payload("hasLiveLocation", func a { switch (a.currentLocation) { case null false; case (?_) true } })
        .payload("homeRegion", func a = a.homeRegion)
        .payload("status", func a = ambulanceStatusText(a.status))
        .payload("createdAt", func a = a.createdAt)
        .public_()
        .build(),
      pharmacies.toEntityManual("pharmacy", "Pharmacy", "id")
        .payload("id", func p = p.id)
        .payload("name", func p = p.name)
        .payload("registrationNumber", func p = p.registrationNumber)
        .payload("region", func p = p.region)
        .payload("gpsLatE7", func p = optGeoLat(p.gps))
        .payload("gpsLngE7", func p = optGeoLng(p.gps))
        .payload("phone", func p = p.phone)
        .payload("open24Hours", func p = p.open24Hours)
        .payload("lateNight", func p = p.lateNight)
        .payload("shaPharmacyId", func p = optText(p.shaPharmacyId))
        .payload("verificationStatus", func p = verificationStatusText(p.verificationStatus))
        .payload("createdAt", func p = p.createdAt)
        .public_()
        .build(),
      hospitals.toEntityManual("hospital", "Hospital", "id")
        .payload("id", func h = h.id)
        .payload("name", func h = h.name)
        .payload("region", func h = h.region)
        .payload("gpsLatE7", func h = optGeoLat(h.gps))
        .payload("gpsLngE7", func h = optGeoLng(h.gps))
        .payload("registrationNumber", func h = h.registrationNumber)
        .payload("branchesCount", func h = h.branches.size())
        .payload("shaFid", func h = optText(h.shaFid))
        .payload("verificationStatus", func h = verificationStatusText(h.verificationStatus))
        .payload("createdAt", func h = h.createdAt)
        .public_()
        .build(),
      hospitalizations.toEntityManual("hospitalization", "Hospitalization", "id")
        .payload("id", func h = h.id)
        .payload("patientId", func h = h.patientId)
        .payload("hospitalId", func h = h.hospitalId)
        .payload("caseId", func h = optNat(h.caseId))
        .payload("status", func h = hospitalizationStatusText(h.status))
        .payload("proceduresCount", func h = h.procedures.size())
        .payload("lineItemsCount", func h = h.lineItems.size())
        .payload("totalBilledKES", func h = h.totalBilledKES)
        .payload("shaCoveredKES", func h = h.shaCoveredKES)
        .payload("privateInsuranceApprovedKES", func h = h.privateInsuranceApprovedKES)
        .payload("patientOwesKES", func h = h.patientOwesKES)
        .payload("admittedAt", func h = h.admittedAt)
        .payload("dischargedAt", func h = optNat(h.dischargedAt))
        .controllerOnly()
        .build(),
      campaigns.toEntityManual("campaign", "CrowdfundingCampaign", "id")
        .payload("id", func c = c.id)
        .payload("hospitalizationId", func c = c.hospitalizationId)
        .payload("patientId", func c = c.patientId)
        .payload("title", func c = c.title)
        .payload("description", func c = c.description)
        .payload("goalKES", func c = c.goalKES)
        .payload("raisedKES", func c = c.raisedKES)
        .payload("status", func c = campaignStatusText(c.status))
        .payload("isPublic", func c = c.isPublic)
        .payload("consent", func c = c.consent)
        .payload("stripePaymentLink", func c = c.stripePaymentLink)
        .payload("createdAt", func c = c.createdAt)
        .payload("closedAt", func c = optNat(c.closedAt))
        .public_()
        .build(),
      cases.toEntityManual("case", "Case", "id")
        .payload("id", func c = c.id)
        .payload("patientId", func c = c.patientId)
        .payload("caseHandlerId", func c = optPrincipalText(c.caseHandlerId))
        .payload("doctorId", func c = optNat(c.doctorId))
        .payload("ambulanceId", func c = optNat(c.ambulanceId))
        .payload("triageSessionId", func c = optNat(c.triageSessionId))
        .payload("status", func c = caseStatusText(c.status))
        .payload("summary", func c = c.summary)
        .payload("createdAt", func c = c.createdAt)
        .payload("updatedAt", func c = c.updatedAt)
        .payload("closedAt", func c = optNat(c.closedAt))
        .controllerOnly()
        .build(),
      employees.toEntityManual("employee", "Employee", "id")
        .payload("id", func e = e.id)
        .payload("principal", func e = optPrincipalText(e.principal))
        .payload("name", func e = e.name)
        .payload("email", func e = e.email)
        .payload("role", func e = healthcareRoleText(e.role))
        .payload("department", func e = e.department)
        .payload("salaryKES", func e = e.salaryKES)
        .payload("active", func e = e.active)
        .payload("hiredAt", func e = e.hiredAt)
        .controllerOnly()
        .build(),
      subscriptions.toEntityManual("subscription", "Subscription", "id")
        .payload("id", func s = s.id)
        .payload("patientId", func s = s.patientId)
        .payload("principal", func s = principalText(s.principal))
        .payload("status", func s = subscriptionStatusText(s.status))
        .payload("channel", func s = paymentChannelText(s.channel))
        .payload("stripeCustomerId", func s = optText(s.stripeCustomerId))
        .payload("stripeSubscriptionId", func s = optText(s.stripeSubscriptionId))
        .payload("currentPeriodStart", func s = s.currentPeriodStart)
        .payload("currentPeriodEnd", func s = s.currentPeriodEnd)
        .payload("createdAt", func s = s.createdAt)
        .payload("canceledAt", func s = optNat(s.canceledAt))
        .payload("lastPromptedAt", func s = optNat(s.lastPromptedAt))
        .payload("daysPastDue", func s = s.daysPastDue)
        .ownedBy("principal")
        .controllerOrScoped()
        .build(),
      // --- Triage sessions: patient journey data, controller-only (no Principal field) ---
      triageSessions.toEntityManual("triageSession", "TriageSession", "id")
        .payload("id", func t = t.id)
        .payload("patientId", func t = t.patientId)
        .payload("language", func t = languageText(t.language))
        .payload("stepsCount", func t = t.steps.size())
        .payload("severity", func t { switch (t.severity) { case null ""; case (?s) severityText(s) } })
        .payload("disclaimerAcknowledged", func t = t.disclaimerAcknowledged)
        .payload("startedAt", func t = t.startedAt)
        .payload("completedAt", func t = optNat(t.completedAt))
        .payload("escalated", func t = t.escalated)
        .payload("diagnosisSeverity", func t { switch (t.diagnosis) { case null ""; case (?d) severityTierText(d.severity) } })
        .payload("diagnosisRecommendation", func t { switch (t.diagnosis) { case null ""; case (?d) d.recommendation } })
        .payload("diagnosisConditionsCount", func t { switch (t.diagnosis) { case null 0; case (?d) d.conditions.size() } })
        .payload("diagnosisRedFlagsCount", func t { switch (t.diagnosis) { case null 0; case (?d) d.redFlags.size() } })
        .payload("diagnosisGeneratedAt", func t { switch (t.diagnosis) { case null 0; case (?d) d.generatedAt } })
        .controllerOnly()
        .build(),
      // --- Telemedicine calls: controller-only (vitals captured at this stage) ---
      calls.toEntityManual("telemedicineCall", "TelemedicineCall", "id")
        .payload("id", func c = c.id)
        .payload("patientId", func c = c.patientId)
        .payload("doctorId", func c = c.doctorId)
        .payload("triageSessionId", func c = optNat(c.triageSessionId))
        .payload("modality", func c = callModalityText(c.modality))
        .payload("startedAt", func c = c.startedAt)
        .payload("endedAt", func c = optNat(c.endedAt))
        .payload("notes", func c = c.notes)
        .payload("diagnosisSummary", func c = optText(c.diagnosisSummary))
        .payload("temperatureC", func c { switch (c.vitals) { case null 0.0; case (?v) optFloat(v.temperatureC) } })
        .payload("heartRateBpm", func c { switch (c.vitals) { case null 0; case (?v) optNat(v.heartRateBpm) } })
        .payload("heightCm", func c { switch (c.vitals) { case null 0.0; case (?v) optFloat(v.heightCm) } })
        .payload("weightKg", func c { switch (c.vitals) { case null 0.0; case (?v) optFloat(v.weightKg) } })
        .payload("systolicMmHg", func c { switch (c.vitals) { case null 0.0; case (?v) optFloat(v.systolicMmHg) } })
        .payload("diastolicMmHg", func c { switch (c.vitals) { case null 0.0; case (?v) optFloat(v.diastolicMmHg) } })
        .controllerOnly()
        .build(),
      // --- Prescriptions: controller-only ---
      prescriptions.toEntityManual("prescription", "Prescription", "id")
        .payload("id", func p = p.id)
        .payload("callId", func p = p.callId)
        .payload("patientId", func p = p.patientId)
        .payload("doctorId", func p = p.doctorId)
        .payload("medication", func p = p.medication)
        .payload("dosage", func p = p.dosage)
        .payload("instructions", func p = p.instructions)
        .payload("createdAt", func p = p.createdAt)
        .controllerOnly()
        .build(),
      // --- Escalation requests: controller-only ---
      escalations.toEntityManual("escalation", "EscalationRequest", "id")
        .payload("id", func e = e.id)
        .payload("triageSessionId", func e = e.triageSessionId)
        .payload("patientId", func e = e.patientId)
        .payload("doctorId", func e = optNat(e.doctorId))
        .payload("reason", func e = e.reason)
        .payload("timestamp", func e = e.timestamp)
        .payload("resolved", func e = e.resolved)
        .controllerOnly()
        .build(),
      // --- Ambulance dispatches: controller-only ---
      dispatches.toEntityManual("ambulanceDispatch", "AmbulanceDispatch", "id")
        .payload("id", func d = d.id)
        .payload("trackingCode", func d = d.trackingCode)
        .payload("assignedAmbulanceId", func d = optNat(d.assignedAmbulanceId))
        .payload("autoAssigned", func d = d.autoAssigned)
        .payload("patientId", func d = d.patientId)
        .payload("pickupLatE7", func d = geoLat(d.pickupLocation))
        .payload("pickupLngE7", func d = geoLng(d.pickupLocation))
        .payload("destinationHospitalId", func d = optNat(d.destinationHospitalId))
        .payload("trigger", func d = dispatchTriggerText(d.trigger))
        .payload("caseSeverity", func d = caseSeverityText(d.caseSeverity))
        .payload("nearbyRadiusMeters", func d = d.nearbyRadiusMeters)
        .payload("temperatureC", func d = optFloat(d.vitals.temperatureC))
        .payload("heartRateBpm", func d = optNat(d.vitals.heartRateBpm))
        .payload("heightCm", func d = optFloat(d.vitals.heightCm))
        .payload("weightKg", func d = optFloat(d.vitals.weightKg))
        .payload("treatmentNeeds", func d = d.treatmentNeeds)
        .payload("specializedCare", func d = d.specializedCare)
        .payload("etaMinutes", func d = optNat(d.etaMinutes))
        .payload("status", func d = dispatchStatusText(d.status))
        .payload("broadcastedAt", func d = d.broadcastedAt)
        .payload("acceptDeadline", func d = d.acceptDeadline)
        .payload("acceptedAt", func d = optNat(d.acceptedAt))
        .payload("completedAt", func d = optNat(d.completedAt))
        .payload("routePointsCount", func d = d.routePoints.size())
        .payload("currentRouteIndex", func d = d.currentRouteIndex)
        .payload("lastUpdatedAt", func d = optNat(d.lastUpdatedAt))
        .controllerOnly()
        .build(),
      // --- Pre-admission notifications: controller-only ---
      preAdmissions.toEntityManual("preAdmission", "PreAdmissionNotification", "id")
        .payload("id", func p = p.id)
        .payload("ambulanceId", func p = p.ambulanceId)
        .payload("patientId", func p = p.patientId)
        .payload("hospitalId", func p = p.hospitalId)
        .payload("temperatureC", func p = optFloat(p.vitals.temperatureC))
        .payload("heartRateBpm", func p = optNat(p.vitals.heartRateBpm))
        .payload("heightCm", func p = optFloat(p.vitals.heightCm))
        .payload("weightKg", func p = optFloat(p.vitals.weightKg))
        .payload("etaMinutes", func p = optNat(p.etaMinutes))
        .payload("treatmentNeeds", func p = p.treatmentNeeds)
        .payload("specializedCare", func p = p.specializedCare)
        .payload("timestamp", func p = p.timestamp)
        .controllerOnly()
        .build(),
      // --- Bed availability board: public (operational status for emergency routing) ---
      bedBoard.toEntityManual("bedAvailability", "BedAvailability", "hospitalId")
        .payload("hospitalId", func b = b.hospitalId)
        .payload("totalBeds", func b = b.totalBeds)
        .payload("availableBeds", func b = b.availableBeds)
        .payload("icuAvailable", func b = b.icuAvailable)
        .payload("lastUpdated", func b = b.lastUpdated)
        .public_()
        .build(),
      // --- Pharmacy allocations: controller-only ---
      pharmacyAllocations.toEntityManual("pharmacyAllocation", "PharmacyAllocation", "id")
        .payload("id", func a = a.id)
        .payload("prescriptionId", func a = a.prescriptionId)
        .payload("pharmacyId", func a = a.pharmacyId)
        .payload("patientId", func a = a.patientId)
        .payload("distanceMeters", func a = a.distanceMeters)
        .payload("allocatedAt", func a = a.allocatedAt)
        .payload("fulfilled", func a = a.fulfilled)
        .controllerOnly()
        .build(),
      // --- Pharmacy dispenses / billing records: controller-only ---
      // Each dispense auto-builds an SHA claim with the pharmacy as the
      // billing organization. claimRef links back to the created SHA claim
      // once the billing flow has run.
      pharmacyDispenses.toEntityManual("pharmacyDispense", "PharmacyDispense", "id")
        .payload("id", func d = d.id)
        .payload("pharmacyId", func d = d.pharmacyId)
        .payload("patientId", func d = d.patientId)
        .payload("medicationName", func d = d.medicationName)
        .payload("shaInterventionCode", func d = d.shaInterventionCode)
        .payload("quantity", func d = d.quantity)
        .payload("billedKES", func d = d.billedKES)
        .payload("claimRef", func d = optText(d.claimRef))
        .payload("dispensedAt", func d = d.dispensedAt)
        .payload("servicedPeriodStart", func d = d.servicedPeriodStart)
        .payload("servicedPeriodEnd", func d = d.servicedPeriodEnd)
        .controllerOnly()
        .build(),
      // --- Crowdfunding contributions: public (campaign transparency) ---
      contributions.toEntityManual("contribution", "Contribution", "id")
        .payload("id", func c = c.id)
        .payload("campaignId", func c = c.campaignId)
        .payload("contributor", func c = optPrincipalText(c.contributor))
        .payload("amountKES", func c = c.amountKES)
        .payload("timestamp", func c = c.timestamp)
        .payload("message", func c = optText(c.message))
        .public_()
        .build(),
      // --- Case timeline events: controller-only ---
      caseEvents.toEntityManual("caseEvent", "CaseEvent", "id")
        .payload("id", func e = e.id)
        .payload("caseId", func e = e.caseId)
        .payload("timestamp", func e = e.timestamp)
        .payload("eventType", func e = e.eventType)
        .payload("description", func e = e.description)
        .payload("actorPrincipal", func e = optPrincipalText(e.actorPrincipal))
        .controllerOnly()
        .build(),
      // --- ERP: Payroll records (CEO/HR/Accountant only via controllerOnly) ---
      payroll.toEntityManual("payrollRecord", "PayrollRecord", "id")
        .payload("id", func p = p.id)
        .payload("employeeId", func p = p.employeeId)
        .payload("grossKES", func p = p.grossKES)
        .payload("deductionsKES", func p = p.deductionsKES)
        .payload("netKES", func p = p.netKES)
        .payload("period", func p = p.period)
        .payload("paidAt", func p = optNat(p.paidAt))
        .controllerOnly()
        .build(),
      // --- ERP: Benefits ---
      benefits.toEntityManual("benefit", "Benefit", "id")
        .payload("id", func b = b.id)
        .payload("employeeId", func b = b.employeeId)
        .payload("benefitType", func b = b.benefitType)
        .payload("description", func b = b.description)
        .payload("valueKES", func b = b.valueKES)
        .controllerOnly()
        .build(),
      // --- ERP: Performance reviews ---
      performanceReviews.toEntityManual("performanceReview", "PerformanceReview", "id")
        .payload("id", func r = r.id)
        .payload("employeeId", func r = r.employeeId)
        .payload("period", func r = r.period)
        .payload("rating", func r = r.rating)
        .payload("comments", func r = r.comments)
        .payload("reviewedAt", func r = r.reviewedAt)
        .controllerOnly()
        .build(),
      // --- ERP: Ledger entries ---
      ledger.toEntityManual("ledgerEntry", "LedgerEntry", "id")
        .payload("id", func l = l.id)
        .payload("account", func l = l.account)
        .payload("description", func l = l.description)
        .payload("debitKES", func l = l.debitKES)
        .payload("creditKES", func l = l.creditKES)
        .payload("timestamp", func l = l.timestamp)
        .controllerOnly()
        .build(),
      // --- ERP: Budgets ---
      budgets.toEntityManual("budget", "Budget", "id")
        .payload("id", func b = b.id)
        .payload("department", func b = b.department)
        .payload("period", func b = b.period)
        .payload("allocatedKES", func b = b.allocatedKES)
        .payload("spentKES", func b = b.spentKES)
        .controllerOnly()
        .build(),
      // --- ERP: Marketing campaigns ---
      marketingCampaigns.toEntityManual("marketingCampaign", "MarketingCampaign", "id")
        .payload("id", func m = m.id)
        .payload("name", func m = m.name)
        .payload("channel", func m = m.channel)
        .payload("budgetKES", func m = m.budgetKES)
        .payload("targetKES", func m = m.targetKES)
        .payload("realizedKES", func m = m.realizedKES)
        .payload("startDate", func m = m.startDate)
        .payload("endDate", func m = optNat(m.endDate))
        .controllerOnly()
        .build(),
      // --- ERP: Sales targets ---
      salesTargets.toEntityManual("salesTarget", "SalesTarget", "id")
        .payload("id", func s = s.id)
        .payload("employeeId", func s = s.employeeId)
        .payload("period", func s = s.period)
        .payload("quotaKES", func s = s.quotaKES)
        .payload("realizedKES", func s = s.realizedKES)
        .controllerOnly()
        .build(),
      // --- ERP: Sales clients ---
      salesClients.toEntityManual("salesClient", "SalesClient", "id")
        .payload("id", func s = s.id)
        .payload("name", func s = s.name)
        .payload("contact", func s = s.contact)
        .payload("region", func s = s.region)
        .payload("onboardedBy", func s = s.onboardedBy)
        .payload("status", func s = salesClientStatusText(s))
        .payload("createdAt", func s = s.createdAt)
        .controllerOnly()
        .build(),
      // --- ERP: KRA tax filings ---
      kraFilings.toEntityManual("kraFiling", "KRATaxFiling", "id")
        .payload("id", func k = k.id)
        .payload("period", func k = k.period)
        .payload("filingType", func k = k.filingType)
        .payload("amountKES", func k = k.amountKES)
        .payload("filedAt", func k = k.filedAt)
        .payload("status", func k = kraFilingStatusText(k))
        .controllerOnly()
        .build(),
      // --- Registration: staff registration requests (admin-only) ---
      staffRegistrationRequests.toEntityManual("staffRegistrationRequest", "StaffRegistrationRequest", "id")
        .payload("id", func r = r.id)
        .payload("principal", func r = optPrincipalText(r.principal))
        .payload("name", func r = r.name)
        .payload("phone", func r = r.phone)
        .payload("nationalId", func r = r.nationalId)
        .payload("staffRole", func r = staffRoleText(r.staffRole))
        .payload("status", func r = staffRegistrationStatusText(r.status))
        .payload("submittedAt", func r = r.submittedAt)
        .payload("reviewedBy", func r = optPrincipalText(r.reviewedBy))
        .payload("reviewedAt", func r = optNat(r.reviewedAt))
        .controllerOnly()
        .build(),
      // --- Staff-approval audit log (controller-only) ---
      // Tamper-evident audit trail for every staff-approval action
      // (approve / reject / revoke). Mirrors the compliance AuditLogEntry
      // OQL entity. Surfaced on the separate /admin/approval-audit page.
      // Controller-only — the audit trail is operational metadata for the
      // Data Intelligence agent and platform admins, not per-user data.
      staffApprovalAuditLog.toEntityManual("staffApprovalAuditEntry", "StaffApprovalAuditEntry", "id")
        .payload("id", func a = a.id)
        .payload("approverPrincipal", func a = a.approverPrincipal)
        .payload("approverName", func a = a.approverName)
        .payload("targetPrincipal", func a = a.targetPrincipal)
        .payload("targetName", func a = a.targetName)
        .payload("targetPhone", func a = a.targetPhone)
        .payload("staffRole", func a = staffRoleText(a.staffRole))
        .payload("action", func a = staffApprovalActionText(a.action))
        .payload("timestamp", func a = a.timestamp)
        .controllerOnly()
        .build(),
      // --- Chat: conversations (staff shared inbox) — controller-only ---
      chatConversations.toEntityManual("chatConversation", "ChatConversation", "id")
        .payload("id", func c = c.id)
        .payload("userPrincipal", func c = principalText(c.userPrincipal))
        .payload("userName", func c = c.userName)
        .payload("createdAt", func c = c.createdAt)
        .payload("lastMessageAt", func c = c.lastMessageAt)
        .payload("messagesCount", func c = c.messages.size())
        .controllerOnly()
        .build(),
      // --- Chat: individual messages — controller-only ---
      // Flattened from each conversation's messages array via a manual
      // iterator so each message is its own queryable row.
      OQL.Entity.manual<ChatTypes.ChatMessage>("chatMessage", func() {
        Array.flatten(
          chatConversations.values().toArray().map(
            func(c) = c.messages
          )
        ).vals()
      }, "ChatMessage", "id")
        .payload("id", func m = m.id)
        .payload("conversationId", func m = m.conversationId)
        .payload("author", func m = chatAuthorText(m.author))
        .payload("authorPrincipal", func m = principalText(m.authorPrincipal))
        .payload("authorName", func m = m.authorName)
        .payload("category", func m = chatCategoryText(m.category))
        .payload("body", func m = m.body)
        .payload("timestamp", func m = m.timestamp)
        .payload("readByCustomer", func m = m.readByCustomer)
        .controllerOnly()
        .build(),
      // --- Auth-registration: master role selections (controller-only) ---
      masterRoleSelections.toEntityManual("masterRoleSelection", "MasterRoleSelection", "principal")
        .payload("principal", func s = principalText(s.principal))
        .payload("activeRole", func s = masterRoleText(s.activeRole))
        .payload("selectedAt", func s = s.selectedAt)
        .controllerOnly()
        .build(),
      // --- Auth-credentials: member credentials (controller-only) ---
      // Keyed by phone. The passwordHash is intentionally NOT surfaced —
      // even controller-only OQL must not expose the derived credential.
      memberCredentials.toEntityManual("memberCredential", "MemberCredential", "phone")
        .payload("phone", func c = c.phone)
        .payload("nationalId", func c = c.nationalId)
        .payload("patientId", func c = c.patientId)
        .payload("credentialKind", func c = credentialKindText(c.credentialKind))
        .payload("createdAt", func c = c.createdAt)
        .payload("updatedAt", func c = c.updatedAt)
        .controllerOnly()
        .build(),
      // --- Auth-credentials: password reset tokens (admin-only via controllerOnly) ---
      // passwordResetTokens is the single-use reset-token table keyed by the
      // opaque token secret. The `token` field is a SECRET — it is the
      // single-use bearer presented by the caller to reset a member's
      // password. The token field is intentionally NOT surfaced via OQL (not
      // even as the primary key) so the reset secret can never leave the
      // canister through the Data Intelligence query path. The Map key (the
      // token) lives in the key, not a field on the value, so we use
      // OQL.Entity.manual over .entries() and synthesize a non-secret
      // composite primary key "phone:issuedAt" (unique per reset issuance)
      // so each reset token is its own queryable row without leaking the
      // secret. Only the non-secret metadata (phone, patientId, issuedAt,
      // expiresAt, consumed) is exposed so the agent can answer "which reset
      // tokens are pending", "which have expired", and "which have been
      // consumed" aggregate questions. Controller-only (admin-only) — reset
      // tokens are operational security metadata for the platform admin /
      // Data Intelligence agent, not per-user-readable.
      OQL.Entity.manual<(Text, AuthCredentialsTypes.ResetToken)>(
        "passwordResetToken",
        func() = passwordResetTokens.entries(),
        "ResetToken",
        "key",
      )
        .payload("key", func((_, t)) = t.phone # ":" # t.issuedAt.toText())
        .payload("phone", func((_, t)) = t.phone)
        .payload("patientId", func((_, t)) = t.patientId)
        .payload("issuedAt", func((_, t)) = t.issuedAt)
        .payload("expiresAt", func((_, t)) = t.expiresAt)
        .payload("consumed", func((_, t)) = t.consumed)
        .controllerOnly()
        .build(),
      // --- Ambulance dispatch status timeline events (controller-only) ---
      dispatchStatusEvents.toEntityManual("dispatchStatusEvent", "DispatchStatusEvent", "id")
        .payload("id", func e = e.id)
        .payload("dispatchId", func e = e.dispatchId)
        .payload("status", func e = dispatchStatusEventStatusText(e.status))
        .payload("timestamp", func e = e.timestamp)
        .payload("note", func e = e.note)
        .controllerOnly()
        .build(),
      // --- Ambulance billing: rate cards (controller-only) ---
      rateCards.toEntityManual("rateCard", "RateCard", "ambulanceId")
        .payload("ambulanceId", func r = r.ambulanceId)
        .payload("baseFareKES", func r = r.baseFareKES)
        .payload("perKilometerKES", func r = r.perKilometerKES)
        .payload("nightSurchargeKES", func r = optNat(r.surcharges.nightSurchargeKES))
        .payload("emergencySurchargeKES", func r = optNat(r.surcharges.emergencySurchargeKES))
        .payload("waitingSurchargeKES", func r = optNat(r.surcharges.waitingSurchargeKES))
        .payload("updatedAt", func r = r.updatedAt)
        .controllerOnly()
        .build(),
      // --- Ambulance billing: evacuation bills (controller-only) ---
      bills.toEntityManual("evacuationBill", "EvacuationBill", "id")
        .payload("id", func b = b.id)
        .payload("evacuationCode", func b = b.evacuationCode)
        .payload("dispatchId", func b = b.dispatchId)
        .payload("ambulanceId", func b = b.ambulanceId)
        .payload("patientId", func b = b.patientId)
        .payload("distanceMeters", func b = b.distanceMeters)
        .payload("lineItemsCount", func b = b.lineItems.size())
        .payload("totalKES", func b = b.totalKES)
        .payload("amountPaidKES", func b = b.amountPaidKES)
        .payload("paymentStatus", func b = paymentStatusText(b.paymentStatus))
        .payload("createdAt", func b = b.createdAt)
        .payload("updatedAt", func b = b.updatedAt)
        .controllerOnly()
        .build(),
      // --- Compliance: consent registry (controller-only) ---
      consents.toEntityManual("consent", "ConsentRecord", "id")
        .payload("id", func c = c.id)
        .payload("patientId", func c = c.patientId)
        .payload("purpose", func c = consentPurposeText(c.purpose))
        .payload("status", func c = consentStatusText(c.status))
        .payload("grantedAt", func c = c.grantedAt)
        .payload("revokedAt", func c = optNat(c.revokedAt))
        .payload("expiresAt", func c = optNat(c.expiresAt))
        .payload("consentVersion", func c = c.consentVersion)
        .payload("actorPrincipal", func c = c.actorPrincipal)
        .controllerOnly()
        .build(),
      // --- Compliance: audit log (controller-only) ---
      auditLog.toEntityManual("auditLogEntry", "AuditLogEntry", "id")
        .payload("id", func a = a.id)
        .payload("action", func a = auditActionText(a.action))
        .payload("actorPrincipal", func a = a.actorPrincipal)
        .payload("patientId", func a = optNat(a.patientId))
        .payload("purpose", func a { switch (a.purpose) { case null ""; case (?p) consentPurposeText(p) } })
        .payload("endpoint", func a = optText(a.endpoint))
        .payload("responseStatus", func a = optNat(a.responseStatus))
        .payload("outcome", func a = auditOutcomeText(a.outcome))
        .payload("timestamp", func a = a.timestamp)
        .payload("detail", func a = optText(a.detail))
        .controllerOnly()
        .build(),
      // --- Compliance: data-subject access requests (controller-only) ---
      dsars.toEntityManual("dsar", "DataSubjectAccessRequest", "id")
        .payload("id", func d = d.id)
        .payload("patientId", func d = d.patientId)
        .payload("requestedAt", func d = d.requestedAt)
        .payload("fulfilledAt", func d = optNat(d.fulfilledAt))
        .payload("status", func d = dsarStatusText(d.status))
        .controllerOnly()
        .build(),
      // --- HIE: credential vault (controller-only; secrets never surfaced) ---
      hieCredentials.toEntityManual("hieCredential", "HieCredentials", "environment")
        .payload("environment", func c = hieEnvironmentText(c.environment))
        .payload("clientId", func c = c.clientId)
        .payload("tokenUrl", func c = c.tokenUrl)
        .payload("apiBaseUrl", func c = c.apiBaseUrl)
        .payload("hasToken", func c { c.accessToken != null })
        .payload("tokenExpiresAt", func c = optNat(c.tokenExpiresAt))
        .payload("lastRefreshAt", func c = optNat(c.lastRefreshAt))
        .controllerOnly()
        .build(),
      // --- HIE: SHA intervention code mappings (controller-only) ---
      interventionCodes.toEntityManual("interventionCode", "InterventionCode", "id")
        .payload("id", func i = i.id)
        .payload("localServiceName", func i = i.localServiceName)
        .payload("shaCode", func i = i.shaCode)
        .payload("shaDescription", func i = i.shaDescription)
        .payload("preauthRequired", func i = i.preauthRequired)
        .payload("tariffKES", func i = i.tariffKES)
        .payload("category", func i = i.category)
        .controllerOnly()
        .build(),
      // --- HIE: ICD-11 code table (controller-only) ---
      // The ICD-11 code table is the reference dataset for triage diagnosis
      // coding and SHA claim diagnosis submission. Keyed by the ICD-11 code
      // Text. The code, display, chapter/block/category hierarchy, and the
      // isSelectable leaf flag are surfaced so the Data Intelligence agent
      // can answer "which ICD-11 codes are selectable", "how many codes are
      // in a chapter", and "what is the display text for a code" aggregate
      // questions. Controller-only — the code table is operational metadata
      // for the Data Intelligence agent and platform admins (the linear-scan
      // search is exposed via the existing searchIcd11 / validateIcd11Code
      // shared functions; an indexed prefix search is explicitly excluded by
      // the build contract).
      icd11Codes.toEntityManual("icd11Code", "Icd11Code", "code")
        .payload("code", func c = c.code)
        .payload("display", func c = c.display)
        .payload("chapter", func c = optText(c.chapter))
        .payload("block", func c = optText(c.block))
        .payload("category", func c = optText(c.category))
        .payload("isSelectable", func c = c.isSelectable)
        .controllerOnly()
        .build(),
      // --- SHA claims: claim records (admin/staff via controllerOnly) ---
      // gapFundingTrigger fields are flattened onto the claim row so the
      // Data Intelligence agent can answer "which claims have a funding gap"
      // and "what is the uncovered balance" without traversing the nested
      // ?GapFundingTrigger. The trigger is null until the auto-trigger fires
      // on partial adjudication or the patient manually requests gap funding.
      shaClaims.toEntityManual("shaClaim", "ShaClaim", "id")
        .payload("id", func c = c.id)
        .payload("claimReference", func c = c.claimReference)
        .payload("patientId", func c = c.patientId)
        .payload("hospitalId", func c = c.hospitalId)
        .payload("caseId", func c = optNat(c.caseId))
        .payload("hospitalizationId", func c = optNat(c.hospitalizationId))
        .payload("claimType", func c = claimTypeText(c.claimType))
        .payload("scheme", func c = shaSchemeText(c.scheme))
        .payload("diagnosesCount", func c = c.diagnoses.size())
        .payload("proceduresCount", func c = c.procedures.size())
        .payload("totalClaimedKES", func c = c.totalClaimedKES)
        .payload("status", func c = claimStatusText(c.status))
        .payload("statusHistoryCount", func c = c.statusHistory.size())
        .payload("hasFhirBundle", func c { c.fhirBundleJson != null })
        .payload("submissionResponse", func c = optText(c.submissionResponse))
        .payload("hieClaimId", func c = optText(c.hieClaimId))
        .payload("hasGapFundingTrigger", func c { c.gapFundingTrigger != null })
        .payload("gapFundingTotalCostKES", func c { switch (c.gapFundingTrigger) { case null 0; case (?g) g.totalCostKES } })
        .payload("gapFundingShaApprovedKES", func c { switch (c.gapFundingTrigger) { case null 0; case (?g) g.shaApprovedKES } })
        .payload("gapFundingFundingGapKES", func c { switch (c.gapFundingTrigger) { case null 0; case (?g) g.fundingGapKES } })
        .payload("gapFundingAutoCampaignId", func c { switch (c.gapFundingTrigger) { case null 0; case (?g) optNat(g.autoCreatedCampaignId) } })
        .payload("gapFundingManualRequested", func c { switch (c.gapFundingTrigger) { case null false; case (?g) g.manualRequested } })
        .payload("gapFundingTriggeredAt", func c { switch (c.gapFundingTrigger) { case null 0; case (?g) g.triggeredAt } })
        .payload("createdAt", func c = c.createdAt)
        .payload("updatedAt", func c = c.updatedAt)
        .payload("submittedAt", func c = optNat(c.submittedAt))
        .payload("submittedBy", func c = optText(c.submittedBy))
        .controllerOnly()
        .build(),
      // --- SHA claims: eligibility cache (controller-only) ---
      eligibilityCache.toEntityManual("eligibilityResult", "EligibilityResult", "patientId")
        .payload("patientId", func e = e.patientId)
        .payload("scheme", func e = shaSchemeText(e.scheme))
        .payload("status", func e = eligibilityStatusText(e.status))
        .payload("coverLimitKES", func e = e.coverLimitKES)
        .payload("remainingLimitKES", func e = e.remainingLimitKES)
        .payload("validFrom", func e = e.validFrom)
        .payload("validUntil", func e = optNat(e.validUntil))
        .payload("memberNumber", func e = e.memberNumber)
        .payload("checkedAt", func e = e.checkedAt)
        .controllerOnly()
        .build(),
      // --- SHA: cached eligibility (TTL-wrapped, patient-accessible own rows) ---
      // cachedEligibility wraps EligibilityResult with verifiedAt / expiresAt /
      // source so the TTL cache (default 24h, admin-configurable) is consulted
      // before service delivery. Per-table authorization: the patient (resolved
      // via patientsByPrincipal) reads only their own rows; admins
      // (AccessControl.isAdmin) read all rows; the platform controller reads
      // all rows. The owner column (patientId, a Nat) arrives as #nat(patientId)
      // and is matched by canSeeCachedEligibility. Mirrors the access rule
      // enforced by the lib/mixin (getEligibility, verifyEligibility).
      cachedEligibility.toEntityManual("cachedEligibility", "CachedEligibility", "patientId")
        .payload("patientId", func e = e.result.patientId)
        .payload("scheme", func e = shaSchemeText(e.result.scheme))
        .payload("status", func e = eligibilityStatusText(e.result.status))
        .payload("coverLimitKES", func e = e.result.coverLimitKES)
        .payload("remainingLimitKES", func e = e.result.remainingLimitKES)
        .payload("validFrom", func e = e.result.validFrom)
        .payload("validUntil", func e = optNat(e.result.validUntil))
        .payload("memberNumber", func e = e.result.memberNumber)
        .payload("checkedAt", func e = e.result.checkedAt)
        .payload("verifiedAt", func e = e.verifiedAt)
        .payload("expiresAt", func e = e.expiresAt)
        .payload("source", func e = eligibilityCacheSourceText(e.source))
        .ownedByWith("patientId", canSeeCachedEligibility)
        .controllerOrScoped()
        .build(),
      // --- SHA: per-environment configuration (admin-only via controllerOnly) ---
      // shaConfig is a mutable record { var sandbox; var production }, not a
      // Map. Expose it as a queryable entity with one row per configured
      // environment via OQL.Entity.manual. Secrets are masked: secretKey is
      // reduced to a presence flag (hasSecretKey) and apiKey is shown masked
      // (last 4 chars only) so the bearer credentials never leave the
      // canister via OQL. Admin-only — the configuration is operational
      // metadata for the Data Intelligence agent and platform admins.
      OQL.Entity.manual<ShaClaimsTypes.ShaConfigRecord>(
        "shaConfig",
        func() {
          let rows = Array.tabulate(
            switch (shaConfig.sandbox, shaConfig.production) {
              case (?s, ?p) 2;
              case (?_, null) 1;
              case (null, ?_) 1;
              case (null, null) 0;
            },
            func(i) {
              if (i == 0) {
                switch (shaConfig.sandbox) {
                  case (?s) s;
                  case null {
                    switch (shaConfig.production) {
                      case (?p) p;
                      case null {
                        {
                          environment = #sandbox;
                          baseSettings = {
                            baseUrl = ""; apiKey = ""; secretKey = "";
                            grantType = ""; clientId = ""; authEndpoint = "";
                            tokenRefreshInterval = 0; oauthScope = "";
                          };
                          endpoints = {
                            eligibility = ""; facilityProvider = "";
                            benefitPackage = ""; preAuth = "";
                            claimSubmission = ""; claimStatus = "";
                            drugFormulary = "";
                          };
                          eligibilityTtlSeconds = 0;
                        };
                      };
                    };
                  };
                };
              } else {
                switch (shaConfig.production) {
                  case (?p) p;
                  case null {
                    {
                      environment = #production;
                      baseSettings = {
                        baseUrl = ""; apiKey = ""; secretKey = "";
                        grantType = ""; clientId = ""; authEndpoint = "";
                        tokenRefreshInterval = 0; oauthScope = "";
                      };
                      endpoints = {
                        eligibility = ""; facilityProvider = "";
                        benefitPackage = ""; preAuth = "";
                        claimSubmission = ""; claimStatus = "";
                        drugFormulary = "";
                      };
                      eligibilityTtlSeconds = 0;
                    };
                  };
                };
              };
            },
          );
          rows.vals();
        },
        "ShaConfigRecord",
        "environment",
      )
        .payload("environment", func c = shaConfigEnvironmentText(c.environment))
        .payload("baseUrl", func c = c.baseSettings.baseUrl)
        .payload("apiKeyMasked", func c {
          let k = c.baseSettings.apiKey;
          let len = k.size();
          if (len <= 4) {
            "****";
          } else {
            let chars = k.toArray();
            let start = len - 4;
            var masked = "****";
            var i = start;
            while (i < len) {
              masked := masked # Text.fromArray([chars[i]]);
              i += 1;
            };
            masked;
          };
        })
        .payload("hasSecretKey", func c { c.baseSettings.secretKey != "" })
        .payload("grantType", func c = c.baseSettings.grantType)
        .payload("clientId", func c = c.baseSettings.clientId)
        .payload("authEndpoint", func c = c.baseSettings.authEndpoint)
        .payload("tokenRefreshInterval", func c = c.baseSettings.tokenRefreshInterval)
        .payload("oauthScope", func c = c.baseSettings.oauthScope)
        .payload("eligibilityEndpoint", func c = c.endpoints.eligibility)
        .payload("facilityProviderEndpoint", func c = c.endpoints.facilityProvider)
        .payload("benefitPackageEndpoint", func c = c.endpoints.benefitPackage)
        .payload("preAuthEndpoint", func c = c.endpoints.preAuth)
        .payload("claimSubmissionEndpoint", func c = c.endpoints.claimSubmission)
        .payload("claimStatusEndpoint", func c = c.endpoints.claimStatus)
        .payload("drugFormularyEndpoint", func c = c.endpoints.drugFormulary)
        .payload("eligibilityTtlSeconds", func c = c.eligibilityTtlSeconds)
        .controllerOnly()
        .build(),
      // --- SHA: data mapping suite (ICD-11 + FHIR to SHA schema, admin-only) ---
      // dataMappingSuite is a mutable record { var value : DataMappingSuite },
      // not a Map. Expose it as a queryable entity with one row per mapping
      // rule (both icd11Mappings and fhirMappings flattened together, with a
      // mappingType discriminator) via OQL.Entity.manual. Admin-only — the
      // mapping rules are operational metadata for the Data Intelligence
      // agent and platform admins, used by the FHIR bundle builders and the
      // pre-submission validator.
      OQL.Entity.manual<ShaClaimsTypes.DataMappingRule>(
        "dataMappingRule",
        func() {
          let suite = dataMappingSuite.value;
          let icd11 = suite.icd11Mappings;
          let fhir = suite.fhirMappings;
          let total = icd11.size() + fhir.size();
          let rows = Array.tabulate(total, func(i) {
            let icd11Len = icd11.size();
            if (i < icd11Len) { icd11[i] } else { fhir[i - icd11Len] };
          });
          rows.vals();
        },
        "DataMappingRule",
        "systemField",
      )
        .payload("systemField", func r = r.systemField)
        .payload("shaField", func r = r.shaField)
        .payload("fhirPath", func r = r.fhirPath)
        .payload("transformType", func r = dataMappingTransformTypeText(r.transformType))
        .controllerOnly()
        .build(),
      // --- Settlement: transactions (controller-only; financial PHI) ---
      settlementTransactions.toEntityManual("settlementTransaction", "SettlementTransaction", "id")
        .payload("id", func t = t.id)
        .payload("reference", func t = t.reference)
        .payload("operationType", func t = settlementOperationText(t.operationType))
        .payload("fromOwner", func t = principalText(t.fromAccount.owner))
        .payload("fromSubaccount", func t = blobText(t.fromAccount.subaccount))
        .payload("toOwner", func t = principalText(t.toAccount.owner))
        .payload("toSubaccount", func t = blobText(t.toAccount.subaccount))
        .payload("amountKES", func t = t.amountKES)
        .payload("careEventRef", func t = optText(t.careEventRef))
        .payload("domainRef", func t = optText(t.domainRef))
        .payload("actorPrincipal", func t = principalText(t.actorPrincipal))
        .payload("timestamp", func t = t.timestamp)
        .payload("outcome", func t = settlementOutcomeText(t.outcome))
        .controllerOnly()
        .build(),
      // --- Settlement: allowances (controller-only; financial PHI) ---
      settlementAllowances.toEntityManual("settlementAllowance", "AllowanceRecord", "id")
        .payload("id", func a = a.id)
        .payload("owner", func a = principalText(a.owner))
        .payload("spender", func a = principalText(a.spender))
        .payload("amountKES", func a = a.amountKES)
        .payload("schedule", func a = allowanceScheduleText(a.schedule))
        .payload("nextPullAt", func a = optNat(a.nextPullAt))
        .payload("status", func a = allowanceStatusText(a.status))
        .payload("createdAt", func a = a.createdAt)
        .payload("revokedAt", func a = optNat(a.revokedAt))
        .controllerOnly()
        .build(),
      // --- Settlement: pool reserve summary (controller-only; financial PHI) ---
      // The pool reserve is a single mutable record (settlementPool), not a
      // Map. Expose it as a queryable singleton via OQL.Entity.manual with a
      // synthetic constant primary key ("pool") so the Data Intelligence agent
      // can answer aggregate pool questions (total contributed, paid out,
      // topped up, current balance, last updated). No sensitive ledger
      // credentials are surfaced — only the auditable aggregate counters.
      OQL.Entity.manual<SettlementTypes.PoolReserveSummary>(
        "settlementPoolReserve",
        func() {
          // Yield the single pool reserve record once as a singleton row.
          [{
            totalContributedKES = settlementPool.totalContributedKES;
            totalPaidOutKES = settlementPool.totalPaidOutKES;
            totalToppedUpKES = settlementPool.totalToppedUpKES;
            currentBalanceKES = settlementPool.currentBalanceKES;
            lastUpdated = settlementPool.lastUpdated;
          }].vals();
        },
        "PoolReserveSummary",
        "pool",
      )
        .payload("totalContributedKES", func p = p.totalContributedKES)
        .payload("totalPaidOutKES", func p = p.totalPaidOutKES)
        .payload("totalToppedUpKES", func p = p.totalToppedUpKES)
        .payload("currentBalanceKES", func p = p.currentBalanceKES)
        .payload("lastUpdated", func p = p.lastUpdated)
        .controllerOnly()
        .build(),
      // --- DHA/AfyaLink: recorded verified inbound notifications (controller-only) ---
      // Only verified notifications (RSA signature matched the stored RSA
      // public key) are stored; unsigned or signature-mismatched payloads
      // are rejected and not recorded. The payload body is surfaced for
      // audit/debuggability; no secrets are included.
      dhaNotifications.toEntityManual("dhaNotification", "DhaNotificationRecord", "id")
        .payload("id", func n = n.id)
        .payload("payload", func n = n.payload)
        .payload("verified", func n = n.verified)
        .payload("receivedAt", func n = n.receivedAt)
        .controllerOnly()
        .build(),
      // --- Facility onboarding: onboarded facility records (per-table auth) ---
      // The HMIS API key is intentionally NOT surfaced — even with
      // per-table authorization the bearer credential must not be exposed
      // via OQL. Only the masked presence flag is exposed. The `onboardedBy`
      // Principal is surfaced as text so the Data Intelligence agent can
      // answer per-provider aggregate questions, and so the .ownedByWith
      // scoping rule can match the caller against the owner column.
      // Authorization: the owner (onboardedBy) reads their own rows; admins
      // (AccessControl.isAdmin) read all rows; the platform controller reads
      // all rows. This mirrors the access rule enforced by the lib/mixin
      // (getFacilityOnboarding, updateFacilityEndpoints, testConnection).
      facilityOnboardings.toEntityManual("facilityOnboarding", "FacilityOnboarding", "id")
        .payload("id", func f = f.id)
        .payload("mflCode", func f = f.mflCode)
        .payload("facilityName", func f { switch (f.registryLookup) { case null ""; case (?r) r.facilityName } })
        .payload("facilityLevel", func f { switch (f.registryLookup) { case null ""; case (?r) r.facilityLevel } })
        .payload("region", func f { switch (f.registryLookup) { case null ""; case (?r) r.region } })
        .payload("kephLevel", func f { switch (f.registryLookup) { case null ""; case (?r) r.kephLevel } })
        .payload("webhookUrl", func f = f.endpoints.webhookUrl)
        .payload("hmisApiBaseUrl", func f = f.endpoints.hmisApiBaseUrl)
        .payload("hmisApiKeyPresent", func f { f.endpoints.hmisApiKey != "" })
        .payload("adapterMode", func f = facilityAdapterModeText(f.endpoints.adapterMode))
        .payload("connectorPreset", func f = facilityConnectorPresetText(f.endpoints.connectorPreset))
        .payload("status", func f = facilityConnectionStatusText(f.status))
        .payload("lastHandshakeSuccess", func f { switch (f.lastHandshake) { case null false; case (?h) h.success } })
        .payload("lastHandshakeSslValidated", func f { switch (f.lastHandshake) { case null false; case (?h) h.sslValidated } })
        .payload("lastHandshakeAt", func f { switch (f.lastHandshake) { case null 0; case (?h) h.checkedAt } })
        .payload("onboardedBy", func f = principalText(f.onboardedBy))
        .payload("createdAt", func f = f.createdAt)
        .payload("updatedAt", func f = f.updatedAt)
        .ownedByWith("onboardedBy", canSeeFacilityOnboarding)
        .controllerOrScoped()
        .build(),
      // --- Facility onboarding: ID counter singleton (controller-only) ---
      // The nextFacilityOnboardingId counter is a single mutable record
      // ({ var next : Nat }), not a Map. Expose it as a queryable singleton
      // via OQL.Entity.manual with a synthetic constant primary key ("counter")
      // so the Data Intelligence agent can answer "how many facilities have
      // been onboarded" aggregate questions. Controller-only — the counter
      // is operational metadata, not per-user data.
      OQL.Entity.manual<{ next : Nat }>(
        "facilityOnboardingCounter",
        func() {
          [{ next = nextFacilityOnboardingId.next }].vals();
        },
        "FacilityOnboardingCounter",
        "counter",
      )
        .payload("next", func c = c.next)
        .controllerOnly()
        .build(),
      // --- Developer-feedback: employee feedback submissions (controller-only) ---
      // Employee-submitted system improvement requests. Controller-only —
      // the submissions are operational metadata for the Data Intelligence
      // agent and platform admins (the Improvement Hub review queue). The
      // submitter's principal/phone are surfaced as text so the agent can
      // answer per-submitter aggregate questions; the screenshotId is the
      // platform object-storage reference (the bytes live off-chain).
      feedbackSubmissions.toEntityManual("feedbackSubmission", "FeedbackSubmission", "id")
        .payload("id", func s = s.id)
        .payload("submitterPrincipal", func s = principalText(s.submitterPrincipal))
        .payload("submitterPhone", func s = s.submitterPhone)
        .payload("submitterRole", func s = s.submitterRole)
        .payload("category", func s = feedbackCategoryText(s.category))
        .payload("description", func s = s.description)
        .payload("impactedWorkflow", func s = s.impactedWorkflow)
        .payload("pageUrl", func s = s.pageUrl)
        .payload("hasScreenshot", func s { s.screenshotId != null })
        .payload("screenshotId", func s = optText(s.screenshotId))
        .payload("status", func s = feedbackStatusText(s.status))
        .payload("adminNotes", func s = optText(s.adminNotes))
        .payload("dismissReason", func s = optText(s.dismissReason))
        .payload("createdAt", func s = s.createdAt)
        .payload("updatedAt", func s = s.updatedAt)
        .controllerOnly()
        .build(),
      // --- Developer-feedback: feature drafts (per-owner scoping) ---
      // Compiled Caffeine prompts saved by the Super Admin for re-copy,
      // edit, and delete. Per-table authorization: the owner
      // (ownerPrincipal) sees their own drafts; admins
      // (AccessControl.isAdmin) see every draft; the platform controller
      // sees every draft. The owner column arrives as
      // #text(principal.toText()).
      featureDrafts.toEntityManual("featureDraft", "FeedbackDraft", "id")
        .payload("id", func d = d.id)
        .payload("ownerPrincipal", func d = principalText(d.ownerPrincipal))
        .payload("title", func d = d.title)
        .payload("compiledPrompt", func d = d.compiledPrompt)
        .payload("createdAt", func d = d.createdAt)
        .ownedByWith(
          "ownerPrincipal",
          func(caller : Principal, owner : OQL.Value) : Bool {
            AccessControl.isAdmin(accessControlState, caller) or owner == #text(caller.toText());
          },
        )
        .controllerOrScoped()
        .build(),
      // --- Developer-feedback: developer notes (per-owner scoping) ---
      // Notes drafted in the Live Developer Drawer overlay while testing in
      // the Super Admin split-screen UI. Per-table authorization: the owner
      // (ownerPrincipal) sees their own notes; admins
      // (AccessControl.isAdmin) see every note; the platform controller
      // sees every note. The owner column arrives as
      // #text(principal.toText()).
      developerNotes.toEntityManual("developerNote", "DeveloperNote", "id")
        .payload("id", func n = n.id)
        .payload("ownerPrincipal", func n = principalText(n.ownerPrincipal))
        .payload("title", func n = n.title)
        .payload("category", func n = noteCategoryText(n.category))
        .payload("affectedView", func n = n.affectedView)
        .payload("description", func n = n.description)
        .payload("compiledPrompt", func n = n.compiledPrompt)
        .payload("createdAt", func n = n.createdAt)
        .ownedByWith(
          "ownerPrincipal",
          func(caller : Principal, owner : OQL.Value) : Bool {
            AccessControl.isAdmin(accessControlState, caller) or owner == #text(caller.toText());
          },
        )
        .controllerOrScoped()
        .build(),
      // --- SEO content domain (public, crawlable) ---
      // seoArticles: bilingual patient guides for the Phelp Health Resource
      // Center. Public-readable so search crawlers and the Data Intelligence
      // agent can answer over the content. Nested BilingualText fields are
      // flattened to top-level columns (titleEn, titleSw, summaryEn, ...) and
      // the variant category is encoded as text. faqCount surfaces the number
      // of FAQ items per article for "which articles have FAQs" queries; the
      // full faqItems array is not surfaced as columns (it is a collection).
      seoArticles.toEntityManual("seoArticle", "Article", "id")
        .payload("id", func a = a.id)
        .payload("slug", func a = a.slug)
        .payload("titleEn", func a = a.title.en)
        .payload("titleSw", func a = a.title.sw)
        .payload("summaryEn", func a = a.summary.en)
        .payload("summarySw", func a = a.summary.sw)
        .payload("bodyEn", func a = a.body.en)
        .payload("bodySw", func a = a.body.sw)
        .payload("category", func a = seoCategoryText(a.category))
        .payload("faqCount", func a = a.faqItems.size())
        .payload("createdAt", func a = a.createdAt)
        .payload("updatedAt", func a = a.updatedAt)
        .public_()
        .build(),
      // seoRegions: regional directory landing-page configurations. Public-
      // readable so crawlers can index the regional landing pages. The
      // geoPoint nested record is flattened to latE7 / lngE7 columns.
      seoRegions.toEntityManual("seoRegion", "RegionalDirectory", "slug")
        .payload("slug", func r = r.slug)
        .payload("displayNameEn", func r = r.displayName.en)
        .payload("displayNameSw", func r = r.displayName.sw)
        .payload("latE7", func r = r.geoPoint.latE7)
        .payload("lngE7", func r = r.geoPoint.lngE7)
        .payload("descriptionEn", func r = r.description.en)
        .payload("descriptionSw", func r = r.description.sw)
        .public_()
        .build(),
      // --- Data Vault, Triage Tokenization & Compliance Content domain
      // (public, crawlable) ---
      // complianceDocs: bilingual (EN/SW) compliance & regulation
      // documents rendered ABOVE the existing category grid on the public
      // Resource Center page (/resources). Public-readable so search
      // crawlers and the Data Intelligence agent can answer over the
      // content. Nested BilingualText fields are flattened to top-level
      // columns (titleEn, titleSw, summaryEn, summarySw, bodyEn, bodySw)
      // and the variant category is encoded as text. faqCount surfaces
      // the number of FAQ items per document for "which compliance docs
      // have FAQs" queries; the full faqItems array is not surfaced as
      // columns (it is a collection). Mirrors the seoArticles entity
      // pattern above so the Resource Center can render both the seeded
      // patient guides and the compliance cards with the same
      // bilingual-flattening approach.
      complianceDocs.toEntityManual("complianceDoc", "ComplianceDoc", "id")
        .payload("id", func d = d.id)
        .payload("slug", func d = d.slug)
        .payload("titleEn", func d = d.title.en)
        .payload("titleSw", func d = d.title.sw)
        .payload("summaryEn", func d = d.summary.en)
        .payload("summarySw", func d = d.summary.sw)
        .payload("bodyEn", func d = d.body.en)
        .payload("bodySw", func d = d.body.sw)
        .payload("category", func d = complianceDocCategoryText(d.category))
        .payload("faqCount", func d = d.faqItems.size())
        .payload("createdAt", func d = d.createdAt)
        .payload("updatedAt", func d = d.updatedAt)
        .public_()
        .build(),
      // --- Auth-sessions: server-issued session records (controller-only) ---
      // sessions is the server-side session table keyed by phone. Each row is
      // a SessionRecord created on successful signInWithPassword, validated
      // by validateSession, and revoked by signOut. The opaque `token` is a
      // SECRET — it is the bearer presented by the frontend secure cookie to
      // hydrate the authenticated user across devices, refreshes, and
      // restarts. The token field is intentionally NOT surfaced via OQL (not
      // even controller-only) so the bearer can never leave the canister
      // through the Data Intelligence query path. Only the non-secret
      // metadata (phone, principal, role, patientId, name, nationalId,
      // credentialKind, issuedAt, lastActivityAt, expiresAt) is exposed so
      // the agent can answer "who has an active session", "when does it
      // expire", and "when was the last activity" aggregate questions.
      // Controller-only — session metadata is operational data for the
      // platform admin / Data Intelligence agent, not per-user-readable
      // (the per-user authorization is enforced by validateSession /
      // signOut, which match the presented token against the stored record).
      sessions.toEntityManual("session", "SessionRecord", "phone")
        .payload("phone", func s = s.phone)
        .payload("principal", func s = principalText(s.principal))
        .payload("role", func s = credentialKindText(s.role))
        .payload("patientId", func s = s.patientId)
        .payload("name", func s = s.name)
        .payload("nationalId", func s = s.nationalId)
        .payload("credentialKind", func s = credentialKindText(s.credentialKind))
        .payload("issuedAt", func s = s.issuedAt)
        .payload("lastActivityAt", func s = s.lastActivityAt)
        .payload("expiresAt", func s = s.expiresAt)
        .controllerOnly()
        .build(),
      // --- Marketing Hub: social posts (controller-only) ---
      // AI-generated social posts (Twitter / Facebook / LinkedIn). The
      // topic, platform, content, status, and timestamps are surfaced so
      // the Data Intelligence agent can answer "which posts are drafts"
      // and "what topics have been generated" aggregate questions. The
      // hashtags array is intentionally not flattened (it is a collection);
      // the bufferResult text is omitted (it is a transient push receipt).
      // Controller-only — the posts are operational metadata for the
      // super-admin marketing hub, not per-user data.
      marketingPosts.toEntityManual("socialPost", "SocialPost", "id")
        .payload("id", func p = p.id)
        .payload("topic", func p = p.topic)
        .payload("platform", func p = socialPlatformText(p.platform))
        .payload("content", func p = p.content)
        .payload("status", func p = socialPostStatusText(p.status))
        .payload("createdAt", func p = p.createdAt)
        .payload("updatedAt", func p = p.updatedAt)
        .controllerOnly()
        .build(),
      // --- Marketing Hub: calendar entries (controller-only) ---
      // Calendar entries linking scheduled posts to calendar slots. The
      // postId, scheduledDate, platform, and status are surfaced so the
      // Data Intelligence agent can answer "which posts are scheduled" and
      // "what is the upcoming calendar" aggregate questions. Controller-
      // only — the calendar is operational metadata for the super-admin
      // marketing hub.
      calendarEntries.toEntityManual("calendarEntry", "CalendarEntry", "id")
        .payload("id", func e = e.id)
        .payload("postId", func e = e.postId)
        .payload("scheduledDate", func e = e.scheduledDate)
        .payload("platform", func e = socialPlatformText(e.platform))
        .payload("status", func e = socialPostStatusText(e.status))
        .controllerOnly()
        .build(),
      // --- Marketing Hub: marketing articles (public for published) ---
      // Marketing blog articles (admin CRUD extending the seeded
      // seoArticles). Published articles are public-readable so the
      // /resources hub and search crawlers can index them; drafts are
      // controller-only. The slug, title (bilingual), summary (bilingual),
      // category, isPublished flag, authorId, and timestamps are surfaced.
      // The body and faqItems are intentionally not flattened (they are
      // collections). The .public_() visibility makes every row public —
      // the isPublished flag is the discriminator the Data Intelligence
      // agent filters on.
      marketingArticles.toEntityManual("marketingArticle", "MarketingArticle", "id")
        .payload("id", func a = a.id)
        .payload("slug", func a = a.slug)
        .payload("titleEn", func a = a.title.en)
        .payload("titleSw", func a = a.title.sw)
        .payload("summaryEn", func a = a.summary.en)
        .payload("summarySw", func a = a.summary.sw)
        .payload("category", func a = seoCategoryText(a.category))
        .payload("isPublished", func a = a.isPublished)
        .payload("authorId", func a = optText(a.authorId))
        .payload("createdAt", func a = a.createdAt)
        .payload("updatedAt", func a = a.updatedAt)
        .public_()
        .build(),
      // --- Marketing Hub: Daraja transactions (controller-only) ---
      // Recorded M-Pesa Daraja STK push callback transactions. The id
      // (CheckoutRequestID), phone, amount, resultCode, resultDesc, and
      // timestamp are surfaced so the Data Intelligence agent can answer
      // "which STK pushes succeeded" and "what is the transaction history"
      // aggregate questions. Controller-only — the transactions are
      // financial PHI for the super-admin, not per-user-readable.
      darajaTransactions.toEntityManual("darajaTransaction", "DarajaTransaction", "id")
        .payload("id", func t = t.id)
        .payload("phone", func t = t.phone)
        .payload("amount", func t = t.amount)
        .payload("checkoutRequestId", func t = t.checkoutRequestId)
        .payload("resultCode", func t = t.resultCode)
        .payload("resultDesc", func t = t.resultDesc)
        .payload("timestamp", func t = t.timestamp)
        .controllerOnly()
        .build(),
      // --- Marketing Hub: Buffer push results (controller-only) ---
      // Recorded Buffer push results for social posts. The id, postId,
      // success flag, errorMessage, scheduledAt, and timestamp are
      // surfaced so the Data Intelligence agent can answer "which Buffer
      // pushes succeeded" and "what is the push history" aggregate
      // questions. Controller-only — the push results are operational
      // metadata for the super-admin marketing hub.
      bufferPushResults.toEntityManual("bufferPushResult", "BufferPushResult", "id")
        .payload("id", func r = r.id)
        .payload("postId", func r = r.postId)
        .payload("success", func r = r.success)
        .payload("errorMessage", func r = optText(r.errorMessage))
        .payload("scheduledAt", func r = optInt(r.scheduledAt))
        .payload("timestamp", func r = r.timestamp)
        .controllerOnly()
        .build(),
      // --- Referrals: inter-doctor specialist referrals (controller-only) ---
      // Exposes all fields of the Referral record. The from/to doctor ids
      // and patient id are surfaced as Nat payloads (with .edge on
      // fromDoctorId / toDoctorId so queries can traverse
      // "referral.fromDoctorId.name" and "referral.toDoctorId.name"). The
      // priority and status variants are encoded as text. Controller-only —
      // referrals are operational clinical metadata for the Data
      // Intelligence agent and platform admins.
      referrals.toEntityManual("referral", "Referral", "id")
        .payload("id", func r = r.id)
        .payload("fromDoctorId", func r = r.fromDoctorId)
        .edge("fromDoctorId", "doctor")
        .payload("toDoctorId", func r = r.toDoctorId)
        .edge("toDoctorId", "doctor")
        .payload("patientId", func r = r.patientId)
        .payload("reason", func r = r.reason)
        .payload("priority", func r = referralPriorityText(r.priority))
        .payload("status", func r = referralStatusText(r.status))
        .payload("createdAt", func r = r.createdAt)
        .payload("updatedAt", func r = r.updatedAt)
        .controllerOnly()
        .build(),
      // --- Doctor reviews: patient-submitted ratings (controller-only) ---
      // Exposes all fields of the DoctorReview record. The doctorId is
      // surfaced as a Nat payload with .edge so queries can traverse
      // "doctorReview.doctorId.name". The rating is a Nat8 (1-5); the
      // reviewText and consultationId are surfaced as text. Controller-only
      // — reviews are operational metadata for the Data Intelligence agent
      // and platform admins (the per-doctor aggregate summary is computed
      // by the lib layer, not stored as a separate stable map).
      doctorReviews.toEntityManual("doctorReview", "DoctorReview", "id")
        .payload("id", func r = r.id)
        .payload("doctorId", func r = r.doctorId)
        .edge("doctorId", "doctor")
        .payload("memberId", func r = r.memberId)
        .payload("rating", func r = r.rating)
        .payload("reviewText", func r = r.reviewText)
        .payload("consultationId", func r = r.consultationId)
        .payload("createdAt", func r = r.createdAt)
        .controllerOnly()
        .build(),
      // --- Doctor scheduling: availability slots (controller-only) ---
      // Exposes the AvailabilitySlot record. The doctorId is surfaced as a
      // Nat payload with .edge so queries can traverse
      // "availabilitySlot.doctorId.name". The status variant is encoded as
      // text. Controller-only — slots are operational scheduling metadata.
      availabilitySlots.toEntityManual("availabilitySlot", "AvailabilitySlot", "id")
        .payload("id", func s = s.id)
        .payload("doctorId", func s = s.doctorId)
        .edge("doctorId", "doctor")
        .payload("startTime", func s = s.startTime)
        .payload("endTime", func s = s.endTime)
        .payload("status", func s = slotStatusText(s.status))
        .controllerOnly()
        .build(),
      // --- Doctor scheduling: appointment requests (controller-only) ---
      // Exposes the AppointmentRequest record. The slotId is surfaced as
      // text with .edge so queries can traverse
      // "appointmentRequest.slotId.doctorId". The patientId is surfaced as
      // a Nat payload. The status variant is encoded as text. Controller-
      // only — appointment requests are operational scheduling metadata.
      appointmentRequests.toEntityManual("appointmentRequest", "AppointmentRequest", "id")
        .payload("id", func r = r.id)
        .payload("slotId", func r = r.slotId)
        .edge("slotId", "availabilitySlot")
        .payload("patientId", func r = r.patientId)
        .payload("reason", func r = r.reason)
        .payload("status", func r = appointmentStatusText(r.status))
        .payload("createdAt", func r = r.createdAt)
        .controllerOnly()
        .build(),
      // --- Session management: activity events (controller-only) ---
      // Exposes all fields of the SessionActivityEvent record. The
      // principal is surfaced as text so the Data Intelligence agent can
      // answer per-user aggregate questions. The eventType variant is
      // encoded as text. Controller-only — activity events are operational
      // security metadata for the platform admin / Data Intelligence agent.
      sessionActivityEvents.toEntityManual("sessionActivityEvent", "SessionActivityEvent", "eventId")
        .payload("eventId", func e = e.eventId)
        .payload("principal", func e = principalText(e.principal))
        .payload("eventType", func e = sessionEventTypeText(e.eventType))
        .payload("at", func e = e.at)
        .payload("deviceLabel", func e = e.deviceLabel)
        .controllerOnly()
        .build(),
      // --- Session management: session records (controller-only; token MASKED) ---
      // sessionManagementRecords mirrors the auth-credentials SessionRecord
      // shape but is owned by this domain. The opaque `tokenId` is a SECRET
      // — it is the bearer presented by the frontend. The tokenId field is
      // intentionally NOT surfaced via OQL (not even controller-only) so
      // the bearer can never leave the canister through the Data
      // Intelligence query path. Only the non-secret metadata (principal,
      // deviceLabel, lastActiveAt, createdAt, ipAddress) is exposed.
      // Controller-only — session metadata is operational data for the
      // platform admin / Data Intelligence agent.
      sessionManagementRecords.toEntityManual("sessionManagementRecord", "SessionRecord", "principal")
        .payload("principal", func s = principalText(s.principal))
        .payload("deviceLabel", func s = s.deviceLabel)
        .payload("lastActiveAt", func s = s.lastActiveAt)
        .payload("createdAt", func s = s.createdAt)
        .payload("ipAddress", func s = s.ipAddress)
        .controllerOnly()
        .build(),
      // --- Session management: recovery requests (controller-only; token MASKED) ---
      // sessionRecoveryRequests is the single-use recovery token table. The
      // `token` field is a SECRET — it is the single-use bearer presented
      // by the caller to recover an account. The token field is
      // intentionally NOT surfaced via OQL so the recovery secret can
      // never leave the canister through the Data Intelligence query path.
      // Only the non-secret metadata (id, principalOrEmail, expiresAt,
      // used, createdAt) is exposed. Controller-only — recovery requests
      // are operational security metadata for the platform admin / Data
      // Intelligence agent.
      sessionRecoveryRequests.toEntityManual("sessionRecoveryRequest", "SessionRecoveryRequest", "id")
        .payload("id", func r = r.id)
        .payload("principalOrEmail", func r = r.principalOrEmail)
        .payload("expiresAt", func r = r.expiresAt)
        .payload("used", func r = r.used)
        .payload("createdAt", func r = r.createdAt)
        .controllerOnly()
        .build(),
      // --- Ambulance replay: completed trip replays (controller-only) ---
      // Exposes the TripReplay record. The tripId is the unique Text
      // identifier (typically the dispatch tracking code or id). The
      // routePoints array is intentionally not flattened (it is a
      // collection); routePointsCount surfaces the number of GPS points
      // for "which trips have a long route" queries. The fareBreakdown,
      // startedAt, and completedAt are surfaced as text / Nat. Controller-
      // only — trip replays are operational metadata for the platform
      // admin / Data Intelligence agent.
      tripReplays.toEntityManual("tripReplay", "TripReplay", "tripId")
        .payload("tripId", func t = t.tripId)
        .payload("routePointsCount", func t = t.routePoints.size())
        .payload("fareBreakdown", func t = t.fareBreakdown)
        .payload("startedAt", func t = t.startedAt)
        .payload("completedAt", func t = t.completedAt)
        .controllerOnly()
        .build(),
      // --- Notifications: email notification log (controller-only) ---
      // Exposes the NotificationLog record. The recipientPrincipal is
      // surfaced as text so the Data Intelligence agent can answer
      // per-recipient aggregate questions. The channel and status variants
      // are encoded as text. The relatedEntityType / relatedEntityId pair
      // is surfaced so the admin view can deep-link. Controller-only —
      // notification logs are operational metadata for the platform admin
      // / Data Intelligence agent.
      notificationLogs.toEntityManual("notificationLog", "NotificationLog", "id")
        .payload("id", func n = n.id)
        .payload("recipientPrincipal", func n = principalText(n.recipientPrincipal))
        .payload("channel", func n = notificationChannelText(n.channel))
        .payload("subject", func n = n.subject)
        .payload("body", func n = n.body)
        .payload("status", func n = notificationStatusText(n.status))
        .payload("sentAt", func n = n.sentAt)
        .payload("relatedEntityType", func n = n.relatedEntityType)
        .payload("relatedEntityId", func n = n.relatedEntityId)
        .controllerOnly()
        .build(),
      // --- Pre-authorization: SHA preauth requests (controller-only) ---
      // Exposes the PreAuthRequest record. The patientId is surfaced as a
      // Nat payload. The procedureType and status variants are encoded as
      // text. The clinicianId, procedureCode, clinicalJustification,
      // estimatedCost, submittedAt, decidedAt, and decisionReason are
      // surfaced so the Data Intelligence agent can answer "which preauths
      // are pending", "which have been approved", and "what is the
      // estimated cost" aggregate questions. Controller-only — preauth
      // requests are operational clinical metadata for the platform admin
      // / Data Intelligence agent.
      preAuthRequests.toEntityManual("preAuthRequest", "PreAuthRequest", "id")
        .payload("id", func r = r.id)
        .payload("patientId", func r = r.patientId)
        .payload("clinicianId", func r = r.clinicianId)
        .payload("procedureType", func r = preAuthProcedureTypeText(r.procedureType))
        .payload("procedureCode", func r = r.procedureCode)
        .payload("clinicalJustification", func r = r.clinicalJustification)
        .payload("estimatedCost", func r = r.estimatedCost)
        .payload("status", func r = preAuthStatusText(r.status))
        .payload("submittedAt", func r = r.submittedAt)
        .payload("decidedAt", func r = r.decidedAt)
        .payload("decisionReason", func r = r.decisionReason)
        .controllerOnly()
        .build(),
      // --- Patient deposit requests: MOU-compliant tabulated deposit
      // breakdowns (controller-only). Exposes the DepositRequest record.
      // The hospitalizationId is surfaced as a Nat payload with .edge so
      // queries can traverse "depositRequest.hospitalizationId.totalBilledKES".
      // The lineItems array is intentionally not flattened (it is a
      // collection); lineItemsCount surfaces the number of line items for
      // "which deposit requests have many line items" queries. The status
      // variant is encoded as text. Controller-only — deposit requests are
      // operational billing metadata for the Data Intelligence agent and
      // platform admins (the member hospitalization UI reads them via the
      // shared listDepositRequestsForHospitalization function).
      depositRequests.toEntityManual("depositRequest", "DepositRequest", "id")
        .payload("id", func r = r.id)
        .payload("hospitalizationId", func r = r.hospitalizationId)
        .edge("hospitalizationId", "hospitalization")
        .payload("lineItemsCount", func r = r.lineItems.size())
        .payload("totalEstimatedKES", func r = r.totalEstimatedKES)
        .payload("status", func r = depositRequestStatusText(r.status))
        .payload("requestedAt", func r = r.requestedAt)
        .payload("updatedAt", func r = r.updatedAt)
        .controllerOnly()
        .build(),
      // --- Doctor workspace: structured SOAP notes (controller-only).
      // Exposes the SoapNote record. The optional join keys (callId,
      // hospitalizationId, caseId, hospitalId) are surfaced as Nat payloads
      // with .edge so queries can traverse "soapNote.hospitalizationId" /
      // "soapNote.callId" relationships. The claimSubmissionId edge links
      // a signed SOAP note to its one-click FHIR bundle submission. The
      // status variant is encoded as text. Controller-only — SOAP notes
      // are PHI (clinical documentation) restricted to the Data
      // Intelligence agent and platform admins (the doctor workspace UI
      // reads them via the shared getSoapNote / listDoctorWorkspaceQueue
      // functions gated to the author doctor or an admin).
      soapNotes.toEntityManual("soapNote", "SoapNote", "id")
        .payload("id", func n = n.id)
        .payload("callId", func n = optNat(n.callId))
        .edge("callId", "call")
        .payload("hospitalizationId", func n = optNat(n.hospitalizationId))
        .edge("hospitalizationId", "hospitalization")
        .payload("caseId", func n = optNat(n.caseId))
        .edge("caseId", "case")
        .payload("doctorId", func n = n.doctorId)
        .edge("doctorId", "doctor")
        .payload("patientId", func n = n.patientId)
        .edge("patientId", "patient")
        .payload("hospitalId", func n = optNat(n.hospitalId))
        .edge("hospitalId", "hospital")
        .payload("status", func n = soapNoteStatusText(n.status))
        .payload("createdAt", func n = n.createdAt)
        .payload("updatedAt", func n = n.updatedAt)
        .payload("claimSubmissionId", func n = optNat(n.claimSubmissionId))
        .edge("claimSubmissionId", "claimSubmission")
        .controllerOnly()
        .build(),
      // --- Doctor workspace: one-click FHIR bundle submissions
      // (controller-only). Exposes the ClaimSubmission record. The
      // soapNoteId edge links the submission back to its originating
      // signed SOAP note. The claimReference is the zero-padded SHA
      // claim reference (SHA-CLAIM-XXXXXX) from the existing sha-claims
      // domain. The fhirBundleJson is the FHIR R4 bundle JSON snapshot
      // kept for audit (the preview panel reads this; the one-click
      // submit transmits it). The status variant is encoded as text.
      // Controller-only — claim submissions are operational billing +
      // PHI metadata for the Data Intelligence agent and platform admins.
      claimSubmissions.toEntityManual("claimSubmission", "ClaimSubmission", "id")
        .payload("id", func s = s.id)
        .payload("soapNoteId", func s = s.soapNoteId)
        .edge("soapNoteId", "soapNote")
        .payload("claimReference", func s = optText(s.claimReference))
        .payload("status", func s = claimSubmissionStatusText(s.status))
        .payload("fhirBundleJson", func s = optText(s.fhirBundleJson))
        .payload("submittedAt", func s = optNat(s.submittedAt))
        .payload("hieResponse", func s = optText(s.hieResponse))
        .payload("createdAt", func s = s.createdAt)
        .payload("updatedAt", func s = s.updatedAt)
        .controllerOnly()
        .build(),
      // --- M-Pesa Ratiba standing orders (controller-only) ---
      // Stored M-Pesa Ratiba standing orders keyed by the member's
      // normalized phone. The phone, amount, status, and startDate are
      // surfaced so the Data Intelligence agent can answer "which
      // standing orders are active" and "what is the weekly recurring
      // revenue" aggregate questions. The status variant is encoded as
      // text via standingOrderStatusText. Controller-only — standing
      // orders are financial PHI for the super-admin, not per-user-
      // readable.
      standingOrders.toEntityManual("standingOrder", "StandingOrder", "phone")
        .payload("phone", func o = o.phone)
        .payload("amount", func o = o.amount)
        .payload("status", func o = standingOrderStatusText(o.status))
        .payload("startDate", func o = o.startDate)
        .payload("darajaOrderId", func o = o.darajaOrderId)
        .payload("accountReference", func o = o.accountReference)
        .payload("transactionDesc", func o = o.transactionDesc)
        .payload("lastUpdated", func o = o.lastUpdated)
        .controllerOnly()
        .build(),
      // --- In-app receipt notifications (per-phone scoping) ---
      // In-app M-Pesa payment receipts stored keyed by member phone.
      // Per-table authorization: the member (resolved via
      // patientsByPrincipal -> patient.phone -> normalized phone) sees
      // only their own receipts; admins (AccessControl.isAdmin) see
      // every receipt; the platform controller sees every receipt.
      // The owner column (phone) arrives as #text(normalizedPhone).
      // Mirrors the canSeeCachedEligibility pattern. NO email/SMS is
      // sent (per user instruction) — the receipt is in-app only.
      receiptNotifications.toEntityManual("receiptNotification", "ReceiptNotification", "id")
        .payload("id", func r = r.id)
        .payload("phone", func r = r.phone)
        .payload("amount", func r = r.amount)
        .payload("mpesaCode", func r = r.mpesaCode)
        .payload("receiptDate", func r = r.receiptDate)
        .payload("read", func r = r.read)
        .payload("source", func r = receiptSourceText(r.source))
        .payload("checkoutRequestId", func r = r.checkoutRequestId)
        .ownedByWith(
          "phone",
          func(caller : Principal, owner : OQL.Value) : Bool {
            AccessControl.isAdmin(accessControlState, caller) or
              (switch (patientsByPrincipal.get(caller)) {
                 case null false;
                 case (?pid) {
                   switch (patients.get(pid)) {
                     case null false;
                     case (?patient) owner == #text(AuthCredentialsLib.normalizePhone(patient.phone));
                   };
                 };
               });
          },
        )
        .controllerOrScoped()
        .build(),
      // --- Daraja validation webhook events (controller-only) ---
      // Recorded Daraja validation webhook events. The id, phone,
      // amount, billRefNumber, shortCode, and timestamp are surfaced
      // so the Data Intelligence agent can answer "which validation
      // webhooks were received" and "what payments were attempted"
      // aggregate questions. Controller-only — validation events are
      // financial PHI for the super-admin.
      darajaValidationEvents.toEntityManual("darajaValidationEvent", "DarajaValidationEvent", "id")
        .payload("id", func e = e.id)
        .payload("phone", func e = e.phone)
        .payload("amount", func e = e.amount)
        .payload("billRefNumber", func e = e.billRefNumber)
        .payload("shortCode", func e = e.shortCode)
        .payload("rawBody", func e = e.rawBody)
        .payload("timestamp", func e = e.timestamp)
        .controllerOnly()
        .build(),
      // --- Daraja Ratiba callback events (controller-only) ---
      // Recorded Daraja Ratiba standing order callback events. The
      // id, phone, amount, eventType, standingOrderId, resultCode,
      // resultDesc, and timestamp are surfaced so the Data
      // Intelligence agent can answer "which Ratiba callbacks
      // succeeded" and "what is the recurring renewal history"
      // aggregate questions. The eventType variant is encoded as
      // text via ratibaEventTypeText. Controller-only — Ratiba
      // events are financial PHI for the super-admin.
      darajaRatibaEvents.toEntityManual("darajaRatibaEvent", "DarajaRatibaEvent", "id")
        .payload("id", func e = e.id)
        .payload("phone", func e = e.phone)
        .payload("amount", func e = e.amount)
        .payload("eventType", func e = ratibaEventTypeText(e.eventType))
        .payload("standingOrderId", func e = e.standingOrderId)
        .payload("resultCode", func e = e.resultCode)
        .payload("resultDesc", func e = e.resultDesc)
        .payload("rawBody", func e = e.rawBody)
        .payload("timestamp", func e = e.timestamp)
        .controllerOnly()
        .build(),
    ];
  });
};
