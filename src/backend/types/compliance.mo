// Compliance domain types: consent registry, audit log, data-subject access,
// and DHA readiness tracking. Aligned with Kenya Digital Health Act 2023
// (s.27(4) encryption-at-rest), Kenya Core FHIR IG, and DHA certification.

import Common "common";

module {
  public type PatientId = Common.PatientId;
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Per-purpose consent classification for HIE-bound data sharing.
  /// Each purpose is independently grantable/revocable per the Digital
  /// Health Act's purpose-limitation requirement.
  public type ConsentPurpose = {
    #claimsSubmission; // SHA claim submission & preauth
    #sharedHealthRecord; // KPS-FHIR shared health record exchange
    #research; // de-identified/secondary research use
  };

  /// Lifecycle state of a consent grant.
  public type ConsentStatus = {
    #granted;
    #revoked;
    #expired; // reached expiresAt without renewal
  };

  /// A per-purpose consent record. One record per (patient, purpose) pair;
  /// re-grants after revocation create a new record with an incremented
  /// consentVersion so the full history is preserved.
  public type ConsentRecord = {
    id : Nat;
    patientId : PatientId;
    purpose : ConsentPurpose;
    status : ConsentStatus;
    grantedAt : Timestamp;
    revokedAt : ?Timestamp;
    expiresAt : ?Timestamp;
    consentVersion : Text; // semantic version of the consent text presented
    actorPrincipal : Text; // Principal.toText of the granting/revoking actor
  };

  /// HIE-bound data actions recorded in the audit log. Every outbound call
  /// to the SHA HIE API and every consent change must produce an entry.
  /// AWS API Gateway outcalls made by the Data Vault & API Hosting domain
  /// (testApiGatewayConnection / routeTokenizedPayload) are recorded under
  /// the #credentialAccess action with a `data-vault:` prefixed `detail`
  /// string so the Kenya Data Protection Act audit trail still captures
  /// who (caller), what (action), when (timestamp), where (target host),
  /// and outcome (success/failure + reason) for every AWS call without
  /// widening the AuditAction variant set.
  public type AuditAction = {
    #consentGrant;
    #consentRevoke;
    #registryLookup; // SHA member/eligibility registry lookup
    #claimSubmission; // SHA claim submission
    #claimStatusPoll; // SHA claim status query
    #eligibilityCheck; // SHA eligibility/benefit check
    #preauthSubmission; // SHA pre-authorization submission
    #credentialAccess; // access to stored health credentials (also Data Vault AWS outcalls via detail prefix)
    #dataSubjectAccess; // member viewing their own audit/consent trail
  };

  /// Outcome of an audited action.
  public type AuditOutcome = {
    #success;
    #failure; // call attempted, returned an error
    #denied; // blocked by access control or missing consent
  };

  /// An immutable audit log entry. requestPayloadHash stores a SHA-256 hash
  /// (never the raw payload) so the audit trail is tamper-evident without
  /// retaining sensitive PHI.
  public type AuditLogEntry = {
    id : Nat;
    action : AuditAction;
    actorPrincipal : Text;
    patientId : ?PatientId;
    purpose : ?ConsentPurpose;
    endpoint : ?Text; // HIE endpoint URL when applicable
    requestPayloadHash : ?Text; // hex SHA-256 of the request body
    responseStatus : ?Nat; // HTTP status code when applicable
    outcome : AuditOutcome;
    timestamp : Timestamp;
    detail : ?Text; // human-readable context (no PHI)
  };

  /// Lifecycle state of a data-subject access request (DSAR).
  public type DSARStatus = {
    #pending;
    #fulfilled;
    #denied;
  };

  /// A data-subject access request under the Digital Health Act's
  /// access-right provisions. Lets a member request a consolidated view of
  /// their consent history and audit trail.
  public type DataSubjectAccessRequest = {
    id : Nat;
    patientId : PatientId;
    requestedAt : Timestamp;
    fulfilledAt : ?Timestamp;
    status : DSARStatus;
  };

  /// A single DHA certification readiness check item.
  public type DHAReadinessItem = {
    component : Text; // e.g. "encryption-at-rest", "consent-registry"
    ready : Bool;
    lastChecked : Timestamp;
  };

  /// Aggregate compliance summary surfaced in the admin compliance view.
  /// `encryptionAtRest` confirms health data is stored encrypted per
  /// Digital Health Act s.27(4).
  public type ComplianceSummary = {
    totalPatients : Nat;
    patientsWithConsent : Nat;
    consentCoveragePct : Nat; // 0-100
    auditEntriesLast30Days : Nat;
    encryptionAtRest : Bool;
    dhaReadiness : [DHAReadinessItem];
  };

  /// A consent history entry returned in the data-subject access view.
  /// One per consent state change (grant/revoke/expiry) for the member.
  public type ConsentHistoryEntry = {
    consentId : Nat;
    purpose : ConsentPurpose;
    status : ConsentStatus;
    changedAt : Timestamp;
    actorPrincipal : Text;
  };
};
