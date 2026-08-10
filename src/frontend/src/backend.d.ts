import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type Result__6 = {
    __kind__: "ok";
    ok: Referral;
} | {
    __kind__: "err";
    err: Error_;
};
export interface ProfileCompletionInput {
    sha?: SHAInsurance;
    nationalId?: string;
    dependents: Array<Dependent>;
    passportNumber?: string;
}
export type FeedbackResult_1 = {
    __kind__: "ok";
    ok: Array<FeedbackSubmission>;
} | {
    __kind__: "err";
    err: FeedbackError;
};
export type Result__5_2 = {
    __kind__: "ok";
    ok: ClaimBundlePreview;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DepositLineItem {
    description: string;
    estimatedCostKES: bigint;
    category: string;
}
export type StaffRegistrationResult = {
    __kind__: "ok";
    ok: StaffRequestId;
} | {
    __kind__: "err";
    err: Error_;
} | {
    __kind__: "masterAdminGranted";
    masterAdminGranted: StaffRequestId;
};
export interface DarajaConfirmationPayload {
    body: string;
}
export interface DispatchRequest {
    trigger: DispatchTrigger;
    specializedCare: string;
    patientId: PatientId;
    caseSeverity: CaseSeverity;
    nearbyRadiusMeters: bigint;
    vitals: Vitals;
    treatmentNeeds: string;
    pickupLocation: GeoPoint;
}
export type Result__19_2 = {
    __kind__: "ok";
    ok: SalesClient;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__14 = {
    __kind__: "ok";
    ok: SettlementTransaction;
} | {
    __kind__: "err";
    err: Error_;
};
export interface HealthIssue {
    errorMessage: string;
    category: HealthCategory;
    lineOrComponent?: string;
    impactAssessment: string;
    severity: HealthSeverity;
    fileReference?: string;
}
export interface TriageStep {
    stepId: bigint;
    answer: string;
}
export interface BedAvailability {
    lastUpdated: Timestamp;
    totalBeds: bigint;
    hospitalId: HospitalId;
    availableBeds: bigint;
    icuAvailable: bigint;
}
export interface SalesTarget {
    id: bigint;
    period: string;
    realizedKES: bigint;
    employeeId: EmployeeId;
    quotaKES: bigint;
}
export interface SetDataVaultConfigRequest {
    dataResidency?: DataResidencyRegime;
    clientApiKey: string;
    backupRegion?: AwsRegion;
    awsRegion: string;
    databaseHost: string;
    dbName: string;
    environment: DataVaultEnvironment;
    apiEndpointUrl: string;
    sessionTokenExpiry: SessionTokenExpiry;
    engineVersion: string;
    engine: DataVaultEngine;
}
export type AuthResult = {
    __kind__: "ok";
    ok: MemberSession;
} | {
    __kind__: "err";
    err: AuthError;
};
export type Result__8_6 = {
    __kind__: "ok";
    ok: BufferPushResult;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__3 = {
    __kind__: "ok";
    ok: DeliveryHandover;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DataSubjectAccessRequest {
    id: bigint;
    status: DSARStatus;
    patientId: PatientId;
    fulfilledAt?: Timestamp;
    requestedAt: Timestamp;
}
export type Result__1_3 = {
    __kind__: "ok";
    ok: TelemedicineClaimResult;
} | {
    __kind__: "err";
    err: Error_;
};
export interface InterventionCodeInput {
    localServiceName: string;
    shaCode: string;
    preauthRequired: boolean;
    category: string;
    tariffKES: bigint;
    shaDescription: string;
}
export interface DhaConnectionTestResult {
    method?: DhaAuthMethod;
    message: string;
    success: boolean;
}
export interface DeveloperNote {
    id: string;
    title: string;
    affectedView: string;
    ownerPrincipal: Principal;
    createdAt: bigint;
    description: string;
    compiledPrompt: string;
    category: NoteCategory;
}
export interface StandingOrderResult {
    standingOrder?: StandingOrder;
    errorMessage?: string;
    fallbackStkTriggered: boolean;
    success: boolean;
}
export interface HttpHeader {
    value: string;
    name: string;
}
export interface BiometricConfirmationResult {
    verified: boolean;
    confidence: bigint;
}
export type Result__10_2 = {
    __kind__: "ok";
    ok: FacilityRegistryLookup;
} | {
    __kind__: "err";
    err: Error_;
};
export interface FacialLookupInput {
    operator: OperatorContext;
    capturedEmbedding: Array<number>;
}
export interface DarajaWebhookResponse {
    resultCode: bigint;
    resultDesc: string;
}
export type Result__9_1 = {
    __kind__: "ok";
    ok: Array<Dependent>;
} | {
    __kind__: "err";
    err: Error_;
};
export type PharmacyId = bigint;
export interface DiagnosisCondition {
    conditionLabel: string;
    rationale: string;
    confidenceRank: bigint;
}
export interface SoapSections {
    assessment: Array<Icd11DiagnosisTag>;
    objective: string;
    plan: {
        ePrescriptions: Array<EPrescription>;
        interventionCodes: Array<ShaInterventionCodeSelection>;
    };
    subjective: string;
}
export interface GeoPoint {
    latE7: bigint;
    lngE7: bigint;
}
export interface Case {
    id: CaseId;
    status: CaseStatus;
    doctorId?: DoctorId;
    patientId: PatientId;
    createdAt: Timestamp;
    summary: string;
    updatedAt: Timestamp;
    ambulanceId?: AmbulanceId;
    closedAt?: Timestamp;
    triageSessionId?: TriageSessionId;
    caseHandlerId?: Principal;
}
export interface OperatorContext {
    facilityMflCode: string;
    practitionerId: string;
}
export type Result__31_2 = {
    __kind__: "ok";
    ok: PatientId;
} | {
    __kind__: "err";
    err: Error_;
};
export interface StaffRegistrationRequest {
    id: StaffRequestId;
    status: StaffRegistrationStatus;
    principal?: Principal;
    staffRole: StaffRole;
    name: string;
    submittedAt: Timestamp;
    reviewedAt?: Timestamp;
    reviewedBy?: Principal;
    nationalId: string;
    phone: string;
}
export interface BillingLineItem {
    id: bigint;
    description: string;
    timestamp: Timestamp;
    amountKES: bigint;
}
export interface StorePhotoInput {
    embedding: PhotoEmbedding;
    photo: PhotoMetadata;
}
export type AuthResult_1 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: AuthError;
};
export type Result__8_1 = {
    __kind__: "ok";
    ok: CalendarEntry;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__35_1 = {
    __kind__: "ok";
    ok: Contribution;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__2_3 = {
    __kind__: "ok";
    ok: EscalationRequest;
} | {
    __kind__: "err";
    err: Error_;
};
export interface TripReplay {
    completedAt: Timestamp;
    startedAt: Timestamp;
    tripId: string;
    routePoints: Array<RoutePoint>;
    fareBreakdown: string;
}
export interface HospitalSHABillingSummary {
    totalCasesTreated: bigint;
    hospitalId: HospitalId;
    totalBillableToSHAKES: bigint;
    totalShaCoveredKES: bigint;
    hospitalName: string;
    doctors: Array<DoctorSHABilling>;
}
export interface DhiClaimLedgerEntry {
    claimValueKes: bigint;
    adjudicationStatus: ClaimStatus;
    submissionTimestamp: Timestamp;
    isDemo: boolean;
    claimId: ClaimReference;
    fundCategory: ShaScheme;
}
export interface SystemHealthReport {
    integrationChecks: Array<IntegrationCheckResult>;
    configChecks: Array<ConfigCheckResult>;
    issues: Array<HealthIssue>;
    methodProbes: Array<MethodProbeResult>;
    timestamp: Timestamp;
    overallHealthScore: bigint;
}
export interface SessionRecoveryRequest {
    id: string;
    token: string;
    expiresAt: Timestamp;
    principalOrEmail: string;
    createdAt: Timestamp;
    used: boolean;
}
export interface Ambulance {
    id: AmbulanceId;
    status: AmbulanceStatus;
    attendantName: string;
    createdAt: Timestamp;
    unitId: string;
    registrationPlate: string;
    homeRegion: string;
    currentLocation?: GeoPoint;
    driverName: string;
}
export interface DhiDigitalReceipt {
    generatedAt: Timestamp;
    authResult: DhiAuthResult;
    receiptId: string;
    dispenseVerification: DhiDispenseVerification;
}
export type Result__23 = {
    __kind__: "ok";
    ok: DataVaultConfigView;
} | {
    __kind__: "err";
    err: Error_;
};
export interface AllocationRequest {
    prescriptionId: PrescriptionId;
    patientId: PatientId;
    medication: string;
    patientLocation: GeoPoint;
}
export type HospitalId = bigint;
export type EvacuationCode = string;
export interface SetAiConfigRequest {
    model: string;
    provider: AiProvider;
    apiKey: string;
}
export interface DarajaCredentialsInput {
    consumerSecret: string;
    passkey: string;
    consumerKey: string;
    shortcode: string;
    environment: DarajaEnvironment;
}
export type Error__1 = {
    __kind__: "FrontendOriginsNotConfigured";
    FrontendOriginsNotConfigured: null;
} | {
    __kind__: "MixedSsoSources";
    MixedSsoSources: {
        otherKeys: Array<string>;
        ssoKeys: Array<string>;
    };
} | {
    __kind__: "Stale";
    Stale: {
        ageNs: bigint;
    };
} | {
    __kind__: "MalformedCandid";
    MalformedCandid: null;
} | {
    __kind__: "AmbiguousAttribute";
    AmbiguousAttribute: {
        field: string;
        sources: Array<string>;
    };
} | {
    __kind__: "NoAttributes";
    NoAttributes: null;
} | {
    __kind__: "UnknownNonce";
    UnknownNonce: null;
} | {
    __kind__: "UntrustedSsoSource";
    UntrustedSsoSource: {
        domain: string;
    };
} | {
    __kind__: "MissingField";
    MissingField: string;
} | {
    __kind__: "FrontendOriginMismatch";
    FrontendOriginMismatch: {
        got: string;
        expected: Array<string>;
    };
};
export interface IncomingAlert {
    broadcastedAt: Timestamp;
    trackingCode: string;
    patientId: PatientId;
    etaMinutes: bigint;
    dispatchId: bigint;
    caseSeverity: CaseSeverity;
    distanceMeters: bigint;
    acceptDeadline: Timestamp;
    pickupLocation: GeoPoint;
}
export type Result__13_2 = {
    __kind__: "ok";
    ok: AmbulanceDispatch;
} | {
    __kind__: "err";
    err: Error_;
};
export interface IntegrationEndpointsView {
    hmisApiBaseUrl: string;
    connectorPreset?: ConnectorPreset;
    hmisApiKeyMasked: string;
    hmisApiKeyPresent: boolean;
    adapterMode: AdapterMode;
    webhookUrl: string;
}
export interface FacilityRegistryLookup {
    fid: string;
    region: string;
    facilityLevel: string;
    facilityName: string;
    kephLevel: string;
    verifiedAt: Timestamp;
}
export interface FeedbackSubmission {
    id: string;
    status: FeedbackStatus;
    submitterPhone: string;
    dismissReason?: string;
    submitterRole: string;
    submitterPrincipal: Principal;
    createdAt: bigint;
    description: string;
    updatedAt: bigint;
    pageUrl: string;
    category: FeedbackCategory;
    impactedWorkflow: string;
    screenshotId?: string;
    adminNotes?: string;
}
export interface DoctorRegistrationInput {
    region: string;
    additionalHospitals?: Array<DoctorAttachmentInput>;
    name: string;
    shaPuid?: string;
    registrationNumber: string;
    hospitalId: HospitalId;
    specialization: string;
    branchName?: string;
}
export type PostCareCheckInId = bigint;
export interface SettlementTransaction {
    id: SettlementTransactionId;
    fromAccount: SettlementAccount;
    operationType: OperationType;
    reference: TransactionReference;
    domainRef?: string;
    timestamp: Timestamp;
    careEventRef?: string;
    amountKES: bigint;
    actorPrincipal: Principal;
    toAccount: SettlementAccount;
    outcome: SettlementOutcome;
}
export interface DarajaCredentialsView {
    consumerSecret: string;
    passkey: string;
    consumerKey: string;
    revealPasskey: boolean;
    shortcode: string;
    environment: DarajaEnvironment;
    revealConsumerSecret: boolean;
}
export interface ConfigCheckResult {
    present: boolean;
    shapeOk: boolean;
    detail?: string;
    configName: string;
}
export interface ResetToken {
    token: string;
    expiresAt: Timestamp;
    patientId: PatientId;
    consumed: boolean;
    issuedAt: Timestamp;
    phone: string;
}
export interface RankedCandidate {
    doctor: Doctor;
    rank: bigint;
    matchRationale: string;
}
export interface PatientUpdateInput {
    sha?: SHAInsurance;
    name?: string;
    nationalId?: string;
    passportNumber?: string;
}
export interface PharmacyRegistrationInput {
    gps?: GeoPoint;
    region: string;
    lateNight?: boolean;
    name: string;
    registrationNumber: string;
    open24Hours?: boolean;
    shaPharmacyId?: string;
    phone: string;
}
export interface HandshakeResult {
    httpStatus: bigint;
    sslValidated: boolean;
    httpsValid: boolean;
    responseTimeMs: bigint;
    checkedAt: Timestamp;
    success: boolean;
    reason: string;
}
export type Result__8_7 = {
    __kind__: "ok";
    ok: StkPushResult;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DarajaRatibaEvent {
    id: string;
    timestamp: Timestamp;
    resultCode: bigint;
    resultDesc: string;
    phone: string;
    amount: bigint;
    standingOrderId: string;
    eventType: RatibaEventType;
    rawBody: string;
}
export interface EvacuationBill {
    id: bigint;
    lineItems: Array<BillLineItem>;
    paymentStatus: PaymentStatus;
    patientId: PatientId;
    amountPaidKES: bigint;
    createdAt: Timestamp;
    dispatchId: bigint;
    evacuationCode: EvacuationCode;
    totalKES: bigint;
    updatedAt: Timestamp;
    ambulanceId: AmbulanceId;
    distanceMeters: bigint;
}
export interface CalendarEntryInput {
    status: SocialPostStatus;
    scheduledDate: bigint;
    platform: SocialPlatform;
    postId: bigint;
}
export type Result__17_1 = {
    __kind__: "ok";
    ok: EpisodeTimeline;
} | {
    __kind__: "err";
    err: string;
};
export type Result__15_1 = {
    __kind__: "ok";
    ok: TriageConversation;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DataMappingRule {
    systemField: string;
    transformType: DataMappingTransformType;
    fhirPath: string;
    shaField: string;
}
export interface CreatePrescriptionWithQrPinInput {
    doctorId: DoctorId;
    dosage: string;
    patientId: PatientId;
    medication: string;
    instructions: string;
    episodeUuid: EpisodeUuid;
    callId: CallId;
    shaInterventionCode?: string;
}
export type Result__15 = {
    __kind__: "ok";
    ok: TriageSession;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__5 = {
    __kind__: "ok";
    ok: SoapNote;
} | {
    __kind__: "err";
    err: Error_;
};
export interface FacilityOnboardingSummary {
    id: FacilityOnboardingId;
    status: ConnectionStatus;
    facilityLevel: string;
    lastHandshakeAt?: Timestamp;
    facilityName: string;
    mflCode: string;
    adapterMode: AdapterMode;
}
export interface DhaNotificationRecord {
    id: bigint;
    verified: boolean;
    receivedAt: Timestamp;
    payload: string;
}
export interface StandingOrder {
    status: StandingOrderStatus;
    transactionDesc: string;
    accountReference: string;
    lastUpdated: Timestamp;
    darajaOrderId: string;
    phone: string;
    amount: bigint;
    startDate: Timestamp;
}
export interface PossibleCause {
    clusterLabel: string;
    rationaleEN: string;
    rationaleSW: string;
    confidenceRank: bigint;
}
export type Result__20_3 = {
    __kind__: "ok";
    ok: ClientRegistryResult;
} | {
    __kind__: "err";
    err: HieError;
};
export interface RateCard {
    surcharges: RateCardSurcharges;
    perKilometerKES: bigint;
    updatedAt: Timestamp;
    ambulanceId: AmbulanceId;
    baseFareKES: bigint;
}
export interface DhiIcd11SearchResult {
    code: string;
    description: string;
}
export type Result__21_2 = {
    __kind__: "ok";
    ok: SessionActivityEvent;
} | {
    __kind__: "err";
    err: Error_;
};
export interface PostCareCheckInResult {
    ok: boolean;
    error?: string;
    checkInId?: PostCareCheckInId;
}
export interface WhenToSeeDoctor {
    isUrgent: boolean;
    signEN: string;
    signSW: string;
}
export interface TelemedicineClaimResult {
    submitted: boolean;
    claimReference: string;
    submissionResponse?: string;
}
export interface MemberSession {
    principal: Principal;
    patientId: PatientId;
    name: string;
    role: CredentialKind;
    nationalId: string;
    phone: string;
}
export interface TelemedicineClaimInput {
    doctorId: DoctorId;
    diagnosisIcd11Codes: Array<string>;
    totalBillingKES: bigint;
    patientId: PatientId;
    prescriptionCodes: Array<string>;
    hospitalId?: HospitalId;
    telemedicineCallId: CallId;
    procedureCodes: Array<string>;
}
export type Result__12 = {
    __kind__: "ok";
    ok: Case;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__10_1 = {
    __kind__: "ok";
    ok: HandshakeResult;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DhaCallbackResult {
    error?: string;
    accepted: boolean;
}
export interface PreauthInput {
    procedures: Array<ClaimProcedure>;
    patientId: PatientId;
    diagnoses: Array<ClaimDiagnosis>;
    hospitalId: HospitalId;
    estimatedCostKES: bigint;
    caseId?: CaseId;
}
export type Result__23_1 = {
    __kind__: "ok";
    ok: {
        view: DataVaultConfigView;
        plaintextKey: string;
    };
} | {
    __kind__: "err";
    err: Error_;
};
export type AuthResult_3 = {
    __kind__: "ok";
    ok: ResetToken;
} | {
    __kind__: "err";
    err: AuthError;
};
export type Result__2_1 = {
    __kind__: "ok";
    ok: Doctor;
} | {
    __kind__: "err";
    err: Error_;
};
export interface ImportResult {
    errors: Array<ImportRowError>;
    totalRows: bigint;
    failed: bigint;
    succeeded: bigint;
}
export interface ConsentHistoryEntry {
    status: ConsentStatus;
    changedAt: Timestamp;
    consentId: bigint;
    actorPrincipal: string;
    purpose: ConsentPurpose;
}
export interface Icd11Code {
    code: string;
    isSelectable: boolean;
    category?: string;
    block?: string;
    display: string;
    chapter?: string;
}
export interface CriticalHealthFile {
    bloodType?: string;
    patientId: PatientId;
    fullName: string;
    emergencyContacts: Array<string>;
    crIdOrShaNumber: string;
    preAuthorizations: Array<string>;
    chronicConditions: Array<string>;
    nextOfKin?: string;
    allergies: Array<string>;
}
export interface Icd11SearchResult {
    total: bigint;
    queryText: string;
    results: Array<Icd11Code>;
}
export interface FacilityOnboarding {
    id: FacilityOnboardingId;
    endpoints: IntegrationEndpointsInput;
    status: ConnectionStatus;
    registryLookup?: FacilityRegistryLookup;
    onboardedBy: OnboardedBy;
    createdAt: Timestamp;
    updatedAt: Timestamp;
    lastHandshake?: HandshakeResult;
    mflCode: string;
}
export interface AiProviderStatus {
    model: string;
    provider: string;
    isAiConfigured: boolean;
    maskedKey: string;
    isMock: boolean;
}
export type HieError = {
    __kind__: "httpError";
    httpError: {
        httpStatus: number;
        reason: string;
    };
} | {
    __kind__: "forbidden";
    forbidden: {
        httpStatus: number;
        reason: string;
    };
} | {
    __kind__: "invalidInput";
    invalidInput: string;
} | {
    __kind__: "notConfigured";
    notConfigured: string;
} | {
    __kind__: "notFound";
    notFound: {
        httpStatus: number;
        reason: string;
    };
} | {
    __kind__: "internalError";
    internalError: string;
} | {
    __kind__: "parseError";
    parseError: {
        httpStatus: number;
        reason: string;
    };
} | {
    __kind__: "outcallFailed";
    outcallFailed: string;
} | {
    __kind__: "unauthorized";
    unauthorized: {
        httpStatus: number;
        reason: string;
    };
};
export interface PhotoEmbedding {
    generatedAt: Timestamp;
    vector: Array<number>;
}
export interface ClientRegistryResult {
    upi: string;
    dateOfBirth: string;
    fullName: string;
    memberNumber: string;
    crNumber: string;
    nationalId: string;
    gender?: string;
    verifiedAt: Timestamp;
}
export interface IntegrationCheckResult {
    authStatePersistent: boolean;
    keysPresent: boolean;
    detail?: string;
    integrationName: string;
}
export interface DhiEndpointStatus {
    latencyMs: bigint;
    connected: boolean;
}
export interface ClaimStatusHistoryEntry {
    status: ClaimStatus;
    changedAt: Timestamp;
    detail?: string;
}
export interface HealthWorkerRegistryResult {
    puid: string;
    practitionerName: string;
    registrationNumber: string;
    specialization?: string;
    facilityFid?: string;
    verifiedAt: Timestamp;
}
export interface AppointmentRequestInput {
    patientId: PatientId;
    slotId: string;
    reason: string;
}
export type Result__14_1 = {
    __kind__: "ok";
    ok: AllowanceRecord;
} | {
    __kind__: "err";
    err: Error_;
};
export interface SubscriptionStatusView {
    subscription: Subscription;
    displayStatus: SubscriptionDisplayStatus;
    daysPastDue: bigint;
}
export interface EpisodeTimelineEntry {
    referenceId: bigint;
    summary: string;
    stage: EpisodeStage;
    timestamp: Timestamp;
}
export interface ClaimSubmissionResult {
    submission: ClaimSubmission;
}
export type Result__19_5 = {
    __kind__: "ok";
    ok: PayrollRecord;
} | {
    __kind__: "err";
    err: Error_;
};
export interface AdjudicationBreakdown {
    adjudicationStatus: AdjudicationStatus;
    totalBilledKES: bigint;
    rejectionReasons: Array<string>;
    patientCopayKES: bigint;
    rejectionCodes: Array<string>;
    fundingGapKES: bigint;
    shaApprovedKES: bigint;
}
export type Result__30_1 = {
    __kind__: "ok";
    ok: AvailabilitySlot;
} | {
    __kind__: "err";
    err: Error_;
};
export interface CallKindEntry {
    kind: CallKind;
    rationale: string;
    funcName: string;
}
export interface MemberRegistrationInput {
    password?: string;
    name: string;
    nationalId: string;
    phone: string;
}
export type FeedbackResult_2 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: FeedbackError;
};
export interface Budget {
    id: bigint;
    period: string;
    allocatedKES: bigint;
    department: string;
    spentKES: bigint;
}
export interface SalesClient {
    id: bigint;
    region: string;
    status: Variant_prospective_churned_onboarded;
    contact: string;
    onboardedBy: EmployeeId;
    name: string;
    createdAt: Timestamp;
}
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<HttpHeader>;
}
export interface BillingLineItemInput {
    description: string;
    hospitalizationId: HospitalizationId;
    amountKES: bigint;
}
export interface LedgerEntry {
    id: bigint;
    creditKES: bigint;
    description: string;
    account: string;
    timestamp: Timestamp;
    debitKES: bigint;
}
export interface Subscription {
    id: SubscriptionId;
    status: SubscriptionStatus;
    principal: Principal;
    mpesaCheckoutRequestId?: string;
    currentPeriodStart: Timestamp;
    patientId: PatientId;
    stripeSubscriptionId?: string;
    createdAt: Timestamp;
    currentPeriodEnd: Timestamp;
    stripeCustomerId?: string;
    canceledAt?: Timestamp;
    channel: PaymentChannel;
    lastPromptedAt?: Timestamp;
    daysPastDue: bigint;
}
export interface EligibilityVerificationRequest {
    patientId: PatientId;
    forceRefresh: boolean;
    shaNumber: string;
}
export type Result__7_1 = {
    __kind__: "ok";
    ok: Hospital;
} | {
    __kind__: "err";
    err: Error_;
};
export interface ImportRowError {
    rowIndex: bigint;
    rowData: string;
    message: string;
}
export type StripeSessionStatus = {
    __kind__: "completed";
    completed: {
        userPrincipal?: string;
        response: string;
    };
} | {
    __kind__: "failed";
    failed: {
        error: string;
    };
};
export interface StripeConfiguration {
    allowedCountries: Array<string>;
    secretKey: string;
}
export type Result__19_1 = {
    __kind__: "ok";
    ok: Budget;
} | {
    __kind__: "err";
    err: Error_;
};
export interface BulkDoctorRegistrationInput {
    rows: Array<BulkDoctorRow>;
    hospitalId: HospitalId;
}
export type Result__2_6 = {
    __kind__: "ok";
    ok: Prescription;
} | {
    __kind__: "err";
    err: Error_;
};
export type PrescriptionId = bigint;
export interface DoctorReview {
    id: string;
    memberId: string;
    doctorId: DoctorId;
    createdAt: Timestamp;
    consultationId: string;
    reviewText: string;
    rating: number;
}
export interface DhiPreAuthRequest {
    clinicalJustification: string;
    patientId: PatientId;
    clinicianId: string;
    procedureCode: string;
    estimatedCostKes: bigint;
}
export interface PhotoMetadata {
    contentType: string;
    blob: Uint8Array;
    filename: string;
    capturedAt: Timestamp;
}
export type Error_ = {
    __kind__: "conflict";
    conflict: null;
} | {
    __kind__: "notImplemented";
    notImplemented: null;
} | {
    __kind__: "aiConfigError";
    aiConfigError: {
        message: string;
    };
} | {
    __kind__: "fieldError";
    fieldError: {
        field: string;
        message: string;
    };
} | {
    __kind__: "forbidden";
    forbidden: null;
} | {
    __kind__: "alreadyExists";
    alreadyExists: null;
} | {
    __kind__: "invalidInput";
    invalidInput: null;
} | {
    __kind__: "paymentRequired";
    paymentRequired: null;
} | {
    __kind__: "weakPassword";
    weakPassword: {
        message: string;
    };
} | {
    __kind__: "notFound";
    notFound: null;
} | {
    __kind__: "internalError";
    internalError: null;
} | {
    __kind__: "duplicateNationalId";
    duplicateNationalId: {
        message: string;
    };
} | {
    __kind__: "duplicatePhone";
    duplicatePhone: {
        message: string;
    };
} | {
    __kind__: "unauthorized";
    unauthorized: null;
};
export interface CaseStatusUpdate {
    status: CaseStatus;
    note?: string;
    caseId: CaseId;
}
export interface HomeRemedy {
    stepEN: string;
    stepSW: string;
}
export type AcceptResult = {
    __kind__: "assigned";
    assigned: AmbulanceDispatch;
} | {
    __kind__: "expired";
    expired: null;
} | {
    __kind__: "lost";
    lost: null;
} | {
    __kind__: "invalidInput";
    invalidInput: null;
} | {
    __kind__: "notFound";
    notFound: null;
};
export interface DhaSettingsInput {
    clientId: string;
    basicAuthAgent: string;
    basicAuthUsername: string;
    clientSecret: string;
    rsaPublicKey: string;
    basicAuthPassword: string;
    rsaPrivateKey: string;
}
export interface ShaClaim {
    id: bigint;
    status: ClaimStatus;
    procedures: Array<ClaimProcedure>;
    patientId: PatientId;
    scheme: ShaScheme;
    createdAt: Timestamp;
    claimReference: ClaimReference;
    submittedAt?: Timestamp;
    submittedBy?: string;
    statusHistory: Array<ClaimStatusHistoryEntry>;
    hieClaimId?: string;
    diagnoses: Array<ClaimDiagnosis>;
    claimType: ClaimType;
    hospitalId: HospitalId;
    updatedAt: Timestamp;
    gapFundingTrigger?: GapFundingTrigger;
    fhirBundleJson?: string;
    hospitalizationId?: bigint;
    caseId?: CaseId;
    totalClaimedKES: bigint;
    submissionResponse?: string;
}
export type Result__13 = {
    __kind__: "ok";
    ok: BedAvailability;
} | {
    __kind__: "err";
    err: Error_;
};
export interface FacilityOnboardingEditInput {
    endpoints: IntegrationEndpointsInput;
}
export interface GeneratePostInput {
    topic: string;
    platform: SocialPlatform;
}
export interface DhiCallbackResult {
    ok: boolean;
    claimRef?: string;
    error?: string;
    newStatus?: ClaimStatus;
}
export interface KmhflFacilityEntry {
    fid: string;
    region: string;
    facilityLevel: string;
    facilityName: string;
    kephLevel: string;
}
export interface DoctorHospitalAttachment {
    status: AttachmentStatus;
    doctorId: DoctorId;
    hospitalId: HospitalId;
    branchName?: string;
    attachedAt: Timestamp;
}
export interface Vitals {
    heightCm?: number;
    heartRateBpm?: bigint;
    diastolicMmHg?: number;
    weightKg?: number;
    temperatureC?: number;
    systolicMmHg?: number;
}
export interface GapFundingTrigger {
    claimReference: ClaimReference;
    triggeredAt: Timestamp;
    autoCreatedCampaignId?: bigint;
    totalCostKES: bigint;
    fundingGapKES: bigint;
    manualRequested: boolean;
    shaApprovedKES: bigint;
}
export interface ConsentRecord {
    id: bigint;
    status: ConsentStatus;
    expiresAt?: Timestamp;
    grantedAt: Timestamp;
    patientId: PatientId;
    consentVersion: string;
    actorPrincipal: string;
    purpose: ConsentPurpose;
    revokedAt?: Timestamp;
}
export type Result__8_8 = {
    __kind__: "ok";
    ok: DarajaTransaction;
} | {
    __kind__: "err";
    err: Error_;
};
export interface AccessCheck {
    expiresAt?: Timestamp;
    hasActiveSubscription: boolean;
    patientId: PatientId;
}
export interface ShaInterventionCodeSelection {
    code: string;
    display: string;
}
export type Result__8_3 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: Error_;
};
export interface PreAdmissionNotification {
    id: bigint;
    specializedCare: string;
    patientId: PatientId;
    etaMinutes?: bigint;
    hospitalId: HospitalId;
    ambulanceId: AmbulanceId;
    timestamp: Timestamp;
    vitals: Vitals;
    treatmentNeeds: string;
}
export type Result__19_8 = {
    __kind__: "ok";
    ok: LedgerEntry;
} | {
    __kind__: "err";
    err: Error_;
};
export interface ContributionInput {
    campaignId: CampaignId;
    message?: string;
    amountKES: bigint;
}
export type FeedbackResult = {
    __kind__: "ok";
    ok: FeedbackSubmission;
} | {
    __kind__: "err";
    err: FeedbackError;
};
export type Result__8 = {
    __kind__: "ok";
    ok: SocialPost;
} | {
    __kind__: "err";
    err: Error_;
};
export type EpisodeUuid = string;
export interface CaseEvent {
    id: bigint;
    description: string;
    timestamp: Timestamp;
    caseId: CaseId;
    actorPrincipal?: Principal;
    eventType: string;
}
export type CaseId = bigint;
export interface DeliveryHandover {
    deliveryId: DeliveryId;
    otpVerified: boolean;
    riderId: RiderId;
    payoutReference: string;
    verifiedAt: Timestamp;
}
export type Result__35 = {
    __kind__: "ok";
    ok: CrowdfundingCampaign;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DoctorAttachmentInput {
    hospitalId: HospitalId;
    branchName?: string;
}
export type Result__21_3 = {
    __kind__: "ok";
    ok: Array<SessionRecord>;
} | {
    __kind__: "err";
    err: Error_;
};
export interface HospitalMatch {
    region: string;
    name: string;
    hospitalId: HospitalId;
    distanceMeters: bigint;
}
export interface SoapNoteUpdateInput {
    sections: SoapSections;
}
export interface StkPushResult {
    checkoutRequestId: string;
    errorMessage?: string;
    success: boolean;
}
export type MasterRecognition = {
    __kind__: "regular";
    regular: null;
} | {
    __kind__: "master";
    master: {
        linkedPrincipal?: Principal;
        activeRole: MasterRole;
    };
};
export interface BulkDoctorRegistrationResult {
    failedCount: bigint;
    registeredCount: bigint;
    results: Array<BulkDoctorRowResult>;
}
export interface StandingOrderInput {
    transactionDesc: string;
    accountReference: string;
    phone: string;
    amount: bigint;
}
export interface SubscriptionCreateInput {
    patientId: PatientId;
    channel: PaymentChannel;
    stripePaymentMethodId?: string;
}
export type Result__10 = {
    __kind__: "ok";
    ok: FacilityOnboarding;
} | {
    __kind__: "err";
    err: Error_;
};
export interface EscalationRequest {
    id: bigint;
    doctorId?: DoctorId;
    resolved: boolean;
    patientId: PatientId;
    timestamp: Timestamp;
    triageSessionId: TriageSessionId;
    reason: string;
}
export interface TelemedicineCall {
    id: CallId;
    doctorId: DoctorId;
    startedAt: Timestamp;
    telemedicineClaimRef?: string;
    patientId: PatientId;
    endedAt?: Timestamp;
    hospitalId?: HospitalId;
    modality: CallModality;
    notes: string;
    diagnosisSummary?: string;
    triageSessionId?: TriageSessionId;
    vitals?: Vitals;
}
export type Result__3_1 = {
    __kind__: "ok";
    ok: Rider;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__29 = {
    __kind__: "ok";
    ok: ClaimReference;
} | {
    __kind__: "err";
    err: Error_;
};
export interface AdherenceDose {
    status: AdherenceStatus;
    confirmedAt?: Timestamp;
    doseNumber: bigint;
    scheduledAt: Timestamp;
}
export interface DepositRequest {
    id: string;
    status: DepositRequestStatus;
    lineItems: Array<DepositLineItem>;
    updatedAt: Timestamp;
    totalEstimatedKES: bigint;
    hospitalizationId: HospitalizationId;
    requestedAt: Timestamp;
}
export interface Contribution {
    id: bigint;
    campaignId: CampaignId;
    message?: string;
    timestamp: Timestamp;
    amountKES: bigint;
    contributor?: Principal;
}
export interface ChatMessage {
    id: MessageId;
    body: string;
    authorName: string;
    author: ChatAuthor;
    conversationId: ConversationId;
    timestamp: Timestamp;
    category: ChatCategory;
    readByCustomer: boolean;
    authorPrincipal: Principal;
}
export interface CaseEventInput {
    description: string;
    caseId: CaseId;
    eventType: string;
}
export type Result__19_3 = {
    __kind__: "ok";
    ok: Employee;
} | {
    __kind__: "err";
    err: Error_;
};
export interface MarketingCampaign {
    id: bigint;
    endDate?: Timestamp;
    name: string;
    targetKES: bigint;
    realizedKES: bigint;
    budgetKES: bigint;
    channel: string;
    startDate: Timestamp;
}
export interface DhiValidationIssue {
    field: string;
    message: string;
    severity: DhiValidationSeverity;
}
export interface PharmacyBillingInput {
    medicationName: string;
    patientId: PatientId;
    servicedPeriodEnd: Timestamp;
    quantity: bigint;
    pharmacyId: PharmacyId;
    servicedPeriodStart: Timestamp;
    shaInterventionCode: string;
    prescriptionRef?: PrescriptionId;
}
export interface SubscriptionStatusUpdate {
    status: SubscriptionStatus;
    subscriptionId: SubscriptionId;
    currentPeriodEnd?: Timestamp;
}
export interface ProcedureInput {
    description: string;
    hospitalizationId: HospitalizationId;
    costKES: bigint;
}
export interface AvailabilitySlot {
    id: string;
    startTime: Timestamp;
    status: SlotStatus;
    doctorId: DoctorId;
    endTime: Timestamp;
}
export interface ShaBaseSettings {
    tokenRefreshInterval: bigint;
    clientId: string;
    grantType: string;
    baseUrl: string;
    secretKey: string;
    apiKey: string;
    authEndpoint: string;
    oauthScope: string;
}
export interface ReferralInput {
    patientId: PatientId;
    toDoctorId: DoctorId;
    fromDoctorId: DoctorId;
    priority: ReferralPriority;
    reason: string;
}
export type Result__20_1 = {
    __kind__: "ok";
    ok: HealthWorkerRegistryResult;
} | {
    __kind__: "err";
    err: HieError;
};
export interface HieHealthStatus {
    lastClaimSubmissionAt?: Timestamp;
    environment: HieEnvironment;
    lastSuccessfulRegistryCall?: Timestamp;
    lastClaimSubmissionOutcome?: string;
    isReachable: boolean;
    lastTokenRefresh?: Timestamp;
}
export interface Disclaimer {
    text: string;
    language: Language;
}
export type ArticleId = bigint;
export type AllowanceId = bigint;
export interface AmbulanceMatch {
    etaMinutes: bigint;
    unitId: string;
    ambulanceId: AmbulanceId;
    distanceMeters: bigint;
}
export interface Icd11DiagnosisTag {
    code: string;
    display: string;
}
export type ConversationId = bigint;
export type Result__24 = {
    __kind__: "ok";
    ok: RateCard;
} | {
    __kind__: "err";
    err: Error_;
};
export interface MethodProbeResult {
    methodName: string;
    responseNote?: string;
    outcome: ProbeOutcome;
}
export interface AmbulanceDispatchAdminView {
    dispatch: AmbulanceDispatch;
    statusTimeline: Array<DispatchStatusEvent>;
}
export interface ActivePlan {
    interval: Variant_monthly_weekly;
    priceKES: bigint;
}
export interface FeedbackDraft {
    id: string;
    title: string;
    ownerPrincipal: Principal;
    createdAt: bigint;
    compiledPrompt: string;
}
export interface PharmacyAllocation {
    id: bigint;
    prescriptionId: PrescriptionId;
    patientId: PatientId;
    fulfilled: boolean;
    allocatedAt: Timestamp;
    pharmacyId: PharmacyId;
    distanceMeters: bigint;
}
export interface FacilityOnboardingInput {
    endpoints: IntegrationEndpointsInput;
    registryLookup?: FacilityRegistryLookup;
    mflCode: string;
}
export interface DiagnosisResult {
    conversation: TriageConversation;
    diagnosis: PreliminaryDiagnosis;
}
export interface DhaCallbackPayload {
    signature: string;
    body: string;
    timestamp: Timestamp;
}
export type Result__7 = {
    __kind__: "ok";
    ok: Hospitalization;
} | {
    __kind__: "err";
    err: Error_;
};
export interface PerformanceReview {
    id: bigint;
    period: string;
    reviewedAt: Timestamp;
    employeeId: EmployeeId;
    rating: bigint;
    comments: string;
}
export interface ClaimProcedure {
    description: string;
    quantity: bigint;
    tariffKES: bigint;
    shaInterventionCode: string;
}
export interface DepositRequestInput {
    lineItems: Array<DepositLineItem>;
    hospitalizationId: HospitalizationId;
}
export interface DhiValidationResult {
    valid: boolean;
    issues: Array<DhiValidationIssue>;
}
export type DeliveryId = bigint;
export type SettlementTransactionId = bigint;
export interface ProviderRegistrationInput {
    region: string;
    bedInventory?: bigint;
    vehicleType?: string;
    regNumber: string;
    shaFid?: string;
    name: string;
    shaPuid?: string;
    hospitalId?: HospitalId;
    shaPharmacyId?: string;
    specialization?: string;
    vehicleCount?: bigint;
    providerType: ProviderType;
    branchName?: string;
    phone?: string;
    branches: Array<BranchEntry>;
    gpsPin?: GeoPoint;
}
export interface EligibilityResult {
    status: EligibilityStatus;
    coverLimitKES: bigint;
    validFrom: Timestamp;
    patientId: PatientId;
    scheme: ShaScheme;
    memberNumber: string;
    checkedAt: Timestamp;
    remainingLimitKES: bigint;
    validUntil?: Timestamp;
}
export interface Hospital {
    id: HospitalId;
    gps?: GeoPoint;
    region: string;
    shaFid?: string;
    name: string;
    createdAt: Timestamp;
    registrationNumber: string;
    branches: Array<BranchEntry>;
    verificationStatus: VerificationStatus;
}
export interface Result__34 {
    hasMore: boolean;
    rows: Array<Array<Cell>>;
}
export interface CachedEligibility {
    result: EligibilityResult;
    expiresAt: Timestamp;
    source: EligibilityCacheSource;
    verifiedAt: Timestamp;
}
export interface DHAReadinessItem {
    component: string;
    lastChecked: Timestamp;
    ready: boolean;
}
export interface KRATaxFiling {
    id: bigint;
    status: Variant_filed_paid_draft;
    period: string;
    amountKES: bigint;
    filingType: string;
    filedAt: Timestamp;
}
export interface HttpRequestResult {
    status: bigint;
    body: Uint8Array;
    headers: Array<HttpHeader>;
}
export type Result__11 = {
    __kind__: "ok";
    ok: DepositRequest;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DataVaultConfigView {
    dataResidency?: DataResidencyRegime;
    backupRegion?: AwsRegion;
    awsRegion: string;
    hasClientApiKey: boolean;
    updatedAt?: Timestamp;
    databaseHost: string;
    dbName: string;
    environment: DataVaultEnvironment;
    apiEndpointUrl: string;
    encryptionStandard: string;
    sessionTokenExpiry: SessionTokenExpiry;
    engineVersion: string;
    engine: DataVaultEngine;
    clientApiKeyMasked: string;
}
export type HelpResult = {
    __kind__: "ok";
    ok: string;
} | {
    __kind__: "err";
    err: string;
};
export type Result__13_1 = {
    __kind__: "ok";
    ok: Ambulance;
} | {
    __kind__: "err";
    err: Error_;
};
export interface RateCardInput {
    surcharges: RateCardSurcharges;
    perKilometerKES: bigint;
    ambulanceId: AmbulanceId;
    baseFareKES: bigint;
}
export type SubscriptionId = bigint;
export interface RedFlag {
    symptom: string;
    matchedKeywords: Array<string>;
    standard: string;
}
export type RiderId = bigint;
export interface MasterRoleSelection {
    principal: Principal;
    selectedAt: Timestamp;
    activeRole: MasterRole;
}
export type EmployeeId = bigint;
export interface SessionRecord {
    principal: Principal;
    tokenId: string;
    lastActiveAt: Timestamp;
    createdAt: Timestamp;
    deviceLabel: string;
    ipAddress: string;
}
export interface DhiTariffCalculation {
    runningTotalKes: bigint;
    lines: Array<DhiPrescriptionLine>;
}
export interface ClaimSubmission {
    id: bigint;
    status: ClaimSubmissionStatus;
    soapNoteId: bigint;
    createdAt: Timestamp;
    claimReference?: string;
    submittedAt?: Timestamp;
    updatedAt: Timestamp;
    fhirBundleJson?: string;
    hieResponse?: string;
}
export type ClaimReference = string;
export interface BufferCredentialsInput {
    accessToken: string;
}
export interface AppointmentRequest {
    id: string;
    status: AppointmentStatus;
    patientId: PatientId;
    createdAt: Timestamp;
    slotId: string;
    reason: string;
}
export interface ValidationModeResult {
    healthWorkerRegistryOk: boolean;
    icd11CodesOk: boolean;
    facilityRegistryOk: boolean;
    testMemberId: string;
    timestamp: Timestamp;
    clientRegistryOk: boolean;
    interventionTariffsOk: boolean;
    testClaimReference?: string;
}
export type Result__17_2 = {
    __kind__: "ok";
    ok: Prescription;
} | {
    __kind__: "err";
    err: string;
};
export type Result__22 = {
    __kind__: "ok";
    ok: DhaSettings;
} | {
    __kind__: "err";
    err: Error_;
};
export interface RegionalDirectory {
    geoPoint: GeoPoint;
    displayName: BilingualText;
    slug: string;
    description: BilingualText;
}
export type Result__18 = {
    __kind__: "ok";
    ok: Array<Signature>;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DispatchStatusEvent {
    id: bigint;
    status: DispatchStatus;
    note: string;
    dispatchId: bigint;
    timestamp: Timestamp;
}
export interface BiometricConfirmationInput {
    patientId: PatientId;
    operator: OperatorContext;
    capturedEmbedding: Array<number>;
}
export type Result = {
    __kind__: "ok";
    ok: Pharmacy;
} | {
    __kind__: "err";
    err: Error_;
};
export type MessageId = bigint;
export interface FacilityCounts {
    pharmacies: bigint;
    hospitals: bigint;
}
export interface CaseCreateInput {
    patientId: PatientId;
    summary: string;
    triageSessionId?: TriageSessionId;
}
export type Result__29_1 = {
    __kind__: "ok";
    ok: PreAuthRequest;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__28_1 = {
    __kind__: "ok";
    ok: DataSubjectAccessRequest;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__33 = {
    __kind__: "ok";
    ok: FastTrackAdmissionResult;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__24_1 = {
    __kind__: "ok";
    ok: EvacuationBill;
} | {
    __kind__: "err";
    err: Error_;
};
export interface FacialLookupMatch {
    healthFile?: CriticalHealthFile;
    patientId: PatientId;
    confidence: bigint;
}
export interface DoctorWorkspaceQueue {
    emergency: Array<DoctorWorkspaceQueueItem>;
    inpatients: Array<DoctorWorkspaceQueueItem>;
    telemedicine: Array<DoctorWorkspaceQueueItem>;
    labRadiologyReview: Array<DoctorWorkspaceQueueItem>;
}
export interface DhaSettingsView {
    clientId: string;
    revealRsaPrivateKey: boolean;
    revealClientSecret: boolean;
    basicAuthAgent: string;
    revealBasicAuthPassword: boolean;
    basicAuthUsername: string;
    clientSecret: string;
    rsaPublicKey: string;
    basicAuthPassword: string;
    rsaPrivateKey: string;
}
export interface AmbulanceDispatchLive {
    status: DispatchStatus;
    trackingCode: string;
    attendantName: string;
    patientId: PatientId;
    etaMinutes?: bigint;
    destinationHospitalId?: HospitalId;
    dispatchId: bigint;
    unitId: string;
    registrationPlate: string;
    lastUpdatedAt?: Timestamp;
    currentRouteIndex: bigint;
    routePoints: Array<GeoPoint>;
    currentLocation?: GeoPoint;
    assignedAmbulanceId?: AmbulanceId;
    driverName: string;
    pickupLocation: GeoPoint;
}
export interface AuditFilter {
    action?: AuditAction;
    patientId?: PatientId;
    toDate?: Timestamp;
    fromDate?: Timestamp;
    actorPrincipal?: string;
}
export type Result__12_1 = {
    __kind__: "ok";
    ok: CaseEvent;
} | {
    __kind__: "err";
    err: Error_;
};
export interface AmbulanceDispatch {
    id: bigint;
    status: DispatchStatus;
    broadcastedAt: Timestamp;
    completedAt?: Timestamp;
    trackingCode: string;
    trigger: DispatchTrigger;
    specializedCare: string;
    patientId: PatientId;
    etaMinutes?: bigint;
    destinationHospitalId?: HospitalId;
    autoAssigned: boolean;
    caseSeverity: CaseSeverity;
    nearbyRadiusMeters: bigint;
    lastUpdatedAt?: Timestamp;
    currentRouteIndex: bigint;
    routePoints: Array<GeoPoint>;
    acceptedAt?: Timestamp;
    assignedAmbulanceId?: AmbulanceId;
    vitals: Vitals;
    acceptDeadline: Timestamp;
    treatmentNeeds: string;
    pickupLocation: GeoPoint;
}
export interface TransformationInput {
    context: Uint8Array;
    response: HttpRequestResult;
}
export interface Signature {
    signerName: string;
    signerRole: SignatureRole;
    signerPrincipal: Principal;
    signedAt: Timestamp;
    signedPayloadHash: string;
}
export interface TriageSession {
    id: TriageSessionId;
    completedAt?: Timestamp;
    startedAt: Timestamp;
    escalated: boolean;
    patientId: PatientId;
    diagnosis?: PreliminaryDiagnosis;
    language: Language;
    steps: Array<TriageStep>;
    disclaimerAcknowledged: boolean;
    severity?: Severity;
}
export interface BillingFilter {
    paymentStatus?: PaymentStatus;
    toDate?: Timestamp;
    ambulanceId?: AmbulanceId;
    fromDate?: Timestamp;
}
export interface AllowanceRecord {
    id: AllowanceId;
    status: AllowanceStatus;
    nextPullAt?: Timestamp;
    owner: Principal;
    createdAt: Timestamp;
    amountKES: bigint;
    schedule: AllowanceSchedule;
    spender: Principal;
    revokedAt?: Timestamp;
}
export type Result__28 = {
    __kind__: "ok";
    ok: ConsentRecord;
} | {
    __kind__: "err";
    err: Error_;
};
export interface RiderRegistrationInput {
    vehicleType?: string;
    vehiclePlate?: string;
    name: string;
    phone: string;
}
export interface DoctorWorkspaceQueueItem {
    status: WorkspaceItemStatus;
    patientId: PatientId;
    kind: WorkspaceQueueKind;
    referenceId: bigint;
    hospitalId?: HospitalId;
    summary: string;
    timestamp: Timestamp;
    patientName: string;
    hospitalName?: string;
    priority: bigint;
}
export interface DataMappingSuite {
    icd11Mappings: Array<DataMappingRule>;
    fhirMappings: Array<DataMappingRule>;
}
export type Result__19_6 = {
    __kind__: "ok";
    ok: MarketingCampaign;
} | {
    __kind__: "err";
    err: Error_;
};
export interface InboxRow {
    userName: string;
    lastCategory: ChatCategory;
    lastMessageBody: string;
    lastMessageAt: Timestamp;
    conversationId: ConversationId;
    userPrincipal: Principal;
    unreadByCustomer: bigint;
    unreadByStaff: bigint;
}
export interface PharmacyBillingResult {
    ok: boolean;
    claimRef?: string;
    error?: string;
}
export interface DarajaCredentials {
    consumerSecret: string;
    passkey: string;
    consumerKey: string;
    shortcode: string;
    environment: DarajaEnvironment;
}
export interface BufferCredentials {
    accessToken: string;
}
export type AmbulanceId = bigint;
export interface DhiConnectivityStatus {
    dhaIsl: DhiEndpointStatus;
    shaGateway: DhiEndpointStatus;
}
export interface StaffApprovalAuditEntry {
    id: bigint;
    action: StaffApprovalAction;
    staffRole: StaffRole;
    targetPhone: string;
    approverPrincipal: string;
    targetPrincipal: string;
    approverName: string;
    targetName: string;
    timestamp: Timestamp;
}
export interface DependentUpdateInput {
    relationship?: string;
    birthDate?: Timestamp;
    name?: string;
    nationalId?: string;
    gender?: string;
    phone?: string;
}
export interface NotificationLog {
    id: string;
    status: NotificationStatus;
    relatedEntityType: string;
    subject: string;
    body: string;
    sentAt: Timestamp;
    relatedEntityId: string;
    channel: NotificationChannel;
    recipientPrincipal: Principal;
}
export type Result__3_3 = {
    __kind__: "ok";
    ok: DeliveryRequest;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DhiAuthResult {
    method: DhiAuthMethod;
    verified: boolean;
    timestamp: Timestamp;
    receiptId?: string;
}
export interface DarajaValidationPayload {
    body: string;
}
export interface Snapshot {
    entries: Array<KmhflFacilityEntry>;
    version: bigint;
    unchanged: boolean;
}
export interface BillLineItem {
    kind: BillLineKind;
    description: string;
    amountKES: bigint;
}
export type Result__27 = {
    __kind__: "ok";
    ok: AdherenceSchedule;
} | {
    __kind__: "err";
    err: Error_;
};
export interface SocialPost {
    id: bigint;
    status: SocialPostStatus;
    bufferResult?: string;
    topic: string;
    content: string;
    hashtags: Array<string>;
    scheduledDate?: bigint;
    createdAt: bigint;
    platform: SocialPlatform;
    updatedAt: bigint;
}
export interface AdherenceSchedule {
    id: AdherenceScheduleId;
    startedAt: Timestamp;
    duration: string;
    medicationName: string;
    prescriptionId?: PrescriptionId;
    dosage: string;
    patientId: PatientId;
    createdAt: Timestamp;
    episodeUuid: string;
    frequency: string;
    doses: Array<AdherenceDose>;
    totalDoses: bigint;
}
export interface MarketingArticleInput {
    faqItems: Array<FaqItem>;
    title: BilingualText;
    autoPublishEnabled: boolean;
    isPublished: boolean;
    authorId?: string;
    body: BilingualText;
    slug: string;
    summary: BilingualText;
    relatedSlugs: Array<string>;
    category: ArticleCategory;
}
export interface ClaimDiagnosis {
    description: string;
    icd11Code: string;
}
export type TransactionReference = string;
export interface ShaClaimInput {
    procedures: Array<ClaimProcedure>;
    patientId: PatientId;
    diagnoses: Array<ClaimDiagnosis>;
    claimType: ClaimType;
    hospitalId: HospitalId;
    hospitalizationId?: bigint;
    caseId?: CaseId;
}
export type Result__19 = {
    __kind__: "ok";
    ok: SalesTarget;
} | {
    __kind__: "err";
    err: Error_;
};
export interface BufferPushResult {
    id: bigint;
    errorMessage?: string;
    timestamp: Timestamp;
    success: boolean;
    scheduledAt?: bigint;
    postId: bigint;
}
export type Result__29_3 = {
    __kind__: "ok";
    ok: DhiDispenseVerification;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DoctorPanelRow {
    doctor: Doctor;
    casesHandled: bigint;
}
export interface StkPushInput {
    description: string;
    phone: string;
    amount: bigint;
}
export type Result__2 = {
    __kind__: "ok";
    ok: DoctorHospitalAttachment;
} | {
    __kind__: "err";
    err: Error_;
};
export interface Benefit {
    id: bigint;
    description: string;
    employeeId: EmployeeId;
    valueKES: bigint;
    benefitType: string;
}
export interface DependentInput {
    relationship: string;
    birthDate?: Timestamp;
    name: string;
    nationalId?: string;
    gender: string;
    phone?: string;
}
export type CallId = bigint;
export interface EpisodeTimeline {
    patientId: PatientId;
    entries: Array<EpisodeTimelineEntry>;
    episodeUuid: EpisodeUuid;
    caseId: CaseId;
}
export type Timestamp = bigint;
export interface Snapshot_2 {
    entries: Array<Icd11Code>;
    version: bigint;
    unchanged: boolean;
}
export interface HospitalDoctorRow {
    doctor: Doctor;
    isOnline: boolean;
    casesHandled: bigint;
    currentCallCount: bigint;
}
export interface DhiFhirBundlePreview {
    sections: Array<DhiFhirBundleSectionEntry>;
    fullBundleJson: string;
}
export interface SessionActivityEvent {
    at: Timestamp;
    eventId: string;
    principal: Principal;
    deviceLabel: string;
    eventType: SessionEventType;
}
export interface InterventionCode {
    id: bigint;
    localServiceName: string;
    shaCode: string;
    preauthRequired: boolean;
    category: string;
    tariffKES: bigint;
    shaDescription: string;
}
export type Result_1 = {
    __kind__: "ok";
    ok: PharmacyAllocation;
} | {
    __kind__: "err";
    err: Error_;
};
export interface Patient {
    id: PatientId;
    sha?: SHAInsurance;
    principal: Principal;
    onboardingPhase: OnboardingPhase;
    name: string;
    createdAt: Timestamp;
    nationalId?: string;
    updatedAt: Timestamp;
    dependents: Array<Dependent>;
    phone: string;
    passportNumber?: string;
    photoMetadata?: PhotoMetadata;
    photoEmbeddings: Array<PhotoEmbedding>;
}
export type Result__19_9 = {
    __kind__: "ok";
    ok: Benefit;
} | {
    __kind__: "err";
    err: Error_;
};
export type DuplicateCheckResult = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "duplicate";
    duplicate: {
        field: DuplicateField;
        message: string;
    };
};
export interface DarajaCallbackPayload {
    body: string;
}
export type Result__8_2 = {
    __kind__: "ok";
    ok: MarketingArticle;
} | {
    __kind__: "err";
    err: Error_;
};
export interface BulkDoctorRow {
    name: string;
    shaPuid: string;
    registrationNumber: string;
    specialization: string;
    branchName: string;
}
export type Value = {
    __kind__: "int";
    int: bigint;
} | {
    __kind__: "nat";
    nat: bigint;
} | {
    __kind__: "float";
    float: number;
} | {
    __kind__: "bool";
    bool: boolean;
} | {
    __kind__: "null";
    null: null;
} | {
    __kind__: "text";
    text: string;
};
export type Result__31_1 = {
    __kind__: "ok";
    ok: bigint;
} | {
    __kind__: "err";
    err: Error_;
};
export interface TriageStepInput {
    stepId: bigint;
    answer: string;
    sessionId: TriageSessionId;
}
export type Result__20_4 = {
    __kind__: "ok";
    ok: InterventionCode;
} | {
    __kind__: "err";
    err: HieError;
};
export type Result__18_2 = {
    __kind__: "ok";
    ok: SystemHealthReport;
} | {
    __kind__: "err";
    err: Error_;
};
export interface CalendarEntry {
    id: bigint;
    status: SocialPostStatus;
    scheduledDate: bigint;
    platform: SocialPlatform;
    postId: bigint;
}
export interface PharmacyMatch {
    region: string;
    name: string;
    pharmacyId: PharmacyId;
    distanceMeters: bigint;
}
export interface DhiCallbackConfig {
    ipWhitelist: Array<string>;
    basicAuthPass: string;
    basicAuthUser: string;
}
export interface SettlementAccount {
    owner: Principal;
    subaccount?: Uint8Array;
}
export interface DhiMedicationRequestLookup {
    crId?: string;
    qrCode?: string;
}
export type Result__9 = {
    __kind__: "ok";
    ok: Patient;
} | {
    __kind__: "err";
    err: Error_;
};
export interface StartEpisodeInput {
    patientId: PatientId;
    summary: string;
    triageSessionId?: TriageSessionId;
}
export interface Pharmacy {
    id: PharmacyId;
    gps?: GeoPoint;
    region: string;
    lateNight: boolean;
    name: string;
    createdAt: Timestamp;
    registrationNumber: string;
    open24Hours: boolean;
    shaPharmacyId?: string;
    phone: string;
    verificationStatus: VerificationStatus;
}
export interface DhiSystemState {
    connectivity: DhiConnectivityStatus;
    patientContext?: DhiPatientContext;
    fundCoverage: DhiFundCoverage;
}
export type AdherenceScheduleId = bigint;
export interface AllocateDoctorInput {
    patientId: PatientId;
    preferredSpecialization?: string;
    diagnosisSummary?: string;
    triageSessionId: TriageSessionId;
    triageConditions?: Array<string>;
    reason: string;
}
export interface WeeklyCalendarEntry {
    id: string;
    status: CalendarEntryStatus;
    topic: string;
    date: bigint;
    platform: string;
    articleId: string;
}
export interface EmployeeInput {
    name: string;
    role: HealthcareRole;
    email: string;
    salaryKES: bigint;
    department: string;
}
export interface ComplianceSummary {
    totalPatients: bigint;
    patientsWithConsent: bigint;
    auditEntriesLast30Days: bigint;
    dhaReadiness: Array<DHAReadinessItem>;
    encryptionAtRest: boolean;
    consentCoveragePct: bigint;
}
export interface PoolReserveSummary {
    lastUpdated: Timestamp;
    currentBalanceKES: bigint;
    totalContributedKES: bigint;
    totalPaidOutKES: bigint;
    totalToppedUpKES: bigint;
}
export interface DhiCallbackPayload {
    status: string;
    claimId: string;
    timestamp: string;
    bundleId?: string;
    reason?: string;
}
export interface PreliminaryDiagnosis {
    patientId: PatientId;
    generatedAt: Timestamp;
    homeRemedies: Array<HomeRemedy>;
    redFlags: Array<RedFlag>;
    whenToSeeDoctor: Array<WhenToSeeDoctor>;
    conditions: Array<DiagnosisCondition>;
    disclaimer: string;
    severity: SeverityTier;
    sessionId: TriageSessionId;
    aiError?: string;
    recommendation: string;
    possibleCauses: Array<PossibleCause>;
}
export type Result__1 = {
    __kind__: "ok";
    ok: CachedEligibility;
} | {
    __kind__: "err";
    err: Error_;
};
export interface FastTrackAdmissionInput {
    patientId: PatientId;
    operator: OperatorContext;
    hospitalId: HospitalId;
}
export type Result__8_4 = {
    __kind__: "ok";
    ok: DarajaCredentials;
} | {
    __kind__: "err";
    err: Error_;
};
export type PatientId = bigint;
export interface PatientSignupInput {
    otpCode: string;
    name: string;
    phone: string;
}
export type FeedbackResult_3 = {
    __kind__: "ok";
    ok: FeedbackDraft;
} | {
    __kind__: "err";
    err: FeedbackError;
};
export type Result__1_2 = {
    __kind__: "ok";
    ok: GapFundingTrigger;
} | {
    __kind__: "err";
    err: Error_;
};
export interface ClaimFilter {
    status?: ClaimStatus;
    patientId?: PatientId;
    toDate?: Timestamp;
    hospitalId?: HospitalId;
    fromDate?: Timestamp;
}
export type Result__20_2 = {
    __kind__: "ok";
    ok: FacilityRegistryResult;
} | {
    __kind__: "err";
    err: HieError;
};
export type Result__15_2 = {
    __kind__: "ok";
    ok: DiagnosisResult;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DarajaRatibaPayload {
    body: string;
}
export type HospitalizationId = bigint;
export type Result__21_1 = {
    __kind__: "ok";
    ok: string;
} | {
    __kind__: "err";
    err: Error_;
};
export interface Hospitalization {
    id: HospitalizationId;
    status: HospitalizationStatus;
    lineItems: Array<BillingLineItem>;
    admittedAt: Timestamp;
    totalBilledKES: bigint;
    procedures: Array<Procedure>;
    patientId: PatientId;
    shaCoveredKES: bigint;
    hospitalId: HospitalId;
    patientOwesKES: bigint;
    privateInsuranceApprovedKES: bigint;
    dischargedAt?: Timestamp;
    caseId?: CaseId;
}
export type FacialLookupResult = {
    __kind__: "match";
    match: FacialLookupMatch;
} | {
    __kind__: "noMatch";
    noMatch: null;
};
export interface SoapNote {
    id: bigint;
    status: SoapNoteStatus;
    doctorId: DoctorId;
    claimSubmissionId?: bigint;
    patientId: PatientId;
    createdAt: Timestamp;
    hospitalId?: HospitalId;
    updatedAt: Timestamp;
    signatures: Array<Signature>;
    hospitalizationId?: HospitalizationId;
    callId?: CallId;
    caseId?: CaseId;
    sections: SoapSections;
}
export interface DhiPrescriptionLine {
    duration: string;
    drugName: string;
    dosage: string;
    shaCode: string;
    requiresPreAuth: boolean;
    facilityPrice: bigint;
    frequency: string;
    shaMruPrice: bigint;
    route: string;
}
export interface ConnectionTestResult__1 {
    message: string;
    statusCode: bigint;
    success: boolean;
}
export interface Dependent {
    id: bigint;
    relationship: string;
    birthDate?: Timestamp;
    name: string;
    nationalId?: string;
    gender: string;
    phone?: string;
}
export interface SoapNoteInput {
    patientId: PatientId;
    hospitalId?: HospitalId;
    hospitalizationId?: HospitalizationId;
    callId?: CallId;
    caseId?: CaseId;
    sections: SoapSections;
}
export type Result__20 = {
    __kind__: "ok";
    ok: HieCredentials;
} | {
    __kind__: "err";
    err: HieError;
};
export interface AmbulanceRegistrationInput {
    attendantName: string;
    unitId: string;
    homeLocation?: GeoPoint;
    registrationPlate: string;
    homeRegion: string;
    driverName: string;
}
export interface ShoppingItem {
    productName: string;
    currency: string;
    quantity: bigint;
    priceInCents: bigint;
    productDescription: string;
}
export type Result__16 = {
    __kind__: "ok";
    ok: DoctorReview;
} | {
    __kind__: "err";
    err: Error_;
};
export interface SignInResult {
    session: MemberSession;
    sessionToken: string;
}
export interface DoctorReviewInput {
    memberId: string;
    doctorId: DoctorId;
    consultationId: string;
    reviewText: string;
    rating: number;
}
export interface RefillPromptResult {
    ok: boolean;
    refillPromptId?: RefillPromptId;
    error?: string;
}
export interface HieCredentials {
    clientId: string;
    lastRefreshAt?: Timestamp;
    tokenExpiresAt?: Timestamp;
    tokenUrl: string;
    apiBaseUrl: string;
    accessToken?: string;
    environment: HieEnvironment;
    clientSecret: string;
}
export type FacilityOnboardingId = bigint;
export interface TokenizedTriagePayload {
    age?: bigint;
    vitalSigns?: string;
    gender?: string;
    symptoms: string;
}
export interface DarajaValidationEvent {
    id: string;
    shortCode: string;
    timestamp: Timestamp;
    billRefNumber: string;
    phone: string;
    amount: bigint;
    rawBody: string;
}
export interface DuplicateAccountInput {
    value: string;
    space: AccountSpace;
    identifier: DuplicateIdentifier;
}
export interface BranchEntry {
    id?: bigint;
    isMainBranch: boolean;
    sortOrder: bigint;
    name: string;
}
export interface AesConfig {
    masterKeyRef: string;
}
export interface RoutePoint {
    lat: number;
    lng: number;
    timestamp: Timestamp;
}
export interface MemberCredential {
    patientId: PatientId;
    credentialKind: CredentialKind;
    createdAt: Timestamp;
    nationalId: string;
    updatedAt: Timestamp;
    passwordHash: string;
    phone: string;
}
export type Result__31 = {
    __kind__: "ok";
    ok: StaffRegistrationRequest;
} | {
    __kind__: "err";
    err: Error_;
};
export interface PaymentInput {
    evacuationCode: EvacuationCode;
    amountKES: bigint;
}
export interface Snapshot_1 {
    entries: Array<InterventionCode>;
    version: bigint;
    unchanged: boolean;
}
export interface DhiFundCoverage {
    shifCovered: boolean;
    phcfActive: boolean;
    eccifPreAuthorized: boolean;
}
export interface DarajaTransaction {
    id: string;
    checkoutRequestId: string;
    mpesaCheckoutRequestId?: string;
    timestamp: Timestamp;
    resultCode: bigint;
    resultDesc: string;
    phone: string;
    amount: bigint;
}
export type AuthResult_2 = {
    __kind__: "ok";
    ok: SignInResult;
} | {
    __kind__: "err";
    err: AuthError;
};
export type OnboardedBy = Principal;
export interface AvailabilitySlotInput {
    startTime: Timestamp;
    doctorId: DoctorId;
    endTime: Timestamp;
}
export interface RetryConfig {
    baseDelayMs: bigint;
    maxRetries: bigint;
    maxDelayMs: bigint;
    jitterFactor: number;
}
export type Result__2_5 = {
    __kind__: "ok";
    ok: {
        call: TelemedicineCall;
        claimResult?: TelemedicineClaimResult;
    };
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__18_4 = {
    __kind__: "ok";
    ok: {
        doctorSigned: boolean;
        supervisorSigned: boolean;
        fullySigned: boolean;
    };
} | {
    __kind__: "err";
    err: Error_;
};
export interface TriageStartInput {
    patientId: PatientId;
    language: Language;
}
export interface PreAuthInput {
    clinicalJustification: string;
    patientId: PatientId;
    clinicianId: string;
    procedureCode: string;
    procedureType: PreAuthProcedureType;
    estimatedCost: bigint;
}
export type DoctorId = bigint;
export interface FastTrackAdmissionResult {
    encounterId: string;
    encounterBundleJson: string;
}
export interface DhiPatientContext {
    age?: bigint;
    crId?: string;
    capitatedFacilityName?: string;
    name: string;
    shaRegistrationStatus: string;
    nationalId?: string;
    gender?: string;
    afyaYanguId?: string;
}
export type CampaignId = bigint;
export type RefillPromptId = bigint;
export interface ClaimBundlePreview {
    fhirBundleJson: string;
    submissionId: bigint;
}
export interface ShaEndpointConfig {
    drugFormulary: string;
    preAuth: string;
    facilityProvider: string;
    benefitPackage: string;
    claimStatus: string;
    eligibility: string;
    claimSubmission: string;
}
export interface RepairHistoryEntry {
    id: bigint;
    detail?: string;
    timestamp: Timestamp;
    actorPrincipal: string;
    outcome: AuditOutcome;
}
export interface DhiFhirBundleSectionEntry {
    json: string;
    section: DhiFhirBundleSection;
}
export interface SocialPostInput {
    status: SocialPostStatus;
    topic: string;
    content: string;
    hashtags: Array<string>;
    scheduledDate?: bigint;
    platform: SocialPlatform;
}
export type Result__19_4 = {
    __kind__: "ok";
    ok: PerformanceReview;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DhiDispenseLine {
    dispensedQty: bigint;
    itemDescription: string;
    shaCoverageKes: bigint;
    unitPriceKes: bigint;
    patientCopayKes: bigint;
    prescribedQty: bigint;
}
export interface DhaSettings {
    clientId: string;
    basicAuthAgent: string;
    basicAuthUsername: string;
    clientSecret: string;
    rsaPublicKey: string;
    basicAuthPassword: string;
    rsaPrivateKey: string;
}
export type Result__17 = {
    __kind__: "ok";
    ok: Case;
} | {
    __kind__: "err";
    err: string;
};
export interface DhiCallbackConfigView {
    hasBasicAuthPass: boolean;
    ipWhitelist: Array<string>;
    basicAuthUser: string;
}
export interface CrowdfundingCampaign {
    id: CampaignId;
    status: CampaignStatus;
    raisedKES: bigint;
    title: string;
    consent: boolean;
    patientId: PatientId;
    goalKES: bigint;
    createdAt: Timestamp;
    stripePaymentLink: string;
    description: string;
    closedAt?: Timestamp;
    hospitalizationId: HospitalizationId;
    isPublic: boolean;
}
export interface ShaConfigRecord {
    endpoints: ShaEndpointConfig;
    environment: ShaConfigEnvironment;
    eligibilityTtlSeconds: bigint;
    baseSettings: ShaBaseSettings;
}
export type FeedbackResult_4 = {
    __kind__: "ok";
    ok: DeveloperNote;
} | {
    __kind__: "err";
    err: FeedbackError;
};
export interface ReceiptNotification {
    id: bigint;
    checkoutRequestId: string;
    source: Variant_stkCallback_confirmation_ratiba;
    receiptDate: Timestamp;
    mpesaCode: string;
    read: boolean;
    phone: string;
    amount: bigint;
}
export interface DeliveryRequest {
    id: DeliveryId;
    status: DeliveryStatus;
    destination: GeoPoint;
    otpHash: string;
    deliveredAt?: Timestamp;
    prescriptionId?: PrescriptionId;
    assignedAt?: Timestamp;
    patientId: PatientId;
    createdAt: Timestamp;
    pickedUpAt?: Timestamp;
    riderId?: RiderId;
    episodeUuid: string;
    addressNote?: string;
    payoutKES: bigint;
    pharmacyId: PharmacyId;
}
export interface CampaignCreateInput {
    title: string;
    goalKES: bigint;
    description: string;
    hospitalizationId: HospitalizationId;
}
export interface EPrescription {
    duration: string;
    dose: string;
    drug: string;
    frequency: string;
    route: string;
    shaInterventionCode?: string;
}
export type Result__5_1 = {
    __kind__: "ok";
    ok: ClaimSubmissionResult;
} | {
    __kind__: "err";
    err: Error_;
};
export interface RateCardSurcharges {
    nightSurchargeKES?: bigint;
    emergencySurchargeKES?: bigint;
    waitingSurchargeKES?: bigint;
}
export interface StaffRegistrationInput {
    staffRole: StaffRole;
    name: string;
    nationalId: string;
    phone: string;
}
export interface SslValidationResult {
    warning: string;
    effectiveSslMode: string;
    upgraded: boolean;
}
export interface BilingualText {
    en: string;
    sw: string;
}
export interface CaseAssignmentInput {
    caseId: CaseId;
    caseHandlerId: Principal;
}
export interface SHAInsurance {
    coverLimitKES: bigint;
    verified: boolean;
    memberNumber: string;
}
export interface Cell {
    value: Value;
    name: string;
}
export interface TriageConversation {
    completedAt?: Timestamp;
    startedAt: Timestamp;
    patientId: PatientId;
    language: Language;
    steps: Array<TriageStep>;
    sessionId: TriageSessionId;
}
export interface ClaimSummary {
    id: bigint;
    status: ClaimStatus;
    createdAt: Timestamp;
    claimReference: ClaimReference;
    submittedAt?: Timestamp;
    claimType: ClaimType;
    patientName: string;
    hospitalName: string;
    totalClaimedKES: bigint;
}
export interface AiConfigStatus {
    model: string;
    provider: AiProvider;
    maskedKey: string;
    isSet: boolean;
}
export type Result__1_4 = {
    __kind__: "ok";
    ok: EligibilityResult;
} | {
    __kind__: "err";
    err: Error_;
};
export interface ShaConfigView {
    endpoints: ShaEndpointConfig;
    tokenRefreshInterval: bigint;
    clientId: string;
    grantType: string;
    apiKeyMasked: string;
    baseUrl: string;
    environment: ShaConfigEnvironment;
    authEndpoint: string;
    eligibilityTtlSeconds: bigint;
    oauthScope: string;
    hasSecretKey: boolean;
}
export interface DhiClaimLedger {
    entries: Array<DhiClaimLedgerEntry>;
}
export type StaffRequestId = bigint;
export type Result__29_2 = {
    __kind__: "ok";
    ok: DhiFhirBundlePreview;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__1_1 = {
    __kind__: "ok";
    ok: ShaClaim;
} | {
    __kind__: "err";
    err: Error_;
};
export interface DiagnosisGenerationInput {
    language: Language;
    steps: Array<TriageStep>;
    sessionId: TriageSessionId;
    phonePrefix?: string;
}
export interface DeliveryRequestInput {
    destination: GeoPoint;
    prescriptionId?: PrescriptionId;
    patientId: PatientId;
    episodeUuid: string;
    addressNote?: string;
    payoutKES: bigint;
    pharmacyId: PharmacyId;
}
export interface DhiDemoSeedStatus {
    seededAt: Timestamp;
    seeded: boolean;
    demoClaimCount: bigint;
}
export interface CallKindNote {
    entries: Array<CallKindEntry>;
}
export interface AuditLogEntry {
    id: bigint;
    action: AuditAction;
    endpoint?: string;
    patientId?: PatientId;
    requestPayloadHash?: string;
    detail?: string;
    responseStatus?: bigint;
    timestamp: Timestamp;
    actorPrincipal: string;
    outcome: AuditOutcome;
    purpose?: ConsentPurpose;
}
export interface SettlementAssetStatus {
    ledgerCanisterId?: string;
    icrc2Enabled: boolean;
    assetType: SettlementAssetType;
    ready: boolean;
}
export interface SessionRecord__1 {
    principal: Principal;
    token: string;
    expiresAt: Timestamp;
    patientId: PatientId;
    credentialKind: CredentialKind;
    name: string;
    role: CredentialKind;
    nationalId: string;
    issuedAt: Timestamp;
    phone: string;
    lastActivityAt: Timestamp;
}
export interface FaqItem {
    question: BilingualText;
    answer: BilingualText;
}
export interface SettlementReadinessChecklist {
    singleInterface: boolean;
    noWeb2KeyBroker: boolean;
    icrc2Accounts: boolean;
    identityOnChain: boolean;
    icrc2Flows: boolean;
    poolAuditable: boolean;
}
export interface FacilityRegistryResult {
    fid: string;
    region: string;
    facilityLevel: string;
    facilityName: string;
    kephLevel: string;
    verifiedAt: Timestamp;
}
export interface DoctorRatingSummary {
    doctorId: DoctorId;
    averageRating: number;
    reviewCount: bigint;
}
export interface DhiDispenseVerification {
    outOfPocketCopay: bigint;
    lines: Array<DhiDispenseLine>;
    netShaClaimAmount: bigint;
}
export interface IntegrationEndpointsInput {
    hmisApiBaseUrl: string;
    connectorPreset?: ConnectorPreset;
    hmisApiKey: string;
    adapterMode: AdapterMode;
    webhookUrl: string;
}
export interface EscalateToDoctorInput {
    episodeUuid: EpisodeUuid;
    triageSessionId: TriageSessionId;
    reason: string;
}
export interface AdherenceScheduleInput {
    duration: string;
    medicationName: string;
    prescriptionId?: PrescriptionId;
    dosage: string;
    patientId: PatientId;
    episodeUuid: string;
    frequency: string;
}
export type Result__17_3 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: Error__1;
};
export type Result__4 = {
    __kind__: "ok";
    ok: Subscription;
} | {
    __kind__: "err";
    err: Error_;
};
export interface ComplianceDoc {
    id: bigint;
    faqItems: Array<FaqItem>;
    title: BilingualText;
    body: BilingualText;
    createdAt: Timestamp;
    slug: string;
    summary: BilingualText;
    updatedAt: Timestamp;
    category: ComplianceDocCategory;
}
export interface BulkDoctorRowResult {
    ok: boolean;
    doctorId?: DoctorId;
    rowIndex: bigint;
    error?: string;
}
export interface DoctorSHABilling {
    doctorId: DoctorId;
    billableToSHAKES: bigint;
    casesTreated: bigint;
    shaCoveredKES: bigint;
    specialization: string;
    branchName?: string;
    doctorName: string;
}
export interface DoctorAvailability {
    doctorId: DoctorId;
    isOnline: boolean;
    currentCallCount: bigint;
}
export interface ConnectionTestResult {
    status: Variant_connected_endpointUnreachable_invalidCredentials;
    message: string;
    timestamp: Timestamp;
}
export interface Referral {
    id: string;
    status: ReferralStatus;
    patientId: PatientId;
    createdAt: Timestamp;
    toDoctorId: DoctorId;
    updatedAt: Timestamp;
    fromDoctorId: DoctorId;
    priority: ReferralPriority;
    reason: string;
}
export type Result__30 = {
    __kind__: "ok";
    ok: AppointmentRequest;
} | {
    __kind__: "err";
    err: Error_;
};
export interface Employee {
    id: EmployeeId;
    principal?: Principal;
    active: boolean;
    name: string;
    role: HealthcareRole;
    email: string;
    salaryKES: bigint;
    department: string;
    hiredAt: Timestamp;
}
export interface Doctor {
    id: DoctorId;
    region: string;
    principal?: Principal;
    hospitalIds: Array<HospitalId>;
    name: string;
    createdAt: Timestamp;
    shaPuid?: string;
    registrationNumber: string;
    hospitalId: HospitalId;
    availability?: DoctorAvailability;
    specialization: string;
    branchName?: string;
    verificationStatus: VerificationStatus;
}
export interface Article {
    id: ArticleId;
    faqItems: Array<FaqItem>;
    title: BilingualText;
    body: BilingualText;
    createdAt: Timestamp;
    slug: string;
    summary: BilingualText;
    updatedAt: Timestamp;
    relatedSlugs: Array<string>;
    category: ArticleCategory;
}
export type Result__19_7 = {
    __kind__: "ok";
    ok: KRATaxFiling;
} | {
    __kind__: "err";
    err: Error_;
};
export interface PharmacyDispense {
    id: bigint;
    medicationName: string;
    claimRef?: string;
    patientId: PatientId;
    billedKES: bigint;
    servicedPeriodEnd: Timestamp;
    quantity: bigint;
    pharmacyId: PharmacyId;
    dispensedAt: Timestamp;
    servicedPeriodStart: Timestamp;
    shaInterventionCode: string;
    prescriptionRef?: PrescriptionId;
}
export interface PreAuthRequest {
    id: string;
    status: PreAuthStatus;
    clinicalJustification: string;
    patientId: PatientId;
    submittedAt: Timestamp;
    clinicianId: string;
    procedureCode: string;
    procedureType: PreAuthProcedureType;
    decisionReason: string;
    estimatedCost: bigint;
    decidedAt: Timestamp;
}
export interface Rider {
    id: RiderId;
    vehicleType?: string;
    principal: Principal;
    vehiclePlate?: string;
    name: string;
    isAvailable: boolean;
    phone: string;
    registeredAt: Timestamp;
}
export type Result__25 = {
    __kind__: "ok";
    ok: AiConfigStatus;
} | {
    __kind__: "err";
    err: Error_;
};
export interface ConversationView {
    id: ConversationId;
    userName: string;
    lastMessageAt: Timestamp;
    messages: Array<ChatMessage>;
    createdAt: Timestamp;
    userPrincipal: Principal;
}
export interface PayrollRecord {
    id: bigint;
    period: string;
    grossKES: bigint;
    netKES: bigint;
    employeeId: EmployeeId;
    paidAt?: Timestamp;
    deductionsKES: bigint;
}
export interface Procedure {
    id: bigint;
    description: string;
    performedAt: Timestamp;
    costKES: bigint;
}
export interface AttachmentKey {
    doctorId: DoctorId;
    hospitalId: HospitalId;
}
export type Result__18_3 = {
    __kind__: "ok";
    ok: Array<RepairHistoryEntry>;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__13_3 = {
    __kind__: "ok";
    ok: PreAdmissionNotification;
} | {
    __kind__: "err";
    err: Error_;
};
export type TriageSessionId = bigint;
export interface MarketingArticle {
    id: bigint;
    faqItems: Array<FaqItem>;
    title: BilingualText;
    autoPublishEnabled: boolean;
    isPublished: boolean;
    authorId?: string;
    body: BilingualText;
    createdAt: bigint;
    slug: string;
    summary: BilingualText;
    updatedAt: bigint;
    relatedSlugs: Array<string>;
    category: ArticleCategory;
}
export type Result__8_5 = {
    __kind__: "ok";
    ok: BufferCredentials;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result__2_2 = {
    __kind__: "ok";
    ok: TelemedicineCall;
} | {
    __kind__: "err";
    err: Error_;
};
export interface Prescription {
    id: PrescriptionId;
    doctorId: DoctorId;
    dosage: string;
    patientId: PatientId;
    medication: string;
    createdAt: Timestamp;
    instructions: string;
    callId: CallId;
    shaInterventionCode?: string;
}
export interface BufferCredentialsView {
    revealAccessToken: boolean;
    accessToken: string;
}
export enum AccountSpace {
    all = "all",
    member = "member",
    provider = "provider",
    staff = "staff"
}
export enum AdapterMode {
    directFhir = "directFhir",
    portalMode = "portalMode",
    prebuiltConnector = "prebuiltConnector"
}
export enum AdherenceStatus {
    scheduled = "scheduled",
    taken = "taken",
    skipped = "skipped",
    missed = "missed"
}
export enum AdjudicationStatus {
    rejection = "rejection",
    fullApproval = "fullApproval",
    partialApproval = "partialApproval"
}
export enum AiProvider {
    openai = "openai",
    google = "google",
    anthropic = "anthropic"
}
export enum AllowanceSchedule {
    oneTime = "oneTime",
    monthly = "monthly",
    weekly = "weekly"
}
export enum AllowanceStatus {
    active = "active",
    revoked = "revoked",
    lapsed = "lapsed"
}
export enum AmbulanceStatus {
    onScene = "onScene",
    arrived = "arrived",
    dispatched = "dispatched",
    available = "available",
    offline = "offline",
    transporting = "transporting",
    enRoute = "enRoute"
}
export enum AppointmentStatus {
    requested = "requested",
    cancelled = "cancelled",
    confirmed = "confirmed"
}
export enum ArticleCategory {
    pharmacyDiagnostics = "pharmacyDiagnostics",
    telemedicineTriage = "telemedicineTriage",
    patientGuide = "patientGuide",
    shaFunding = "shaFunding",
    hospitalEmergency = "hospitalEmergency"
}
export enum AttachmentStatus {
    verified = "verified",
    pending = "pending",
    rejected = "rejected",
    suspended = "suspended"
}
export enum AuditAction {
    eligibilityCheck = "eligibilityCheck",
    consentRevoke = "consentRevoke",
    registryLookup = "registryLookup",
    preauthSubmission = "preauthSubmission",
    claimStatusPoll = "claimStatusPoll",
    consentGrant = "consentGrant",
    credentialAccess = "credentialAccess",
    claimSubmission = "claimSubmission",
    dataSubjectAccess = "dataSubjectAccess"
}
export enum AuditOutcome {
    failure = "failure",
    denied = "denied",
    success = "success"
}
export enum AuthError {
    accountIncomplete = "accountIncomplete",
    sessionRevoked = "sessionRevoked",
    sessionExpired = "sessionExpired",
    tokenExpired = "tokenExpired",
    invalidCredentials = "invalidCredentials",
    tokenInvalid = "tokenInvalid",
    sessionNotFound = "sessionNotFound",
    memberNotFound = "memberNotFound"
}
export enum AwsRegion {
    euWest1 = "euWest1",
    afSouth1 = "afSouth1",
    usEast1 = "usEast1"
}
export enum BillLineKind {
    distance = "distance",
    emergencySurcharge = "emergencySurcharge",
    nightSurcharge = "nightSurcharge",
    baseFare = "baseFare",
    waitingSurcharge = "waitingSurcharge"
}
export enum BootstrapResult {
    nationalIdMismatch = "nationalIdMismatch",
    alreadyAdmin = "alreadyAdmin",
    notMaster = "notMaster",
    granted = "granted"
}
export enum CalendarEntryStatus {
    scheduled = "scheduled",
    published = "published",
    draft = "draft"
}
export enum CallKind {
    queryKind = "queryKind",
    updateKind = "updateKind"
}
export enum CallModality {
    ivr = "ivr",
    video = "video",
    voice = "voice"
}
export enum CampaignStatus {
    closed = "closed",
    expired = "expired",
    open = "open",
    funded = "funded"
}
export enum CaseSeverity {
    low = "low",
    severe = "severe",
    critical = "critical",
    moderate = "moderate"
}
export enum CaseStatus {
    discharged = "discharged",
    escalated = "escalated",
    open = "open",
    transferred = "transferred",
    inProgress = "inProgress"
}
export enum ChatAuthor {
    customer = "customer",
    staff = "staff"
}
export enum ChatCategory {
    dispatch = "dispatch",
    registration = "registration",
    billing = "billing",
    general = "general"
}
export enum ClaimStatus {
    submitted = "submitted",
    acknowledged = "acknowledged",
    approved = "approved",
    inReview = "inReview",
    sentForSurveillance = "sentForSurveillance",
    paymentDeclined = "paymentDeclined",
    rejected = "rejected",
    paymentCompleted = "paymentCompleted",
    queued = "queued",
    sentForPaymentProcessing = "sentForPaymentProcessing",
    sentForPayment = "sentForPayment",
    draft = "draft",
    clinicalReview = "clinicalReview"
}
export enum ClaimSubmissionStatus {
    previewed = "previewed",
    submitted = "submitted",
    rejected = "rejected",
    accepted = "accepted",
    draft = "draft"
}
export enum ClaimType {
    preauthorization = "preauthorization",
    institutional = "institutional",
    professional = "professional"
}
export enum ComplianceDocCategory {
    dpa2019 = "dpa2019",
    shaPrivacy = "shaPrivacy",
    digitalHealthAct2023 = "digitalHealthAct2023",
    apiLayerReference = "apiLayerReference",
    aiTriageGovernance = "aiTriageGovernance"
}
export enum ConnectionStatus {
    disconnected = "disconnected",
    unverified = "unverified",
    connected = "connected"
}
export enum ConnectorPreset {
    kehmis = "kehmis",
    custom = "custom",
    openmrs = "openmrs",
    smartApplications = "smartApplications"
}
export enum ConsentPurpose {
    research = "research",
    sharedHealthRecord = "sharedHealthRecord",
    claimsSubmission = "claimsSubmission"
}
export enum ConsentStatus {
    revoked = "revoked",
    expired = "expired",
    granted = "granted"
}
export enum CredentialKind {
    member = "member",
    provider = "provider",
    staff = "staff"
}
export enum DSARStatus {
    pending = "pending",
    fulfilled = "fulfilled",
    denied = "denied"
}
export enum DarajaEnvironment {
    sandbox = "sandbox",
    production = "production"
}
export enum DataMappingTransformType {
    mapCode = "mapCode",
    direct = "direct",
    concat = "concat"
}
export enum DataResidencyRegime {
    odpc = "odpc",
    popia = "popia"
}
export enum DataVaultEngine {
    postgresql = "postgresql",
    auroraPostgresql = "auroraPostgresql"
}
export enum DataVaultEnvironment {
    localKenya = "localKenya",
    awsCapeTown = "awsCapeTown"
}
export enum DeliveryStatus {
    assigned = "assigned",
    canceled = "canceled",
    pending = "pending",
    pickedUp = "pickedUp",
    delivered = "delivered"
}
export enum DepositRequestStatus {
    requested = "requested",
    fullyCovered = "fullyCovered",
    partiallyPaid = "partiallyPaid"
}
export enum DhaAuthMethod {
    basicAuth = "basicAuth",
    tokenAuth = "tokenAuth"
}
export enum DhiAuthMethod {
    payerOverride = "payerOverride",
    biometric = "biometric",
    mpesaOtp = "mpesaOtp",
    guardian = "guardian"
}
export enum DhiFhirBundleSection {
    patient = "patient",
    claim = "claim",
    medicationRequest = "medicationRequest",
    medicationDispense = "medicationDispense",
    coverage = "coverage",
    encounter = "encounter"
}
export enum DhiRole {
    admin = "admin",
    doctor = "doctor",
    billingManager = "billingManager",
    pharmacist = "pharmacist"
}
export enum DhiValidationSeverity {
    warning = "warning",
    error = "error"
}
export enum DispatchStatus {
    canceled = "canceled",
    arrived = "arrived",
    completed = "completed",
    autoAssigned = "autoAssigned",
    broadcasting = "broadcasting",
    accepted = "accepted",
    transporting = "transporting",
    enRoute = "enRoute"
}
export enum DispatchTrigger {
    patient = "patient",
    caseHandler = "caseHandler",
    doctor = "doctor"
}
export enum DuplicateField {
    nationalId = "nationalId",
    phone = "phone"
}
export enum DuplicateIdentifier {
    email = "email",
    phone = "phone"
}
export enum EligibilityBadgeStatus {
    verified = "verified",
    expired = "expired",
    pending = "pending",
    inactive = "inactive"
}
export enum EligibilityCacheSource {
    cache = "cache",
    live = "live"
}
export enum EligibilityStatus {
    expired = "expired",
    pending = "pending",
    eligible = "eligible",
    notEligible = "notEligible"
}
export enum EpisodeStage {
    dispense = "dispense",
    prescription = "prescription",
    triage = "triage",
    adherence = "adherence",
    delivery = "delivery",
    consultation = "consultation"
}
export enum FeedbackCategory {
    logicBug = "logicBug",
    other = "other",
    uiUx = "uiUx",
    speed = "speed",
    shaClaimFailure = "shaClaimFailure"
}
export enum FeedbackError {
    notAuthorized = "notAuthorized",
    invalidInput = "invalidInput",
    notFound = "notFound"
}
export enum FeedbackStatus {
    pending = "pending",
    approved = "approved",
    reviewed = "reviewed",
    dismissed = "dismissed"
}
export enum HealthCategory {
    api = "api",
    integration = "integration",
    state = "state",
    route = "route"
}
export enum HealthSeverity {
    warning = "warning",
    optional = "optional",
    critical = "critical"
}
export enum HealthcareRole {
    hr = "hr",
    ceo = "ceo",
    accountant = "accountant",
    patient = "patient",
    doctor = "doctor",
    marketing = "marketing",
    case_handler = "case_handler",
    sales = "sales"
}
export enum HieEnvironment {
    uat = "uat",
    sandbox = "sandbox",
    production = "production"
}
export enum HospitalizationStatus {
    discharged = "discharged",
    admitted = "admitted",
    inTreatment = "inTreatment",
    transferred = "transferred"
}
export enum Language {
    swahili = "swahili",
    english = "english"
}
export enum MasterRole {
    member = "member",
    admin = "admin",
    driver = "driver",
    customerService = "customerService"
}
export enum NoteCategory {
    bug = "bug",
    integration = "integration",
    enhancement = "enhancement",
    flowCorrection = "flowCorrection"
}
export enum NotificationChannel {
    sms = "sms",
    email = "email"
}
export enum NotificationStatus {
    sent = "sent",
    queued = "queued",
    failed = "failed"
}
export enum OnboardingPhase {
    complete = "complete",
    phase1 = "phase1",
    phase2 = "phase2"
}
export enum OperationType {
    topUp = "topUp",
    pull = "pull",
    allowanceGrant = "allowanceGrant",
    deposit = "deposit",
    allowanceRevoke = "allowanceRevoke",
    payOut = "payOut"
}
export enum PaymentChannel {
    kenyaCoin = "kenyaCoin",
    pesapal = "pesapal",
    stripe = "stripe",
    tkash = "tkash",
    ipay = "ipay",
    mpesaRatiba = "mpesaRatiba",
    airtelMoney = "airtelMoney",
    flutterwave = "flutterwave"
}
export enum PaymentStatus {
    pending = "pending",
    paid = "paid",
    partial = "partial"
}
export enum PreAuthProcedureType {
    investigation = "investigation",
    surgery = "surgery",
    admission = "admission"
}
export enum PreAuthStatus {
    pending = "pending",
    denied = "denied",
    approved = "approved"
}
export enum ProbeOutcome {
    missing = "missing",
    fail = "fail",
    pass = "pass"
}
export enum ProviderType {
    hospital = "hospital",
    doctor = "doctor",
    ambulance = "ambulance",
    pharmacy = "pharmacy"
}
export enum RatibaEventType {
    renewalSuccess = "renewalSuccess",
    creationSuccess = "creationSuccess",
    renewalFailure = "renewalFailure",
    unknown_ = "unknown",
    cancellation = "cancellation",
    creationFailure = "creationFailure"
}
export enum ReferralPriority {
    emergency = "emergency",
    routine = "routine",
    urgent = "urgent"
}
export enum ReferralStatus {
    pending = "pending",
    completed = "completed",
    accepted = "accepted",
    declined = "declined"
}
export enum RevokeAdminResult {
    notAnAdmin = "notAnAdmin",
    notSuperAdmin = "notSuperAdmin",
    cannotRevokeSelf = "cannotRevokeSelf",
    notFound = "notFound",
    success = "success"
}
export enum SessionEventType {
    revoke = "revoke",
    logout = "logout",
    login = "login",
    refresh = "refresh"
}
export enum SessionTokenExpiry {
    fourHours = "fourHours",
    oneHour = "oneHour",
    eightHours = "eightHours",
    thirtyMinutes = "thirtyMinutes",
    fifteenMinutes = "fifteenMinutes",
    twentyFourHours = "twentyFourHours"
}
export enum SettlementAssetType {
    stablecoin = "stablecoin",
    placeholder = "placeholder"
}
export enum SettlementOutcome {
    pending = "pending",
    success = "success",
    failed = "failed"
}
export enum Severity {
    low = "low",
    severe = "severe",
    moderate = "moderate"
}
export enum SeverityTier {
    red = "red",
    amber = "amber",
    green = "green"
}
export enum ShaScheme {
    ECDF = "ECDF",
    PHCF = "PHCF",
    POMF = "POMF",
    SHIF = "SHIF",
    ECCIF = "ECCIF"
}
export enum SignatureRole {
    billingSupervisor = "billingSupervisor",
    attendingDoctor = "attendingDoctor"
}
export enum SlotStatus {
    open = "open",
    completed = "completed",
    booked = "booked"
}
export enum SoapNoteStatus {
    signed = "signed",
    amended = "amended",
    draft = "draft"
}
export enum SocialPlatform {
    linkedin = "linkedin",
    twitter = "twitter",
    facebook = "facebook"
}
export enum StaffApprovalAction {
    reject = "reject",
    revoke = "revoke",
    approve = "approve"
}
export enum StaffRegistrationStatus {
    pending = "pending",
    approved = "approved",
    rejected = "rejected"
}
export enum StaffRole {
    hr = "hr",
    ceo = "ceo",
    accountant = "accountant",
    caseHandler = "caseHandler",
    admin = "admin",
    marketing = "marketing",
    sales = "sales"
}
export enum StandingOrderStatus {
    active = "active",
    cancelled = "cancelled",
    fallbackStk = "fallbackStk",
    declined = "declined",
    paused = "paused"
}
export enum SubscriptionDisplayStatus {
    incomplete = "incomplete",
    active = "active",
    canceled = "canceled",
    lapsed = "lapsed",
    unpaid = "unpaid",
    trialing = "trialing"
}
export enum SubscriptionStatus {
    incomplete = "incomplete",
    active = "active",
    canceled = "canceled",
    lapsed = "lapsed",
    pastDue = "pastDue",
    trialing = "trialing"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export enum Variant_connected_endpointUnreachable_invalidCredentials {
    connected = "connected",
    endpointUnreachable = "endpointUnreachable",
    invalidCredentials = "invalidCredentials"
}
export enum Variant_filed_paid_draft {
    filed = "filed",
    paid = "paid",
    draft = "draft"
}
export enum Variant_monthly_weekly {
    monthly = "monthly",
    weekly = "weekly"
}
export enum Variant_prospective_churned_onboarded {
    prospective = "prospective",
    churned = "churned",
    onboarded = "onboarded"
}
export enum Variant_stkCallback_confirmation_ratiba {
    stkCallback = "stkCallback",
    confirmation = "confirmation",
    ratiba = "ratiba"
}
export enum WorkspaceItemStatus {
    review = "review",
    active = "active",
    pending = "pending",
    escalated = "escalated",
    completed = "completed"
}
export enum WorkspaceQueueKind {
    emergency = "emergency",
    inpatient = "inpatient",
    telemedicine = "telemedicine",
    labRadiologyReview = "labRadiologyReview"
}
export interface backendInterface {
    acceptAmbulanceDispatch(dispatchId: bigint, ambulanceId: AmbulanceId): Promise<AcceptResult>;
    acknowledgeTriageDisclaimer(sessionId: TriageSessionId): Promise<Result__15>;
    addBenefit(employeeId: EmployeeId, type: string, description: string, valueKES: bigint): Promise<Result__19_9>;
    addBillingLineItem(input: BillingLineItemInput): Promise<Result__7>;
    addCaseEvent(input: CaseEventInput): Promise<Result__12_1>;
    addDependent(patientId: PatientId, input: DependentInput): Promise<Result__9>;
    addInterventionCode(input: InterventionCodeInput): Promise<Result__20_4>;
    addLedgerEntry(account: string, description: string, debitKES: bigint, creditKES: bigint): Promise<Result__19_8>;
    addPrescription(callId: CallId, patientId: PatientId, doctorId: DoctorId, medication: string, dosage: string, instructions: string): Promise<Result__2_6>;
    addProcedure(input: ProcedureInput): Promise<Result__7>;
    admitPatient(patientId: PatientId, hospitalId: HospitalId, caseId: CaseId | null): Promise<Result__7>;
    advanceAmbulanceDispatchStatus(dispatchId: bigint, nextStatus: DispatchStatus): Promise<Result__13_2>;
    allocateDoctor(input: AllocateDoctorInput): Promise<Array<RankedCandidate>>;
    allocatePrescription(request: AllocationRequest): Promise<Result_1>;
    approveStaffRegistration(requestId: StaffRequestId): Promise<Result__31>;
    askHelpAssistant(message: string): Promise<HelpResult>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    assignCaseHandler(input: CaseAssignmentInput): Promise<Result__12>;
    assignEmployeeRole(employeeId: EmployeeId, role: HealthcareRole): Promise<Result__19_3>;
    assignRider(deliveryId: DeliveryId, riderId: RiderId): Promise<Result__3_3>;
    attachDoctorToHospital(doctorId: DoctorId, input: DoctorAttachmentInput): Promise<Result__8_3>;
    autoAssignAmbulanceDispatch(dispatchId: bigint): Promise<Result__13_2>;
    billPharmacyDispense(input: PharmacyBillingInput): Promise<PharmacyBillingResult>;
    biometricConfirmation(input: BiometricConfirmationInput): Promise<BiometricConfirmationResult>;
    bootstrapMasterAdmin(nationalId: string, masterPhone: string): Promise<BootstrapResult>;
    broadcastAmbulanceDispatch(request: DispatchRequest, acceptWindowSeconds: bigint): Promise<Result__13_2>;
    bufferHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    buildTripReplay(tripId: string, routePoints: Array<RoutePoint>): Promise<Result__8_3>;
    bulkRegisterDoctors(input: BulkDoctorRegistrationInput): Promise<BulkDoctorRegistrationResult>;
    calculateDhiTariff(lines: Array<DhiPrescriptionLine>): Promise<DhiTariffCalculation>;
    callKindNote(): Promise<CallKindNote>;
    cancelAmbulanceDispatch(dispatchId: bigint): Promise<Result__13_2>;
    cancelAppointment(id: string): Promise<Result__30>;
    cancelStandingOrder(phone: string): Promise<StandingOrderResult>;
    cancelSubscription(subscriptionId: SubscriptionId): Promise<Result__4>;
    checkAmbulanceDispatchTimeouts(): Promise<bigint>;
    checkDuplicateAccount(input: DuplicateAccountInput): Promise<DuplicateCheckResult>;
    checkDuplicateNationalId(nationalId: string): Promise<DuplicateCheckResult>;
    checkDuplicatePhone(phone: string): Promise<DuplicateCheckResult>;
    checkEligibility(patientId: PatientId, scheme: ShaScheme): Promise<Result__1_4>;
    checkMemberRegistrationDuplicates(phone: string, nationalId: string): Promise<DuplicateCheckResult>;
    checkProviderRegistrationDuplicates(phone: string | null, nationalId: string | null): Promise<DuplicateCheckResult>;
    checkSubscriptionAccess(patientId: PatientId): Promise<AccessCheck>;
    clearAiConfig(): Promise<Result__8_3>;
    clearBufferCredentials(): Promise<Result__8_3>;
    clearDarajaCredentials(): Promise<Result__8_3>;
    closeCrowdfundingCampaign(campaignId: CampaignId): Promise<Result__35>;
    completeAvailabilitySlot(id: string): Promise<Result__30_1>;
    completePatientProfile(patientId: PatientId, input: ProfileCompletionInput): Promise<Result__9>;
    completeSessionRecovery(token: string): Promise<Result__8_3>;
    completeTriageSession(sessionId: TriageSessionId): Promise<Result__15>;
    completeVisit(callId: CallId, notes: string, claimInput: TelemedicineClaimInput): Promise<Result__2_5>;
    confirmAdherenceDose(scheduleId: AdherenceScheduleId, doseNumber: bigint): Promise<Result__27>;
    confirmAppointment(id: string): Promise<Result__30>;
    contributeToCampaign(input: ContributionInput): Promise<Result__35_1>;
    createArticle(input: MarketingArticleInput): Promise<Result__8_2>;
    createAvailabilitySlot(input: AvailabilitySlotInput): Promise<Result__30_1>;
    createCampaignFromDeficit(hospitalizationId: HospitalizationId): Promise<Result__35>;
    createCase(input: CaseCreateInput): Promise<Result__12>;
    /**
     * / Create a Stripe Checkout Session for live card contributions.
     * / Delegates to Stripe.createCheckoutSession with the admin-configured
     * / stripeConfig, the calling principal (buyer), the line items, the
     * / success/cancel URLs, and the stripeHttpTransform callback. Returns
     * / the Stripe Checkout Session URL (Text). Traps if Stripe is not
     * / configured — callers should gate on isStripeConfigured() first.
     */
    createCheckoutSession(items: Array<ShoppingItem>, successUrl: string, cancelUrl: string): Promise<string>;
    createCrowdfundingCampaign(input: CampaignCreateInput): Promise<Result__35>;
    createDSAR(patientId: PatientId): Promise<Result__28_1>;
    createDeveloperNote(title: string, category: NoteCategory, affectedView: string, description: string, compiledPrompt: string): Promise<FeedbackResult_4>;
    createEvacuationBill(dispatchId: bigint, ambulanceId: AmbulanceId, patientId: PatientId, distanceMeters: bigint): Promise<Result__24_1>;
    createFacilityOnboarding(input: FacilityOnboardingInput): Promise<Result__10>;
    createFeatureDraft(title: string, compiledPrompt: string): Promise<FeedbackResult_3>;
    createKRATaxFiling(period: string, type: string, amountKES: bigint): Promise<Result__19_7>;
    createMarketingCampaign(name: string, channel: string, budgetKES: bigint, targetKES: bigint): Promise<Result__19_6>;
    createPayroll(employeeId: EmployeeId, grossKES: bigint, deductionsKES: bigint, period: string): Promise<Result__19_5>;
    createPerformanceReview(employeeId: EmployeeId, period: string, rating: bigint, comments: string): Promise<Result__19_4>;
    createPreAuth(input: PreAuthInput): Promise<Result__29_1>;
    createPrescriptionWithQrPin(input: CreatePrescriptionWithQrPinInput): Promise<Result__17_2>;
    createReferral(input: ReferralInput): Promise<Result__6>;
    createShaClaim(input: ShaClaimInput): Promise<Result__1_1>;
    createSoapNote(input: SoapNoteInput): Promise<Result__5>;
    createStandingOrder(input: StandingOrderInput): Promise<StandingOrderResult>;
    createSubscription(input: SubscriptionCreateInput): Promise<Result__4>;
    darajaCallback(payload: DarajaCallbackPayload): Promise<Result__8_8>;
    darajaConfirmationWebhook(origin: string, payload: DarajaConfirmationPayload): Promise<DarajaWebhookResponse>;
    darajaHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    darajaRatibaCallback(origin: string, payload: DarajaRatibaPayload): Promise<DarajaWebhookResponse>;
    darajaValidationWebhook(origin: string, payload: DarajaValidationPayload): Promise<DarajaWebhookResponse>;
    dataVaultHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    declineAmbulanceDispatch(dispatchId: bigint, ambulanceId: AmbulanceId): Promise<Result__8_3>;
    deleteArticle(id: bigint): Promise<Result__8_3>;
    deleteCalendarEntry(id: bigint): Promise<Result__8_3>;
    deleteDeveloperNote(noteId: string): Promise<FeedbackResult_2>;
    deleteFeatureDraft(draftId: string): Promise<FeedbackResult_2>;
    deletePost(id: bigint): Promise<Result__8_3>;
    deposit(account: SettlementAccount, amount: bigint, domainRef: string | null): Promise<Result__14>;
    detachDoctorFromHospital(doctorId: DoctorId, hospitalId: HospitalId): Promise<Result__8_3>;
    dhaCallback(payload: DhaCallbackPayload): Promise<DhaCallbackResult>;
    dhaHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    dhiCallback(authUser: string, authPass: string, payload: DhiCallbackPayload): Promise<DhiCallbackResult>;
    dhiCallbackHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    dischargePatient(hospitalizationId: HospitalizationId): Promise<Result__7>;
    doctorRatingSummary(doctorId: DoctorId): Promise<DoctorRatingSummary>;
    editFeedbackSpec(nationalId: string, submissionId: string, description: string, adminNotes: string | null): Promise<FeedbackResult>;
    emergencyAdmissionHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    emergencyFacialLookup(input: FacialLookupInput): Promise<FacialLookupResult>;
    endTelemedicineCall(callId: CallId, notes: string): Promise<Result__2_2>;
    escalateEpisodeToDoctor(input: EscalateToDoctorInput): Promise<Result__17>;
    escalateToDoctor(triageSessionId: TriageSessionId, patientId: PatientId, doctorId: DoctorId | null, reason: string): Promise<Result__2_3>;
    execute(qJson: string): Promise<Result__34>;
    facilityOnboardingHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    fastTrackEmergencyAdmission(input: FastTrackAdmissionInput): Promise<Result__33>;
    findNearbyAmbulances(pickup: GeoPoint, maxResults: bigint): Promise<Array<AmbulanceMatch>>;
    findNearbyHospitals(location: GeoPoint, maxResults: bigint): Promise<Array<HospitalMatch>>;
    findNearbyPharmacies(location: GeoPoint, maxResults: bigint, open24Hours: boolean | null, lateNight: boolean | null): Promise<Array<PharmacyMatch>>;
    fulfillDSAR(id: bigint): Promise<Result__28_1>;
    fulfillPharmacyAllocation(allocationId: bigint): Promise<Result_1>;
    generateClientApiKey(): Promise<Result__23_1>;
    generateDhiReceipt(verification: DhiDispenseVerification, authResult: DhiAuthResult): Promise<DhiDigitalReceipt>;
    generateDiagnosis(input: DiagnosisGenerationInput): Promise<Result__15_2>;
    generateSocialPost(input: GeneratePostInput): Promise<Result__8>;
    getActivePlan(): Promise<ActivePlan>;
    getAdherenceSchedule(episodeUuid: string): Promise<AdherenceSchedule | null>;
    getAdjudicationBreakdown(claimReference: ClaimReference): Promise<AdjudicationBreakdown | null>;
    getAdminArticle(id: bigint): Promise<MarketingArticle | null>;
    getAiConfigStatus(): Promise<AiConfigStatus>;
    getAiProviderStatus(): Promise<AiProviderStatus>;
    getAllowanceStatus(owner: Principal): Promise<Array<AllowanceRecord>>;
    getAmbulance(ambulanceId: AmbulanceId): Promise<Ambulance | null>;
    getAmbulanceDispatch(dispatchId: bigint): Promise<AmbulanceDispatch | null>;
    getAmbulanceDispatchAdminView(dispatchId: bigint): Promise<AmbulanceDispatchAdminView | null>;
    getAmbulanceDispatchLive(dispatchId: bigint): Promise<AmbulanceDispatchLive | null>;
    getAmbulanceRateCard(ambulanceId: AmbulanceId): Promise<RateCard | null>;
    getArticleBySlug(slug: string): Promise<Article | null>;
    getBedAvailability(hospitalId: HospitalId): Promise<BedAvailability | null>;
    getBufferCredentials(revealAccessToken: boolean): Promise<BufferCredentialsView>;
    getCall(callId: CallId): Promise<TelemedicineCall | null>;
    getCallerUserRole(): Promise<UserRole>;
    getCase(caseId: CaseId): Promise<Case | null>;
    getChatConversation(conversationId: ConversationId): Promise<ConversationView | null>;
    getClaimSubmissionStatus(submissionId: bigint): Promise<ClaimSubmission | null>;
    getComplianceDocBySlug(slug: string): Promise<ComplianceDoc | null>;
    getComplianceSummary(): Promise<ComplianceSummary>;
    getConsent(patientId: PatientId, purpose: ConsentPurpose): Promise<ConsentRecord | null>;
    getConsentHistory(patientId: PatientId): Promise<Array<ConsentHistoryEntry>>;
    getCrowdfundingCampaign(campaignId: CampaignId): Promise<CrowdfundingCampaign | null>;
    getDarajaCredentials(revealConsumerSecret: boolean, revealPasskey: boolean): Promise<DarajaCredentialsView>;
    getDataMappingSuite(): Promise<DataMappingSuite>;
    getDataVaultConfig(): Promise<DataVaultConfigView>;
    getDepositRequest(id: string): Promise<DepositRequest | null>;
    getDhaSettings(revealClientSecret: boolean, revealBasicAuthPassword: boolean, revealRsaPrivateKey: boolean): Promise<DhaSettingsView>;
    getDhiCallbackConfigView(): Promise<DhiCallbackConfigView>;
    getDhiClaimLedger(): Promise<DhiClaimLedger>;
    getDhiDemoSeedStatus(): Promise<DhiDemoSeedStatus>;
    getDhiSystemState(role: DhiRole, patientId: PatientId | null): Promise<DhiSystemState>;
    getDiagnosis(sessionId: TriageSessionId): Promise<PreliminaryDiagnosis | null>;
    getDoctor(doctorId: DoctorId): Promise<Doctor | null>;
    getDoctorAvailability(doctorId: DoctorId): Promise<DoctorAvailability | null>;
    getDoctorCaseCount(doctorId: DoctorId): Promise<bigint>;
    getDoctorPanel(): Promise<Array<DoctorPanelRow>>;
    getDoctorReview(id: string): Promise<DoctorReview | null>;
    getDrLoveOnlineStatus(): Promise<boolean>;
    getEligibilityBadge(patientId: PatientId): Promise<EligibilityBadgeStatus | null>;
    getEmployee(employeeId: EmployeeId): Promise<Employee | null>;
    getEpisodeTimeline(episodeUuid: string): Promise<Result__17_1>;
    getEvacuationBill(billId: bigint): Promise<EvacuationBill | null>;
    getEvacuationBillByCode(evacuationCode: EvacuationCode): Promise<EvacuationBill | null>;
    getFacilityCounts(): Promise<FacilityCounts>;
    getFacilityOnboarding(id: FacilityOnboardingId): Promise<FacilityOnboarding | null>;
    getHieCredentials(environment: HieEnvironment): Promise<HieCredentials | null>;
    getHieCredentialsMasked(environment: HieEnvironment): Promise<{
        clientId: string;
        lastRefreshAt?: Timestamp;
        tokenExpiresAt?: Timestamp;
        tokenUrl: string;
        apiBaseUrl: string;
        hasToken: boolean;
        environment: HieEnvironment;
    } | null>;
    getHieHealthStatus(environment: HieEnvironment): Promise<HieHealthStatus>;
    getHospital(hospitalId: HospitalId): Promise<Hospital | null>;
    getHospitalSHABilling(hospitalId: HospitalId): Promise<HospitalSHABillingSummary | null>;
    getHospitalization(hospitalizationId: HospitalizationId): Promise<Hospitalization | null>;
    getIncomingAmbulanceAlerts(ambulanceId: AmbulanceId): Promise<Array<IncomingAlert>>;
    getInterventionCode(shaCode: string): Promise<InterventionCode | null>;
    getMasterActiveRole(): Promise<MasterRole | null>;
    getMemberCredentialByPhone(phone: string): Promise<MemberCredential | null>;
    getMyChat(): Promise<ConversationView | null>;
    getMyPatientProfile(): Promise<Patient | null>;
    getMyStaffRegistration(phone: string | null): Promise<Result__31>;
    getMyUnreadChatCount(): Promise<bigint>;
    getPatient(patientId: PatientId): Promise<Patient | null>;
    getPatientPhoto(patientId: PatientId): Promise<PhotoMetadata | null>;
    getPharmacy(pharmacyId: PharmacyId): Promise<Pharmacy | null>;
    getPharmacyAllocation(allocationId: bigint): Promise<PharmacyAllocation | null>;
    getPost(id: bigint): Promise<SocialPost | null>;
    getPreAuth(id: string): Promise<PreAuthRequest | null>;
    getPublishedArticleBySlug(slug: string): Promise<MarketingArticle | null>;
    getReferral(id: string): Promise<Referral | null>;
    getRiderQueue(): Promise<Array<DeliveryRequest>>;
    getSettlementAssetStatus(): Promise<SettlementAssetStatus>;
    getSettlementReadinessChecklist(): Promise<SettlementReadinessChecklist>;
    getShaClaim(claimId: bigint): Promise<ShaClaim | null>;
    getShaClaimByReference(ref: ClaimReference): Promise<ShaClaim | null>;
    getShaConfigView(environment: ShaConfigEnvironment): Promise<ShaConfigView | null>;
    getSignatureStatus(claimId: bigint): Promise<Result__18_4>;
    getSoapNote(soapNoteId: bigint): Promise<SoapNote | null>;
    getStaffRegistrationStatus(requestId: StaffRequestId): Promise<Result__31>;
    /**
     * / Query the status of a Stripe Checkout Session. Delegates to
     * / Stripe.getSessionStatus with the admin-configured stripeConfig, the
     * / session id, and the stripeHttpTransform callback. Returns the
     * / StripeSessionStatus variant (#completed / #failed) from the Stripe
     * / library. Traps if Stripe is not configured.
     */
    getStripeSessionStatus(sessionId: string): Promise<StripeSessionStatus>;
    getSubscription(subscriptionId: SubscriptionId): Promise<Subscription | null>;
    getSubscriptionForPatient(patientId: PatientId): Promise<Subscription | null>;
    getSubscriptionStatusForPatient(patientId: PatientId): Promise<SubscriptionStatusView | null>;
    getSystemHealthRepairHistory(limit: bigint): Promise<Result__18_3>;
    getTriageConversation(sessionId: TriageSessionId): Promise<Result__15_1>;
    getTriageDisclaimer(language: Language): Promise<Disclaimer>;
    getTriageSession(sessionId: TriageSessionId): Promise<TriageSession | null>;
    getTripReplay(tripId: string): Promise<TripReplay | null>;
    grantConsent(patientId: PatientId, purpose: ConsentPurpose, expiresAt: Timestamp | null): Promise<Result__28>;
    helpHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    hieHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    importFacilities(facilityType: string, payload: string): Promise<ImportResult>;
    initiateStkPush(input: StkPushInput): Promise<Result__8_7>;
    isAiConfigured(): Promise<boolean>;
    isCallerAdmin(): Promise<boolean>;
    isMasterAccount(): Promise<boolean>;
    /**
     * / True when the admin has configured Stripe credentials (secretKey +
     * / allowed countries) via setStripeConfiguration. When false, the
     * / crowdfunding deficit flow falls back to a relative shareable route
     * / instead of a live Stripe Checkout Session.
     */
    isStripeConfigured(): Promise<boolean>;
    linkMasterPrincipal(): Promise<MasterRoleSelection>;
    listActiveSessions(): Promise<Result__21_3>;
    listAdminArticles(): Promise<Array<MarketingArticle>>;
    listAllConsents(): Promise<Array<ConsentRecord>>;
    listAllEvacuationBills(filter: BillingFilter): Promise<Array<EvacuationBill>>;
    listAllSettlementTransactions(limit: bigint): Promise<Array<SettlementTransaction>>;
    listAmbulanceDispatches(): Promise<Array<AmbulanceDispatchAdminView>>;
    listAmbulances(): Promise<Array<Ambulance>>;
    listAmbulancesByRegion(regionSlug: string): Promise<Array<Ambulance>>;
    listApprovedStaffRegistrations(): Promise<Array<StaffRegistrationRequest>>;
    listArticles(): Promise<Array<Article>>;
    listAuditEntries(filter: AuditFilter): Promise<Array<AuditLogEntry>>;
    listAuditEntriesForPatient(patientId: PatientId): Promise<Array<AuditLogEntry>>;
    listAvailabilitySlots(doctorId: DoctorId, status: SlotStatus | null): Promise<Array<AvailabilitySlot>>;
    listBedAvailability(): Promise<Array<BedAvailability>>;
    listCalendarEntries(): Promise<Array<CalendarEntry>>;
    listCaseEvents(caseId: CaseId): Promise<Array<CaseEvent>>;
    listCases(): Promise<Array<Case>>;
    listCasesForHandler(handler: Principal): Promise<Array<Case>>;
    listCasesForPatient(patientId: PatientId): Promise<Array<Case>>;
    listChatInbox(): Promise<Array<InboxRow>>;
    listComplianceDocs(): Promise<Array<ComplianceDoc>>;
    listConsentsForPatient(patientId: PatientId): Promise<Array<ConsentRecord>>;
    listContributionsForCampaign(campaignId: CampaignId): Promise<Array<Contribution>>;
    listDarajaTransactions(): Promise<Array<DarajaTransaction>>;
    listDependents(patientId: PatientId): Promise<Result__9_1>;
    listDepositRequestsForHospitalization(hospitalizationId: HospitalizationId): Promise<Array<DepositRequest>>;
    listDeveloperNotes(): Promise<Array<DeveloperNote>>;
    listDhaNotifications(): Promise<Array<DhaNotificationRecord>>;
    listDoctorAttachments(doctorId: DoctorId): Promise<Array<DoctorHospitalAttachment>>;
    listDoctorReviews(doctorId: DoctorId): Promise<Array<DoctorReview>>;
    listDoctorWorkspaceQueue(doctorId: DoctorId): Promise<DoctorWorkspaceQueue>;
    listDoctors(): Promise<Array<Doctor>>;
    listDoctorsForHospital(hospitalId: HospitalId): Promise<Array<HospitalDoctorRow>>;
    listDoctorsForHospitalExtended(hospitalId: HospitalId): Promise<Array<Doctor>>;
    listEmployees(): Promise<Array<Employee>>;
    listEvacuationBillsByAmbulance(ambulanceId: AmbulanceId): Promise<Array<EvacuationBill>>;
    listEvacuationBillsByPatient(patientId: PatientId): Promise<Array<EvacuationBill>>;
    listFaqs(): Promise<Array<FaqItem>>;
    listFaqsByCategory(category: ArticleCategory): Promise<Array<FaqItem>>;
    listFeatureDrafts(): Promise<Array<FeedbackDraft>>;
    listFeedback(nationalId: string): Promise<FeedbackResult_1>;
    listHospitalizationsForHospital(hospitalId: HospitalId): Promise<Array<Hospitalization>>;
    listHospitalizationsForPatient(patientId: PatientId): Promise<Array<Hospitalization>>;
    listHospitals(): Promise<Array<Hospital>>;
    listHospitalsByRegion(regionSlug: string): Promise<Array<Hospital>>;
    listIcd11Snapshot(sinceVersion: bigint): Promise<Snapshot_2>;
    listInterventionCodes(): Promise<Array<InterventionCode>>;
    listInterventionCodesSnapshot(sinceVersion: bigint): Promise<Snapshot_1>;
    listKmhflFacilitiesSnapshot(sinceVersion: bigint): Promise<Snapshot>;
    listMyFacilities(): Promise<Array<FacilityOnboardingSummary>>;
    listMyFeedback(): Promise<Array<FeedbackSubmission>>;
    listMyPaymentHistory(phone: string): Promise<Array<DarajaTransaction>>;
    listMyReceipts(phone: string): Promise<Array<ReceiptNotification>>;
    listPatients(): Promise<Array<Patient>>;
    listPendingStaffRegistrations(): Promise<Array<StaffRegistrationRequest>>;
    listPharmacies(): Promise<Array<Pharmacy>>;
    listPharmacyDispenses(pharmacyId: PharmacyId): Promise<Array<PharmacyDispense>>;
    listPosts(): Promise<Array<SocialPost>>;
    listPreAuths(patientId: PatientId | null, status: PreAuthStatus | null): Promise<Array<PreAuthRequest>>;
    listPrescriptionsForPatient(patientId: PatientId): Promise<Array<Prescription>>;
    listPublicCampaigns(): Promise<Array<CrowdfundingCampaign>>;
    listPublishedArticles(): Promise<Array<MarketingArticle>>;
    listReferrals(doctorId: DoctorId | null, status: ReferralStatus | null): Promise<Array<Referral>>;
    listRegions(): Promise<Array<RegionalDirectory>>;
    listShaClaims(filter: ClaimFilter): Promise<Array<ClaimSummary>>;
    listShaClaimsForHospital(hospitalId: HospitalId): Promise<Array<ClaimSummary>>;
    listShaClaimsForPatient(patientId: PatientId): Promise<Array<ClaimSummary>>;
    listStaffApprovalAuditLog(): Promise<Array<StaffApprovalAuditEntry>>;
    listStandingOrders(): Promise<Array<StandingOrder>>;
    listTriageSessionsForPatient(patientId: PatientId): Promise<Array<TriageSession>>;
    listTripReplays(): Promise<Array<TripReplay>>;
    logSessionEvent(eventType: SessionEventType, deviceLabel: string): Promise<Result__21_2>;
    lookupClientRegistry(environment: HieEnvironment, identifier: string): Promise<Result__20_3>;
    lookupDhiMedicationRequest(lookup: DhiMedicationRequestLookup): Promise<Result__29_3>;
    lookupFacilityByMfl(environment: HieEnvironment, mflCode: string): Promise<Result__10_2>;
    lookupFacilityRegistry(environment: HieEnvironment, fid: string): Promise<Result__20_2>;
    lookupHealthWorkerRegistry(environment: HieEnvironment, puid: string): Promise<Result__20_1>;
    markMyReceiptRead(receiptId: bigint, phone: string): Promise<ReceiptNotification | null>;
    marketingHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    maskEndpoints(endpoints: IntegrationEndpointsInput): Promise<IntegrationEndpointsView>;
    notifyAdmin(maintenanceNoticeId: string): Promise<Result__8_3>;
    notifyAmbulanceArrival(tripId: string): Promise<Result__8_3>;
    notifyClaimStatusChange(claimId: string, oldStatus: string, newStatus: string, recipientPrincipal: Principal): Promise<Result__8_3>;
    notifyOpenAiKeyMissing(): Promise<Result__8_3>;
    onboardEmployee(input: EmployeeInput): Promise<Result__19_3>;
    onboardSalesClient(name: string, contact: string, region: string, onboardedBy: EmployeeId): Promise<Result__19_2>;
    patientSignup(input: PatientSignupInput): Promise<Result__9>;
    pauseStandingOrder(phone: string): Promise<StandingOrderResult>;
    payOut(providerAccount: SettlementAccount, amount: bigint, careEventRef: string): Promise<Result__14>;
    peekSession(sessionToken: string): Promise<AuthResult>;
    pollShaClaimStatus(claimId: bigint, environment: ShaConfigEnvironment): Promise<Result__1_1>;
    poolBalance(): Promise<PoolReserveSummary>;
    previewClaimBundle(soapNoteId: bigint): Promise<Result__5_2>;
    previewDhiFhirBundle(claimId: ClaimReference): Promise<Result__29_2>;
    previewHandshake(endpoints: IntegrationEndpointsInput): Promise<HandshakeResult>;
    publishArticle(id: bigint): Promise<Result__8_2>;
    pull(account: SettlementAccount, amount: bigint, allowanceRef: string, domainRef: string | null): Promise<Result__14>;
    pushToBuffer(postId: bigint): Promise<Result__8_6>;
    queryStandingOrderStatus(phone: string): Promise<StandingOrderResult>;
    recognizeMaster(phone: string): Promise<MasterRecognition>;
    recordEvacuationPayment(input: PaymentInput): Promise<Result__24_1>;
    recordPreAuthDecision(id: string, status: PreAuthStatus, decisionReason: string): Promise<Result__29_1>;
    recordSession(tokenId: string, deviceLabel: string, ipAddress: string): Promise<Result__8_3>;
    recordSystemHealthRepair(outcome: AuditOutcome, repairDescription: string): Promise<Result__8_3>;
    refreshToken(environment: HieEnvironment): Promise<Result__20>;
    registerAmbulance(input: AmbulanceRegistrationInput): Promise<Result__13_1>;
    registerDoctor(input: DoctorRegistrationInput): Promise<Result__2_1>;
    registerHospital(name: string, region: string, gps: GeoPoint | null, registrationNumber: string, branches: Array<BranchEntry>, shaFid: string | null): Promise<Result__7_1>;
    registerMember(input: MemberRegistrationInput): Promise<Result__31_2>;
    registerPharmacy(input: PharmacyRegistrationInput): Promise<Result>;
    registerProvider(input: ProviderRegistrationInput): Promise<Result__31_1>;
    registerRider(input: RiderRegistrationInput): Promise<Result__3_1>;
    registerStaff(input: StaffRegistrationInput): Promise<StaffRegistrationResult>;
    rejectStaffRegistration(requestId: StaffRequestId): Promise<Result__31>;
    removeDependent(patientId: PatientId, dependentId: bigint): Promise<Result__9>;
    replyToChat(conversationId: ConversationId, body: string, displayName: string): Promise<ConversationView>;
    requestAllowance(owner: Principal, spender: Principal, amount: bigint, schedule: AllowanceSchedule): Promise<Result__14_1>;
    requestAppointment(input: AppointmentRequestInput): Promise<Result__30>;
    requestDelivery(input: DeliveryRequestInput): Promise<Result__3_3>;
    requestDeliveryOtp(deliveryId: DeliveryId): Promise<Result__21_1>;
    requestDeposit(input: DepositRequestInput): Promise<Result__11>;
    requestDhiPreAuth(request: DhiPreAuthRequest): Promise<Result__29_1>;
    requestGapFundingManually(claimId: bigint): Promise<Result__1_2>;
    requestPasswordReset(phone: string): Promise<AuthResult_3>;
    requestSessionRecovery(principalOrEmail: string): Promise<Result__21_1>;
    requestSmartRefill(episodeUuid: string, patientId: PatientId, prescriptionId: PrescriptionId | null, medicationName: string): Promise<RefillPromptResult>;
    resetPassword(resetToken: string, newPassword: string): Promise<AuthResult_1>;
    resubmitDhiClaim(claimId: ClaimReference): Promise<Result__29>;
    revokeAdminAuthority(nationalId: string, targetPhone: string): Promise<RevokeAdminResult>;
    revokeConsent(consentId: bigint): Promise<Result__28>;
    revokeSession(tokenId: string): Promise<Result__8_3>;
    routeTokenizedPayload(payload: TokenizedTriagePayload): Promise<ConnectionTestResult__1>;
    runShaValidationMode(environment: ShaConfigEnvironment, testMemberId: string): Promise<ValidationModeResult>;
    runSystemHealthCheck(): Promise<Result__18_2>;
    saveCalendarEntry(input: CalendarEntryInput): Promise<Result__8_1>;
    savePost(input: SocialPostInput): Promise<Result__8>;
    scheduleAdherence(input: AdherenceScheduleInput): Promise<Result__27>;
    schema(): Promise<string>;
    searchDhiIcd11(searchQuery: string): Promise<Array<DhiIcd11SearchResult>>;
    searchIcd11(queryText: string): Promise<Icd11SearchResult>;
    seedDhiDemoData(): Promise<DhiDemoSeedStatus>;
    sendChatMessage(category: ChatCategory, body: string, displayName: string): Promise<ConversationView>;
    sendNotification(channel: NotificationChannel, subject: string, body: string, relatedEntityType: string, relatedEntityId: string): Promise<Result__8_3>;
    sendPreAdmissionNotification(ambulanceId: AmbulanceId, patientId: PatientId, hospitalId: HospitalId, vitals: Vitals, etaMinutes: bigint | null, treatmentNeeds: string, specializedCare: string): Promise<Result__13_3>;
    setAiApiKey(key: string): Promise<void>;
    setAiConfig(request: SetAiConfigRequest): Promise<Result__25>;
    setAmbulanceRateCard(input: RateCardInput): Promise<Result__24>;
    setBudget(department: string, period: string, allocatedKES: bigint): Promise<Result__19_1>;
    setBufferCredentials(input: BufferCredentialsInput): Promise<Result__8_5>;
    setDarajaCredentials(input: DarajaCredentialsInput): Promise<Result__8_4>;
    setDataMappingSuite(input: DataMappingSuite): Promise<DataMappingSuite>;
    setDataVaultConfig(request: SetDataVaultConfigRequest): Promise<Result__23>;
    setDhaSettings(input: DhaSettingsInput): Promise<Result__22>;
    setDhiCallbackConfig(input: DhiCallbackConfig): Promise<DhiCallbackConfig>;
    setDoctorAvailability(doctorId: DoctorId, isOnline: boolean, currentCallCount: bigint): Promise<Result__2_1>;
    setDrLoveOnlineStatus(online: boolean): Promise<Result__8_3>;
    setHieCredentials(environment: HieEnvironment, clientId: string, clientSecret: string, tokenUrl: string, apiBaseUrl: string): Promise<Result__20>;
    setRiderAvailability(isAvailable: boolean): Promise<Result__3_1>;
    setSalesTarget(employeeId: EmployeeId, period: string, quotaKES: bigint): Promise<Result__19>;
    setShaConfig(input: ShaConfigRecord): Promise<ShaConfigRecord>;
    /**
     * / Admin-only: store the Stripe configuration (secretKey +
     * / allowedCountries) used to generate live card-contribution Checkout
     * / Sessions for deficit campaigns. Replaces the entire config record.
     * / Persists across canister upgrades via the stable record. No
     * / credentials are hardcoded — all values are loaded at runtime
     * / through this endpoint.
     */
    setStripeConfiguration(config: StripeConfiguration): Promise<Result__8_3>;
    settlementBalance(account: SettlementAccount): Promise<bigint>;
    settlementTransactionHistory(account: SettlementAccount): Promise<Array<SettlementTransaction>>;
    shaClaimsHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    signClaim(claimId: bigint, signerName: string, signerRole: SignatureRole): Promise<Result__18>;
    signInWithPassword(phone: string, password: string, nationalId: string): Promise<AuthResult_2>;
    signOut(phone: string): Promise<AuthResult_1>;
    signSoapNote(soapNoteId: bigint, signerName: string, signerRole: SignatureRole): Promise<Result__5>;
    startEpisode(input: StartEpisodeInput): Promise<Result__17>;
    startTelemedicineCall(patientId: PatientId, doctorId: DoctorId, triageSessionId: TriageSessionId | null, modality: CallModality): Promise<Result__2_2>;
    startTriageSession(input: TriageStartInput): Promise<Result__15>;
    storePatientPhoto(patientId: PatientId, input: StorePhotoInput): Promise<Result__9>;
    stripeHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    submitClaimBundle(submissionId: bigint): Promise<Result__5_1>;
    submitDoctorReview(input: DoctorReviewInput): Promise<Result__16>;
    submitFeedback(submitterPhone: string, submitterRole: string, category: FeedbackCategory, description: string, impactedWorkflow: string, pageUrl: string, screenshotId: string | null): Promise<FeedbackResult>;
    submitPreauth(input: PreauthInput, environment: ShaConfigEnvironment): Promise<Result__1_1>;
    submitShaClaim(claimId: bigint, environment: ShaConfigEnvironment): Promise<Result__1_1>;
    submitTelemedicineClaim(input: TelemedicineClaimInput, environment: ShaConfigEnvironment): Promise<Result__1_3>;
    submitTriageStep(input: TriageStepInput): Promise<Result__15>;
    switchMasterRole(role: MasterRole): Promise<MasterRoleSelection>;
    testApiGatewayConnection(): Promise<ConnectionTestResult__1>;
    testConnection(id: FacilityOnboardingId): Promise<Result__10_1>;
    testDarajaConnection(): Promise<Result__8_3>;
    testDhaConnection(): Promise<DhaConnectionTestResult>;
    testShaConnection(environment: ShaConfigEnvironment): Promise<ConnectionTestResult>;
    topUp(hospitalAccount: SettlementAccount, amount: bigint, memberRef: string, ruleRef: string): Promise<Result__14>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
    triageHttpTransform(input: TransformationInput): Promise<TransformationOutput>;
    triggerGapFunding(claimId: bigint, breakdown: AdjudicationBreakdown): Promise<Result__1_2>;
    triggerPostCareCheckIn(episodeUuid: string, patientId: PatientId, prescriptionId: PrescriptionId | null): Promise<PostCareCheckInResult>;
    unpublishArticle(id: bigint): Promise<Result__8_2>;
    updateAmbulanceDispatchLocation(dispatchId: bigint, newLocation: GeoPoint): Promise<Result__13_2>;
    updateAmbulanceLocation(ambulanceId: AmbulanceId, location: GeoPoint): Promise<Result__13_1>;
    updateArticle(id: bigint, input: MarketingArticleInput): Promise<Result__8_2>;
    updateBedAvailability(hospitalId: HospitalId, totalBeds: bigint, availableBeds: bigint, icuAvailable: bigint): Promise<Result__13>;
    updateCalendarEntry(id: bigint, input: CalendarEntryInput): Promise<Result__8_1>;
    updateCallVitals(callId: CallId, vitals: Vitals): Promise<Result__2_2>;
    updateCaseStatus(input: CaseStatusUpdate): Promise<Result__12>;
    updateDependent(patientId: PatientId, dependentId: bigint, input: DependentUpdateInput): Promise<Result__9>;
    updateDepositStatus(id: string, newStatus: DepositRequestStatus): Promise<Result__11>;
    updateFacilityEndpoints(id: FacilityOnboardingId, input: FacilityOnboardingEditInput): Promise<Result__10>;
    updateFeedbackStatus(nationalId: string, submissionId: string, newStatus: FeedbackStatus, adminNotes: string | null, dismissReason: string | null): Promise<FeedbackResult>;
    updatePatientProfile(patientId: PatientId, input: PatientUpdateInput): Promise<Result__9>;
    updatePost(id: bigint, input: SocialPostInput): Promise<Result__8>;
    updatePrivateInsuranceCover(hospitalizationId: HospitalizationId, approvedAmountKES: bigint): Promise<Result__7>;
    updateReferralStatus(id: string, status: ReferralStatus): Promise<Result__6>;
    updateShaClaimStatus(claimId: bigint, newStatus: ClaimStatus, detail: string | null): Promise<Result__1_1>;
    updateSoapNote(soapNoteId: bigint, input: SoapNoteUpdateInput): Promise<Result__5>;
    updateSubscriptionStatus(input: SubscriptionStatusUpdate): Promise<Result__4>;
    validateDhiFhirBundle(claimId: ClaimReference): Promise<DhiValidationResult>;
    validateIcd11Code(code: string): Promise<boolean>;
    validateQuerySslMode(connectionString: string): Promise<SslValidationResult>;
    validateSession(sessionToken: string): Promise<AuthResult>;
    verifyDeliveryOtp(deliveryId: DeliveryId, suppliedOtp: string): Promise<Result__3>;
    verifyDhiDispense(method: DhiAuthMethod, verification: DhiDispenseVerification): Promise<DhiAuthResult>;
    verifyDoctor(doctorId: DoctorId): Promise<Result__2_1>;
    verifyDoctorAttachment(doctorId: DoctorId, hospitalId: HospitalId): Promise<Result__2>;
    verifyEligibility(request: EligibilityVerificationRequest, environment: ShaConfigEnvironment): Promise<Result__1>;
    verifyPharmacy(pharmacyId: PharmacyId): Promise<Result>;
}
