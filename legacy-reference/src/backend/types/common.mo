// Cross-cutting shared types for the phelp health platform.
// Domain-specific types live in their own types/<domain>.mo files.

module Common {
  /// Timestamp in nanoseconds since epoch (Time.now()).
  public type Timestamp = Nat;

  /// Unique identifier for a patient profile.
  public type PatientId = Nat;

  /// Unique identifier for a doctor profile.
  public type DoctorId = Nat;

  /// Unique identifier for a pharmacy.
  public type PharmacyId = Nat;

  /// Unique identifier for a hospital.
  public type HospitalId = Nat;

  /// Unique identifier for an ambulance unit.
  public type AmbulanceId = Nat;

  /// Unique identifier for a triage session.
  public type TriageSessionId = Nat;

  /// Unique identifier for a case (patient journey).
  public type CaseId = Nat;

  /// Unique identifier for a hospitalization record.
  public type HospitalizationId = Nat;

  /// Unique identifier for a crowdfunding campaign.
  public type CampaignId = Nat;

  /// Unique identifier for an employee (ERP/HRMS).
  public type EmployeeId = Nat;

  /// Unique identifier for a subscription.
  public type SubscriptionId = Nat;

  /// Unique identifier for a telemedicine call.
  public type CallId = Nat;

  /// Unique identifier for a prescription.
  public type PrescriptionId = Nat;

  /// Unique identifier for a staff registration request.
  public type StaffRequestId = Nat;

  /// Top-level registration role chosen at the "Get Started" gate.
  /// Determines which registration flow the caller enters.
  public type RegistrationRole = {
    #member;
    #serviceProvider;
    #staff;
  };

  /// Service-provider sub-type for the registration flow. Each variant
  /// dispatches to the corresponding existing domain registration logic.
  public type ProviderType = {
    #doctor;
    #pharmacy;
    #hospital;
    #ambulance;
  };

  /// Staff role requested during staff registration. Extends the existing
  /// HealthcareRole with #admin for platform administrators who approve
  /// staff registration requests. Staff roles are not assigned until an
  /// admin approves the registration request.
  public type StaffRole = {
    #caseHandler;
    #ceo;
    #hr;
    #accountant;
    #marketing;
    #sales;
    #admin;
  };

  /// Geographic coordinates (latitude, longitude) as fixed-point integers
  /// scaled by 1e7 to avoid Float precision issues in stable storage.
  public type GeoPoint = {
    latE7 : Int;
    lngE7 : Int;
  };

  /// A hospital branch entry. Hospitals define one or more branches at
  /// registration time so doctors can select a branch when they register.
  /// `id` is an optional stable identifier assigned by the hospital.
  /// `sortOrder` controls the display order of branches in the hospital
  /// branch list (ascending; ties broken by name). `isMainBranch` flags
  /// the primary branch so the UI can badge it and the directory can
  /// surface it first. At most one branch per hospital should carry
  /// `isMainBranch = true`; the lib layer enforces uniqueness on save.
  public type BranchEntry = {
    name : Text;
    id : ?Nat;
    sortOrder : Nat;
    isMainBranch : Bool;
  };

  /// Degrees/Minutes/Seconds (DMS) geographic coordinate component. Used
  /// by the facility-onboarding wizard as an alternative to decimal
  /// lat/lng entry for facilities that record their location in DMS
  /// (common on Kenyan facility registration documents). The
  /// `hemisphere` variant selects N/S for latitude and E/W for longitude;
  /// the lib layer converts DMS to the decimal `GeoPoint` (latE7/lngE7)
  /// representation used by the rest of the platform.
  public type Hemisphere = {
    #north;
    #south;
    #east;
    #west;
  };

  /// A single DMS coordinate (latitude OR longitude). `degrees` is the
  /// integer degree component; `minutes` and `seconds` are the fractional
  /// components (minutes 0-59, seconds 0-59 as Nat to avoid Float
  /// precision issues in stable storage). `hemisphere` selects the sign
  /// (S/W are negative). The conversion helper in lib/dms-coordinates
  /// produces the signed decimal value.
  public type DmsCoordinate = {
    degrees : Nat;
    minutes : Nat;
    seconds : Nat;
    hemisphere : Hemisphere;
  };

  /// Supported human languages for triage and UI.
  public type Language = {
    #english;
    #swahili;
  };

  /// Healthcare-specific roles extending the platform's base authorization.
  /// The base AccessControl.UserRole ({#admin; #user; #guest}) is owned by the
  /// caffeineai-authorization package and cannot be modified; this HealthcareRole
  /// is layered on top via a separate role map.
  public type HealthcareRole = {
    #patient;
    #doctor;
    #case_handler;
    #ceo;
    #hr;
    #accountant;
    #marketing;
    #sales;
  };

