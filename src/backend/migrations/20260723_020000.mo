// Compacted migration: Minimal -> Full stable types.
//
// The motoko:stable-types Wasm custom section is generated from the TYPE
// STRUCTURE inlined in each migration's NewActor record. Each migration in
// the chain contributes its own hash-suffixed copies of every type it
// references, so 29 migrations produced 29 full copies of the shared stable
// types — the section alone exceeded the 1MB custom-section limit.
//
// This file is the REAL migration that transforms from the minimal
// placeholder type to the full stable types. Its OldActor is the minimal
// placeholder ({ var x : Nat }) carried forward by all the identity
// migrations before it, and its NewActor is the EXACT OldActor of the
// latest migration (20260723_030000.mo) — the full stable types with the
// isOfflineMode PreliminaryDiagnosis shape. The migrate function
// constructs the full NewActor from the minimal OldActor using fresh
// defaults for every field.
//
// This way only TWO migration files (this one and 20260723_030000.mo)
// contribute type definitions to the stable-types section, shrinking it by
// ~90%.
//
// Only mo:core/... imports are allowed; migrations cannot import project
// modules.

import Map "mo:core/Map";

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
  type BranchEntry = { name : Text; id : ?Nat };

  // --- Patient domain ---
  type PhotoMetadata = { blob : Blob; contentType : Text; filename : Text; capturedAt : Timestamp };
  type PhotoEmbedding = { vector : [Float]; generatedAt : Timestamp };
  type NewPatient = { id : PatientId; principal : Principal; phone : Text; name : Text; nationalId : ?Text; passportNumber : ?Text; dependents : [NewDependent]; sha : ?SHAInsurance; onboardingPhase : OnboardingPhase; photoMetadata : ?PhotoMetadata; photoEmbeddings : [PhotoEmbedding]; createdAt : Timestamp; updatedAt : Timestamp };

  // --- Triage domain ---
  type TriageStep = { stepId : Nat; question : Text; answer : Text };
  type DiagnosisCondition = { conditionLabel : Text; rationale : Text; confidenceRank : Nat };
  type RedFlag = { symptom : Text; standard : Text; matchedKeywords : [Text] };
  type SeverityTier = { #green; #amber; #red };
  type PossibleCause = { clusterLabel : Text; rationaleEN : Text; rationaleSW : Text; confidenceRank : Nat };
  type HomeRemedy = { stepEN : Text; stepSW : Text };
  type WhenToSeeDoctor = { signEN : Text; signSW : Text; isUrgent : Bool };

  // PreliminaryDiagnosis shape with isOfflineMode : Bool — this is the
  // shape the deployed canister's stable types carry (it matches the
  // OldActor of 20260723_030000.mo).
  type PreliminaryDiagnosis = { sessionId : TriageSessionId; patientId : PatientId; conditions : [DiagnosisCondition]; redFlags : [RedFlag]; severity : SeverityTier; recommendation : Text; disclaimer : Text; possibleCauses : [PossibleCause]; homeRemedies : [HomeRemedy]; whenToSeeDoctor : [WhenToSeeDoctor]; generatedAt : Timestamp; isOfflineMode : Bool };
  type TriageSession = { id : TriageSessionId; patientId : PatientId; language : Language; steps : [TriageStep]; severity : ?Severity; disclaimerAcknowledged : Bool; startedAt : Timestamp; completedAt : ?Timestamp; escalated : Bool; diagnosis : ?PreliminaryDiagnosis };

  // --- Telemedicine domain ---
  type CallModality = { #video; #voice; #ivr };
  type DoctorAvailability = { doctorId : DoctorId; isOnline : Bool; currentCallCount : Nat };
  type NewDoctor = { id : DoctorId; principal : ?Principal; name : Text; registrationNumber : Text; hospitalId : HospitalId; branchName : ?Text; region : Text; specialization : Text; verificationStatus : VerificationStatus; createdAt : Timestamp; availability : ?DoctorAvailability; shaPuid : ?Text };
  type NewTelemedicineCall = { id : CallId; patientId : PatientId; doctorId : DoctorId; triageSessionId : ?TriageSessionId; modality : CallModality; startedAt : Timestamp; endedAt : ?Timestamp; notes : Text; vitals : ?Vitals; diagnosisSummary : ?Text; hospitalId : ?HospitalId; telemedicineClaimRef : ?Text };
  type NewPrescription = { id : PrescriptionId; callId : CallId; patientId : PatientId; doctorId : DoctorId; medication : Text; dosage : Text; instructions : Text; createdAt : Timestamp; shaInterventionCode : ?Text };
  type EscalationRequest = { id : Nat; triageSessionId : TriageSessionId; patientId : PatientId; doctorId : ?DoctorId; reason : Text; timestamp : Timestamp; resolved : Bool };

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
  type NewHospital = { id : HospitalId; name : Text; region : Text; gps : ?GeoPoint; registrationNumber : Text; branches : [BranchEntry]; verificationStatus : VerificationStatus; createdAt : Timestamp; shaFid : ?Text };
  type HospitalizationStatus = { #admitted; #inTreatment; #discharged; #transferred };
  type Procedure = { id : Nat; description : Text; performedAt : Timestamp; costKES : Nat };
  type Hospitalization = { id : HospitalizationId; patientId : PatientId; hospitalId : HospitalId; caseId : ?CaseId; status : HospitalizationStatus; procedures : [Procedure]; lineItems : [BillingLineItem]; totalBilledKES : Nat; shaCoveredKES : Nat; patientOwesKES : Nat; admittedAt : Timestamp; dischargedAt : ?Timestamp };

  // --- Crowdfunding domain ---
  type CampaignStatus = { #open; #funded; #closed; #expired };
  type CrowdfundingCampaign = { id : CampaignId; hospitalizationId : HospitalizationId; patientId : PatientId; title : Text; description : Text; goalKES : Nat; raisedKES : Nat; status : CampaignStatus; isPublic : Bool; createdAt : Timestamp; closedAt : ?Timestamp };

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
  type ShaScheme = { #SHIF; #ECCIF; #PCIF; #POMF; #ECDF };
  type EligibilityStatus = { #eligible; #notEligible; #pending; #expired };
  type EligibilityResult = { patientId : PatientId; scheme : ShaScheme; status : EligibilityStatus; coverLimitKES : Nat; remainingLimitKES : Nat; validFrom : Timestamp; validUntil : ?Timestamp; memberNumber : Text; checkedAt : Timestamp };
  type EligibilityCacheSource = { #cache; #live };
  type CachedEligibility = { result : EligibilityResult; verifiedAt : Timestamp; expiresAt : Timestamp; source : EligibilityCacheSource };
  type ClaimType = { #preauthorization; #institutional; #professional };
  type ClaimStatus = { #draft; #queued; #submitted; #acknowledged; #inReview; #clinicalReview; #approved; #rejected; #sentForPayment; #sentForPaymentProcessing; #sentForSurveillance; #paymentCompleted; #paymentDeclined };
  type ClaimStatusHistoryEntry = { status : ClaimStatus; changedAt : Timestamp; detail : ?Text };
  type ClaimDiagnosis = { icd11Code : Text; description : Text };
  type ClaimProcedure = { shaInterventionCode : Text; description : Text; quantity : Nat; tariffKES : Nat };
  type GapFundingTrigger = { claimReference : ClaimReference; totalCostKES : Nat; shaApprovedKES : Nat; fundingGapKES : Nat; autoCreatedCampaignId : ?Nat; manualRequested : Bool; triggeredAt : Timestamp };
  type NewShaClaim = { id : Nat; claimReference : ClaimReference; patientId : PatientId; hospitalId : HospitalId; caseId : ?CaseId; hospitalizationId : ?Nat; claimType : ClaimType; scheme : ShaScheme; diagnoses : [ClaimDiagnosis]; procedures : [ClaimProcedure]; totalClaimedKES : Nat; status : ClaimStatus; statusHistory : [ClaimStatusHistoryEntry]; fhirBundleJson : ?Text; submissionResponse : ?Text; hieClaimId : ?Text; gapFundingTrigger : ?GapFundingTrigger; createdAt : Timestamp; updatedAt : Timestamp; submittedAt : ?Timestamp; submittedBy : ?Text };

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
  // Current shape (matches the deployed canister's stable types, carried
  // over unchanged by 20260723_030000.mo).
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

  // OldActor = the minimal placeholder type carried forward by all the
  // identity migrations before this one.
  type OldActor = { var x : Nat };

  // NewActor = the EXACT OldActor of 20260723_030000.mo — the full stable
  // types with the isOfflineMode PreliminaryDiagnosis shape. This is the
  // type the deployed canister's stable types carry, so the stable
  // compatibility check (check-limit = 1) passes: the latest migration's
  // OldActor matches this NewActor.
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
    hospitalizations : Map.Map<HospitalizationId, Hospitalization>;
    nextHospitalId : { var next : Nat };
    nextHospitalizationId : { var next : Nat };
    campaigns : Map.Map<CampaignId, CrowdfundingCampaign>;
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
    shaClaims : Map.Map<Nat, NewShaClaim>;
    claimsByReference : Map.Map<ClaimReference, Nat>;
    eligibilityCache : Map.Map<PatientId, EligibilityResult>;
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
    cachedEligibility : Map.Map<PatientId, CachedEligibility>;
    shaConfig : { var sandbox : ?ShaConfigRecord; var production : ?ShaConfigRecord };
    aesConfig : AesConfig;
    retryConfig : RetryConfig;
    dataMappingSuite : { var value : DataMappingSuite };
    feedbackSubmissions : Map.Map<Text, FeedbackSubmission>;
    featureDrafts : Map.Map<Text, FeedbackDraft>;
    developerNotes : Map.Map<Text, DeveloperNote>;
  };

  // Construct the full NewActor from the minimal OldActor using fresh
  // defaults for every field. On a fresh install the chain replays from
  // the empty actor through every identity migration to here, so this
  // migration body is what seeds ALL initial stable state. Every Map is
  // empty, every counter starts at 0 (the { var next : Nat } wrappers
  // start at next = 0), and every scalar/config field gets a neutral
  // default. The aiConfig defaults to provider = #openai with an empty
  // apiKey (the admin sets a real key via the AI Settings screen); a
  // missing/invalid key surfaces an actionable error rather than a
  // silent fallback.
  public func migration(old : OldActor) : NewActor {
    {
      accessControlState = { var adminAssigned = false; userRoles = Map.empty<Principal, UserRole>() };
      patients = Map.empty<PatientId, NewPatient>();
      patientsByPrincipal = Map.empty<Principal, PatientId>();
      nextPatientId = { var next = 0 };
      triageSessions = Map.empty<TriageSessionId, TriageSession>();
      nextTriageSessionId = { var next = 0 };
      doctors = Map.empty<DoctorId, NewDoctor>();
      calls = Map.empty<CallId, NewTelemedicineCall>();
      prescriptions = Map.empty<PrescriptionId, NewPrescription>();
      escalations = Map.empty<Nat, EscalationRequest>();
      nextDoctorId = { var next = 0 };
      nextCallId = { var next = 0 };
      nextPrescriptionId = { var next = 0 };
      nextEscalationId = { var next = 0 };
      ambulances = Map.empty<AmbulanceId, Ambulance>();
      dispatches = Map.empty<Nat, AmbulanceDispatch>();
      dispatchStatusEvents = Map.empty<Nat, DispatchStatusEvent>();
      preAdmissions = Map.empty<Nat, PreAdmissionNotification>();
      bedBoard = Map.empty<HospitalId, BedAvailability>();
      nextAmbulanceId = { var next = 0 };
      nextDispatchId = { var next = 0 };
      nextDispatchStatusEventId = { var next = 0 };
      nextPreAdmissionId = { var next = 0 };
      pharmacies = Map.empty<PharmacyId, NewPharmacy>();
      pharmacyAllocations = Map.empty<Nat, PharmacyAllocation>();
      nextPharmacyId = { var next = 0 };
      nextAllocationId = { var next = 0 };
      hospitals = Map.empty<HospitalId, NewHospital>();
      hospitalizations = Map.empty<HospitalizationId, Hospitalization>();
      nextHospitalId = { var next = 0 };
      nextHospitalizationId = { var next = 0 };
      campaigns = Map.empty<CampaignId, CrowdfundingCampaign>();
      contributions = Map.empty<Nat, Contribution>();
      nextCampaignId = { var next = 0 };
      nextContributionId = { var next = 0 };
      cases = Map.empty<CaseId, Case>();
      caseEvents = Map.empty<Nat, CaseEvent>();
      nextCaseId = { var next = 0 };
      nextCaseEventId = { var next = 0 };
      employees = Map.empty<EmployeeId, Employee>();
      payroll = Map.empty<Nat, PayrollRecord>();
      benefits = Map.empty<Nat, Benefit>();
      performanceReviews = Map.empty<Nat, PerformanceReview>();
      ledger = Map.empty<Nat, LedgerEntry>();
      budgets = Map.empty<Nat, Budget>();
      marketingCampaigns = Map.empty<Nat, MarketingCampaign>();
      salesTargets = Map.empty<Nat, SalesTarget>();
      salesClients = Map.empty<Nat, SalesClient>();
      kraFilings = Map.empty<Nat, KRATaxFiling>();
      nextEmployeeId = { var next = 0 };
      nextPayrollId = { var next = 0 };
      nextBenefitId = { var next = 0 };
      nextReviewId = { var next = 0 };
      nextLedgerId = { var next = 0 };
      nextBudgetId = { var next = 0 };
      nextMarketingCampaignId = { var next = 0 };
      nextSalesTargetId = { var next = 0 };
      nextSalesClientId = { var next = 0 };
      nextKraFilingId = { var next = 0 };
      subscriptions = Map.empty<SubscriptionId, Subscription>();
      subscriptionsByPatient = Map.empty<PatientId, SubscriptionId>();
      nextSubscriptionId = { var next = 0 };
      staffRegistrationRequests = Map.empty<StaffRequestId, NewStaffRegistrationRequest>();
      nextStaffRequestId = { var next = 0 };
      chatConversations = Map.empty<ConversationId, ChatConversation>();
      chatConversationsByPrincipal = Map.empty<Principal, ConversationId>();
      nextChatConversationId = { var next = 0 };
      masterRoleSelections = Map.empty<Principal, MasterRoleSelection>();
      rateCards = Map.empty<AmbulanceId, RateCard>();
      bills = Map.empty<Nat, EvacuationBill>();
      billsByCode = Map.empty<EvacuationCode, Nat>();
      nextBillId = { var next = 0 };
      consents = Map.empty<Nat, ConsentRecord>();
      auditLog = Map.empty<Nat, AuditLogEntry>();
      dsars = Map.empty<Nat, DataSubjectAccessRequest>();
      consentNext = { var next = 0 };
      auditNext = { var next = 0 };
      dsarNext = { var next = 0 };
      hieCredentials = Map.empty<Text, HieCredentials>();
      interventionCodes = Map.empty<Nat, InterventionCode>();
      icd11Codes = Map.empty<Text, Icd11Code>();
      interventionNext = { var next = 0 };
      shaClaims = Map.empty<Nat, NewShaClaim>();
      claimsByReference = Map.empty<ClaimReference, Nat>();
      eligibilityCache = Map.empty<PatientId, EligibilityResult>();
      claimNext = { var next = 0 };
      settlementTransactions = Map.empty<Nat, SettlementTransaction>();
      nextSettlementTransactionId = { var next = 0 };
      settlementAllowances = Map.empty<Nat, AllowanceRecord>();
      nextSettlementAllowanceId = { var next = 0 };
      settlementPool = {
        var totalContributedKES = 0;
        var totalPaidOutKES = 0;
        var totalToppedUpKES = 0;
        var currentBalanceKES = 0;
        var lastUpdated = 0;
      };
      settlementAssetStatus = {
        var assetType = #placeholder;
        var ledgerCanisterId = null;
        var icrc2Enabled = false;
        var ready = false;
      };
      dhaSettings = { var value = {
        clientId = "";
        clientSecret = "";
        basicAuthAgent = "";
        basicAuthUsername = "";
        basicAuthPassword = "";
        rsaPublicKey = "";
        rsaPrivateKey = "";
      } };
      dhaNotifications = Map.empty<Nat, DhaNotificationRecord>();
      nextDhaNotificationId = { var next = 0 };
      aiConfig = { var value = { provider = #openai; apiKey = ""; model = "" } };
      memberCredentials = Map.empty<Text, NewMemberCredential>();
      passwordResetTokens = Map.empty<Text, ResetToken>();
      nextResetTokenSeed = { var next = 0 };
      dhiCallbackConfig = { var value = {
        basicAuthUser = "";
        basicAuthPass = "";
        ipWhitelist = [];
      } };
      pharmacyDispenses = Map.empty<Nat, PharmacyDispense>();
      nextDispenseId = { var next = 0 };
      facilityOnboardings = Map.empty<FacilityOnboardingId, FacilityOnboarding>();
      nextFacilityOnboardingId = { var next = 0 };
      staffApprovalAuditLog = Map.empty<Nat, StaffApprovalAuditEntry>();
      staffApprovalAuditNextId = { var next = 0 };
      cachedEligibility = Map.empty<PatientId, CachedEligibility>();
      shaConfig = { var sandbox = null; var production = null };
      aesConfig = { masterKeyRef = "" };
      retryConfig = { maxRetries = 0; baseDelayMs = 0; maxDelayMs = 0; jitterFactor = 0.0 };
      dataMappingSuite = { var value = { icd11Mappings = []; fhirMappings = [] } };
      feedbackSubmissions = Map.empty<Text, FeedbackSubmission>();
      featureDrafts = Map.empty<Text, FeedbackDraft>();
      developerNotes = Map.empty<Text, DeveloperNote>();
    };
  };
};
