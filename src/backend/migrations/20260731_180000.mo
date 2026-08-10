// Migration: introduce the Data Vault, Triage Tokenization & Compliance
// Content domain stable surface — three new stable fields backing the
// ODPC / DPA 2019 / Digital Health Act 2023 / SHA compliance build:
//
//   - dataVaultConfig : { var value : ?DataVaultConfig }
//     The Super Admin "Data Vault & API Hosting Settings" 5th tab inside
//     the existing Developer Suite. Holds the environment selector
//     (Local Kenya vs AWS Cape Town), the primary API endpoint URL, the
//     AWS region, the non-editable AES-256 encryption badge text, and
//     the X-App-Client-Key (encrypted at rest via lib/aes-encryption.mo).
//     Initialized to { var value = null } — there is no legacy Data
//     Vault config (the domain is new). The lib layer
//     (lib/data-vault-triage-compliance.mo) populates it via setConfig /
//     generateClientApiKey; the mixin
//     (mixins/data-vault-triage-compliance-api.mo) exposes the public
//     API.
//
//   - complianceDocs : Map.Map<Nat, ComplianceDoc>
//     The bilingual (EN/SW) compliance & regulation documents rendered
//     ABOVE the existing category grid on the public Resource Center
//     page (/resources). Initialized to Map.empty() — the lib layer
//     (seedComplianceDocs) seeds the four compliance cards (Category A:
//     DPA 2019, Category B: Digital Health Act 2023, Category C: SHA
//     Privacy, Category D: AI Triage Clinical Governance) lazily on
//     first query, idempotently.
//
//   - nextComplianceDocId : { var next : Nat }
//     The Nat id counter feeding the complianceDocs Map. Initialized to
//     { var next = 1 } so the first seeded document gets id 1.
//
// OldActor = NewActor of the preceding migration (20260729_010000.mo).
// It has every stable field the chain has produced so far (including the
// 1 dhiDemoSeed field introduced by the preceding migration) EXCEPT the
// 3 new fields introduced here. All record types are inlined verbatim
// because migrations cannot import project modules. Only mo:core/...
// imports are allowed. The inlined Data Vault / compliance types
// (DataVaultConfig, EncryptedSecret, ComplianceDoc, BilingualText,
// FaqItem, ComplianceDocCategory, DataVaultEnvironment) follow the same
// inlining pattern used for the DHI dashboard types in the preceding
// migration. This domain is purely additive — it does NOT modify the
// existing triage OpenAI key handling, ai-config, auth-credentials, or
// any existing stable field.

import Map "mo:core/Map";
import Order "mo:core/Order";