  /// Generic Result type for error handling across all domains.
  public type Result<T, E> = {
    #ok : T;
    #err : E;
  };

  /// Common error reasons shared across domains.
  ///
  /// Field-specific variants (`#fieldError`, `#duplicatePhone`,
  /// `#duplicateNationalId`, `#weakPassword`) carry a ready-to-show
  /// human-readable message so the frontend can surface precise, field-level
  /// error text instead of a generic `#invalidInput` / `#alreadyExists`.
  /// `#fieldError` is the generic field-level carrier (identifies which
  /// field is invalid); the named variants are for the three registration
  /// guardrails the user explicitly asked for (duplicate phone, duplicate
  /// national ID, weak password).
  public type Error = {
    #notFound;
    #unauthorized;
    #forbidden;
    #invalidInput;
    #alreadyExists;
    #conflict;
    #paymentRequired;
    #internalError;
    #notImplemented;
    /// Generic field-level error. `field` names the invalid field; `message`
    /// is a ready-to-show human-readable string.
    #fieldError : { field : Text; message : Text };
    /// Duplicate phone number at registration. `message` is ready-to-show.
    #duplicatePhone : { message : Text };
    /// Duplicate national ID at registration. `message` is ready-to-show.
    #duplicateNationalId : { message : Text };
    /// Weak or empty password at registration. `message` is ready-to-show.
    #weakPassword : { message : Text };
    /// AI provider configuration error. Surfaced by the triage domain when
    /// the OpenAI API key is missing/empty, the OpenAI outcall returns
    /// HTTP 401/403 (invalid/unauthorized key), the outcall throws, or the
    /// reply body is genuinely empty. The frontend renders the actionable
    /// error state (with a link to /settings/ai) instead of falling back to
    /// generic keyword text. `message` is a ready-to-show human-readable
    /// string localized by the frontend.
    #aiConfigError : { message : Text };
  };

  /// Onboarding phase for a patient.
  public type OnboardingPhase = {
    #phase1; // phone OTP + name only
    #phase2; // national ID/passport + dependents + SHA
    #complete;
  };

  /// Verification status for entities (doctors, pharmacies, hospitals).
  public type VerificationStatus = {
    #pending;
    #verified;
    #rejected;
    #suspended;
  };

  /// Severity classification from triage.
  public type Severity = {
    #low;
    #moderate;
    #severe;
  };

  /// Case workflow status.
  public type CaseStatus = {
    #open;
    #inProgress;
    #escalated;
    #transferred;
    #discharged;
  };

  /// Subscription status. `#lapsed` is reached when `daysPastDue >= 2` and
  /// the member has not acted on payment prompts. The lapsed state is
  /// informational only — it must NOT block care services.
  public type SubscriptionStatus = {
    #active;
    #pastDue;
    #canceled;
    #trialing;
    #incomplete;
    #lapsed;
  };

  /// Frontend display status for a subscription, distinguishing active,
  /// unpaid (pastDue day 0-1), and lapsed (pastDue day 2+). This is a
  /// computed view over the stored `SubscriptionStatus` + `daysPastDue`;
  /// it is informational and never blocks care access.
  public type SubscriptionDisplayStatus = {
    #active;
    #unpaid;
    #lapsed;
    #canceled;
    #trialing;
    #incomplete;
  };

  /// Payment channel representation. Live integrations for M-Pesa, Kenya Coin,
  /// Airtel Money, T-Kash, and web gateways are future work; only Stripe is
  /// active. #airtelMoney and #tkash are placeholder variants wired as
  /// available:false — they route through the settlement seam when activated
  /// later, never bypassing it.
  public type PaymentChannel = {
    #stripe; // active
    #mpesaRatiba; // future
    #kenyaCoin; // future
    #ipay; // future
    #flutterwave; // future
    #pesapal; // future
    #airtelMoney; // future — placeholder, not live-activated
    #tkash; // future — placeholder, not live-activated
  };

