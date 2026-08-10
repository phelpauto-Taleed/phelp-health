// Migration: extend the Data Vault config stable shape with the
// `databaseHost` field, and extend the ComplianceDocCategory variant
// with the `#apiLayerReference` tag, required by the AWS af-south-1
// API Layer compliance document build.
//
// The preceding migration (20260731_180200.mo) extended the
// DataVaultConfig record with the dbName / sessionTokenExpiry /
// dataResidency / backupRegion fields and the ComplianceDocCategory
// variant with the four original tags. This migration adds:
//   - databaseHost : Text  (default "" — empty Text) to DataVaultConfig.
//     It is the raw RDS / Aurora TCP hostname (e.g.
//     database-1.cluster-cbeqqyqwogb1.af-south-1.rds.amazonaws.com)
//     used by downstream non-canister services. No http/https scheme
//     enforcement. Kept distinct from apiEndpointUrl (the HTTPS test
//     target). The canister NEVER opens a TCP socket to it.
//   - #apiLayerReference variant tag to ComplianceDocCategory, for the
//     new AWS af-south-1 API Layer compliance document. Adding a new
//     variant tag to a persisted variant is a stable-state shape change
//     that requires an explicit migration: the ComplianceDocCategory
//     type definition inlined in OldActor / NewActor must list the new
//     tag so the upgraded canister can read existing complianceDocs
//     records (whose existing #dpa2019 / #digitalHealthAct2023 /
//     #shaPrivacy / #aiTriageGovernance tags remain valid under the
//     extended variant — variant tag IDs are stable, so the
//     complianceDocs map carries over verbatim with no per-record
//     upgrade needed).
//
// OldActor = NewActor of the preceding migration (20260731_180200.mo).
// It has every stable field the chain has produced so far, with the
// dataVaultConfig field typed against the OLD DataVaultConfig shape
// (no databaseHost) and the complianceDocs field typed against the
// OLD ComplianceDocCategory variant (no #apiLayerReference). NewActor
// is identical except dataVaultConfig is typed against the NEW
// DataVaultConfig shape (with databaseHost) and complianceDocs is
// typed against the NEW ComplianceDocCategory variant (with
// #apiLayerReference). All record types are inlined verbatim because
// migrations cannot import project modules. Only mo:core/... imports
// are allowed. This migration is purely additive on the
// dataVaultConfig record shape and the ComplianceDocCategory variant —
// it does NOT modify any other stable field, the existing triage
// OpenAI key handling, ai-config, auth-credentials, or the
// nextComplianceDocId counter.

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
  type NewHospital = { id : HospitalId; name : Text; region : Text; gps : ?GeoPoint; registrationNumber : Text; branches : [NewBranchEntry]; verificationStatus : VerificationStatus; createdAt : Timestamp; shaFid : ?Text };
  type HospitalizationStatus = { #admitted; #inTreatment; #discharged; #transferred };
  type Procedure = { id : Nat; description : Text; performedAt : Timestamp; costKES : Nat };
  type NewHospitalization = { id : HospitalizationId; patientId : PatientId; hospitalId : HospitalId; caseId : ?CaseId; status : HospitalizationStatus; procedures : [Procedure]; lineItems : [BillingLineItem]; totalBilledKES : Nat; shaCoveredKES : Nat; privateInsuranceApprovedKES : Nat; patientOwesKES : Nat; admittedAt : Timestamp; dischargedAt : ?Timestamp };

  // --- Crowdfunding domain ---
  type CampaignStatus = { #open; #funded; #closed; #expired };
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
  type Icd11DiagnosisTag = {
    code : Text;
    display : Text;
  };
  type ShaInterventionCodeSelection = {
    code : Text;
    display : Text;
  };
  type EPrescription = {
    drug : Text;
    dose : Text;
    route : Text;
    frequency : Text;
    duration : Text;
    shaInterventionCode : ?Text;
  };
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
  type SoapNoteStatus = {
    #draft;
    #signed;
    #amended;
  };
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
  type ClaimSubmissionStatus = {
    #draft;
    #previewed;
    #submitted;
    #accepted;
    #rejected;
  };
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
  type DhiShaScheme = { #SHIF; #ECCIF; #PHCF; #POMF; #ECDF };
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
  type DhiFundCoverage = {
    phcfActive : Bool;
    shifCovered : Bool;
    eccifPreAuthorized : Bool;
  };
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
  type DhiClaimLedgerEntry = {
    claimId : ClaimReference;
    submissionTimestamp : Timestamp;
    fundCategory : DhiShaScheme;
    claimValueKes : Nat;
    adjudicationStatus : ClaimStatus;
    isDemo : Bool;
  };
  type DhiDemoSeed = {
    demoPatients : [DhiPatientContext];
    demoPrescriptions : [DhiPrescriptionLine];
    demoClaims : [DhiClaimLedgerEntry];
    demoCoverageScenarios : [DhiFundCoverage];
    seededAt : Timestamp;
  };

  // --- Data Vault, Triage Tokenization & Compliance Content domain
  // types (shared between OldActor and NewActor) ---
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

  // --- OLD ComplianceDocCategory shape (as persisted by the preceding
  // migration 20260731_180200.mo). This is the variant stored in the
  // complianceDocs stable field BEFORE this migration runs. It has the
  // four original tags but does NOT have the #apiLayerReference tag —
  // that is introduced by this migration. ---
  type OldComplianceDocCategory = {
    #dpa2019;
    #digitalHealthAct2023;
    #shaPrivacy;
    #aiTriageGovernance;
  };

  // --- NEW ComplianceDocCategory shape (as required by the upgraded
  // canister after this migration runs). Identical to
  // OldComplianceDocCategory except for the new #apiLayerReference
  // tag, for the new AWS af-south-1 API Layer compliance document.
  // Adding a new variant tag to a persisted variant is backward-
  // compatible at the Candid level: existing complianceDocs records
  // (whose category field carries one of the four original tags)
  // remain valid under the extended variant, so the complianceDocs
  // map carries over verbatim with no per-record upgrade. ---
  type NewComplianceDocCategory = {
    #dpa2019;
    #digitalHealthAct2023;
    #shaPrivacy;
    #aiTriageGovernance;
    #apiLayerReference;
  };

  // A persisted compliance & regulation document. `id` is the stable
  // Nat identifier; `slug` is the URL-safe identifier used in the
  // detail route. `title`, `summary`, and `body` are bilingual (EN/SW)
  // so a single record serves both audiences. `category` maps to the
  // compliance cards. `faqItems` carries optional bilingual FAQ
  // entries for the detail view. `createdAt` / `updatedAt` track the
  // edit history.
  //
  // OldComplianceDoc is identical to NewComplianceDoc except the
  // `category` field is typed against OldComplianceDocCategory (no
  // #apiLayerReference). The migration body below carries the
  // complianceDocs map over verbatim — no per-record upgrade is
  // needed because the variant extension is backward-compatible.
  type OldComplianceDoc = {
    id : Nat;
    slug : Text;
    title : BilingualText;
    summary : BilingualText;
    body : BilingualText;
    category : OldComplianceDocCategory;
    faqItems : [FaqItem];
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };
  type NewComplianceDoc = {
    id : Nat;
    slug : Text;
    title : BilingualText;
    summary : BilingualText;
    body : BilingualText;
    category : NewComplianceDocCategory;
    faqItems : [FaqItem];
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  // --- OLD DataVaultConfig shape (as persisted by the preceding
  // migration 20260731_180200.mo). This is the shape stored in the
  // dataVaultConfig stable field BEFORE this migration runs. It has
  // the engine + engineVersion + dbName + sessionTokenExpiry +
  // dataResidency + backupRegion fields but does NOT have the
  // databaseHost field — that is introduced by this migration. ---
  type DataVaultEngine = {
    #postgresql;
    #auroraPostgresql;
  };

  type SessionTokenExpiry = {
    #fifteenMinutes;
    #thirtyMinutes;
    #oneHour;
    #fourHours;
    #eightHours;
    #twentyFourHours;
  };

  type DataResidencyRegime = {
    #odpc;
    #popia;
  };

  type AwsRegion = {
    #afSouth1;
    #euWest1;
    #usEast1;
  };

  type OldDataVaultConfig = {
    environment : DataVaultEnvironment;
    apiEndpointUrl : Text;
    awsRegion : Text;
    clientApiKey : ?EncryptedSecret;
    encryptionStandard : Text;
    engine : DataVaultEngine;
    engineVersion : Text;
    dbName : Text;
    sessionTokenExpiry : SessionTokenExpiry;
    dataResidency : ?DataResidencyRegime;
    backupRegion : ?AwsRegion;
    updatedAt : ?Timestamp;
  };

  // --- NEW DataVaultConfig shape (as required by the upgraded
  // canister after this migration runs). Identical to
  // OldDataVaultConfig except for the new `databaseHost` field
  // (default "" — empty Text). `databaseHost` is the raw RDS / Aurora
  // TCP hostname (no http/https scheme enforcement), kept distinct
  // from `apiEndpointUrl` (the HTTPS test target). The canister NEVER
  // opens a TCP socket to `databaseHost` — it is a separate stored
  // value surfaced to the frontend so downstream non-canister services
  // can read it. Pre-existing configs are upgraded by the migration
  // body below with databaseHost = "". ---
  type NewDataVaultConfig = {
    environment : DataVaultEnvironment;
    apiEndpointUrl : Text;
    databaseHost : Text;
    awsRegion : Text;
    clientApiKey : ?EncryptedSecret;
    encryptionStandard : Text;
    engine : DataVaultEngine;
    engineVersion : Text;
    dbName : Text;
    sessionTokenExpiry : SessionTokenExpiry;
    dataResidency : ?DataResidencyRegime;
    backupRegion : ?AwsRegion;
    updatedAt : ?Timestamp;
  };

  // OldActor = NewActor of the preceding migration (20260731_180200.mo).
  // It has every stable field the chain has produced so far, with the
  // dataVaultConfig field typed against the OLD DataVaultConfig shape
  // (OldDataVaultConfig — no databaseHost) and the complianceDocs
  // field typed against the OLD ComplianceDoc shape
  // (OldComplianceDoc — category is OldComplianceDocCategory with no
  // #apiLayerReference). All other fields are carried over verbatim
  // from the preceding migration's NewActor.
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
    // --- Data Vault, Triage Tokenization & Compliance Content ---
    // (introduced by the preceding migration 20260731_180000.mo and
    //  extended by 20260731_180100.mo and 20260731_180200.mo;
    //  dataVaultConfig here is typed against the OLD shape with no
    //  databaseHost; complianceDocs here is typed against the OLD
    //  ComplianceDoc shape with the OLD ComplianceDocCategory variant
    //  with no #apiLayerReference)
    dataVaultConfig : { var value : ?OldDataVaultConfig };
    complianceDocs : Map.Map<Nat, OldComplianceDoc>;
    nextComplianceDocId : { var next : Nat };
  };

  // NewActor: identical to OldActor except the dataVaultConfig field
  // is typed against the NEW DataVaultConfig shape (NewDataVaultConfig
  // — with databaseHost) and the complianceDocs field is typed
  // against the NEW ComplianceDoc shape (NewComplianceDoc — category
  // is NewComplianceDocCategory with #apiLayerReference). Every other
  // stable field is carried over verbatim. The migration body below
  // upgrades any pre-existing DataVaultConfig record to the new shape,
  // defaulting databaseHost to "". The complianceDocs map carries
  // over verbatim — the variant extension is backward-compatible, so
  // no per-record upgrade is needed. When dataVaultConfig.value is
  // null (no config saved yet), it stays null — the lib layer
  // populates it via setConfig / generateClientApiKey with the full
  // new shape.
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
    // --- Data Vault, Triage Tokenization & Compliance Content ---
    // (dataVaultConfig here is typed against the NEW shape with the
    //  databaseHost field; complianceDocs here is typed against the
    //  NEW ComplianceDoc shape with the NEW ComplianceDocCategory
    //  variant including #apiLayerReference)
    dataVaultConfig : { var value : ?NewDataVaultConfig };
    complianceDocs : Map.Map<Nat, NewComplianceDoc>;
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

  // Re-tag an old-shape ComplianceDocCategory to the new shape. The
  // four original tags map 1:1 to themselves; the new #apiLayerReference
  // tag has no old-shape counterpart (it is introduced by this
  // migration, so no pre-existing record carries it). This re-tagging
  // is required because Motoko treats OldComplianceDocCategory and
  // NewComplianceDocCategory as structurally distinct types even though
  // the new variant is a superset of the old — the complianceDocs map
  // cannot be assigned directly from the old shape to the new shape.
  func upgradeComplianceDocCategory(old : OldComplianceDocCategory) : NewComplianceDocCategory {
    switch (old) {
      case (#dpa2019) #dpa2019;
      case (#digitalHealthAct2023) #digitalHealthAct2023;
      case (#shaPrivacy) #shaPrivacy;
      case (#aiTriageGovernance) #aiTriageGovernance;
    };
  };

  // Re-tag an old-shape ComplianceDoc record to the new shape by
  // upgrading its `category` field via upgradeComplianceDocCategory.
  // All other fields (id, slug, title, summary, body, faqItems,
  // createdAt, updatedAt) are carried over verbatim via record spread.
  func upgradeComplianceDoc(old : OldComplianceDoc) : NewComplianceDoc {
    {
      old with
      category = upgradeComplianceDocCategory(old.category);
    };
  };

  // Upgrade an old-shape DataVaultConfig record to the new shape by
  // adding the new `databaseHost` field with its default value:
  //   - databaseHost = "" (empty Text — no raw RDS / Aurora TCP
  //     hostname configured yet; the admin populates it via Save &
  //     Apply with the bare hostname, no http/https scheme enforced)
  // All existing fields (environment, apiEndpointUrl, awsRegion,
  // clientApiKey, encryptionStandard, engine, engineVersion, dbName,
  // sessionTokenExpiry, dataResidency, backupRegion, updatedAt) are
  // carried over verbatim via record spread so no previously-saved
  // setting is lost. The apiEndpointUrl semantics are unchanged — it
  // remains the HTTPS test target; databaseHost is a separate stored
  // value the canister never opens a TCP socket to.
  func upgradeDataVaultConfig(old : OldDataVaultConfig) : NewDataVaultConfig {
    {
      old with
      databaseHost = "";
    };
  };

  // Carry over every existing stable field verbatim. The only fields
  // that change shape are dataVaultConfig (upgraded to add
  // databaseHost = "") and complianceDocs (re-typed from
  // Map.Map<Nat, OldComplianceDoc> to Map.Map<Nat, NewComplianceDoc>
  // by re-tagging each record's `category` field via
  // upgradeComplianceDoc — the ComplianceDocCategory variant extension
  // (#apiLayerReference) is backward-compatible at the Candid level,
  // but Motoko's structural typing requires the per-record re-tag so
  // the map satisfies the NewActor type). When dataVaultConfig.value
  // is null (no config saved yet), it stays null; the lib layer
  // populates it via setConfig / generateClientApiKey with the full
  // new shape. The nextComplianceDocId counter is carried over
  // unchanged.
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
      // --- Data Vault, Triage Tokenization & Compliance Content ---
      // Upgrade any pre-existing DataVaultConfig record to the new
      // shape (adding databaseHost = ""). When no config has been
      // saved yet (value is null), keep it null — the lib layer
      // populates it via setConfig / generateClientApiKey with the
      // full new shape. The complianceDocs map is rebuilt with each
      // record's `category` field re-tagged to the new
      // ComplianceDocCategory variant (the #apiLayerReference
      // extension is backward-compatible at the Candid level, but
      // Motoko's structural typing requires the per-record re-tag so
      // the map satisfies the NewActor type). The
      // nextComplianceDocId counter is carried over unchanged.
      dataVaultConfig = {
        var value = switch (old.dataVaultConfig.value) {
          case null null;
          case (?oldConfig) ?(upgradeDataVaultConfig(oldConfig));
        };
      };
      complianceDocs = old.complianceDocs.map(
        func(_k, v) = upgradeComplianceDoc(v),
      );
      nextComplianceDocId = old.nextComplianceDocId;
    };
  };
};
