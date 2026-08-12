// ICRC-2 ledger canister actor interface.
//
// Declares the ICRC-1 / ICRC-2 standard methods the settlement layer
// calls against the test ICRC-2 ledger canister. This module does NOT
// implement the ledger — it only declares the actor type so the
// settlement module can make typed inter-canister calls.
//
// Standard references:
//   ICRC-1: icrc1_balance_of, icrc1_transfer, icrc1_fee
//   ICRC-2: icrc2_approve, icrc2_transfer_from, icrc2_allowance
//
// The Account type is the ICRC standard { owner : Principal; subaccount :
// ?Blob } and is re-exported here so the settlement module can import a
// single canonical definition.

module Icrc2Ledger {
  /// ICRC-1 / ICRC-2 standard account.
  public type Account = {
    owner : Principal;
    subaccount : ?Blob;
  };

  /// ICRC-1 transfer arguments.
  public type TransferArgs = {
    from_subaccount : ?Blob;
    to : Account;
    amount : Nat;
    fee : ?Nat;
    memo : ?Blob;
    created_at_time : ?Nat64;
  };

  /// ICRC-1 transfer result.
  public type TransferResult = {
    #Ok : Nat;
    #Err : {
      #BadFee : { expected_fee : Nat };
      #BadBurn : { expected_burn : Nat };
      #InsufficientFunds : { balance : Nat };
      #TooOld;
      #CreatedInFuture : { ledger_time : Nat64 };
      #Duplicate : { duplicate_of : Nat };
      #TemporarilyUnavailable;
      #GenericError : { error_code : Nat; message : Text };
    };
  };

  /// ICRC-2 approve arguments.
  public type ApproveArgs = {
    from_subaccount : ?Blob;
    spender : Account;
    amount : Nat;
    expected_allowance : ?Nat;
    expires_at : ?Nat64;
    fee : ?Nat;
    memo : ?Blob;
    created_at_time : ?Nat64;
  };

  /// ICRC-2 approve result.
  public type ApproveResult = {
    #Ok : Nat;
    #Err : {
      #BadFee : { expected_fee : Nat };
      #InsufficientFunds : { balance : Nat };
      #AllowanceChanged : { current_allowance : Nat };
      #Expired : { ledger_time : Nat64 };
      #TooOld;
      #CreatedInFuture : { ledger_time : Nat64 };
      #Duplicate : { duplicate_of : Nat };
      #TemporarilyUnavailable;
      #GenericError : { error_code : Nat; message : Text };
    };
  };

  /// ICRC-2 transfer_from arguments.
  public type TransferFromArgs = {
    spender_subaccount : ?Blob;
    from : Account;
    to : Account;
    amount : Nat;
    fee : ?Nat;
    memo : ?Blob;
    created_at_time : ?Nat64;
  };

  /// ICRC-2 transfer_from result (same shape as ICRC-1 transfer result).
  public type TransferFromResult = TransferResult;

  /// ICRC-2 allowance arguments.
  public type AllowanceArgs = {
    account : Account;
    spender : Account;
  };

  /// ICRC-2 allowance result.
  public type Allowance = {
    allowance : Nat;
    expires_at : ?Nat64;
  };

  /// Actor interface for the test ICRC-2 ledger canister. The settlement
  /// module holds a value of this type (obtained via actor reference) and
  /// calls these methods to move value through the single settlement
  /// interface.
  public type Ledger = actor {
    icrc1_balance_of : (account : Account) -> async Nat;
    icrc1_transfer : (args : TransferArgs) -> async TransferResult;
    icrc1_fee : () -> async Nat;
    icrc2_approve : (args : ApproveArgs) -> async ApproveResult;
    icrc2_transfer_from : (args : TransferFromArgs) -> async TransferFromResult;
    icrc2_allowance : (args : AllowanceArgs) -> async Allowance;
  };
};