  /// Subscription plan details.
  public type SubscriptionPlan = {
    priceKES : Nat;
    interval : { #weekly; #monthly };
    description : Text;
  };

  /// A dependent linked to a patient. `gender` is normalized to
  /// "male" / "female" / "other"; `phone` is optional.
  public type Dependent = {
    id : Nat;
    name : Text;
    relationship : Text;
    nationalId : ?Text;
    birthDate : ?Timestamp;
    gender : Text;
    phone : ?Text;
  };

  /// Social Health Authority (SHA) insurance details.
  public type SHAInsurance = {
    memberNumber : Text;
    coverLimitKES : Nat;
    verified : Bool;
  };

  /// Vital signs captured during a telemedicine consultation (no camera-based
  /// detection). Vitals belong at the telemedicine stage, not during triage.
  public type Vitals = {
    temperatureC : ?Float; // body temperature in Celsius
    heartRateBpm : ?Nat; // heart rate in beats per minute
    heightCm : ?Float; // height in centimeters
    weightKg : ?Float; // weight in kilograms
    systolicMmHg : ?Float; // systolic blood pressure in mmHg
    diastolicMmHg : ?Float; // diastolic blood pressure in mmHg
  };

  /// A timeline event on a case.
  public type CaseEvent = {
    id : Nat;
    caseId : CaseId;
    timestamp : Timestamp;
    eventType : Text;
    description : Text;
    actorPrincipal : ?Principal;
  };

  /// A billing line item for hospitalization.
  public type BillingLineItem = {
    id : Nat;
    description : Text;
    amountKES : Nat;
    timestamp : Timestamp;
  };

  /// A contribution to a crowdfunding campaign.
  public type Contribution = {
    id : Nat;
    campaignId : CampaignId;
    contributor : ?Principal;
    amountKES : Nat;
    timestamp : Timestamp;
    message : ?Text;
  };

  /// Bed availability status for a hospital.
  public type BedAvailability = {
    hospitalId : HospitalId;
    totalBeds : Nat;
    availableBeds : Nat;
    icuAvailable : Nat;
    lastUpdated : Timestamp;
  };

  /// Pre-admission notification sent to a hospital for an incoming emergency.
  public type PreAdmissionNotification = {
    id : Nat;
    ambulanceId : AmbulanceId;
    patientId : PatientId;
    hospitalId : HospitalId;
    vitals : Vitals;
    etaMinutes : ?Nat;
    treatmentNeeds : Text;
    specializedCare : Text;
    timestamp : Timestamp;
  };

  // ---------------------------------------------------------------------------
  // Cross-cutting security & retry types (used by hie, dha-afyalink, sha-claims)
  // ---------------------------------------------------------------------------

  /// AES-256-GCM encrypted secret at rest. `ciphertext` is the encrypted
  /// payload, `nonce` is the single-use GCM nonce, and `algorithm` names the
  /// encryption used (e.g. "AES-256-GCM"). Secrets stored in stable vars
  /// (HIE credentials, DHA secrets, SHA config secrets) are wrapped in this
  /// type so they are never persisted as plaintext.
  public type EncryptedSecret = {
    ciphertext : Blob;
    nonce : Blob;
    algorithm : Text;
  };

  /// Reference to the master key used for AES-256 encryption at rest. The
  /// master key itself is managed by the platform key vault and never
  /// persisted in stable state; this record carries only a stable reference
  /// identifier so the encryption lib can resolve the key at decrypt time.
  public type AesConfig = {
    masterKeyRef : Text;
  };

  /// Exponential backoff retry configuration for outbound HTTP calls to the
  /// SHA HIE, DHA AfyaLink, and HIE registry endpoints. `maxRetries` is the
  /// upper bound on retry attempts (default 3), `baseDelayMs` is the initial
  /// delay before the first retry (default 1000ms), `maxDelayMs` is the
  /// ceiling on per-attempt delay (default 30000ms), and `jitterFactor` is
  /// the jitter fraction in [0,1] applied to each delay to avoid thundering
  /// herd retries across replicas (default 0.1).
  public type RetryConfig = {
    maxRetries : Nat;
    baseDelayMs : Nat;
    maxDelayMs : Nat;
    jitterFactor : Float;
  };

  /// One attempt in a retry sequence. `attemptNumber` is 1-based,
  /// `delayMs` is the delay waited before this attempt, `error` is the
  /// optional failure reason (null on success), and `timestamp` is when the
  /// attempt was made.
  public type RetryAttempt = {
    attemptNumber : Nat;
    delayMs : Nat;
    error : ?Text;
    timestamp : Timestamp;
  };

  /// Result of a retry-wrapped outbound call. `success` is true when the
  /// final attempt succeeded, `attempts` is the full per-attempt log (for
  /// audit and the SHA transaction log), and `finalResponse` carries the
  /// last response body when `success` is true (null on total failure).
  public type RetryResult = {
    success : Bool;
    attempts : [RetryAttempt];
    finalResponse : ?Text;
  };
};
