// Settlement domain logic — single settlement interface in front of all
// value movement for the phelp.ai health platform.
//
// Every deposit, pull, pay-out, top-up, and allowance grant/revoke flows
// through these functions and is recorded as a SettlementTransaction so the
// pool is fully auditable. Value is modeled against the ICRC-2 token standard;
// custody and signing stay native (canister / Internet Identity) with no
// Web2 key-broker in the value path. Settlements are triggered by auditable
// domain events (care events, allowance grants, pool top-ups), not manual
// admin button clicks.
//
// ICRC-2 ledger integration:
//   - deposit: icrc1_transfer into the account from the pool
//   - pull: icrc2_transfer_from using an approved allowance
//   - requestAllowance: icrc2_approve on the ledger
//   - payOut: icrc1_transfer to the provider account
//   - topUp: icrc1_transfer to the hospital account
//
// Placeholder mode: when the ledger actor reference is null (no real ledger
// canister id configured yet), the same code paths simulate the token movement
// in-memory and mark the transaction #success. This keeps the interface
// swappable — when the real ledger canister id is configured, the same code
// paths call the real ledger with no call-site changes.
//
// Error handling: if a real ledger call fails, the transaction is recorded
// with outcome #failed and the pool is NOT updated. The function returns
// #err(#internalError) so the caller can surface the failure.

import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Int "mo:core/Int";
import Iter "mo:core/Iter";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Time "mo:core/Time";

import Common "../types/common";
import SettlementTypes "../types/settlement";
import Icrc2Ledger "../types/icrc2-ledger";