module {
  // --- Shared cross-cutting types (inlined from types/common.mo) ---
  type Timestamp = Nat;
  type PatientId = Nat;
  type DoctorId = Nat;
  type PharmacyId = Nat;
  type HospitalId = Nat;
  type AmbulanceId = Nat;
  type TriageSessionId = Nat;
  type CaseId = Nat;
  type HospitalizationId = Nat;
  type CampaignId = Nat;
  type EmployeeId = Nat;
  type SubscriptionId = Nat;
  type CallId = Nat;
  type PrescriptionId = Nat;
  type StaffRequestId = Nat;
  type ConversationId = Nat;
  type MessageId = Nat;
  type EvacuationCode = Text;

  type GeoPoint = { latE7 : Int; lngE7 : Int };
  type Language = { #english; #swahili };
  type OnboardingPhase = { #phase1; #phase2; #complete };
  type VerificationStatus = { #pending; #verified; #rejected; #suspended };
  type Severity = { #low; #moderate; #severe };
  type CaseStatus = { #open; #inProgress; #escalated; #transferred; #discharged };
  type SubscriptionStatus = { #active; #pastDue; #canceled; #trialing; #incomplete; #lapsed };
  type PaymentChannel = { #stripe; #mpesaRatiba; #kenyaCoin; #ipay; #flutterwave; #pesapal; #airtelMoney; #tkash };
  type NewDependent = { id : Nat; name : Text; relationship : Text; nationalId : ?Text; birthDate : ?Timestamp; gender : Text; phone : ?Text };
  type SHAInsurance = { memberNumber : Text; coverLimitKES : Nat; verified : Bool };
  type Vitals = { temperatureC : ?Float; heartRateBpm : ?Nat; heightCm : ?Float; weightKg : ?Float; systolicMmHg : ?Float; diastolicMmHg : ?Float };
  type CaseEvent = { id : Nat; caseId : CaseId; timestamp : Timestamp; eventType : Text; description : Text; actorPrincipal : ?Principal };
  type BillingLineItem = { id : Nat; description : Text; amountKES : Nat; timestamp : Timestamp };
  type Contribution = { id : Nat; campaignId : CampaignId; contributor : ?Principal; amountKES : Nat; timestamp : Timestamp; message : ?Text };
  type BedAvailability = { hospitalId : HospitalId; totalBeds : Nat; availableBeds : Nat; icuAvailable : Nat; lastUpdated : Timestamp };
  type PreAdmissionNotification = { id : Nat; ambulanceId : AmbulanceId; patientId : PatientId; hospitalId : HospitalId; vitals : Vitals; etaMinutes : ?Nat; treatmentNeeds : Text; specializedCare : Text; timestamp : Timestamp };

  // --- BranchEntry (current shape, with sortOrder + isMainBranch) ---
  type NewBranchEntry = { name : Text; id : ?Nat; sortOrder : Nat; isMainBranch : Bool };

  // --- Patient domain ---
  type PhotoMetadata = { blob : Blob; contentType : Text; filename : Text; capturedAt : Timestamp };
  type PhotoEmbedding = { vector : [Float]; generatedAt : Timestamp };
  type NewPatient = { id : PatientId; principal : Principal; phone : Text; name : Text; nationalId : ?Text; passportNumber : ?Text; dependents : [NewDependent]; sha : ?SHAInsurance; onboardingPhase : OnboardingPhase; photoMetadata : ?PhotoMetadata; photoEmbeddings : [PhotoEmbedding]; createdAt : Timestamp; updatedAt : Timestamp };

  // --- Triage domain ---
  type TriageStep = { stepId : Nat; answer : Text };
  type DiagnosisCondition = { conditionLabel : Text; rationale : Text; confidenceRank : Nat };
  type RedFlag = { symptom : Text; standard : Text; matchedKeywords : [Text] };
  type SeverityTier = { #green; #amber; #red };
  type PossibleCause = { clusterLabel : Text; rationaleEN : Text; rationaleSW : Text; confidenceRank : Nat };
  type HomeRemedy = { stepEN : Text; stepSW : Text };
  type WhenToSeeDoctor = { signEN : Text; signSW : Text; isUrgent : Bool };

  type PreliminaryDiagnosis = { sessionId : TriageSessionId; patientId : PatientId; conditions : [DiagnosisCondition]; redFlags : [RedFlag]; severity : SeverityTier; recommendation : Text; disclaimer : Text; possibleCauses : [PossibleCause]; homeRemedies : [HomeRemedy]; whenToSeeDoctor : [WhenToSeeDoctor]; generatedAt : Timestamp; aiError : ?Text };

  type TriageSession = { id : TriageSessionId; patientId : PatientId; language : Language; steps : [TriageStep]; severity : ?Severity; disclaimerAcknowledged : Bool; startedAt : Timestamp; completedAt : ?Timestamp; escalated : Bool; diagnosis : ?PreliminaryDiagnosis };

  // --- Telemedicine domain ---
  type CallModality = { #video; #voice; #ivr };
  type DoctorAvailability = { doctorId : DoctorId; isOnline : Bool; currentCallCount : Nat };
  type NewDoctor = { id : DoctorId; principal : ?Principal; name : Text; registrationNumber : Text; hospitalId : HospitalId; branchName : ?Text; hospitalIds : [HospitalId]; region : Text; specialization : Text; verificationStatus : VerificationStatus; createdAt : Timestamp; availability : ?DoctorAvailability; shaPuid : ?Text };
  type NewTelemedicineCall = { id : CallId; patientId : PatientId; doctorId : DoctorId; triageSessionId : ?TriageSessionId; modality : CallModality; startedAt : Timestamp; endedAt : ?Timestamp; notes : Text; vitals : ?Vitals; diagnosisSummary : ?Text; hospitalId : ?HospitalId; telemedicineClaimRef : ?Text };
  type NewPrescription = { id : PrescriptionId; callId : CallId; patientId : PatientId; doctorId : DoctorId; medication : Text; dosage : Text; instructions : Text; createdAt : Timestamp; shaInterventionCode : ?Text };
  type EscalationRequest = { id : Nat; triageSessionId : TriageSessionId; patientId : PatientId; doctorId : ?DoctorId; reason : Text; timestamp : Timestamp; resolved : Bool };

  // --- Doctor-hospital attachment model ---
  type AttachmentKey = { doctorId : DoctorId; hospitalId : HospitalId };
  type DoctorHospitalAttachment = { doctorId : DoctorId; hospitalId : HospitalId; branchName : ?Text; status : VerificationStatus; attachedAt : Timestamp };

  // --- Ambulance domain ---
  type DispatchTrigger = { #patient; #doctor; #caseHandler };
  type AmbulanceStatus = { #available; #dispatched; #enRoute; #onScene; #arrived; #transporting; #offline };
  type DispatchStatus = { #broadcasting; #accepted; #enRoute; #arrived; #transporting; #completed; #autoAssigned; #canceled };
  type CaseSeverity = { #low; #moderate; #severe; #critical };
  type Ambulance = { id : AmbulanceId; unitId : Text; driverName : Text; attendantName : Text; registrationPlate : Text; currentLocation : ?GeoPoint; homeRegion : Text; status : AmbulanceStatus; createdAt : Timestamp };
  type AmbulanceDispatch = { id : Nat; trackingCode : Text; patientId : PatientId; pickupLocation : GeoPoint; destinationHospitalId : ?HospitalId; trigger : DispatchTrigger; vitals : Vitals; treatmentNeeds : Text; specializedCare : Text; caseSeverity : CaseSeverity; nearbyRadiusMeters : Nat; assignedAmbulanceId : ?AmbulanceId; autoAssigned : Bool; status : DispatchStatus; etaMinutes : ?Nat; broadcastedAt : Timestamp; acceptDeadline : Timestamp; acceptedAt : ?Timestamp; completedAt : ?Timestamp; routePoints : [GeoPoint]; currentRouteIndex : Nat; lastUpdatedAt : ?Timestamp };
  type DispatchStatusEvent = { id : Nat; dispatchId : Nat; status : DispatchStatus; timestamp : Timestamp; note : Text };

  // --- Pharmacy domain ---
  type NewPharmacy = { id : PharmacyId; name : Text; registrationNumber : Text; region : Text; gps : ?GeoPoint; phone : Text; open24Hours : Bool; lateNight : Bool; verificationStatus : VerificationStatus; createdAt : Timestamp; shaPharmacyId : ?Text };
  type PharmacyAllocation = { id : Nat; prescriptionId : PrescriptionId; pharmacyId : PharmacyId; patientId : PatientId; distanceMeters : Nat; allocatedAt : Timestamp; fulfilled : Bool };
  type PharmacyDispense = { id : Nat; pharmacyId : PharmacyId; patientId : PatientId; prescriptionRef : ?PrescriptionId; medicationName : Text; shaInterventionCode : Text; quantity : Nat; dispensedAt : Nat; servicedPeriodStart : Nat; servicedPeriodEnd : Nat; billedKES : Nat; claimRef : ?Text };

  // --- Hospitalization domain ---
  // NewHospital uses the current BranchEntry shape (with sortOrder +
  // isMainBranch), carried over verbatim from the preceding migration.
  type NewHospital = { id : HospitalId; name : Text; region : Text; gps : ?GeoPoint; registrationNumber : Text; branches : [NewBranchEntry]; verificationStatus : VerificationStatus; createdAt : Timestamp; shaFid : ?Text };
  type HospitalizationStatus = { #admitted; #inTreatment; #discharged; #transferred };
  type Procedure = { id : Nat; description : Text; performedAt : Timestamp; costKES : Nat };
  // NewHospitalization: the current shape WITH privateInsuranceApprovedKES
  // (the shape stored by the preceding migration 20260728_000100.mo).
  type NewHospitalization = { id : HospitalizationId; patientId : PatientId; hospitalId : HospitalId; caseId : ?CaseId; status : HospitalizationStatus; procedures : [Procedure]; lineItems : [BillingLineItem]; totalBilledKES : Nat; shaCoveredKES : Nat; privateInsuranceApprovedKES : Nat; patientOwesKES : Nat; admittedAt : Timestamp; dischargedAt : ?Timestamp };

  // --- Crowdfunding domain ---
  type CampaignStatus = { #open; #funded; #closed; #expired };
  // NewCrowdfundingCampaign: the current shape WITH consent /
  // stripePaymentLink (the shape stored by the preceding migration
  // 20260728_000100.mo).
  type NewCrowdfundingCampaign = { id : CampaignId; hospitalizationId : HospitalizationId; patientId : PatientId; title : Text; description : Text; goalKES : Nat; raisedKES : Nat; status : CampaignStatus; isPublic : Bool; consent : Bool; stripePaymentLink : Text; createdAt : Timestamp; closedAt : ?Timestamp };

  // --- Case handling domain ---
  type Case = { id : CaseId; patientId : PatientId; caseHandlerId : ?Principal; doctorId : ?DoctorId; ambulanceId : ?AmbulanceId; triageSessionId : ?TriageSessionId; status : CaseStatus; summary : Text; createdAt : Timestamp; updatedAt : Timestamp; closedAt : ?Timestamp };

  // --- ERP / HRMS domain ---
  type HealthcareRole = { #patient; #doctor; #case_handler; #ceo; #hr; #accountant; #marketing; #sales };
  type Employee = { id : EmployeeId; principal : ?Principal; name : Text; email : Text; role : HealthcareRole; department : Text; salaryKES : Nat; active : Bool; hiredAt : Timestamp };
  type PayrollRecord = { id : Nat; employeeId : EmployeeId; grossKES : Nat; deductionsKES : Nat; netKES : Nat; period : Text; paidAt : ?Timestamp };
  type Benefit = { id : Nat; employeeId : EmployeeId; benefitType : Text; description : Text; valueKES : Nat };
  type PerformanceReview = { id : Nat; employeeId : EmployeeId; period : Text; rating : Nat; comments : Text; reviewedAt : Timestamp };
  type LedgerEntry = { id : Nat; account : Text; description : Text; debitKES : Nat; creditKES : Nat; timestamp : Timestamp };
  type Budget = { id : Nat; department : Text; period : Text; allocatedKES : Nat; spentKES : Nat };
  type MarketingCampaign = { id : Nat; name : Text; channel : Text; budgetKES : Nat; targetKES : Nat; realizedKES : Nat; startDate : Timestamp; endDate : ?Timestamp };
  type SalesTarget = { id : Nat; employeeId : EmployeeId; period : Text; quotaKES : Nat; realizedKES : Nat };
  type SalesClient = { id : Nat; name : Text; contact : Text; region : Text; onboardedBy : EmployeeId; status : { #prospective; #onboarded; #churned }; createdAt : Timestamp };
  type KRATaxFiling = { id : Nat; period : Text; filingType : Text; amountKES : Nat; filedAt : Timestamp; status : { #draft; #filed; #paid } };

  // --- Subscription domain ---
  type Subscription = { id : SubscriptionId; patientId : PatientId; principal : Principal; status : SubscriptionStatus; channel : PaymentChannel; stripeCustomerId : ?Text; stripeSubscriptionId : ?Text; currentPeriodStart : Timestamp; currentPeriodEnd : Timestamp; createdAt : Timestamp; canceledAt : ?Timestamp; lastPromptedAt : ?Timestamp; daysPastDue : Nat };

  // --- Registration domain ---
  type StaffRole = { #caseHandler; #ceo; #hr; #accountant; #marketing; #sales; #admin };
  type StaffRegistrationStatus = { #pending; #approved; #rejected };
  type NewStaffRegistrationRequest = { id : StaffRequestId; principal : ?Principal; name : Text; phone : Text; staffRole : StaffRole; status : StaffRegistrationStatus; submittedAt : Timestamp; reviewedBy : ?Principal; reviewedAt : ?Timestamp; nationalId : Text };

  // --- Chat domain ---
  type ChatCategory = { #registration; #billing; #dispatch; #general };
  type ChatAuthor = { #customer; #staff };
  type ChatMessage = { id : MessageId; conversationId : ConversationId; author : ChatAuthor; authorPrincipal : Principal; authorName : Text; category : ChatCategory; body : Text; timestamp : Timestamp; readByCustomer : Bool };
  type ChatConversation = { id : ConversationId; userPrincipal : Principal; userName : Text; createdAt : Timestamp; lastMessageAt : Timestamp; nextMessageId : { var next : Nat }; messages : [ChatMessage] };

  // --- Auth-registration domain ---
  type MasterRole = { #member; #driver; #admin; #customerService };
  type MasterRoleSelection = { principal : Principal; activeRole : MasterRole; selectedAt : Timestamp };

  // --- Ambulance billing domain ---
  type RateCardSurcharges = { nightSurchargeKES : ?Nat; emergencySurchargeKES : ?Nat; waitingSurchargeKES : ?Nat };
  type RateCard = { ambulanceId : AmbulanceId; baseFareKES : Nat; perKilometerKES : Nat; surcharges : RateCardSurcharges; updatedAt : Timestamp };
  type BillLineKind = { #baseFare; #distance; #nightSurcharge; #emergencySurcharge; #waitingSurcharge };
  type BillLineItem = { kind : BillLineKind; description : Text; amountKES : Nat };
  type PaymentStatus = { #pending; #partial; #paid };
  type EvacuationBill = { id : Nat; evacuationCode : EvacuationCode; dispatchId : Nat; ambulanceId : AmbulanceId; patientId : PatientId; distanceMeters : Nat; lineItems : [BillLineItem]; totalKES : Nat; amountPaidKES : Nat; paymentStatus : PaymentStatus; createdAt : Timestamp; updatedAt : Timestamp };

  // --- AccessControlState shape ---
  type UserRole = { #admin; #user; #guest };
  type AccessControlState = { var adminAssigned : Bool; userRoles : Map.Map<Principal, UserRole> };

  // --- Compliance domain ---
  type ConsentPurpose = { #claimsSubmission; #sharedHealthRecord; #research };
  type ConsentStatus = { #granted; #revoked; #expired };
  type ConsentRecord = { id : Nat; patientId : PatientId; purpose : ConsentPurpose; status : ConsentStatus; grantedAt : Timestamp; revokedAt : ?Timestamp; expiresAt : ?Timestamp; consentVersion : Text; actorPrincipal : Text };
  type AuditAction = { #consentGrant; #consentRevoke; #registryLookup; #claimSubmission; #claimStatusPoll; #eligibilityCheck; #preauthSubmission; #credentialAccess; #dataSubjectAccess };
  type AuditOutcome = { #success; #failure; #denied };
  type AuditLogEntry = { id : Nat; action : AuditAction; actorPrincipal : Text; patientId : ?PatientId; purpose : ?ConsentPurpose; endpoint : ?Text; requestPayloadHash : ?Text; responseStatus : ?Nat; outcome : AuditOutcome; timestamp : Timestamp; detail : ?Text };
  type DSARStatus = { #pending; #fulfilled; #denied };
  type DataSubjectAccessRequest = { id : Nat; patientId : PatientId; requestedAt : Timestamp; fulfilledAt : ?Timestamp; status : DSARStatus };

  // --- HIE domain ---
  type HieEnvironment = { #sandbox; #uat; #production };
  type HieCredentials = { environment : HieEnvironment; clientId : Text; clientSecret : Text; tokenUrl : Text; apiBaseUrl : Text; accessToken : ?Text; tokenExpiresAt : ?Timestamp; lastRefreshAt : ?Timestamp };
  type Icd11Code = { code : Text; display : Text; chapter : ?Text; block : ?Text; category : ?Text; isSelectable : Bool };
  type InterventionCode = { id : Nat; localServiceName : Text; shaCode : Text; shaDescription : Text; preauthRequired : Bool; tariffKES : Nat; category : Text };

  // --- SHA claims domain ---
  type ClaimReference = Text;
  type NewShaScheme = { #SHIF; #ECCIF; #PHCF; #POMF; #ECDF };
  type EligibilityStatus = { #eligible; #notEligible; #pending; #expired };
  type NewEligibilityResult = { patientId : PatientId; scheme : NewShaScheme; status : EligibilityStatus; coverLimitKES : Nat; remainingLimitKES : Nat; validFrom : Timestamp; validUntil : ?Timestamp; memberNumber : Text; checkedAt : Timestamp };
  type EligibilityCacheSource = { #cache; #live };
  type NewCachedEligibility = { result : NewEligibilityResult; verifiedAt : Timestamp; expiresAt : Timestamp; source : EligibilityCacheSource };
  type ClaimType = { #preauthorization; #institutional; #professional };
  type ClaimStatus = { #draft; #queued; #submitted; #acknowledged; #inReview; #clinicalReview; #approved; #rejected; #sentForPayment; #sentForPaymentProcessing; #sentForSurveillance; #paymentCompleted; #paymentDeclined };
  type ClaimStatusHistoryEntry = { status : ClaimStatus; changedAt : Timestamp; detail : ?Text };
  type ClaimDiagnosis = { icd11Code : Text; description : Text };
  type ClaimProcedure = { shaInterventionCode : Text; description : Text; quantity : Nat; tariffKES : Nat };
  type GapFundingTrigger = { claimReference : ClaimReference; totalCostKES : Nat; shaApprovedKES : Nat; fundingGapKES : Nat; autoCreatedCampaignId : ?Nat; manualRequested : Bool; triggeredAt : Timestamp };
  type NewNewShaClaim = { id : Nat; claimReference : ClaimReference; patientId : PatientId; hospitalId : HospitalId; caseId : ?CaseId; hospitalizationId : ?Nat; claimType : ClaimType; scheme : NewShaScheme; diagnoses : [ClaimDiagnosis]; procedures : [ClaimProcedure]; totalClaimedKES : Nat; status : ClaimStatus; statusHistory : [ClaimStatusHistoryEntry]; fhirBundleJson : ?Text; submissionResponse : ?Text; hieClaimId : ?Text; gapFundingTrigger : ?GapFundingTrigger; createdAt : Timestamp; updatedAt : Timestamp; submittedAt : ?Timestamp; submittedBy : ?Text };

  // --- SHA config + AES + retry + data mapping (top-level stable) ---
  type ShaConfigEnvironment = { #sandbox; #production };
  type ShaBaseSettings = { baseUrl : Text; apiKey : Text; secretKey : Text; grantType : Text; clientId : Text; authEndpoint : Text; tokenRefreshInterval : Nat; oauthScope : Text };
  type ShaEndpointConfig = { eligibility : Text; facilityProvider : Text; benefitPackage : Text; preAuth : Text; claimSubmission : Text; claimStatus : Text; drugFormulary : Text };
  type ShaConfigRecord = { environment : ShaConfigEnvironment; baseSettings : ShaBaseSettings; endpoints : ShaEndpointConfig; eligibilityTtlSeconds : Nat };
  type AesConfig = { masterKeyRef : Text };
  type RetryConfig = { maxRetries : Nat; baseDelayMs : Nat; maxDelayMs : Nat; jitterFactor : Float };
  type DataMappingTransformType = { #direct; #mapCode; #concat };
  type DataMappingRule = { systemField : Text; shaField : Text; fhirPath : Text; transformType : DataMappingTransformType };
  type DataMappingSuite = { icd11Mappings : [DataMappingRule]; fhirMappings : [DataMappingRule] };

  // --- Settlement domain ---
  type SettlementAccount = { owner : Principal; subaccount : ?Blob };
  type OperationType = { #deposit; #pull; #payOut; #topUp; #allowanceGrant; #allowanceRevoke };
  type SettlementOutcome = { #success; #failed; #pending };
  type SettlementTransaction = {
    id : Nat;
    reference : Text;
    operationType : OperationType;
    fromAccount : SettlementAccount;
    toAccount : SettlementAccount;
    amountKES : Nat;
    careEventRef : ?Text;
    domainRef : ?Text;
    actorPrincipal : Principal;
    timestamp : Timestamp;
    outcome : SettlementOutcome;
  };
  type AllowanceSchedule = { #weekly; #monthly; #oneTime };
  type AllowanceStatus = { #active; #revoked; #lapsed };
  type AllowanceRecord = {
    id : Nat;
    owner : Principal;
    spender : Principal;
    amountKES : Nat;
    schedule : AllowanceSchedule;
    nextPullAt : ?Timestamp;
    status : AllowanceStatus;
    createdAt : Timestamp;
    revokedAt : ?Timestamp;
  };
  type SettlementAssetType = { #placeholder; #stablecoin };
  type SettlementAssetStatus = {
    var assetType : SettlementAssetType;
    var ledgerCanisterId : ?Text;
    var icrc2Enabled : Bool;
    var ready : Bool;
  };
  type SettlementPool = {
    var totalContributedKES : Nat;
    var totalPaidOutKES : Nat;
    var totalToppedUpKES : Nat;
    var currentBalanceKES : Nat;
    var lastUpdated : Timestamp;
  };

  // --- DHA/AfyaLink domain types ---
  type DhaSettings = {
    clientId : Text;
    clientSecret : Text;
    basicAuthAgent : Text;
    basicAuthUsername : Text;
    basicAuthPassword : Text;
    rsaPublicKey : Text;
    rsaPrivateKey : Text;
  };
  type DhaNotificationRecord = {
    id : Nat;
    payload : Text;
    verified : Bool;
    receivedAt : Timestamp;
  };

  // --- Triage AI config ---
  type NewAiProvider = { #openai; #anthropic; #google };
  type NewAiConfig = { provider : NewAiProvider; apiKey : Text; model : Text };

  // --- Auth-credentials domain ---
  type CredentialKind = { #member; #provider; #staff };
  type NewMemberCredential = {
    phone : Text;
    passwordHash : Text;
    nationalId : Text;
    patientId : PatientId;
    credentialKind : CredentialKind;
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };
  type ResetToken = {
    token : Text;
    phone : Text;
    patientId : PatientId;
    issuedAt : Timestamp;
    expiresAt : Timestamp;
    consumed : Bool;
  };

  // --- Auth-sessions domain ---
  type SessionRecord = {
    token : Text;
    phone : Text;
    principal : Principal;
    role : CredentialKind;
    patientId : PatientId;
    name : Text;
    nationalId : Text;
    credentialKind : CredentialKind;
    issuedAt : Timestamp;
    lastActivityAt : Timestamp;
    expiresAt : Timestamp;
  };

  // --- DHI callback config ---
  type DhiCallbackConfig = {
    basicAuthUser : Text;
    basicAuthPass : Text;
    ipWhitelist : [Text];
  };

  // --- Facility onboarding domain ---
  type FacilityOnboardingId = Nat;
  type AdapterMode = { #directFhir; #portalMode; #prebuiltConnector };
  type ConnectorPreset = { #openmrs; #kehmis; #smartApplications; #custom };
  type ConnectionStatus = { #connected; #disconnected; #unverified };
  type FacilityRegistryLookup = {
    fid : Text;
    facilityName : Text;
    facilityLevel : Text;
    region : Text;
    kephLevel : Text;
    verifiedAt : Timestamp;
  };
  type HandshakeResult = {
    success : Bool;
    httpsValid : Bool;
    sslValidated : Bool;
    httpStatus : Nat;
    responseTimeMs : Nat;
    reason : Text;
    checkedAt : Timestamp;
  };
  type IntegrationEndpointsInput = {
    webhookUrl : Text;
    hmisApiBaseUrl : Text;
    hmisApiKey : Text;
    adapterMode : AdapterMode;
    connectorPreset : ?ConnectorPreset;
  };
  type FacilityOnboarding = {
    id : FacilityOnboardingId;
    mflCode : Text;
    registryLookup : ?FacilityRegistryLookup;
    endpoints : IntegrationEndpointsInput;
    status : ConnectionStatus;
    lastHandshake : ?HandshakeResult;
    onboardedBy : Principal;
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  // --- Staff-approval audit domain ---
  type StaffApprovalAction = { #approve; #reject; #revoke };
  type StaffApprovalAuditEntry = {
    id : Nat;
    approverPrincipal : Text;
    approverName : Text;
    targetPrincipal : Text;
    targetName : Text;
    targetPhone : Text;
    staffRole : StaffRole;
    action : StaffApprovalAction;
    timestamp : Timestamp;
  };

  // --- Developer-feedback domain ---
  type FeedbackCategory = { #uiUx; #logicBug; #shaClaimFailure; #speed; #other };
  type FeedbackStatus = { #pending; #reviewed; #approved; #dismissed };
  type FeedbackSubmission = {
    id : Text;
    submitterPrincipal : Principal;
    submitterPhone : Text;
    submitterRole : Text;
    category : FeedbackCategory;
    description : Text;
    impactedWorkflow : Text;
    pageUrl : Text;
    screenshotId : ?Text;
    status : FeedbackStatus;
    adminNotes : ?Text;
    dismissReason : ?Text;
    createdAt : Int;
    updatedAt : Int;
  };
  type FeedbackDraft = {
    id : Text;
    ownerPrincipal : Principal;
    title : Text;
    compiledPrompt : Text;
    createdAt : Int;
  };
  type NoteCategory = { #bug; #flowCorrection; #enhancement; #integration };
  type DeveloperNote = {
    id : Text;
    ownerPrincipal : Principal;
    title : Text;
    category : NoteCategory;
    affectedView : Text;
    description : Text;
    compiledPrompt : Text;
    createdAt : Int;
  };

  // --- SEO content domain ---
  type ArticleId = Nat;
  type BilingualText = { en : Text; sw : Text };
  type FaqItem = { question : BilingualText; answer : BilingualText };
  type ArticleCategory = {
    #hospitalEmergency;
    #shaFunding;
    #telemedicineTriage;
    #pharmacyDiagnostics;
    #patientGuide;
  };
  type Article = {
    id : ArticleId;
    slug : Text;
    title : BilingualText;
    summary : BilingualText;
    body : BilingualText;
    category : ArticleCategory;
    faqItems : [FaqItem];
    relatedSlugs : [Text];
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };
  type RegionalDirectory = {
    slug : Text;
    displayName : BilingualText;
    geoPoint : GeoPoint;
    description : BilingualText;
  };

  // --- Marketing Hub domain types ---
  type SocialPlatform = { #twitter; #facebook; #linkedin };
  type SocialPostStatus = { #draft; #scheduled; #published };
  type SocialPost = {
    id : Nat;
    topic : Text;
    platform : SocialPlatform;
    content : Text;
    hashtags : [Text];
    status : SocialPostStatus;
    scheduledDate : ?Int;
    bufferResult : ?Text;
    createdAt : Int;
    updatedAt : Int;
  };
  type CalendarEntry = {
    id : Nat;
    postId : Nat;
    scheduledDate : Int;
    platform : SocialPlatform;
    status : SocialPostStatus;
  };
  type NewMarketingArticle = {
    id : Nat;
    slug : Text;
    title : BilingualText;
    summary : BilingualText;
    body : BilingualText;
    category : ArticleCategory;
    faqItems : [FaqItem];
    relatedSlugs : [Text];
    isPublished : Bool;
    autoPublishEnabled : Bool;
    authorId : ?Text;
    createdAt : Int;
    updatedAt : Int;
  };
  type DarajaEnvironment = { #sandbox; #production };
  type DarajaCredentials = {
    consumerKey : Text;
    consumerSecret : Text;
    shortcode : Text;
    passkey : Text;
    environment : DarajaEnvironment;
  };
  type DarajaTransaction = {
    id : Text;
    phone : Text;
    amount : Nat;
    checkoutRequestId : Text;
    resultCode : Nat;
    resultDesc : Text;
    timestamp : Timestamp;
  };
  type BufferCredentials = {
    accessToken : Text;
  };
  type BufferPushResult = {
    id : Nat;
    postId : Nat;
    success : Bool;
    errorMessage : ?Text;
    scheduledAt : ?Int;
    timestamp : Timestamp;
  };

  // --- Referrals domain types ---
  type ReferralPriority = { #routine; #urgent; #emergency };
  type ReferralStatus = { #pending; #accepted; #declined; #completed };
  type Referral = {
    id : Text;
    fromDoctorId : DoctorId;
    toDoctorId : DoctorId;
    patientId : PatientId;
    reason : Text;
    priority : ReferralPriority;
    status : ReferralStatus;
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  // --- Doctor reviews domain types ---
  type DoctorReview = {
    id : Text;
    doctorId : DoctorId;
    memberId : Text;
    rating : Nat8;
    reviewText : Text;
    consultationId : Text;
    createdAt : Timestamp;
  };

  // --- Doctor scheduling domain types ---
  type SlotStatus = { #open; #booked; #completed };
  type AvailabilitySlot = {
    id : Text;
    doctorId : DoctorId;
    startTime : Timestamp;
    endTime : Timestamp;
    status : SlotStatus;
  };
  type AppointmentStatus = { #requested; #confirmed; #cancelled };
  type AppointmentRequest = {
    id : Text;
    slotId : Text;
    patientId : PatientId;
    reason : Text;
    status : AppointmentStatus;
    createdAt : Timestamp;
  };

  // --- Session management domain types ---
  type SessionEventType = { #login; #logout; #refresh; #revoke };
  type SessionActivityEvent = {
    eventId : Text;
    principal : Principal;
    eventType : SessionEventType;
    at : Timestamp;
    deviceLabel : Text;
  };
  type SessionManagementRecord = {
    tokenId : Text;
    principal : Principal;
    deviceLabel : Text;
    lastActiveAt : Timestamp;
    createdAt : Timestamp;
    ipAddress : Text;
  };
  type SessionRecoveryRequest = {
    id : Text;
    principalOrEmail : Text;
    token : Text;
    expiresAt : Timestamp;
    used : Bool;
    createdAt : Timestamp;
  };

  // --- Ambulance replay domain types ---
  type RoutePoint = {
    lat : Float;
    lng : Float;
    timestamp : Timestamp;
  };
  type TripReplay = {
    tripId : Text;
    routePoints : [RoutePoint];
    fareBreakdown : Text;
    startedAt : Timestamp;
    completedAt : Timestamp;
  };

  // --- Notifications domain types ---
  type NotificationChannel = { #email; #sms };
  type NotificationStatus = { #queued; #sent; #failed };
  type NotificationLog = {
    id : Text;
    recipientPrincipal : Principal;
    channel : NotificationChannel;
    subject : Text;
    body : Text;
    status : NotificationStatus;
    sentAt : Timestamp;
    relatedEntityType : Text;
    relatedEntityId : Text;
  };

  // --- Pre-authorization domain types ---
  type PreAuthProcedureType = { #investigation; #surgery; #admission };
  type PreAuthStatus = { #pending; #approved; #denied };
  type PreAuthRequest = {
    id : Text;
    patientId : PatientId;
    clinicianId : Text;
    procedureType : PreAuthProcedureType;
    procedureCode : Text;
    clinicalJustification : Text;
    estimatedCost : Nat;
    status : PreAuthStatus;
    submittedAt : Timestamp;
    decidedAt : Timestamp;
    decisionReason : Text;
  };

  // --- FHIR Claim Bundle digital-signature types ---
  type SignatureRole = { #attendingDoctor; #billingSupervisor };
  type Signature = {
    signerPrincipal : Principal;
    signerName : Text;
    signerRole : SignatureRole;
    signedPayloadHash : Text;
    signedAt : Timestamp;
  };

  // --- Weekly content calendar types ---
  type CalendarEntryStatus = { #draft; #scheduled; #published };
  type WeeklyCalendarEntry = {
    id : Text;
    date : Int;
    platform : Text;
    topic : Text;
    articleId : Text;
    status : CalendarEntryStatus;
  };

  // --- Patient deposit request domain types ---
  type DepositLineItem = { category : Text; description : Text; estimatedCostKES : Nat };
  type DepositRequestStatus = { #requested; #partiallyPaid; #fullyCovered };
  type DepositRequest = {
    id : Text;
    hospitalizationId : HospitalizationId;
    lineItems : [DepositLineItem];
    totalEstimatedKES : Nat;
    status : DepositRequestStatus;
    requestedAt : Timestamp;
    updatedAt : Timestamp;
  };

  // --- Stripe configuration (carried over from preceding migration) ---
  type StripeConfiguration = {
    secretKey : Text;
    allowedCountries : [Text];
  };

  // --- Doctor workspace domain types (carried over from preceding migration) ---
  // Inlined from types/doctor-workspace.mo. The lib layer
  // (lib/doctor-workspace.mo) and mixin (mixins/doctor-workspace-api.mo)
  // own the runtime behavior; the migration only needs the stable shapes
  // so the stable fields can be typed.

  // ICD-11 diagnosis tag (Assessment section, multi-select).
  type Icd11DiagnosisTag = {
    code : Text;
    display : Text;
  };

  // SHA intervention code selection (Plan section, multi-select).
  type ShaInterventionCodeSelection = {
    code : Text;
    display : Text;
  };

  // E-prescription entry (Plan section).
  type EPrescription = {
    drug : Text;
    dose : Text;
    route : Text;
    frequency : Text;
    duration : Text;
    shaInterventionCode : ?Text;
  };

  // The four canonical SOAP sections.
  type SoapPlan = {
    interventionCodes : [ShaInterventionCodeSelection];
    ePrescriptions : [EPrescription];
  };
  type SoapSections = {
    subjective : Text;
    objective : Text;
    assessment : [Icd11DiagnosisTag];
    plan : SoapPlan;
  };

  // Lifecycle status of a SOAP note.
  type SoapNoteStatus = {
    #draft;
    #signed;
    #amended;
  };

  // A structured SOAP note. The optional join keys (callId /
  // hospitalizationId / caseId) link back to the originating encounter.
  // `signatures` carries the digital signatures (attending doctor +
  // billing supervisor) using the inlined Signature type so lib/fhir.mo
  // isFullySigned can gate submission. `claimSubmissionId` is the
  // optional join key to the one-click FHIR bundle submission record.
  type SoapNote = {
    id : Nat;
    callId : ?CallId;
    hospitalizationId : ?HospitalizationId;
    caseId : ?CaseId;
    doctorId : DoctorId;
    patientId : PatientId;
    hospitalId : ?HospitalId;
    sections : SoapSections;
    status : SoapNoteStatus;
    signatures : [Signature];
    createdAt : Timestamp;
    updatedAt : Timestamp;
    claimSubmissionId : ?Nat;
  };

  // Lifecycle status of a one-click FHIR bundle submission.
  type ClaimSubmissionStatus = {
    #draft;
    #previewed;
    #submitted;
    #accepted;
    #rejected;
  };

  // A one-click FHIR bundle submission record. `soapNoteId` is the
  // originating SOAP note; `claimReference` is the zero-padded SHA claim
  // reference; `fhirBundleJson` is the FHIR R4 bundle JSON snapshot kept
  // for audit (the preview panel reads this; the one-click submit
  // transmits it); `submittedAt` is the transmission timestamp;
  // `hieResponse` is the optional HIE response body.
  type ClaimSubmission = {
    id : Nat;
    soapNoteId : Nat;
    claimReference : ?Text;
    status : ClaimSubmissionStatus;
    fhirBundleJson : ?Text;
    submittedAt : ?Timestamp;
    hieResponse : ?Text;
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  // --- DHI dashboard domain types (carried over from preceding migration) ---
  // Inlined from types/dhi-dashboard.mo. The lib layer
  // (lib/dhi-dashboard.mo) and mixin (mixins/dhi-dashboard-api.mo) own
  // the runtime behavior; the migration only needs the stable shape of
  // the demo seed store so the new stable field can be typed. The DHI
  // dashboard COMPOSES existing domain state (shaClaims, preauths,
  // icd11Codes, pharmacy tariffs, FHIR builders, DHA connectivity,
  // M-Pesa, biometric verify) rather than duplicating it — the only new
  // stable state is the demo seed store.

  // Re-exported SHA scheme (matches NewShaScheme above; the dashboard
  // composes existing SHA claims state).
  type DhiShaScheme = { #SHIF; #ECCIF; #PHCF; #POMF; #ECDF };

  // Patient context card shown in the top header (System State Bar).
  type DhiPatientContext = {
    name : Text;
    crId : ?Text;
    afyaYanguId : ?Text;
    nationalId : ?Text;
    age : ?Nat;
    gender : ?Text;
    shaRegistrationStatus : Text;
    capitatedFacilityName : ?Text;
  };

  // Fund coverage badges shown in the top header.
  type DhiFundCoverage = {
    phcfActive : Bool;
    shifCovered : Bool;
    eccifPreAuthorized : Bool;
  };

  // A single drug prescription line in the Doctor panel's prescription
  // grid.
  type DhiPrescriptionLine = {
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

  // A single Claims Tracking Ledger row.
  type DhiClaimLedgerEntry = {
    claimId : ClaimReference;
    submissionTimestamp : Timestamp;
    fundCategory : DhiShaScheme;
    claimValueKes : Nat;
    adjudicationStatus : ClaimStatus;
    isDemo : Bool;
  };

  // Demo seed data for first-load demonstration. ALL demo data is
  // clearly flagged (`isDemo = true` on every claim ledger entry) and
  // isolated from real records.
  type DhiDemoSeed = {
    demoPatients : [DhiPatientContext];
    demoPrescriptions : [DhiPrescriptionLine];
    demoClaims : [DhiClaimLedgerEntry];
    demoCoverageScenarios : [DhiFundCoverage];
    seededAt : Timestamp;
  };

  // --- Data Vault, Triage Tokenization & Compliance Content domain
  // types (new in this migration) ---
  // Inlined from types/data-vault-triage-compliance.mo. The lib layer
  // (lib/data-vault-triage-compliance.mo) and mixin
  // (mixins/data-vault-triage-compliance-api.mo) own the runtime
  // behavior; the migration only needs the stable shapes so the 3 new
  // stable fields can be typed. This domain is purely additive — it
  // does NOT modify the existing triage OpenAI key handling,
  // ai-config, auth-credentials, or any existing stable field.

  // EncryptedSecret: the AES-256-encrypted client API key stored at
  // rest. Mirrors Common.EncryptedSecret (ciphertext + nonce +
  // algorithm). The plaintext key NEVER leaves the canister; only the
  // masked read-back view is returned to the Super Admin UI.
  type EncryptedSecret = {
    ciphertext : Blob;
    nonce : Blob;
    algorithm : Text;
  };

  // Hosting environment selector for the Data Vault & API Hosting
  // Settings tab. `#localKenya` selects the Localhost / On-Premise
  // (Kenya) environment; `#awsCapeTown` selects the AWS Cape Town
  // (af-south-1) environment.
  type DataVaultEnvironment = {
    #localKenya;
    #awsCapeTown;
  };

  // The persisted Data Vault & API Hosting configuration. Stored in a
  // single mutable record so the lib/mixin can mutate it by reference
  // (mirrors aiConfig / dhaSettings / stripeConfig). The
  // `clientApiKey` is the X-App-Client-Key encrypted at rest via
  // lib/aes-encryption.mo (EncryptedSecret — ciphertext + nonce +
  // algorithm); the plaintext key NEVER leaves the canister. The
  // `encryptionStandard` is the non-editable badge text shown in the
  // Super Admin UI ("AES-256 Enabled"). `updatedAt` records the last
  // save timestamp so the admin view can show when the config was last
  // modified.
  type DataVaultConfig = {
    environment : DataVaultEnvironment;
    apiEndpointUrl : Text;
    awsRegion : Text;
    clientApiKey : ?EncryptedSecret;
    encryptionStandard : Text;
    updatedAt : ?Timestamp;
  };

  // The compliance document category. Maps to the four compliance
  // cards rendered ABOVE the existing category grid on the public
  // Resource Center page:
  //   - #dpa2019 — Category A: Kenya Data Protection Act, 2019
  //   - #digitalHealthAct2023 — Category B: Digital Health Act (2023)
  //   - #shaPrivacy — Category C: Social Health Authority (SHA) Privacy
  //   - #aiTriageGovernance — Category D: AI Triage Clinical Governance
  type ComplianceDocCategory = {
    #dpa2019;
    #digitalHealthAct2023;
    #shaPrivacy;
    #aiTriageGovernance;
  };

  // A persisted compliance & regulation document. `id` is the stable
  // Nat identifier; `slug` is the URL-safe identifier used in the
  // detail route (e.g. /resources/compliance/<slug>). `title`,
  // `summary`, and `body` are bilingual (EN/SW) so a single record
  // serves both audiences. `category` maps to the four compliance
  // cards. `faqItems` carries optional bilingual FAQ entries for the
  // detail view. `createdAt` / `updatedAt` track the edit history so
  // the admin can see when the content was last modified. Compliance
  // content is seeded/persisted in the backend so it is editable and
  // survives reloads.
  type ComplianceDoc = {
    id : Nat;
    slug : Text;
    title : BilingualText;
    summary : BilingualText;
    body : BilingualText;
    category : ComplianceDocCategory;
    faqItems : [FaqItem];
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  // OldActor = NewActor of the preceding migration (20260729_010000.mo).
  // It has every stable field the chain has produced so far (including
  // the 1 dhiDemoSeed field introduced by the preceding migration)
  // EXCEPT the 3 new fields introduced here.
  type OldActor = {
    accessControlState : AccessControlState;
    patients : Map.Map<PatientId, NewPatient>;
    patientsByPrincipal : Map.Map<Principal, PatientId>;
    nextPatientId : { var next : Nat };
    triageSessions : Map.Map<TriageSessionId, TriageSession>;
    nextTriageSessionId : { var next : Nat };
    doctors : Map.Map<DoctorId, NewDoctor>;
    calls : Map.Map<CallId, NewTelemedicineCall>;
    prescriptions : Map.Map<PrescriptionId, NewPrescription>;
    escalations : Map.Map<Nat, EscalationRequest>;
    nextDoctorId : { var next : Nat };
    nextCallId : { var next : Nat };
    nextPrescriptionId : { var next : Nat };
    nextEscalationId : { var next : Nat };
    ambulances : Map.Map<AmbulanceId, Ambulance>;
    dispatches : Map.Map<Nat, AmbulanceDispatch>;
    dispatchStatusEvents : Map.Map<Nat, DispatchStatusEvent>;
    preAdmissions : Map.Map<Nat, PreAdmissionNotification>;
    bedBoard : Map.Map<HospitalId, BedAvailability>;
    nextAmbulanceId : { var next : Nat };
    nextDispatchId : { var next : Nat };
    nextDispatchStatusEventId : { var next : Nat };
    nextPreAdmissionId : { var next : Nat };
    pharmacies : Map.Map<PharmacyId, NewPharmacy>;
    pharmacyAllocations : Map.Map<Nat, PharmacyAllocation>;
    nextPharmacyId : { var next : Nat };
    nextAllocationId : { var next : Nat };
    hospitals : Map.Map<HospitalId, NewHospital>;
    hospitalizations : Map.Map<HospitalizationId, NewHospitalization>;
    nextHospitalId : { var next : Nat };
    nextHospitalizationId : { var next : Nat };
    campaigns : Map.Map<CampaignId, NewCrowdfundingCampaign>;
    contributions : Map.Map<Nat, Contribution>;
    nextCampaignId : { var next : Nat };
    nextContributionId : { var next : Nat };
    cases : Map.Map<CaseId, Case>;
    caseEvents : Map.Map<Nat, CaseEvent>;
    nextCaseId : { var next : Nat };
    nextCaseEventId : { var next : Nat };
    employees : Map.Map<EmployeeId, Employee>;
    payroll : Map.Map<Nat, PayrollRecord>;
    benefits : Map.Map<Nat, Benefit>;
    performanceReviews : Map.Map<Nat, PerformanceReview>;
    ledger : Map.Map<Nat, LedgerEntry>;
    budgets : Map.Map<Nat, Budget>;
    marketingCampaigns : Map.Map<Nat, MarketingCampaign>;
    salesTargets : Map.Map<Nat, SalesTarget>;
    salesClients : Map.Map<Nat, SalesClient>;
    kraFilings : Map.Map<Nat, KRATaxFiling>;
    nextEmployeeId : { var next : Nat };
    nextPayrollId : { var next : Nat };
    nextBenefitId : { var next : Nat };
    nextReviewId : { var next : Nat };
    nextLedgerId : { var next : Nat };
    nextBudgetId : { var next : Nat };
    nextMarketingCampaignId : { var next : Nat };
    nextSalesTargetId : { var next : Nat };
    nextSalesClientId : { var next : Nat };
    nextKraFilingId : { var next : Nat };
    subscriptions : Map.Map<SubscriptionId, Subscription>;
    subscriptionsByPatient : Map.Map<PatientId, SubscriptionId>;
    nextSubscriptionId : { var next : Nat };
    staffRegistrationRequests : Map.Map<StaffRequestId, NewStaffRegistrationRequest>;
    nextStaffRequestId : { var next : Nat };
    chatConversations : Map.Map<ConversationId, ChatConversation>;
    chatConversationsByPrincipal : Map.Map<Principal, ConversationId>;
    nextChatConversationId : { var next : Nat };
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>;
    rateCards : Map.Map<AmbulanceId, RateCard>;
    bills : Map.Map<Nat, EvacuationBill>;
    billsByCode : Map.Map<EvacuationCode, Nat>;
    nextBillId : { var next : Nat };
    consents : Map.Map<Nat, ConsentRecord>;
    auditLog : Map.Map<Nat, AuditLogEntry>;
    dsars : Map.Map<Nat, DataSubjectAccessRequest>;
    consentNext : { var next : Nat };
    auditNext : { var next : Nat };
    dsarNext : { var next : Nat };
    hieCredentials : Map.Map<Text, HieCredentials>;
    interventionCodes : Map.Map<Nat, InterventionCode>;
    icd11Codes : Map.Map<Text, Icd11Code>;
    interventionNext : { var next : Nat };
    shaClaims : Map.Map<Nat, NewNewShaClaim>;
    claimsByReference : Map.Map<ClaimReference, Nat>;
    eligibilityCache : Map.Map<PatientId, NewEligibilityResult>;
    claimNext : { var next : Nat };
    settlementTransactions : Map.Map<Nat, SettlementTransaction>;
    nextSettlementTransactionId : { var next : Nat };
    settlementAllowances : Map.Map<Nat, AllowanceRecord>;
    nextSettlementAllowanceId : { var next : Nat };
    settlementPool : SettlementPool;
    settlementAssetStatus : SettlementAssetStatus;
    dhaSettings : { var value : DhaSettings };
    dhaNotifications : Map.Map<Nat, DhaNotificationRecord>;
    nextDhaNotificationId : { var next : Nat };
    aiConfig : { var value : NewAiConfig };
    memberCredentials : Map.Map<Text, NewMemberCredential>;
    passwordResetTokens : Map.Map<Text, ResetToken>;
    nextResetTokenSeed : { var next : Nat };
    dhiCallbackConfig : { var value : DhiCallbackConfig };
    pharmacyDispenses : Map.Map<Nat, PharmacyDispense>;
    nextDispenseId : { var next : Nat };
    facilityOnboardings : Map.Map<FacilityOnboardingId, FacilityOnboarding>;
    nextFacilityOnboardingId : { var next : Nat };
    staffApprovalAuditLog : Map.Map<Nat, StaffApprovalAuditEntry>;
    staffApprovalAuditNextId : { var next : Nat };
    cachedEligibility : Map.Map<PatientId, NewCachedEligibility>;
    shaConfig : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord };
    aesConfig : AesConfig;
    retryConfig : RetryConfig;
    dataMappingSuite : { var value : DataMappingSuite };
    feedbackSubmissions : Map.Map<Text, FeedbackSubmission>;
    featureDrafts : Map.Map<Text, FeedbackDraft>;
    developerNotes : Map.Map<Text, DeveloperNote>;
    seoArticles : Map.Map<ArticleId, Article>;
    seoRegions : Map.Map<Text, RegionalDirectory>;
    sessions : Map.Map<Text, SessionRecord>;
    nextSessionTokenSeed : { var next : Nat };
    attachments : Map.Map<AttachmentKey, DoctorHospitalAttachment>;
    // --- Marketing Hub ---
    marketingPosts : Map.Map<Nat, SocialPost>;
    nextMarketingPostId : { var next : Nat };
    calendarEntries : Map.Map<Nat, CalendarEntry>;
    nextCalendarEntryId : { var next : Nat };
    marketingArticles : Map.Map<Nat, NewMarketingArticle>;
    nextMarketingArticleId : { var next : Nat };
    darajaCredentials : { var value : DarajaCredentials };
    darajaTransactions : Map.Map<Text, DarajaTransaction>;
    bufferCredentials : { var value : BufferCredentials };
    bufferPushResults : Map.Map<Nat, BufferPushResult>;
    nextBufferPushId : { var next : Nat };
    // --- Referrals ---
    referrals : Map.Map<Text, Referral>;
    nextReferralId : { var next : Nat };
    // --- Doctor reviews ---
    doctorReviews : Map.Map<Text, DoctorReview>;
    nextDoctorReviewId : { var next : Nat };
    // --- Doctor scheduling ---
    availabilitySlots : Map.Map<Text, AvailabilitySlot>;
    appointmentRequests : Map.Map<Text, AppointmentRequest>;
    nextAvailabilitySlotId : { var next : Nat };
    nextAppointmentRequestId : { var next : Nat };
    // --- Session management ---
    sessionActivityEvents : Map.Map<Text, SessionActivityEvent>;
    nextSessionActivityEventId : { var next : Nat };
    sessionManagementRecords : Map.Map<Text, SessionManagementRecord>;
    nextSessionManagementId : { var next : Nat };
    sessionRecoveryRequests : Map.Map<Text, SessionRecoveryRequest>;
    nextRecoveryRequestId : { var next : Nat };
    drLoveOnlineStatus : { var online : Bool };
    // --- Ambulance replay ---
    tripReplays : Map.Map<Text, TripReplay>;
    // --- Notifications ---
    notificationLogs : Map.Map<Text, NotificationLog>;
    nextNotificationId : { var next : Nat };
    // --- Pre-authorization ---
    preAuthRequests : Map.Map<Text, PreAuthRequest>;
    nextPreAuthId : { var next : Nat };
    // --- FHIR Claim Bundle digital signatures ---
    claimSignatures : Map.Map<Nat, [Signature]>;
    // --- Secondary SHA intervention-code index ---
    shaCodeIndex : Map.Map<Text, Nat>;
    // --- Weekly content calendar ---
    weeklyCalendarEntries : Map.Map<Text, WeeklyCalendarEntry>;
    nextWeeklyCalendarEntryId : { var next : Nat };
    // --- Patient deposit requests ---
    depositRequests : Map.Map<Text, DepositRequest>;
    nextDepositRequestId : { var next : Nat };
    // --- Stripe configuration ---
    stripeConfig : { var value : ?StripeConfiguration };
    // --- Doctor workspace ---
    soapNotes : Map.Map<Nat, SoapNote>;
    claimSubmissions : Map.Map<Nat, ClaimSubmission>;
    nextSoapNoteId : { var next : Nat };
    nextClaimSubmissionId : { var next : Nat };
    // --- DHI dashboard demo seed ---
    dhiDemoSeed : { var value : ?DhiDemoSeed };
  };

  // NewActor: identical to OldActor except for the 3 new stable fields
  // (dataVaultConfig, complianceDocs, nextComplianceDocId).
  // dataVaultConfig is initialized to { var value = null } — there is
  // no legacy Data Vault config (the domain is new). complianceDocs is
  // initialized to Map.empty() — the lib layer (seedComplianceDocs)
  // seeds the four compliance cards lazily on first query.
  // nextComplianceDocId is initialized to { var next = 1 } so the first
  // seeded document gets id 1.
  type NewActor = {
    accessControlState : AccessControlState;
    patients : Map.Map<PatientId, NewPatient>;
    patientsByPrincipal : Map.Map<Principal, PatientId>;
    nextPatientId : { var next : Nat };
    triageSessions : Map.Map<TriageSessionId, TriageSession>;
    nextTriageSessionId : { var next : Nat };
    doctors : Map.Map<DoctorId, NewDoctor>;
    calls : Map.Map<CallId, NewTelemedicineCall>;
    prescriptions : Map.Map<PrescriptionId, NewPrescription>;
    escalations : Map.Map<Nat, EscalationRequest>;
    nextDoctorId : { var next : Nat };
    nextCallId : { var next : Nat };
    nextPrescriptionId : { var next : Nat };
    nextEscalationId : { var next : Nat };
    ambulances : Map.Map<AmbulanceId, Ambulance>;
    dispatches : Map.Map<Nat, AmbulanceDispatch>;
    dispatchStatusEvents : Map.Map<Nat, DispatchStatusEvent>;
    preAdmissions : Map.Map<Nat, PreAdmissionNotification>;
    bedBoard : Map.Map<HospitalId, BedAvailability>;
    nextAmbulanceId : { var next : Nat };
    nextDispatchId : { var next : Nat };
    nextDispatchStatusEventId : { var next : Nat };
    nextPreAdmissionId : { var next : Nat };
    pharmacies : Map.Map<PharmacyId, NewPharmacy>;
    pharmacyAllocations : Map.Map<Nat, PharmacyAllocation>;
    nextPharmacyId : { var next : Nat };
    nextAllocationId : { var next : Nat };
    hospitals : Map.Map<HospitalId, NewHospital>;
    hospitalizations : Map.Map<HospitalizationId, NewHospitalization>;
    nextHospitalId : { var next : Nat };
    nextHospitalizationId : { var next : Nat };
    campaigns : Map.Map<CampaignId, NewCrowdfundingCampaign>;
    contributions : Map.Map<Nat, Contribution>;
    nextCampaignId : { var next : Nat };
    nextContributionId : { var next : Nat };
    cases : Map.Map<CaseId, Case>;
    caseEvents : Map.Map<Nat, CaseEvent>;
    nextCaseId : { var next : Nat };
    nextCaseEventId : { var next : Nat };
    employees : Map.Map<EmployeeId, Employee>;
    payroll : Map.Map<Nat, PayrollRecord>;
    benefits : Map.Map<Nat, Benefit>;
    performanceReviews : Map.Map<Nat, PerformanceReview>;
    ledger : Map.Map<Nat, LedgerEntry>;
    budgets : Map.Map<Nat, Budget>;
    marketingCampaigns : Map.Map<Nat, MarketingCampaign>;
    salesTargets : Map.Map<Nat, SalesTarget>;
    salesClients : Map.Map<Nat, SalesClient>;
    kraFilings : Map.Map<Nat, KRATaxFiling>;
    nextEmployeeId : { var next : Nat };
    nextPayrollId : { var next : Nat };
    nextBenefitId : { var next : Nat };
    nextReviewId : { var next : Nat };
    nextLedgerId : { var next : Nat };
    nextBudgetId : { var next : Nat };
    nextMarketingCampaignId : { var next : Nat };
    nextSalesTargetId : { var next : Nat };
    nextSalesClientId : { var next : Nat };
    nextKraFilingId : { var next : Nat };
    subscriptions : Map.Map<SubscriptionId, Subscription>;
    subscriptionsByPatient : Map.Map<PatientId, SubscriptionId>;
    nextSubscriptionId : { var next : Nat };
    staffRegistrationRequests : Map.Map<StaffRequestId, NewStaffRegistrationRequest>;
    nextStaffRequestId : { var next : Nat };
    chatConversations : Map.Map<ConversationId, ChatConversation>;
    chatConversationsByPrincipal : Map.Map<Principal, ConversationId>;
    nextChatConversationId : { var next : Nat };
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>;
    rateCards : Map.Map<AmbulanceId, RateCard>;
    bills : Map.Map<Nat, EvacuationBill>;
    billsByCode : Map.Map<EvacuationCode, Nat>;
    nextBillId : { var next : Nat };
    consents : Map.Map<Nat, ConsentRecord>;
    auditLog : Map.Map<Nat, AuditLogEntry>;
    dsars : Map.Map<Nat, DataSubjectAccessRequest>;
    consentNext : { var next : Nat };
    auditNext : { var next : Nat };
    dsarNext : { var next : Nat };
    hieCredentials : Map.Map<Text, HieCredentials>;
    interventionCodes : Map.Map<Nat, InterventionCode>;
    icd11Codes : Map.Map<Text, Icd11Code>;
    interventionNext : { var next : Nat };
    shaClaims : Map.Map<Nat, NewNewShaClaim>;
    claimsByReference : Map.Map<ClaimReference, Nat>;
    eligibilityCache : Map.Map<PatientId, NewEligibilityResult>;
    claimNext : { var next : Nat };
    settlementTransactions : Map.Map<Nat, SettlementTransaction>;
    nextSettlementTransactionId : { var next : Nat };
    settlementAllowances : Map.Map<Nat, AllowanceRecord>;
    nextSettlementAllowanceId : { var next : Nat };
    settlementPool : SettlementPool;
    settlementAssetStatus : SettlementAssetStatus;
    dhaSettings : { var value : DhaSettings };
    dhaNotifications : Map.Map<Nat, DhaNotificationRecord>;
    nextDhaNotificationId : { var next : Nat };
    aiConfig : { var value : NewAiConfig };
    memberCredentials : Map.Map<Text, NewMemberCredential>;
    passwordResetTokens : Map.Map<Text, ResetToken>;
    nextResetTokenSeed : { var next : Nat };
    dhiCallbackConfig : { var value : DhiCallbackConfig };
    pharmacyDispenses : Map.Map<Nat, PharmacyDispense>;
    nextDispenseId : { var next : Nat };
    facilityOnboardings : Map.Map<FacilityOnboardingId, FacilityOnboarding>;
    nextFacilityOnboardingId : { var next : Nat };
    staffApprovalAuditLog : Map.Map<Nat, StaffApprovalAuditEntry>;
    staffApprovalAuditNextId : { var next : Nat };
    cachedEligibility : Map.Map<PatientId, NewCachedEligibility>;
    shaConfig : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord };
    aesConfig : AesConfig;
    retryConfig : RetryConfig;
    dataMappingSuite : { var value : DataMappingSuite };
    feedbackSubmissions : Map.Map<Text, FeedbackSubmission>;
    featureDrafts : Map.Map<Text, FeedbackDraft>;
    developerNotes : Map.Map<Text, DeveloperNote>;
    seoArticles : Map.Map<ArticleId, Article>;
    seoRegions : Map.Map<Text, RegionalDirectory>;
    sessions : Map.Map<Text, SessionRecord>;
    nextSessionTokenSeed : { var next : Nat };
    attachments : Map.Map<AttachmentKey, DoctorHospitalAttachment>;
    // --- Marketing Hub ---
    marketingPosts : Map.Map<Nat, SocialPost>;
    nextMarketingPostId : { var next : Nat };
    calendarEntries : Map.Map<Nat, CalendarEntry>;
    nextCalendarEntryId : { var next : Nat };
    marketingArticles : Map.Map<Nat, NewMarketingArticle>;
    nextMarketingArticleId : { var next : Nat };
    darajaCredentials : { var value : DarajaCredentials };
    darajaTransactions : Map.Map<Text, DarajaTransaction>;
    bufferCredentials : { var value : BufferCredentials };
    bufferPushResults : Map.Map<Nat, BufferPushResult>;
    nextBufferPushId : { var next : Nat };
    // --- Referrals ---
    referrals : Map.Map<Text, Referral>;
    nextReferralId : { var next : Nat };
    // --- Doctor reviews ---
    doctorReviews : Map.Map<Text, DoctorReview>;
    nextDoctorReviewId : { var next : Nat };
    // --- Doctor scheduling ---
    availabilitySlots : Map.Map<Text, AvailabilitySlot>;
    appointmentRequests : Map.Map<Text, AppointmentRequest>;
    nextAvailabilitySlotId : { var next : Nat };
    nextAppointmentRequestId : { var next : Nat };
    // --- Session management ---
    sessionActivityEvents : Map.Map<Text, SessionActivityEvent>;
    nextSessionActivityEventId : { var next : Nat };
    sessionManagementRecords : Map.Map<Text, SessionManagementRecord>;
    nextSessionManagementId : { var next : Nat };
    sessionRecoveryRequests : Map.Map<Text, SessionRecoveryRequest>;
    nextRecoveryRequestId : { var next : Nat };
    drLoveOnlineStatus : { var online : Bool };
    // --- Ambulance replay ---
    tripReplays : Map.Map<Text, TripReplay>;
    // --- Notifications ---
    notificationLogs : Map.Map<Text, NotificationLog>;
    nextNotificationId : { var next : Nat };
    // --- Pre-authorization ---
    preAuthRequests : Map.Map<Text, PreAuthRequest>;
    nextPreAuthId : { var next : Nat };
    // --- FHIR Claim Bundle digital signatures ---
    claimSignatures : Map.Map<Nat, [Signature]>;
    // --- Secondary SHA intervention-code index ---
    shaCodeIndex : Map.Map<Text, Nat>;
    // --- Weekly content calendar ---
    weeklyCalendarEntries : Map.Map<Text, WeeklyCalendarEntry>;
    nextWeeklyCalendarEntryId : { var next : Nat };
    // --- Patient deposit requests ---
    depositRequests : Map.Map<Text, DepositRequest>;
    nextDepositRequestId : { var next : Nat };
    // --- Stripe configuration ---
    stripeConfig : { var value : ?StripeConfiguration };
    // --- Doctor workspace ---
    soapNotes : Map.Map<Nat, SoapNote>;
    claimSubmissions : Map.Map<Nat, ClaimSubmission>;
    nextSoapNoteId : { var next : Nat };
    nextClaimSubmissionId : { var next : Nat };
    // --- DHI dashboard demo seed ---
    dhiDemoSeed : { var value : ?DhiDemoSeed };
    // --- Data Vault, Triage Tokenization & Compliance Content (new in this migration) ---
    dataVaultConfig : { var value : ?DataVaultConfig };
    complianceDocs : Map.Map<Nat, ComplianceDoc>;
    nextComplianceDocId : { var next : Nat };
  };

  // Compare two AttachmentKeys by (doctorId, hospitalId) lexicographic
  // order. Required so the attachments Map can be keyed by the composite
  // record — Motoko's implicit compare inference picks up this module-
  // level function. (Carried over verbatim from the preceding migration
  // so the attachments map keeps its ordering after this migration too.)
  public func attachmentKeyCompare(a : AttachmentKey, b : AttachmentKey) : Order.Order {
    let docCmp = Nat.compare(a.doctorId, b.doctorId);
    if (docCmp != #equal) { return docCmp };
    Nat.compare(a.hospitalId, b.hospitalId);
  };

  // Carry over every existing stable field verbatim. The 3 new fields
  // (dataVaultConfig, complianceDocs, nextComplianceDocId) are
  // initialized to their empty defaults — there is no legacy Data Vault
  // or compliance content (the domain is new). The lib layer
  // (lib/data-vault-triage-compliance.mo) populates dataVaultConfig via
  // setConfig / generateClientApiKey and seeds complianceDocs via
  // seedComplianceDocs on first query.
  public func migration(old : OldActor) : NewActor {
    {
      accessControlState = old.accessControlState;
      patients = old.patients;
      patientsByPrincipal = old.patientsByPrincipal;
      nextPatientId = old.nextPatientId;
      triageSessions = old.triageSessions;
      nextTriageSessionId = old.nextTriageSessionId;
      doctors = old.doctors;
      calls = old.calls;
      prescriptions = old.prescriptions;
      escalations = old.escalations;
      nextDoctorId = old.nextDoctorId;
      nextCallId = old.nextCallId;
      nextPrescriptionId = old.nextPrescriptionId;
      nextEscalationId = old.nextEscalationId;
      ambulances = old.ambulances;
      dispatches = old.dispatches;
      dispatchStatusEvents = old.dispatchStatusEvents;
      preAdmissions = old.preAdmissions;
      bedBoard = old.bedBoard;
      nextAmbulanceId = old.nextAmbulanceId;
      nextDispatchId = old.nextDispatchId;
      nextDispatchStatusEventId = old.nextDispatchStatusEventId;
      nextPreAdmissionId = old.nextPreAdmissionId;
      pharmacies = old.pharmacies;
      pharmacyAllocations = old.pharmacyAllocations;
      nextPharmacyId = old.nextPharmacyId;
      nextAllocationId = old.nextAllocationId;
      hospitals = old.hospitals;
      hospitalizations = old.hospitalizations;
      nextHospitalId = old.nextHospitalId;
      nextHospitalizationId = old.nextHospitalizationId;
      campaigns = old.campaigns;
      contributions = old.contributions;
      nextCampaignId = old.nextCampaignId;
      nextContributionId = old.nextContributionId;
      cases = old.cases;
      caseEvents = old.caseEvents;
      nextCaseId = old.nextCaseId;
      nextCaseEventId = old.nextCaseEventId;
      employees = old.employees;
      payroll = old.payroll;
      benefits = old.benefits;
      performanceReviews = old.performanceReviews;
      ledger = old.ledger;
      budgets = old.budgets;
      marketingCampaigns = old.marketingCampaigns;
      salesTargets = old.salesTargets;
      salesClients = old.salesClients;
      kraFilings = old.kraFilings;
      nextEmployeeId = old.nextEmployeeId;
      nextPayrollId = old.nextPayrollId;
      nextBenefitId = old.nextBenefitId;
      nextReviewId = old.nextReviewId;
      nextLedgerId = old.nextLedgerId;
      nextBudgetId = old.nextBudgetId;
      nextMarketingCampaignId = old.nextMarketingCampaignId;
      nextSalesTargetId = old.nextSalesTargetId;
      nextSalesClientId = old.nextSalesClientId;
      nextKraFilingId = old.nextKraFilingId;
      subscriptions = old.subscriptions;
      subscriptionsByPatient = old.subscriptionsByPatient;
      nextSubscriptionId = old.nextSubscriptionId;
      staffRegistrationRequests = old.staffRegistrationRequests;
      nextStaffRequestId = old.nextStaffRequestId;
      chatConversations = old.chatConversations;
      chatConversationsByPrincipal = old.chatConversationsByPrincipal;
      nextChatConversationId = old.nextChatConversationId;
      masterRoleSelections = old.masterRoleSelections;
      rateCards = old.rateCards;
      bills = old.bills;
      billsByCode = old.billsByCode;
      nextBillId = old.nextBillId;
      consents = old.consents;
      auditLog = old.auditLog;
      dsars = old.dsars;
      consentNext = old.consentNext;
      auditNext = old.auditNext;
      dsarNext = old.dsarNext;
      hieCredentials = old.hieCredentials;
      interventionCodes = old.interventionCodes;
      icd11Codes = old.icd11Codes;
      interventionNext = old.interventionNext;
      shaClaims = old.shaClaims;
      claimsByReference = old.claimsByReference;
      eligibilityCache = old.eligibilityCache;
      claimNext = old.claimNext;
      settlementTransactions = old.settlementTransactions;
      nextSettlementTransactionId = old.nextSettlementTransactionId;
      settlementAllowances = old.settlementAllowances;
      nextSettlementAllowanceId = old.nextSettlementAllowanceId;
      settlementPool = old.settlementPool;
      settlementAssetStatus = old.settlementAssetStatus;
      dhaSettings = old.dhaSettings;
      dhaNotifications = old.dhaNotifications;
      nextDhaNotificationId = old.nextDhaNotificationId;
      aiConfig = old.aiConfig;
      memberCredentials = old.memberCredentials;
      passwordResetTokens = old.passwordResetTokens;
      nextResetTokenSeed = old.nextResetTokenSeed;
      dhiCallbackConfig = old.dhiCallbackConfig;
      pharmacyDispenses = old.pharmacyDispenses;
      nextDispenseId = old.nextDispenseId;
      facilityOnboardings = old.facilityOnboardings;
      nextFacilityOnboardingId = old.nextFacilityOnboardingId;
      staffApprovalAuditLog = old.staffApprovalAuditLog;
      staffApprovalAuditNextId = old.staffApprovalAuditNextId;
      cachedEligibility = old.cachedEligibility;
      shaConfig = old.shaConfig;
      aesConfig = old.aesConfig;
      retryConfig = old.retryConfig;
      dataMappingSuite = old.dataMappingSuite;
      feedbackSubmissions = old.feedbackSubmissions;
      featureDrafts = old.featureDrafts;
      developerNotes = old.developerNotes;
      seoArticles = old.seoArticles;
      seoRegions = old.seoRegions;
      sessions = old.sessions;
      nextSessionTokenSeed = old.nextSessionTokenSeed;
      attachments = old.attachments;
      // --- Marketing Hub ---
      marketingPosts = old.marketingPosts;
      nextMarketingPostId = old.nextMarketingPostId;
      calendarEntries = old.calendarEntries;
      nextCalendarEntryId = old.nextCalendarEntryId;
      marketingArticles = old.marketingArticles;
      nextMarketingArticleId = old.nextMarketingArticleId;
      darajaCredentials = old.darajaCredentials;
      darajaTransactions = old.darajaTransactions;
      bufferCredentials = old.bufferCredentials;
      bufferPushResults = old.bufferPushResults;
      nextBufferPushId = old.nextBufferPushId;
      // --- Referrals ---
      referrals = old.referrals;
      nextReferralId = old.nextReferralId;
      // --- Doctor reviews ---
      doctorReviews = old.doctorReviews;
      nextDoctorReviewId = old.nextDoctorReviewId;
      // --- Doctor scheduling ---
      availabilitySlots = old.availabilitySlots;
      appointmentRequests = old.appointmentRequests;
      nextAvailabilitySlotId = old.nextAvailabilitySlotId;
      nextAppointmentRequestId = old.nextAppointmentRequestId;
      // --- Session management ---
      sessionActivityEvents = old.sessionActivityEvents;
      nextSessionActivityEventId = old.nextSessionActivityEventId;
      sessionManagementRecords = old.sessionManagementRecords;
      nextSessionManagementId = old.nextSessionManagementId;
      sessionRecoveryRequests = old.sessionRecoveryRequests;
      nextRecoveryRequestId = old.nextRecoveryRequestId;
      drLoveOnlineStatus = old.drLoveOnlineStatus;
      // --- Ambulance replay ---
      tripReplays = old.tripReplays;
      // --- Notifications ---
      notificationLogs = old.notificationLogs;
      nextNotificationId = old.nextNotificationId;
      // --- Pre-authorization ---
      preAuthRequests = old.preAuthRequests;
      nextPreAuthId = old.nextPreAuthId;
      // --- FHIR Claim Bundle digital signatures ---
      claimSignatures = old.claimSignatures;
      // --- Secondary SHA intervention-code index ---
      shaCodeIndex = old.shaCodeIndex;
      // --- Weekly content calendar ---
      weeklyCalendarEntries = old.weeklyCalendarEntries;
      nextWeeklyCalendarEntryId = old.nextWeeklyCalendarEntryId;
      // --- Patient deposit requests ---
      depositRequests = old.depositRequests;
      nextDepositRequestId = old.nextDepositRequestId;
      // --- Stripe configuration ---
      stripeConfig = old.stripeConfig;
      // --- Doctor workspace ---
      soapNotes = old.soapNotes;
      claimSubmissions = old.claimSubmissions;
      nextSoapNoteId = old.nextSoapNoteId;
      nextClaimSubmissionId = old.nextClaimSubmissionId;
      // --- DHI dashboard demo seed ---
      dhiDemoSeed = old.dhiDemoSeed;
      // --- Data Vault, Triage Tokenization & Compliance Content (new in this migration) ---
      // No legacy Data Vault config or compliance content — the domain is new.
      // The lib layer populates dataVaultConfig via setConfig / generateClientApiKey
      // and seeds complianceDocs via seedComplianceDocs on first query.
      dataVaultConfig = { var value = null };
      complianceDocs = Map.empty();
      nextComplianceDocId = { var next = 1 };
    };
  };
};
