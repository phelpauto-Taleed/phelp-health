// Settlement API mixin — exposes the settlement domain as public shared
// funcs.
//
// Authorization model: the settlement interface is the single seam in
// front of all value movement. Per the product spec, staff are modeled
// as #admin in this platform's role system, so value-movement endpoints
// (deposit, pull, requestAllowance, payOut, topUp) enforce
// AccessControl.isAdmin. Read-only endpoints (settlementBalance,
// poolBalance, settlementTransactionHistory,
// listAllSettlementTransactions, getAllowanceStatus,
// getSettlementAssetStatus, getSettlementReadinessChecklist) are also
// staff/admin-only because settlement data is financial PHI.
//
// Each endpoint delegates to lib/settlement.mo, passing the shared stable
// state slices (transactions, allowances, pool, asset status, ledger
// handle) injected from main.mo. The ledger handle is a transient
// ?Icrc2Ledger.Ledger rebuilt on every restart; it is null in placeholder
// mode and the lib simulates the token movement in-memory.

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import SettlementTypes "../types/settlement";
import Icrc2Ledger "../types/icrc2-ledger";
import SettlementLib "../lib/settlement";

mixin (
  settlementTransactions : Map.Map<Nat, SettlementTypes.SettlementTransaction>,
  nextSettlementTransactionId : { var next : Nat },
  settlementAllowances : Map.Map<Nat, SettlementTypes.AllowanceRecord>,
  nextSettlementAllowanceId : { var next : Nat },
  settlementPool : {
    var totalContributedKES : Nat;
    var totalPaidOutKES : Nat;
    var totalToppedUpKES : Nat;
    var currentBalanceKES : Nat;
    var lastUpdated : Nat;
  },
  settlementAssetStatus : {
    var assetType : SettlementTypes.SettlementAssetType;
    var ledgerCanisterId : ?Text;
    var icrc2Enabled : Bool;
    var ready : Bool;
  },
  settlementLedger : ?Icrc2Ledger.Ledger,
  accessControlState : AccessControl.AccessControlState,
) {
  /// Deposit funds into a settlement account. Staff/admin-only.
  public shared ({ caller }) func deposit(
    account : SettlementTypes.SettlementAccount,
    amount : Nat,
    domainRef : ?Text,
  ) : async SettlementTypes.Result<SettlementTypes.SettlementTransaction> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("deposit: staff/admin only");
    };
    await SettlementLib.deposit(
      settlementTransactions, nextSettlementTransactionId,
      settlementPool, settlementLedger,
      account, amount, domainRef, caller,
    );
  };

  /// Pull funds from an owner account via an active ICRC-2 allowance.
  /// Staff/admin-only.
  public shared ({ caller }) func pull(
    account : SettlementTypes.SettlementAccount,
    amount : Nat,
    allowanceRef : Text,
    domainRef : ?Text,
  ) : async SettlementTypes.Result<SettlementTypes.SettlementTransaction> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("pull: staff/admin only");
    };
    await SettlementLib.pull(
      settlementTransactions, nextSettlementTransactionId,
      settlementAllowances, settlementPool, settlementLedger,
      account, amount, allowanceRef, domainRef, caller,
    );
  };

  /// Request (grant) an ICRC-2 allowance from an owner to a spender.
  /// Staff/admin-only.
  public shared ({ caller }) func requestAllowance(
    owner : Principal,
    spender : Principal,
    amount : Nat,
    schedule : SettlementTypes.AllowanceSchedule,
  ) : async SettlementTypes.Result<SettlementTypes.AllowanceRecord> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("requestAllowance: staff/admin only");
    };
    await SettlementLib.requestAllowance(
      settlementTransactions, nextSettlementTransactionId,
      settlementAllowances, nextSettlementAllowanceId,
      settlementLedger, owner, spender, amount, schedule, caller,
    );
  };

  /// Pay out funds to a provider account for a care event.
  /// Staff/admin-only.
  public shared ({ caller }) func payOut(
    providerAccount : SettlementTypes.SettlementAccount,
    amount : Nat,
    careEventRef : Text,
  ) : async SettlementTypes.Result<SettlementTypes.SettlementTransaction> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("payOut: staff/admin only");
    };
    await SettlementLib.payOut(
      settlementTransactions, nextSettlementTransactionId,
      settlementPool, settlementLedger,
      providerAccount, amount, careEventRef, caller,
    );
  };

  /// Top up a hospital pool account against a rule. Staff/admin-only.
  public shared ({ caller }) func topUp(
    hospitalAccount : SettlementTypes.SettlementAccount,
    amount : Nat,
    memberRef : Text,
    ruleRef : Text,
  ) : async SettlementTypes.Result<SettlementTypes.SettlementTransaction> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("topUp: staff/admin only");
    };
    await SettlementLib.topUp(
      settlementTransactions, nextSettlementTransactionId,
      settlementPool, settlementLedger,
      hospitalAccount, amount, memberRef, ruleRef, caller,
    );
  };

  /// Read the ICRC-1 balance for a settlement account. Staff/admin-only.
  public shared ({ caller }) func settlementBalance(
    account : SettlementTypes.SettlementAccount,
  ) : async Nat {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("settlementBalance: staff/admin only");
    };
    await SettlementLib.balance(settlementLedger, account);
  };

  /// Read the aggregate pool reserve summary. Staff/admin-only.
  public shared ({ caller }) func poolBalance() : async SettlementTypes.PoolReserveSummary {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("poolBalance: staff/admin only");
    };
    SettlementLib.poolBalance(settlementPool);
  };

  /// Return the transaction history for a settlement account.
  /// Staff/admin-only.
  public shared ({ caller }) func settlementTransactionHistory(
    account : SettlementTypes.SettlementAccount,
  ) : async [SettlementTypes.SettlementTransaction] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("settlementTransactionHistory: staff/admin only");
    };
    SettlementLib.transactionHistory(settlementTransactions, account);
  };

  /// Return the most recent settlement transactions across all
  /// accounts, limited to `limit` rows. Staff/admin-only.
  public shared ({ caller }) func listAllSettlementTransactions(
    limit : Nat,
  ) : async [SettlementTypes.SettlementTransaction] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listAllSettlementTransactions: staff/admin only");
    };
    SettlementLib.listAllSettlementTransactions(settlementTransactions, limit);
  };

  /// Return all allowance records for an owner. Staff/admin-only.
  public shared ({ caller }) func getAllowanceStatus(
    owner : Principal,
  ) : async [SettlementTypes.AllowanceRecord] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getAllowanceStatus: staff/admin only");
    };
    SettlementLib.getAllowanceStatus(settlementAllowances, owner);
  };

  /// Return the current settlement asset status. Staff/admin-only.
  public shared ({ caller }) func getSettlementAssetStatus() : async SettlementTypes.SettlementAssetStatus {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getSettlementAssetStatus: staff/admin only");
    };
    SettlementLib.getSettlementAssetStatus(settlementAssetStatus);
  };

  /// Return the settlement readiness checklist. Staff/admin-only.
  public shared ({ caller }) func getSettlementReadinessChecklist() : async SettlementTypes.SettlementReadinessChecklist {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getSettlementReadinessChecklist: staff/admin only");
    };
    SettlementLib.getReadinessChecklist(settlementAssetStatus);
  };
};
