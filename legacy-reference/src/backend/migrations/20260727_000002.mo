// Migration: introduce the referrals, doctor-reviews, doctor-scheduling,
// session-management, ambulance-replay, notifications, and preauth
// stable surfaces; rename BranchEntry to add sortOrder + isMainBranch;
// and rename the ShaScheme #PCIF variant to #PHCF (DHA-correct naming).
//
// Adds 16 new stable fields backing seven new domains:
//   - referrals : Map.Map<Text, Referral>
//   - nextReferralId : { var next : Nat }
//   - doctorReviews : Map.Map<Text, DoctorReview>
//   - nextDoctorReviewId : { var next : Nat }
//   - availabilitySlots : Map.Map<Text, AvailabilitySlot>
//   - appointmentRequests : Map.Map<Text, AppointmentRequest>
//   - nextAvailabilitySlotId : { var next : Nat }
//   - nextAppointmentRequestId : { var next : Nat }
//   - sessionActivityEvents : Map.Map<Text, SessionActivityEvent>
//   - nextSessionActivityEventId : { var next : Nat }
//   - sessionManagementRecords : Map.Map<Text, SessionManagementRecord>
//   - nextSessionManagementId : { var next : Nat }
//   - sessionRecoveryRequests : Map.Map<Text, SessionRecoveryRequest>
//   - nextRecoveryRequestId : { var next : Nat }
//   - tripReplays : Map.Map<Text, TripReplay>
//   - notificationLogs : Map.Map<Text, NotificationLog>
//   - nextNotificationId : { var next : Nat }
//   - preAuthRequests : Map.Map<Text, PreAuthRequest>
//   - nextPreAuthId : { var next : Nat }
//   - claimSignatures : Map.Map<Nat, [Signature]>  (FHIR digital signatures
//     keyed by SHA claim id; the attending doctor + billing supervisor
//     signatures required by the DHA/SHA pathway before claim transmission)
//   - shaCodeIndex : Map.Map<Text, Nat>  (secondary SHA intervention code →
//     intervention id index; replaces the linear scan in
//     lib/pharmacy.mo lookupTariff and lib/hie.mo getInterventionCode)
//
// Also evolves two existing stable shapes:
//   - BranchEntry: { name : Text; id : ?Nat }
//                  → { name : Text; id : ?Nat; sortOrder : Nat; isMainBranch : Bool }
//     Each branch in each hospital's branches array is mapped to add
//     sortOrder = 0 and isMainBranch = false (the lib layer enforces
//     uniqueness of isMainBranch = true on the next save; the migration
//     does not attempt to guess which legacy branch is the main one).
//   - ShaScheme: #PCIF (Primary Care Insurance Fund) is renamed to
//     #PHCF (Primary Healthcare Fund) — the DHA-correct naming. Every
//     stored #PCIF value is mapped to #PHCF wherever ShaScheme appears
//     in stable state: EligibilityResult.scheme (in eligibilityCache and
//     cachedEligibility) and NewShaClaim.scheme (in shaClaims).
//
// FhirBundle is NOT stored in stable state — the SHA claim stores the
// FHIR bundle as serialized JSON text (NewShaClaim.fhirBundleJson : ?Text),
// so there is no signatures array to migrate. The FHIR digital-signature
// migration is a no-op and is intentionally omitted.
//
// OldActor = NewActor of the preceding migration (20260727_000001.mo),
// which has every stable field the chain has produced so far EXCEPT the
// 16 new fields introduced here, and uses the legacy BranchEntry shape
// (without sortOrder / isMainBranch) and the legacy ShaScheme #PCIF
// variant. All record types are inlined verbatim because migrations
// cannot import project modules. Only mo:core/... imports are allowed.

