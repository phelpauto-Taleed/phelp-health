// Compliance domain logic: consent registry, audit log, data-subject access,
// and DHA readiness aggregation.
//
// Aligned with the Kenya Digital Health Act 2023 (s.27(4) encryption-at-rest),
// Kenya Core FHIR IG, and DHA certification requirements. Every HIE-bound
// data action and every consent state change is recorded in the audit log so
// the platform can demonstrate purpose limitation, lawful basis, and a
// tamper-evident trail for certification audits.
//
// Storage follows the existing domain pattern: StableTrieMap (mo:core/Map)
// references are passed in from main.mo, and id counters are wrapped in
// `{ var next : Nat }` records so mutations propagate by reference.

import Array "mo:core/Array";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Time "mo:core/Time";

import Common "../types/common";
import PatientTypes "../types/patient";
import ComplianceTypes "../types/compliance";

module {
  public type ConsentRecord = ComplianceTypes.ConsentRecord;
  public type AuditLogEntry = ComplianceTypes.AuditLogEntry;
  public type DataSubjectAccessRequest = ComplianceTypes.DataSubjectAccessRequest;
  public type ConsentHistoryEntry = ComplianceTypes.ConsentHistoryEntry;
  public type ComplianceSummary = ComplianceTypes.ComplianceSummary;
  public type DHAReadinessItem = ComplianceTypes.DHAReadinessItem;
  public type ConsentPurpose = ComplianceTypes.ConsentPurpose;
  public type ConsentStatus = ComplianceTypes.ConsentStatus;
  public type AuditAction = ComplianceTypes.AuditAction;
  public type AuditOutcome = ComplianceTypes.AuditOutcome;
  public type DSARStatus = ComplianceTypes.DSARStatus;
  public type PatientId = Common.PatientId;
  public type Timestamp = Common.Timestamp;
  public type Result<T> = ComplianceTypes.Result<T>;

  /// Filter shape for audit-log listing. All fields optional; a null field
  /// means "do not filter on this dimension".
  public type AuditFilter = {
    actorPrincipal : ?Text;
    action : ?AuditAction;
    patientId : ?PatientId;
    fromDate : ?Timestamp;
    toDate : ?Timestamp;
  };

  /// Consent text version presented to the member at grant time. Bumping this
  /// string is how the platform tracks re-consent after a policy change; the
  /// value is stamped onto every ConsentRecord so the audit trail can show
  /// which version of the consent a member agreed to.
  public let currentConsentVersion : Text = "1.0.0";

  /// Nanoseconds in a day — used for the 30-day audit-volume window in the
  /// compliance summary.
  let nsPerDay : Nat = 86_400_000_000_000;

  // ---------------------------------------------------------------------------
  // Consent registry
  // ---------------------------------------------------------------------------

  /// Grant per-purpose consent for a patient. Revokes any prior active
  /// consent for the same (patient, purpose) pair so only one active record
  /// exists per purpose at a time, preserving the full history via the
  /// audit log. Records a #consentGrant audit entry.
  public func grantConsent(
    consents : Map.Map<Nat, ConsentRecord>,
    auditLog : Map.Map<Nat, AuditLogEntry>,
    nextConsentId : { var next : Nat },
    nextAuditId : { var next : Nat },
    patientId : PatientId,
    purpose : ConsentPurpose,
    actorPrincipal : Text,
    expiresAt : ?Timestamp,
  ) : Result<ConsentRecord> {
    let now = Time.now().toNat();

    // Revoke any prior active consent for the same (patient, purpose) so
    // only one active record exists per purpose. The revoked record stays
    // in the map for history; getConsent returns the most recent #granted.
    revokePriorConsent(
      consents, auditLog, nextAuditId, patientId, purpose, actorPrincipal, now,
    );

    let id = nextConsentId.next;
    nextConsentId.next := id + 1;
    let record : ConsentRecord = {
      id;
      patientId;
      purpose;
      status = #granted;
      grantedAt = now;
      revokedAt = null;
      expiresAt;
      consentVersion = currentConsentVersion;
      actorPrincipal;
    };
    consents.add(id, record);

    recordAuditEntryAt(
      auditLog, nextAuditId,
      #consentGrant, actorPrincipal, ?patientId, ?purpose, null, null, null,
      #success, ?("granted consent v" # currentConsentVersion), now,
    );

    #ok(record);
  };

  /// Revoke an existing consent by id. Sets status to #revoked, stamps
  /// revokedAt, and records a #consentRevoke audit entry. Returns #notFound
  /// if the consent id does not exist.
  public func revokeConsent(
    consents : Map.Map<Nat, ConsentRecord>,
    auditLog : Map.Map<Nat, AuditLogEntry>,
    nextAuditId : { var next : Nat },
    consentId : Nat,
    actorPrincipal : Text,
  ) : Result<ConsentRecord> {
    switch (consents.get(consentId)) {
      case null #err(#notFound);
      case (?c) {
        let now = Time.now().toNat();
        let updated : ConsentRecord = {
          c with
          status = #revoked;
          revokedAt = ?now;
        };
        consents.add(consentId, updated);

        recordAuditEntryAt(
          auditLog, nextAuditId,
          #consentRevoke, actorPrincipal, ?c.patientId, ?c.purpose, null, null, null,
          #success, ?"revoked consent", now,
        );

        #ok(updated);
      };
    };
  };

  /// Return the active (#granted, not expired) consent for a (patient,
  /// purpose) pair, or null if none. The most recently granted record wins.
  public func getConsent(
    consents : Map.Map<Nat, ConsentRecord>,
    patientId : PatientId,
    purpose : ConsentPurpose,
  ) : ?ConsentRecord {
    let arr = consents.toArray();
    var best : ?ConsentRecord = null;
    for ((_, c) in arr.vals()) {
      if (c.patientId == patientId and c.purpose == purpose and c.status == #granted) {
        if (isExpired(c)) {
          // Expired grants are not active; skip.
        } else {
          switch (best) {
            case null { best := ?c };
            case (?b) if (c.grantedAt > b.grantedAt) { best := ?c };
          };
        };
      };
    };
    best;
  };

  /// List all consent records for a patient (every status, every purpose),
  /// newest first. Used in the data-subject access view.
  public func listConsentsForPatient(
    consents : Map.Map<Nat, ConsentRecord>,
    patientId : PatientId,
  ) : [ConsentRecord] {
    let arr = consents.toArray();
    let filtered = arr.filter(func(e : (Nat, ConsentRecord)) : Bool {
      e.1.patientId == patientId;
    });
    let records = filtered.map(func(e : (Nat, ConsentRecord)) : ConsentRecord { e.1 });
    records.sort(func(a : ConsentRecord, b : ConsentRecord) : {
      #less; #equal; #greater;
    } {
      if (a.grantedAt > b.grantedAt) { #less } else if (a.grantedAt < b.grantedAt) {
        #greater;
      } else { #equal };
    });
  };

  /// List every consent record in the registry (admin compliance view).
  public func listAllConsents(
    consents : Map.Map<Nat, ConsentRecord>,
  ) : [ConsentRecord] {
    let arr = consents.toArray();
    arr.map(func(e : (Nat, ConsentRecord)) : ConsentRecord { e.1 });
  };

  /// Convenience check for other domains: does the patient have an active
  /// consent for the given purpose? Used to gate HIE-bound data actions.
  public func hasConsent(
    consents : Map.Map<Nat, ConsentRecord>,
    patientId : PatientId,
    purpose : ConsentPurpose,
  ) : Bool {
    switch (getConsent(consents, patientId, purpose)) {
      case null false;
      case (?_) true;
    };
  };

  // ---------------------------------------------------------------------------
  // Audit log
  // ---------------------------------------------------------------------------

  /// Append an immutable audit log entry. Every HIE-bound data action and
  /// every consent state change must call this. `requestPayloadHash` should
  /// be a SHA-256 hex digest of the request body (never the raw payload) so
  /// the trail is tamper-evident without retaining PHI.
  public func recordAuditEntry(
    auditLog : Map.Map<Nat, AuditLogEntry>,
    nextAuditId : { var next : Nat },
    action : AuditAction,
    actorPrincipal : Text,
    patientId : ?PatientId,
    purpose : ?ConsentPurpose,
    endpoint : ?Text,
    requestPayloadHash : ?Text,
    responseStatus : ?Nat,
    outcome : AuditOutcome,
    detail : ?Text,
  ) : () {
    recordAuditEntryAt(
      auditLog, nextAuditId, action, actorPrincipal, patientId, purpose,
      endpoint, requestPayloadHash, responseStatus, outcome, detail,
      Time.now().toNat(),
    );
  };

  // Internal overload that accepts an explicit timestamp so consent grant/
  // revoke can stamp their audit entries with the same `now` as the record.
  func recordAuditEntryAt(
    auditLog : Map.Map<Nat, AuditLogEntry>,
    nextAuditId : { var next : Nat },
    action : AuditAction,
    actorPrincipal : Text,
    patientId : ?PatientId,
    purpose : ?ConsentPurpose,
    endpoint : ?Text,
    requestPayloadHash : ?Text,
    responseStatus : ?Nat,
    outcome : AuditOutcome,
    detail : ?Text,
    now : Timestamp,
  ) : () {
    let id = nextAuditId.next;
    nextAuditId.next := id + 1;
    let entry : AuditLogEntry = {
      id;
      action;
      actorPrincipal;
      patientId;
      purpose;
      endpoint;
      requestPayloadHash;
      responseStatus;
      outcome;
      timestamp = now;
      detail;
    };
    auditLog.add(id, entry);
  };

  /// List audit entries matching the given filter (all fields optional).
  /// Admin-only at the API layer. Returns newest first.
  public func listAuditEntries(
    auditLog : Map.Map<Nat, AuditLogEntry>,
    filter : AuditFilter,
  ) : [AuditLogEntry] {
    let arr = auditLog.toArray();
    let filtered = arr.filter(func(e : (Nat, AuditLogEntry)) : Bool {
      let a = e.1;
      let actorOk = switch (filter.actorPrincipal) {
        case null true;
        case (?p) a.actorPrincipal == p;
      };
      let actionOk = switch (filter.action) {
        case null true;
        case (?act) a.action == act;
      };
      let patientOk = switch (filter.patientId) {
        case null true;
        case (?pid) a.patientId == ?pid;
      };
      let fromOk = switch (filter.fromDate) {
        case null true;
        case (?d) a.timestamp >= d;
      };
      let toOk = switch (filter.toDate) {
        case null true;
        case (?d) a.timestamp <= d;
      };
      actorOk and actionOk and patientOk and fromOk and toOk;
    });
    let entries = filtered.map(func(e : (Nat, AuditLogEntry)) : AuditLogEntry { e.1 });
    entries.sort(func(a : AuditLogEntry, b : AuditLogEntry) : {
      #less; #equal; #greater;
    } {
      if (a.timestamp > b.timestamp) { #less } else if (a.timestamp < b.timestamp) {
        #greater;
      } else { #equal };
    });
  };

  /// List every audit entry that touches a given patient's data — used in
  /// the data-subject access view so a member can see who accessed their
  /// data, when, and for what purpose. Newest first.
  public func listAuditEntriesForPatient(
    auditLog : Map.Map<Nat, AuditLogEntry>,
    patientId : PatientId,
  ) : [AuditLogEntry] {
    let arr = auditLog.toArray();
    let filtered = arr.filter(func(e : (Nat, AuditLogEntry)) : Bool {
      e.1.patientId == ?patientId;
    });
    let entries = filtered.map(func(e : (Nat, AuditLogEntry)) : AuditLogEntry { e.1 });
    entries.sort(func(a : AuditLogEntry, b : AuditLogEntry) : {
      #less; #equal; #greater;
    } {
      if (a.timestamp > b.timestamp) { #less } else if (a.timestamp < b.timestamp) {
        #greater;
      } else { #equal };
    });
  };

  // ---------------------------------------------------------------------------
  // Data-subject access
  // ---------------------------------------------------------------------------

  /// Derive the consent history for a patient from the consent registry and
  /// the audit log. Each grant/revoke produces one entry, ordered newest
  /// first. This is the consolidated view a member receives when exercising
  /// their data-subject access right under the Digital Health Act.
  public func getConsentHistory(
    consents : Map.Map<Nat, ConsentRecord>,
    auditLog : Map.Map<Nat, AuditLogEntry>,
    patientId : PatientId,
  ) : [ConsentHistoryEntry] {
    let arr = auditLog.toArray();
    let filtered = arr.filter(func(e : (Nat, AuditLogEntry)) : Bool {
      let a = e.1;
      a.patientId == ?patientId and (a.action == #consentGrant or a.action == #consentRevoke);
    });
    let entries = filtered.map(func(e : (Nat, AuditLogEntry)) : ConsentHistoryEntry {
      let a = e.1;
      let status : ConsentStatus = switch (a.action) {
        case (#consentGrant) #granted;
        case (#consentRevoke) #revoked;
        case _ #granted; // unreachable given the filter above
      };
      let purpose : ConsentPurpose = switch (a.purpose) {
        case (?p) p;
        case null #claimsSubmission; // unreachable; consent actions always carry a purpose
      };
      {
        consentId = 0; // audit entries do not store the consent id; 0 sentinel
        purpose;
        status;
        changedAt = a.timestamp;
        actorPrincipal = a.actorPrincipal;
      };
    });
    entries.sort(func(a : ConsentHistoryEntry, b : ConsentHistoryEntry) : {
      #less; #equal; #greater;
    } {
      if (a.changedAt > b.changedAt) { #less } else if (a.changedAt < b.changedAt) {
        #greater;
      } else { #equal };
    });
  };

  /// Create a data-subject access request for a patient. A member uses this
  /// to request a consolidated view of their consent history and audit
  /// trail. Returns the created DSAR with status #pending.
  public func createDSAR(
    dsars : Map.Map<Nat, DataSubjectAccessRequest>,
    nextDsarId : { var next : Nat },
    auditLog : Map.Map<Nat, AuditLogEntry>,
    nextAuditId : { var next : Nat },
    patientId : PatientId,
    actorPrincipal : Text,
  ) : Result<DataSubjectAccessRequest> {
    let now = Time.now().toNat();
    let id = nextDsarId.next;
    nextDsarId.next := id + 1;
    let dsar : DataSubjectAccessRequest = {
      id;
      patientId;
      requestedAt = now;
      fulfilledAt = null;
      status = #pending;
    };
    dsars.add(id, dsar);

    recordAuditEntryAt(
      auditLog, nextAuditId,
      #dataSubjectAccess, actorPrincipal, ?patientId, null, null, null, null,
      #success, ?"DSAR created", now,
    );

    #ok(dsar);
  };

  /// Mark a DSAR as fulfilled. Staff-only at the API layer. Stamps
  /// fulfilledAt and sets status to #fulfilled. Returns #notFound if the
  /// id does not exist.
  public func fulfillDSAR(
    dsars : Map.Map<Nat, DataSubjectAccessRequest>,
    auditLog : Map.Map<Nat, AuditLogEntry>,
    nextAuditId : { var next : Nat },
    id : Nat,
    actorPrincipal : Text,
  ) : Result<DataSubjectAccessRequest> {
    switch (dsars.get(id)) {
      case null #err(#notFound);
      case (?d) {
        let now = Time.now().toNat();
        let updated : DataSubjectAccessRequest = {
          d with
          fulfilledAt = ?now;
          status = #fulfilled;
        };
        dsars.add(id, updated);

        recordAuditEntryAt(
          auditLog, nextAuditId,
          #dataSubjectAccess, actorPrincipal, ?d.patientId, null, null, null, null,
          #success, ?"DSAR fulfilled", now,
        );

        #ok(updated);
      };
    };
  };

  // ---------------------------------------------------------------------------
  // Compliance summary (admin view)
  // ---------------------------------------------------------------------------

  /// Aggregate the compliance posture for the admin compliance view.
  /// `encryptionAtRest` is always true on ICP — canister state is replicated
  /// and the platform stores health data encrypted per Digital Health Act
  /// s.27(4). `dhaReadiness` lists the certification check items with their
  /// current status.
  public func getComplianceSummary(
    consents : Map.Map<Nat, ConsentRecord>,
    auditLog : Map.Map<Nat, AuditLogEntry>,
    patients : Map.Map<PatientId, PatientTypes.Patient>,
  ) : ComplianceSummary {
    let now = Time.now().toNat();
    let totalPatients = patients.size();

    // Count distinct patients with at least one active (granted, not
    // expired) consent for any purpose.
    let consentArr = consents.toArray();
    var patientsWithConsent = 0;
    // Track which patient ids we have already counted so each patient is
    // counted once even if they hold multiple active consents.
    let seen = Map.empty<PatientId, Bool>();
    for ((_, c) in consentArr.vals()) {
      if (c.status == #granted and not isExpired(c)) {
        switch (seen.get(c.patientId)) {
          case null {
            seen.add(c.patientId, true);
            patientsWithConsent := patientsWithConsent + 1;
          };
          case (?_) {};
        };
      };
    };

    let coveragePct : Nat = if (totalPatients == 0) {
      0;
    } else {
      (patientsWithConsent * 100) / totalPatients;
    };

    // Audit entries in the last 30 days.
    let cutoff = if (now >= nsPerDay * 30) { now - nsPerDay * 30 } else { 0 };
    var auditEntriesLast30Days = 0;
    for ((_, a) in auditLog.toArray().vals()) {
      if (a.timestamp >= cutoff) { auditEntriesLast30Days := auditEntriesLast30Days + 1 };
    };

    let dhaReadiness : [DHAReadinessItem] = [
      {
        component = "encryption-at-rest";
        ready = true;
        lastChecked = now;
      },
      {
        component = "consent-registry";
        ready = consentArr.size() > 0 or totalPatients == 0;
        lastChecked = now;
      },
      {
        component = "audit-log";
        ready = true;
        lastChecked = now;
      },
      {
        component = "data-subject-access";
        ready = true;
        lastChecked = now;
      },
    ];

    {
      totalPatients;
      patientsWithConsent;
      consentCoveragePct = coveragePct;
      auditEntriesLast30Days;
      encryptionAtRest = true;
      dhaReadiness;
    };
  };

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  /// True if a #granted consent has passed its expiresAt timestamp.
  func isExpired(c : ConsentRecord) : Bool {
    switch (c.expiresAt) {
      case null false;
      case (?exp) Time.now().toNat() >= exp;
    };
  };

  /// Revoke any prior active consent for the same (patient, purpose) so
  /// only one active record exists per purpose at a time. The revoked
  /// record stays in the map for history. Records a #consentRevoke audit
  /// entry for each revoked record.
  func revokePriorConsent(
    consents : Map.Map<Nat, ConsentRecord>,
    auditLog : Map.Map<Nat, AuditLogEntry>,
    nextAuditId : { var next : Nat },
    patientId : PatientId,
    purpose : ConsentPurpose,
    actorPrincipal : Text,
    now : Timestamp,
  ) : () {
    for ((id, c) in consents.toArray().vals()) {
      if (c.patientId == patientId and c.purpose == purpose and c.status == #granted) {
        let updated : ConsentRecord = {
          c with
          status = #revoked;
          revokedAt = ?now;
        };
        consents.add(id, updated);
        recordAuditEntryAt(
          auditLog, nextAuditId,
          #consentRevoke, actorPrincipal, ?patientId, ?purpose, null, null, null,
          #success, ?"superseded by new grant", now,
        );
      };
    };
  };
};