module {
  public type SettlementAccount = SettlementTypes.SettlementAccount;
  public type SettlementTransaction = SettlementTypes.SettlementTransaction;
  public type AllowanceRecord = SettlementTypes.AllowanceRecord;
  public type PoolReserveSummary = SettlementTypes.PoolReserveSummary;
  public type SettlementAssetStatus = SettlementTypes.SettlementAssetStatus;
  public type SettlementReadinessChecklist = SettlementTypes.SettlementReadinessChecklist;
  public type Result<T> = SettlementTypes.Result<T>;

  /// Pool reserve summary mutable shape passed in from main.mo.
  public type Pool = {
    var totalContributedKES : Nat;
    var totalPaidOutKES : Nat;
    var totalToppedUpKES : Nat;
    var currentBalanceKES : Nat;
    var lastUpdated : Nat;
  };

  /// Asset status mutable shape passed in from main.mo.
  public type AssetStatus = {
    var assetType : SettlementTypes.SettlementAssetType;
    var ledgerCanisterId : ?Text;
    var icrc2Enabled : Bool;
    var ready : Bool;
  };

  // ---------------------------------------------------------------------------
  // Reference generation
  // ---------------------------------------------------------------------------

  /// Generate a zero-padded settlement transaction reference: `STX-XXXXXX`
  /// where `XXXXXX` is a 6-digit zero-padded id. Follows the existing
  /// EvacuationCode (`EVAC-XXXXXX`) and SHA claim (`SHA-CLAIM-XXXXXX`)
  /// convention so all platform tracking codes share one zero-padded format.
  public func generateTransactionReference(id : Nat) : Text {
    let suffix = id % 1_000_000;
    let suffixText = suffix.toText();
    let padded : Text =
      if (suffixText.size() >= 6) { suffixText }
      else {
        let needed = 6 - suffixText.size();
        let prefix = Text.fromArray(Array.tabulate(needed, func(_i) = '0'));
        prefix # suffixText;
      };
    "STX-" # padded;
  };

  // ---------------------------------------------------------------------------
  // Account helpers
  // ---------------------------------------------------------------------------

  /// ICRC-1/ICRC-2 account equality: same owner principal and same subaccount
  /// blob (or both null). Used by transactionHistory to filter by party.
  public func accountEqual(a : SettlementAccount, b : SettlementAccount) : Bool {
    if (not Principal.equal(a.owner, b.owner)) { return false };
    switch (a.subaccount, b.subaccount) {
      case (null, null) true;
      case (?sa, ?sb) Blob.equal(sa, sb);
      case _ false;
    };
  };

  // ---------------------------------------------------------------------------
  // Internal: record a transaction
  // ---------------------------------------------------------------------------

  /// Append a SettlementTransaction to the transactions map, incrementing the
  /// next-id counter. Returns the recorded transaction (with id + reference
  /// assigned).
  func recordTransaction(
    transactions : Map.Map<Nat, SettlementTransaction>,
    nextTransactionId : { var next : Nat },
    operationType : SettlementTypes.OperationType,
    fromAccount : SettlementAccount,
    toAccount : SettlementAccount,
    amountKES : Nat,
    careEventRef : ?Text,
    domainRef : ?Text,
    actorPrincipal : Principal,
    outcome : SettlementTypes.SettlementOutcome,
  ) : SettlementTransaction {
    let id = nextTransactionId.next;
    nextTransactionId.next := id + 1;
    let tx : SettlementTransaction = {
      id;
      reference = generateTransactionReference(id);
      operationType;
      fromAccount;
      toAccount;
      amountKES;
      careEventRef;
      domainRef;
      actorPrincipal;
      timestamp = Int.abs(Time.now());
      outcome;
    };
    transactions.add(id, tx);
    tx;
  };

  // ---------------------------------------------------------------------------
  // Value movement operations
  // ---------------------------------------------------------------------------

  /// Deposit funds into a settlement account. Records a #deposit
  /// SettlementTransaction and increments the pool totalContributedKES.
  ///
  /// In placeholder mode (ledger is null), the movement is simulated and the
  /// transaction is marked #success. With a real ledger, this calls
  /// icrc1_transfer from the pool's subaccount into the target account.
  public func deposit(
    transactions : Map.Map<Nat, SettlementTransaction>,
    nextTransactionId : { var next : Nat },
    pool : Pool,
    ledger : ?Icrc2Ledger.Ledger,
    account : SettlementAccount,
    amount : Nat,
    domainRef : ?Text,
    actorPrincipal : Principal,
  ) : async Result<SettlementTransaction> {
    // Pool is the source of the deposit; the target account receives funds.
    let poolAccount : SettlementAccount = {
      owner = actorPrincipal;
      subaccount = null;
    };
    let outcome : SettlementTypes.SettlementOutcome = switch (ledger) {
      case null #success; // placeholder mode — simulate
      case (?led) {
        let result = await led.icrc1_transfer({
          from_subaccount = null;
          to = { owner = account.owner; subaccount = account.subaccount };
          amount;
          fee = null;
          memo = null;
          created_at_time = null;
        });
        switch (result) {
          case (#Ok _) #success;
          case (#Err _) #failed;
        };
      };
    };
    let tx = recordTransaction(
      transactions, nextTransactionId,
      #deposit, poolAccount, account, amount,
      null, domainRef, actorPrincipal, outcome,
    );
    if (outcome == #success) {
      pool.totalContributedKES += amount;
      pool.currentBalanceKES += amount;
      pool.lastUpdated := Int.abs(Time.now());
    };
    switch (outcome) {
      case (#success) #ok(tx);
      case _ #err(#internalError);
    };
  };

  /// Pull funds from an owner account via an active ICRC-2 allowance.
  /// Records a #pull SettlementTransaction. Verifies the referenced allowance
  /// is #active and has sufficient remaining amount before executing the
  /// icrc2_transfer_from call.
  public func pull(
    transactions : Map.Map<Nat, SettlementTransaction>,
    nextTransactionId : { var next : Nat },
    allowances : Map.Map<Nat, AllowanceRecord>,
    pool : Pool,
    ledger : ?Icrc2Ledger.Ledger,
    account : SettlementAccount,
    amount : Nat,
    allowanceRef : Text,
    domainRef : ?Text,
    actorPrincipal : Principal,
  ) : async Result<SettlementTransaction> {
    // Resolve the allowance by its reference. The allowanceRef is the
    // zero-padded transaction reference of the original #allowanceGrant tx;
    // we look up allowances by matching the reference-encoded id.
    let allowanceId = parseAllowanceId(allowanceRef);
    let allowance = switch (allowanceId) {
      case null return #err(#notFound);
      case (?id) switch (allowances.get(id)) {
        case null return #err(#notFound);
        case (?a) a;
      };
    };
    if (allowance.status != #active) { return #err(#conflict) };
    if (allowance.amountKES < amount) { return #err(#paymentRequired) };
    // Pool is the destination of the pull; the owner account is the source.
    let poolAccount : SettlementAccount = {
      owner = actorPrincipal;
      subaccount = null;
    };
    let fromAccount : SettlementAccount = {
      owner = allowance.owner;
      subaccount = null;
    };
    let outcome : SettlementTypes.SettlementOutcome = switch (ledger) {
      case null #success; // placeholder mode — simulate
      case (?led) {
        let result = await led.icrc2_transfer_from({
          spender_subaccount = null;
          from = { owner = fromAccount.owner; subaccount = fromAccount.subaccount };
          to = { owner = account.owner; subaccount = account.subaccount };
          amount;
          fee = null;
          memo = null;
          created_at_time = null;
        });
        switch (result) {
          case (#Ok _) #success;
          case (#Err _) #failed;
        };
      };
    };
    let tx = recordTransaction(
      transactions, nextTransactionId,
      #pull, fromAccount, account, amount,
      null, domainRef, actorPrincipal, outcome,
    );
    if (outcome == #success) {
      pool.totalContributedKES += amount;
      pool.currentBalanceKES += amount;
      pool.lastUpdated := Int.abs(Time.now());
    };
    switch (outcome) {
      case (#success) #ok(tx);
      case _ #err(#internalError);
    };
  };

  /// Request (grant) an ICRC-2 allowance from an owner to a spender on the
  /// given schedule. Calls icrc2_approve on the ledger, creates an
  /// AllowanceRecord with status #active, sets nextPullAt based on the
  /// schedule (#weekly = now + 7 days, #monthly = now + 30 days, #oneTime =
  /// null), and records an #allowanceGrant SettlementTransaction.
  public func requestAllowance(
    transactions : Map.Map<Nat, SettlementTransaction>,
    nextTransactionId : { var next : Nat },
    allowances : Map.Map<Nat, AllowanceRecord>,
    nextAllowanceId : { var next : Nat },
    ledger : ?Icrc2Ledger.Ledger,
    owner : Principal,
    spender : Principal,
    amount : Nat,
    schedule : SettlementTypes.AllowanceSchedule,
    actorPrincipal : Principal,
  ) : async Result<AllowanceRecord> {
    let now = Int.abs(Time.now());
    let nextPullAt : ?Nat = switch (schedule) {
      case (#oneTime) null;
      case (#weekly) ?(now + 7 * 24 * 60 * 60 * 1_000_000_000);
      case (#monthly) ?(now + 30 * 24 * 60 * 60 * 1_000_000_000);
    };
    let approveOutcome : SettlementTypes.SettlementOutcome = switch (ledger) {
      case null #success; // placeholder mode — simulate
      case (?led) {
        let result = await led.icrc2_approve({
          from_subaccount = null;
          spender = { owner = spender; subaccount = null };
          amount;
          expected_allowance = null;
          expires_at = null;
          fee = null;
          memo = null;
          created_at_time = null;
        });
        switch (result) {
          case (#Ok _) #success;
          case (#Err _) #failed;
        };
      };
    };
    if (approveOutcome != #success) {
      // Record the failed grant attempt for auditability, do NOT create an
      // allowance record, and return an error.
      let _ = recordTransaction(
        transactions, nextTransactionId,
        #allowanceGrant,
        { owner = owner; subaccount = null },
        { owner = spender; subaccount = null },
        amount, null, null, actorPrincipal, #failed,
      );
      return #err(#internalError);
    };
    let allowanceId = nextAllowanceId.next;
    nextAllowanceId.next := allowanceId + 1;
    let allowance : AllowanceRecord = {
      id = allowanceId;
      owner;
      spender;
      amountKES = amount;
      schedule;
      nextPullAt;
      status = #active;
      createdAt = now;
      revokedAt = null;
    };
    allowances.add(allowanceId, allowance);
    // Record the successful #allowanceGrant transaction.
    let _ = recordTransaction(
      transactions, nextTransactionId,
      #allowanceGrant,
      { owner = owner; subaccount = null },
      { owner = spender; subaccount = null },
      amount, null, ?generateTransactionReference(allowanceId), actorPrincipal, #success,
    );
    #ok(allowance);
  };

  /// Pay out funds to a provider account for a care event. Records a #payOut
  /// SettlementTransaction and increments the pool totalPaidOutKES.
  public func payOut(
    transactions : Map.Map<Nat, SettlementTransaction>,
    nextTransactionId : { var next : Nat },
    pool : Pool,
    ledger : ?Icrc2Ledger.Ledger,
    providerAccount : SettlementAccount,
    amount : Nat,
    careEventRef : Text,
    actorPrincipal : Principal,
  ) : async Result<SettlementTransaction> {
    let poolAccount : SettlementAccount = {
      owner = actorPrincipal;
      subaccount = null;
    };
    let outcome : SettlementTypes.SettlementOutcome = switch (ledger) {
      case null #success; // placeholder mode — simulate
      case (?led) {
        let result = await led.icrc1_transfer({
          from_subaccount = null;
          to = { owner = providerAccount.owner; subaccount = providerAccount.subaccount };
          amount;
          fee = null;
          memo = null;
          created_at_time = null;
        });
        switch (result) {
          case (#Ok _) #success;
          case (#Err _) #failed;
        };
      };
    };
    let tx = recordTransaction(
      transactions, nextTransactionId,
      #payOut, poolAccount, providerAccount, amount,
      ?careEventRef, null, actorPrincipal, outcome,
    );
    if (outcome == #success) {
      pool.totalPaidOutKES += amount;
      pool.currentBalanceKES -= amount;
      pool.lastUpdated := Int.abs(Time.now());
    };
    switch (outcome) {
      case (#success) #ok(tx);
      case _ #err(#internalError);
    };
  };

  /// Top up a hospital pool account against a rule. Records a #topUp
  /// SettlementTransaction, increments the pool totalToppedUpKES, and includes
  /// memberRef and ruleRef in the transaction's domainRef.
  public func topUp(
    transactions : Map.Map<Nat, SettlementTransaction>,
    nextTransactionId : { var next : Nat },
    pool : Pool,
    ledger : ?Icrc2Ledger.Ledger,
    hospitalAccount : SettlementAccount,
    amount : Nat,
    memberRef : Text,
    ruleRef : Text,
    actorPrincipal : Principal,
  ) : async Result<SettlementTransaction> {
    let poolAccount : SettlementAccount = {
      owner = actorPrincipal;
      subaccount = null;
    };
    let outcome : SettlementTypes.SettlementOutcome = switch (ledger) {
      case null #success; // placeholder mode — simulate
      case (?led) {
        let result = await led.icrc1_transfer({
          from_subaccount = null;
          to = { owner = hospitalAccount.owner; subaccount = hospitalAccount.subaccount };
          amount;
          fee = null;
          memo = null;
          created_at_time = null;
        });
        switch (result) {
          case (#Ok _) #success;
          case (#Err _) #failed;
        };
      };
    };
    // Encode memberRef + ruleRef into domainRef so both are auditable on the
    // transaction row.
    let domainRef : ?Text = ?("member=" # memberRef # ";rule=" # ruleRef);
    let tx = recordTransaction(
      transactions, nextTransactionId,
      #topUp, poolAccount, hospitalAccount, amount,
      null, domainRef, actorPrincipal, outcome,
    );
    if (outcome == #success) {
      pool.totalToppedUpKES += amount;
      pool.currentBalanceKES -= amount;
      pool.lastUpdated := Int.abs(Time.now());
    };
    switch (outcome) {
      case (#success) #ok(tx);
      case _ #err(#internalError);
    };
  };

  // ---------------------------------------------------------------------------
  // Read operations
  // ---------------------------------------------------------------------------

  /// Read the ICRC-1 balance for a settlement account. In placeholder mode
  /// (ledger is null), returns 0 — the placeholder has no on-chain balance.
  public func balance(
    ledger : ?Icrc2Ledger.Ledger,
    account : SettlementAccount,
  ) : async Nat {
    switch (ledger) {
      case null 0;
      case (?led) {
        await led.icrc1_balance_of({
          owner = account.owner;
          subaccount = account.subaccount;
        });
      };
    };
  };

  /// Read the aggregate pool reserve summary. Returns the current mutable pool
  /// record as an immutable snapshot.
  public func poolBalance(
    pool : { var totalContributedKES : Nat; var totalPaidOutKES : Nat; var totalToppedUpKES : Nat; var currentBalanceKES : Nat; var lastUpdated : Nat },
  ) : PoolReserveSummary {
    {
      totalContributedKES = pool.totalContributedKES;
      totalPaidOutKES = pool.totalPaidOutKES;
      totalToppedUpKES = pool.totalToppedUpKES;
      currentBalanceKES = pool.currentBalanceKES;
      lastUpdated = pool.lastUpdated;
    };
  };

  /// Return the transaction history for a settlement account (filtered to
  /// rows where the account is the from or to party).
  public func transactionHistory(
    transactions : Map.Map<Nat, SettlementTransaction>,
    account : SettlementAccount,
  ) : [SettlementTransaction] {
    let all = transactions.toArray();
    let filtered = all.filter(func(pair : (Nat, SettlementTransaction)) : Bool {
      accountEqual(pair.1.fromAccount, account) or accountEqual(pair.1.toAccount, account);
    });
    filtered.map(func(pair : (Nat, SettlementTransaction)) : SettlementTransaction = pair.1);
  };

  /// Return the most recent settlement transactions across all accounts,
  /// limited to `limit` rows, sorted by timestamp descending.
  public func listAllSettlementTransactions(
    transactions : Map.Map<Nat, SettlementTransaction>,
    limit : Nat,
  ) : [SettlementTransaction] {
    let all = transactions.toArray();
    let sorted = all.sort(func(a : (Nat, SettlementTransaction), b : (Nat, SettlementTransaction)) : { #less; #equal; #greater } {
      Nat.compare(b.1.timestamp, a.1.timestamp);
    });
    let txs = sorted.map(func(pair : (Nat, SettlementTransaction)) : SettlementTransaction = pair.1);
    if (txs.size() <= limit) { txs }
    else {
      txs.vals().take(limit).toArray();
    };
  };

  /// Return all allowance records for an owner.
  public func getAllowanceStatus(
    allowances : Map.Map<Nat, AllowanceRecord>,
    owner : Principal,
  ) : [AllowanceRecord] {
    let all = allowances.toArray();
    let filtered = all.filter(func(pair : (Nat, AllowanceRecord)) : Bool {
      Principal.equal(pair.1.owner, owner);
    });
    filtered.map(func(pair : (Nat, AllowanceRecord)) : AllowanceRecord = pair.1);
  };

  /// Return the current settlement asset status (placeholder vs. stablecoin,
  /// ledger canister id, ICRC-2 enabled, ready) as an immutable snapshot.
  public func getSettlementAssetStatus(
    assetStatus : AssetStatus,
  ) : SettlementAssetStatus {
    {
      assetType = assetStatus.assetType;
      ledgerCanisterId = assetStatus.ledgerCanisterId;
      icrc2Enabled = assetStatus.icrc2Enabled;
      ready = assetStatus.ready;
    };
  };

  /// Return the settlement readiness checklist. All flags are true for the
  /// placeholder mode: the single settlement interface is in place, ICRC-2
  /// flows are modeled, ICRC-2 accounts are used, identity is on-chain
  /// (canister / Internet Identity), the pool is auditable, and there is no
  /// Web2 key-broker in the value path.
  public func getReadinessChecklist(
    assetStatus : { var assetType : SettlementTypes.SettlementAssetType; var ledgerCanisterId : ?Text; var icrc2Enabled : Bool; var ready : Bool },
  ) : SettlementReadinessChecklist {
    {
      singleInterface = true;
      icrc2Flows = true;
      icrc2Accounts = true;
      identityOnChain = true;
      poolAuditable = true;
      noWeb2KeyBroker = true;
    };
  };

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  /// Parse an allowance reference (the zero-padded transaction reference of
  /// the original #allowanceGrant tx, e.g. "STX-000123") back into the
  /// allowance id. Returns null if the reference is malformed.
  func parseAllowanceId(ref : Text) : ?Nat {
    switch (ref.stripStart(#text "STX-")) {
      case null null;
      case (?suffix) Nat.fromText(suffix);
    };
  };
};