import Map "mo:core/Map";
import Order "mo:core/Order";
import Array "mo:core/Array";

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

  // --- BranchEntry: OLD shape (legacy, without sortOrder / isMainBranch) ---
  type OldBranchEntry = { name : Text; id : ?Nat };
  // --- BranchEntry: NEW shape (with sortOrder + isMainBranch) ---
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
  // NOTE: NewHospital uses the NEW BranchEntry shape (with sortOrder +
  // isMainBranch). The migration maps each OldHospital's branches array
  // (OldBranchEntry[]) to the new shape by adding sortOrder = 0 and
  // isMainBranch = false to each entry.
  type NewHospital = { id : HospitalId; name : Text; region : Text; gps : ?GeoPoint; registrationNumber : Text; branches : [NewBranchEntry]; verificationStatus : VerificationStatus; createdAt : Timestamp; shaFid : ?Text };
  // OldHospital uses the OLD BranchEntry shape (without sortOrder /
  // isMainBranch) — this is the shape stored by the preceding migration.
  type OldHospital = { id : HospitalId; name : Text; region : Text; gps : ?GeoPoint; registrationNumber : Text; branches : [OldBranchEntry]; verificationStatus : VerificationStatus; createdAt : Timestamp; shaFid : ?Text };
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
  // ShaScheme: OLD shape used #PCIF; NEW shape uses #PHCF (DHA-correct).
  // The migration maps every stored #PCIF value to #PHCF wherever
  // ShaScheme appears in stable state (EligibilityResult.scheme in
  // eligibilityCache + cachedEligibility, and NewShaClaim.scheme in
  // shaClaims).
  type OldShaScheme = { #SHIF; #ECCIF; #PCIF; #POMF; #ECDF };
  type NewShaScheme = { #SHIF; #ECCIF; #PHCF; #POMF; #ECDF };
  type EligibilityStatus = { #eligible; #notEligible; #pending; #expired };
  // OldEligibilityResult uses OldShaScheme; NewEligibilityResult uses
  // NewShaScheme. The migration maps .scheme #PCIF → #PHCF.
  type OldEligibilityResult = { patientId : PatientId; scheme : OldShaScheme; status : EligibilityStatus; coverLimitKES : Nat; remainingLimitKES : Nat; validFrom : Timestamp; validUntil : ?Timestamp; memberNumber : Text; checkedAt : Timestamp };
  type NewEligibilityResult = { patientId : PatientId; scheme : NewShaScheme; status : EligibilityStatus; coverLimitKES : Nat; remainingLimitKES : Nat; validFrom : Timestamp; validUntil : ?Timestamp; memberNumber : Text; checkedAt : Timestamp };
  type EligibilityCacheSource = { #cache; #live };
  // OldCachedEligibility wraps OldEligibilityResult; NewCachedEligibility
  // wraps NewEligibilityResult. The migration maps .result.scheme #PCIF →
  // #PHCF.
  type OldCachedEligibility = { result : OldEligibilityResult; verifiedAt : Timestamp; expiresAt : Timestamp; source : EligibilityCacheSource };
  type NewCachedEligibility = { result : NewEligibilityResult; verifiedAt : Timestamp; expiresAt : Timestamp; source : EligibilityCacheSource };
  type ClaimType = { #preauthorization; #institutional; #professional };
  type ClaimStatus = { #draft; #queued; #submitted; #acknowledged; #inReview; #clinicalReview; #approved; #rejected; #sentForPayment; #sentForPaymentProcessing; #sentForSurveillance; #paymentCompleted; #paymentDeclined };
  type ClaimStatusHistoryEntry = { status : ClaimStatus; changedAt : Timestamp; detail : ?Text };
  type ClaimDiagnosis = { icd11Code : Text; description : Text };
  type ClaimProcedure = { shaInterventionCode : Text; description : Text; quantity : Nat; tariffKES : Nat };
  type GapFundingTrigger = { claimReference : ClaimReference; totalCostKES : Nat; shaApprovedKES : Nat; fundingGapKES : Nat; autoCreatedCampaignId : ?Nat; manualRequested : Bool; triggeredAt : Timestamp };
  // OldNewShaClaim uses OldShaScheme; NewNewShaClaim uses NewShaScheme.
  // The migration maps .scheme #PCIF → #PHCF. NOTE: the FHIR bundle is
  // stored as serialized JSON text (fhirBundleJson : ?Text), NOT as a
  // FhirBundle record — so there is no signatures array to migrate. The
  // FHIR digital-signature migration is a no-op and is intentionally
  // omitted.
  type OldNewShaClaim = { id : Nat; claimReference : ClaimReference; patientId : PatientId; hospitalId : HospitalId; caseId : ?CaseId; hospitalizationId : ?Nat; claimType : ClaimType; scheme : OldShaScheme; diagnoses : [ClaimDiagnosis]; procedures : [ClaimProcedure]; totalClaimedKES : Nat; status : ClaimStatus; statusHistory : [ClaimStatusHistoryEntry]; fhirBundleJson : ?Text; submissionResponse : ?Text; hieClaimId : ?Text; gapFundingTrigger : ?GapFundingTrigger; createdAt : Timestamp; updatedAt : Timestamp; submittedAt : ?Timestamp; submittedBy : ?Text };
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
  type OldMarketingArticle = {
    id : Nat;
    slug : Text;
    title : BilingualText;
    summary : BilingualText;
    body : BilingualText;
    category : ArticleCategory;
    faqItems : [FaqItem];
    relatedSlugs : [Text];
    isPublished : Bool;
    authorId : ?Text;
    createdAt : Int;
    updatedAt : Int;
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

  // --- Referrals domain types (new in this migration) ---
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

  // --- Doctor reviews domain types (new in this migration) ---
  type DoctorReview = {
    id : Text;
    doctorId : DoctorId;
    memberId : Text;
    rating : Nat8;
    reviewText : Text;
    consultationId : Text;
    createdAt : Timestamp;
  };

  // --- Doctor scheduling domain types (new in this migration) ---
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

  // --- Session management domain types (new in this migration) ---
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

  // --- Ambulance replay domain types (new in this migration) ---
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

  // --- Notifications domain types (new in this migration) ---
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

  // --- Pre-authorization domain types (new in this migration) ---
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

  // --- FHIR Claim Bundle digital-signature types (new in this migration) ---
  // The attending doctor + billing supervisor signatures required by the
  // DHA/SHA pathway before a FHIR Claim Bundle is transmitted to the SHA
  // Claims Management Engine. Inlined from types/fhir.mo.
  type SignatureRole = { #attendingDoctor; #billingSupervisor };
  type Signature = {
    signerPrincipal : Principal;
    signerName : Text;
    signerRole : SignatureRole;
    signedPayloadHash : Text;
    signedAt : Timestamp;
  };

  // --- Weekly content calendar types (new in this migration) ---
  // Inlined from types/marketing-hub.mo.
  type CalendarEntryStatus = { #draft; #scheduled; #published };
  type WeeklyCalendarEntry = {
    id : Text;
    date : Int;
    platform : Text;
    topic : Text;
    articleId : Text;
    status : CalendarEntryStatus;
  };

  // OldActor = NewActor of the preceding migration (20260727_000001.mo).
  // It has every stable field the chain has produced so far EXCEPT the
  // 16 new fields introduced here. Its `hospitals` map values use the
  // OLD BranchEntry shape (without sortOrder / isMainBranch), and its
  // `shaClaims` / `eligibilityCache` / `cachedEligibility` maps use the
  // OLD ShaScheme #PCIF variant.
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
    hospitals : Map.Map<HospitalId, OldHospital>;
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
    shaClaims : Map.Map<Nat, OldNewShaClaim>;
    claimsByReference : Map.Map<ClaimReference, Nat>;
    eligibilityCache : Map.Map<PatientId, OldEligibilityResult>;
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
    cachedEligibility : Map.Map<PatientId, OldCachedEligibility>;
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
    // --- Marketing Hub (introduced by 20260727_000001.mo) ---
    marketingPosts : Map.Map<Nat, SocialPost>;
    nextMarketingPostId : { var next : Nat };
    calendarEntries : Map.Map<Nat, CalendarEntry>;
    nextCalendarEntryId : { var next : Nat };
    marketingArticles : Map.Map<Nat, OldMarketingArticle>;
    nextMarketingArticleId : { var next : Nat };
    darajaCredentials : { var value : DarajaCredentials };
    darajaTransactions : Map.Map<Text, DarajaTransaction>;
    bufferCredentials : { var value : BufferCredentials };
    bufferPushResults : Map.Map<Nat, BufferPushResult>;
    nextBufferPushId : { var next : Nat };
  };

  // NewActor: identical to OldActor except:
  //   - `hospitals` map values use the NEW BranchEntry shape (with
  //     sortOrder + isMainBranch); each branch is mapped to add
  //     sortOrder = 0 and isMainBranch = false.
  //   - `shaClaims` / `eligibilityCache` / `cachedEligibility` use the
  //     NEW ShaScheme #PHCF variant; every stored #PCIF value is mapped
  //     to #PHCF.
  //   - 16 new stable fields are added (referrals, doctorReviews,
  //     availabilitySlots, appointmentRequests, sessionActivityEvents,
  //     sessionManagementRecords, sessionRecoveryRequests, tripReplays,
  //     notificationLogs, preAuthRequests + their counters). All new
  //     fields are initialized to empty maps / counters — there is no
  //     legacy data to carry over (these domains are new).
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
    // --- Marketing Hub (introduced by 20260727_000001.mo) ---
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
    // --- Referrals (new in this migration) ---
    referrals : Map.Map<Text, Referral>;
    nextReferralId : { var next : Nat };
    // --- Doctor reviews (new in this migration) ---
    doctorReviews : Map.Map<Text, DoctorReview>;
    nextDoctorReviewId : { var next : Nat };
    // --- Doctor scheduling (new in this migration) ---
    availabilitySlots : Map.Map<Text, AvailabilitySlot>;
    appointmentRequests : Map.Map<Text, AppointmentRequest>;
    nextAvailabilitySlotId : { var next : Nat };
    nextAppointmentRequestId : { var next : Nat };
    // --- Session management (new in this migration) ---
    sessionActivityEvents : Map.Map<Text, SessionActivityEvent>;
    nextSessionActivityEventId : { var next : Nat };
    sessionManagementRecords : Map.Map<Text, SessionManagementRecord>;
    nextSessionManagementId : { var next : Nat };
    sessionRecoveryRequests : Map.Map<Text, SessionRecoveryRequest>;
    nextRecoveryRequestId : { var next : Nat };
    // Dr. Love online status toggle (new in this migration). Wrapped in a
    // mutable record so the SessionManagementApi mixin can mutate it by
    // reference. Initialized to { var online = false }.
    drLoveOnlineStatus : { var online : Bool };
    // --- Ambulance replay (new in this migration) ---
    tripReplays : Map.Map<Text, TripReplay>;
    // --- Notifications (new in this migration) ---
    notificationLogs : Map.Map<Text, NotificationLog>;
    nextNotificationId : { var next : Nat };
    // --- Pre-authorization (new in this migration) ---
    preAuthRequests : Map.Map<Text, PreAuthRequest>;
    nextPreAuthId : { var next : Nat };
    // --- FHIR Claim Bundle digital signatures (new in this migration) ---
    // Keyed by SHA claim id (Nat). Holds the attending doctor + billing
    // supervisor signatures required by the DHA/SHA pathway before claim
    // transmission. Initialized to an empty map — there is no legacy
    // signature data (the FHIR signature surface is new).
    claimSignatures : Map.Map<Nat, [Signature]>;
    // --- Secondary SHA intervention-code index (new in this migration) ---
    // Keyed by SHA intervention code (Text); value is the interventionCodes
    // Map key (Nat). Replaces the linear scan in lib/pharmacy.mo lookupTariff
    // and lib/hie.mo getInterventionCode. Initialized to an empty map — the
    // lib layer rebuilds it lazily on first lookup / on intervention-code
    // upsert; the migration does not pre-populate it from interventionCodes
    // (that would duplicate the lib's own rebuild logic and risk drift).
    shaCodeIndex : Map.Map<Text, Nat>;
    // --- Weekly content calendar (new in this migration) ---
    // Keyed by Text id; holds the weekly content calendar entries. The
    // nextWeeklyCalendarEntryId counter feeds the id generator. Both are
    // initialized to empty / zero — there is no legacy weekly-calendar data.
    weeklyCalendarEntries : Map.Map<Text, WeeklyCalendarEntry>;
    nextWeeklyCalendarEntryId : { var next : Nat };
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

  // Map an OldBranchEntry to a NewBranchEntry by adding sortOrder = 0
  // and isMainBranch = false. The migration does not attempt to guess
  // which legacy branch is the main one — the lib layer enforces
  // uniqueness of isMainBranch = true on the next save, and the admin
  // can set the main branch explicitly through the hospital edit UI.
  func migrateBranch(b : OldBranchEntry) : NewBranchEntry {
    { name = b.name; id = b.id; sortOrder = 0; isMainBranch = false };
  };

  // Map an OldShaScheme to a NewShaScheme. #PCIF (Primary Care Insurance
  // Fund) is renamed to #PHCF (Primary Healthcare Fund) — the DHA-correct
  // naming. All other variants are carried over verbatim.
  func migrateShaScheme(s : OldShaScheme) : NewShaScheme {
    switch s {
      case (#SHIF) #SHIF;
      case (#ECCIF) #ECCIF;
      case (#PCIF) #PHCF;
      case (#POMF) #POMF;
      case (#ECDF) #ECDF;
    };
  };

  // Map an OldEligibilityResult to a NewEligibilityResult by migrating
  // the .scheme variant. All other fields are carried over verbatim.
  func migrateEligibilityResult(e : OldEligibilityResult) : NewEligibilityResult {
    { patientId = e.patientId; scheme = migrateShaScheme(e.scheme); status = e.status; coverLimitKES = e.coverLimitKES; remainingLimitKES = e.remainingLimitKES; validFrom = e.validFrom; validUntil = e.validUntil; memberNumber = e.memberNumber; checkedAt = e.checkedAt };
  };

  // Map an OldCachedEligibility to a NewCachedEligibility by migrating
  // the .result.scheme variant. All other fields are carried over
  // verbatim.
  func migrateCachedEligibility(c : OldCachedEligibility) : NewCachedEligibility {
    { result = migrateEligibilityResult(c.result); verifiedAt = c.verifiedAt; expiresAt = c.expiresAt; source = c.source };
  };

  // Map an OldNewShaClaim to a NewNewShaClaim by migrating the .scheme
  // variant. All other fields are carried over verbatim. NOTE: the FHIR
  // bundle is stored as serialized JSON text (fhirBundleJson : ?Text),
  // NOT as a FhirBundle record — so there is no signatures array to
  // migrate. The FHIR digital-signature migration is a no-op and is
  // intentionally omitted.
  func migrateShaClaim(c : OldNewShaClaim) : NewNewShaClaim {
    { id = c.id; claimReference = c.claimReference; patientId = c.patientId; hospitalId = c.hospitalId; caseId = c.caseId; hospitalizationId = c.hospitalizationId; claimType = c.claimType; scheme = migrateShaScheme(c.scheme); diagnoses = c.diagnoses; procedures = c.procedures; totalClaimedKES = c.totalClaimedKES; status = c.status; statusHistory = c.statusHistory; fhirBundleJson = c.fhirBundleJson; submissionResponse = c.submissionResponse; hieClaimId = c.hieClaimId; gapFundingTrigger = c.gapFundingTrigger; createdAt = c.createdAt; updatedAt = c.updatedAt; submittedAt = c.submittedAt; submittedBy = c.submittedBy };
  };

  // Carry over every existing stable field. The hospitals map is mapped
  // to add sortOrder = 0 and isMainBranch = false to each branch in each
  // hospital's branches array. The shaClaims / eligibilityCache /
  // cachedEligibility maps are mapped to migrate the ShaScheme #PCIF →
  // #PHCF variant. The 16 new fields are initialized to empty maps /
  // counters — there is no legacy data to carry over (these domains are
  // new).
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
      // Map each hospital's branches array to add sortOrder = 0 and
      // isMainBranch = false to each branch.
      hospitals = old.hospitals.map(
        func(_id, h) {
          {
            id = h.id;
            name = h.name;
            region = h.region;
            gps = h.gps;
            registrationNumber = h.registrationNumber;
            branches = h.branches.map(func(b) = migrateBranch(b));
            verificationStatus = h.verificationStatus;
            createdAt = h.createdAt;
            shaFid = h.shaFid;
          };
        },
      );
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
      // Map each SHA claim's scheme #PCIF → #PHCF.
      shaClaims = old.shaClaims.map(
        func(_id, c) = migrateShaClaim(c),
      );
      claimsByReference = old.claimsByReference;
      // Map each eligibility cache entry's scheme #PCIF → #PHCF.
      eligibilityCache = old.eligibilityCache.map(
        func(_id, e) = migrateEligibilityResult(e),
      );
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
      // Map each cached eligibility entry's result.scheme #PCIF → #PHCF.
      cachedEligibility = old.cachedEligibility.map(
        func(_id, c) = migrateCachedEligibility(c),
      );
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
      // --- Marketing Hub (carried over from 20260727_000001.mo) ---
      marketingPosts = old.marketingPosts;
      nextMarketingPostId = old.nextMarketingPostId;
      calendarEntries = old.calendarEntries;
      nextCalendarEntryId = old.nextCalendarEntryId;
      marketingArticles = old.marketingArticles.map(
        func(_id, a) {
          { a with autoPublishEnabled = false };
        },
      );
      nextMarketingArticleId = old.nextMarketingArticleId;
      darajaCredentials = old.darajaCredentials;
      darajaTransactions = old.darajaTransactions;
      bufferCredentials = old.bufferCredentials;
      bufferPushResults = old.bufferPushResults;
      nextBufferPushId = old.nextBufferPushId;
      // --- Referrals (new in this migration) ---
      referrals = Map.empty();
      nextReferralId = { var next = 0 };
      // --- Doctor reviews (new in this migration) ---
      doctorReviews = Map.empty();
      nextDoctorReviewId = { var next = 0 };
      // --- Doctor scheduling (new in this migration) ---
      availabilitySlots = Map.empty();
      appointmentRequests = Map.empty();
      nextAvailabilitySlotId = { var next = 0 };
      nextAppointmentRequestId = { var next = 0 };
      // --- Session management (new in this migration) ---
      sessionActivityEvents = Map.empty();
      nextSessionActivityEventId = { var next = 0 };
      sessionManagementRecords = Map.empty();
      nextSessionManagementId = { var next = 0 };
      sessionRecoveryRequests = Map.empty();
      nextRecoveryRequestId = { var next = 0 };
      // Dr. Love online status toggle: initialized offline.
      drLoveOnlineStatus = { var online = false };
      // --- Ambulance replay (new in this migration) ---
      tripReplays = Map.empty();
      // --- Notifications (new in this migration) ---
      notificationLogs = Map.empty();
      nextNotificationId = { var next = 0 };
      // --- Pre-authorization (new in this migration) ---
      preAuthRequests = Map.empty();
      nextPreAuthId = { var next = 0 };
      // --- FHIR Claim Bundle digital signatures (new in this migration) ---
      // No legacy signature data — the FHIR signature surface is new.
      claimSignatures = Map.empty();
      // --- Secondary SHA intervention-code index (new in this migration) ---
      // Empty; the lib layer rebuilds it lazily on lookup / upsert.
      shaCodeIndex = Map.empty();
      // --- Weekly content calendar (new in this migration) ---
      // No legacy weekly-calendar data.
      weeklyCalendarEntries = Map.empty();
      nextWeeklyCalendarEntryId = { var next = 0 };
    };
  };
};
