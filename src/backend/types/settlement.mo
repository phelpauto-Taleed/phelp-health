// Settlement domain types.
//
// Models value movement against the ICRC-2 token standard so the platform
// has a single settlement interface in front of all deposits, pulls,
// payouts, top-ups, and allowances. Custody and signing stay native
// (canister / Internet Identity) — there is no Web2 key-broker in the
// value path. Settlements are triggered by auditable domain events
// (care events, allowance grants, pool top-ups), not manual admin
// button clicks.
//
// Settlement transaction references follow the existing zero-padded
// convention: `STX-XXXXXX` where `XXXXXX` is a 6-digit zero-padded id.
//
// The ICRC-2 actor interface the settlement layer calls is declared in
// types/icrc2-ledger.mo; this module only defines the settlement domain
// record types and the readiness checklist that tracks whether the
// single settlement interface, ICRC-2 flows, ICRC-2 accounts, on-chain
// identity, auditable pool, and absence of a Web2 key-broker are all
// in place.

import Common "common";

module Settlement {
  /// Timestamp in nanoseconds since epoch (re-exported for convenience).
  public type Timestamp = Common.Timestamp;

  /// Unique identifier for a settlement transaction.
  public type SettlementTransactionId = Nat;

  /// Unique identifier for an allowance record.
  public type AllowanceId = Nat;

  /// Zero-padded human-readable reference for a settlement transaction:
  /// `STX-XXXXXX`.
  public type TransactionReference = Text;

  /// ICRC-2 standard account: owner principal plus an optional subaccount
  /// blob. This is the account shape the settlement layer uses for every
  /// value movement, mirroring the ICRC-1/ICRC-2 `Account` type declared
  /// in types/icrc2-ledger.mo.
  public type SettlementAccount = {
    owner : Principal;
    subaccount : ?Blob;
  };

  /// The kind of value movement a settlement transaction records. Every
  /// movement goes through the single settlement interface.
  public type OperationType = {
    #deposit; // funds in from a member / external source
    #pull; // spender pulls against an active allowance
    #payOut; // pay out to a provider for a care event
    #topUp; // top up a hospital pool against a rule
    #allowanceGrant; // owner grants an allowance to a spender
    #allowanceRevoke; // owner revokes an allowance
  };

  /// Outcome of a settlement transaction. `#pending` is used while an
  /// ICRC-2 transfer_from / approve / transfer is in flight.
  public type SettlementOutcome = {
    #success;
    #failed;
    #pending;
  };

  /// A single settlement transaction. Every field-movement on the
  /// platform is recorded as one of these so the pool is fully auditable.
  public type SettlementTransaction = {
    id : SettlementTransactionId;
    reference : TransactionReference;
    operationType : OperationType;
    fromAccount : SettlementAccount;
    toAccount : SettlementAccount;
    amountKES : Nat;
    /// Reference to the care event that triggered this movement, when
    /// applicable (e.g. a hospitalization id, evacuation code, claim
    /// reference). Null for pure allowance grants/revokes.
    careEventRef : ?Text;
    /// Reference to the originating domain record, when applicable
    /// (e.g. an allowance id, a top-up rule id).
    domainRef : ?Text;
    actorPrincipal : Principal;
    timestamp : Timestamp;
    outcome : SettlementOutcome;
  };

  /// Schedule for an allowance. `#oneTime` is a single-use allowance;
  /// `#weekly` / `#monthly` are recurring schedules. Auto-renewal and
  /// expiry notifications are out of scope for this build.
  public type AllowanceSchedule = {
    #weekly;
    #monthly;
    #oneTime;
  };

  /// Status of an allowance record.
  public type AllowanceStatus = {
    #active;
    #revoked;
    #lapsed;
  };

  /// An ICRC-2-style allowance: the owner authorizes a spender to pull
  /// up to `amountKES` on the given schedule. The spender pulls via the
  /// single settlement interface's `pull` operation.
  public type AllowanceRecord = {
    id : AllowanceId;
    owner : Principal;
    spender : Principal;
    amountKES : Nat;
    schedule : AllowanceSchedule;
    /// Next timestamp at which a recurring pull may occur. Null for
    /// `#oneTime` allowances or before the first pull window opens.
    nextPullAt : ?Timestamp;
    status : AllowanceStatus;
    createdAt : Timestamp;
    revokedAt : ?Timestamp;
  };

  /// Aggregate reserve summary for the settlement pool. The pool is the
  /// single auditable counter in front of all value movement.
  public type PoolReserveSummary = {
    totalContributedKES : Nat;
    totalPaidOutKES : Nat;
    totalToppedUpKES : Nat;
    currentBalanceKES : Nat;
    lastUpdated : Timestamp;
  };

  /// The asset backing the settlement layer. `#placeholder` is the
  /// pre-stablecoin state; `#stablecoin` is the live ICRC-2 ledger.
  /// Stablecoin SDK integration and live swap are out of scope for this
  /// build — `ready` flips to true only when the ledger canister id is
  /// configured and ICRC-2 flows are enabled.
  public type SettlementAssetType = {
    #placeholder;
    #stablecoin;
  };

  public type SettlementAssetStatus = {
    assetType : SettlementAssetType;
    ledgerCanisterId : ?Text;
    icrc2Enabled : Bool;
    ready : Bool;
  };

  /// Readiness checklist tracking whether the settlement architecture
  /// is complete. Each flag maps to a user-instruction principle:
  /// single settlement interface, ICRC-2 flows, ICRC-2 accounts,
  /// on-chain identity, auditable pool, no Web2 key-broker.
  public type SettlementReadinessChecklist = {
    singleInterface : Bool;
    icrc2Flows : Bool;
    icrc2Accounts : Bool;
    identityOnChain : Bool;
    poolAuditable : Bool;
    noWeb2KeyBroker : Bool;
  };

  /// Generic Result alias local to the settlement domain.
  public type Result<T> = Common.Result<T, Common.Error>;
};
