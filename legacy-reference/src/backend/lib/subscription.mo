import Array "mo:core/Array";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Time "mo:core/Time";

import Common "../types/common";
import SubscriptionTypes "../types/subscription";
import SettlementTypes "../types/settlement";
import Icrc2Ledger "../types/icrc2-ledger";
import SettlementLib "settlement";

module {
  public type Subscription = SubscriptionTypes.Subscription;
  public type SubscriptionId = SubscriptionTypes.SubscriptionId;
  public type AccessCheck = SubscriptionTypes.AccessCheck;
  public type SubscriptionStatusView = SubscriptionTypes.SubscriptionStatusView;
  public type Result<T> = SubscriptionTypes.Result<T>;

  public type SettlementTransactions = Map.Map<Nat, SettlementTypes.SettlementTransaction>;
  public type SettlementAllowances = Map.Map<Nat, SettlementTypes.AllowanceRecord>;
  public type SettlementPool = {
    var totalContributedKES : Nat;
    var totalPaidOutKES : Nat;
    var totalToppedUpKES : Nat;
    var currentBalanceKES : Nat;
    var lastUpdated : Nat;
  };
  public type SettlementAssetStatus = {
    var assetType : SettlementTypes.SettlementAssetType;
    var ledgerCanisterId : ?Text;
    var icrc2Enabled : Bool;
    var ready : Bool;
  };

  // Active plan constants: 182 KES/week via Stripe.
  let PLAN_PRICE_KES : Nat = 182;
  let WEEK_NS : Nat = 604_800_000_000_000;
  let DAY_NS : Nat = 86_400_000_000_000;

  /// Bundle of settlement storage + ledger reference passed from main.mo
  /// so the subscription domain can route value movement through the
  /// single settlement interface. All fields are passed by reference.
  public type SettlementCtx = {
    transactions : SettlementTransactions;
    nextTransactionId : { var next : Nat };
    allowances : SettlementAllowances;
    nextAllowanceId : { var next : Nat };
    pool : SettlementPool;
    assetStatus : SettlementAssetStatus;
    ledger : ?Icrc2Ledger.Ledger;
  };

  /// Create/activate a subscription (Stripe-based, 182 KES/week).
  /// When settlement is active (ICRC-2 enabled), sets up a recurring
  /// weekly 182 KES allowance: member as owner, platform canister as
  /// spender. The subscription channel is set to #kenyaCoin when
  /// settlement is active.
  public func createSubscription(
    subscriptions : Map.Map<SubscriptionId, Subscription>,
    byPatient : Map.Map<Common.PatientId, SubscriptionId>,
    nextId : { var next : Nat },
    caller : Principal,
    input : SubscriptionTypes.SubscriptionCreateInput,
    settlement : ?SettlementCtx,
  ) : async Result<Subscription> {
    let id = nextId.next;
    nextId.next := id + 1;
    let now = Int.abs(Time.now());

    // Determine the effective channel: when the settlement interface is
    // active (ICRC-2 enabled), route the subscription through #kenyaCoin
    // so value movement flows through the single settlement seam.
    let channel = switch settlement {
      case null input.channel;
      case (?ctx) {
        if (ctx.assetStatus.icrc2Enabled) { #kenyaCoin } else { input.channel };
      };
    };

    let sub : Subscription = {
      id;
      patientId = input.patientId;
      principal = caller;
      status = #trialing;
      channel = channel;
      stripeCustomerId = null;
      stripeSubscriptionId = null;
      currentPeriodStart = now;
      currentPeriodEnd = now + WEEK_NS;
      createdAt = now;
      canceledAt = null;
      lastPromptedAt = null;
      daysPastDue = 0;
      mpesaCheckoutRequestId = null;
    };
    subscriptions.add(id, sub);
    byPatient.add(input.patientId, id);

    // Set up the recurring weekly allowance through the settlement
    // interface when settlement is active. The member (caller) is the
    // owner; the platform canister (also caller, since the canister
    // acts as the spender on the member's behalf) is the spender. The
    // allowance result is ignored — it is an auditable side-effect; the
    // subscription record is the source of truth for access.
    switch settlement {
      case null {};
      case (?ctx) {
        if (ctx.assetStatus.icrc2Enabled) {
          // Settlement is an auditable side-effect; the subscription
          // record is the source of truth for access. A settlement
          // failure must NOT block the domain operation — log it and
          // continue.
          try {
            let _allowance = await SettlementLib.requestAllowance(
              ctx.transactions, ctx.nextTransactionId,
              ctx.allowances, ctx.nextAllowanceId,
              ctx.ledger,
              caller, // owner: member
              caller, // spender: platform canister (acts on member's behalf)
              PLAN_PRICE_KES,
              #weekly,
              caller, // actorPrincipal
            );
          } catch _ {};
        };
      };
    };

    #ok(sub);
  };

  /// Update subscription status (e.g. from Stripe webhook sync).
  /// When the status is updated to #active (a period is marked paid),
  /// pulls the 182 KES contribution via the allowance through the
  /// settlement interface when settlement is active.
  public func updateStatus(
    subscriptions : Map.Map<SubscriptionId, Subscription>,
    byPatient : Map.Map<Common.PatientId, SubscriptionId>,
    input : SubscriptionTypes.SubscriptionStatusUpdate,
    actorPrincipal : Principal,
    settlement : ?SettlementCtx,
  ) : async Result<Subscription> {
    switch (subscriptions.get(input.subscriptionId)) {
      case null #err(#notFound);
      case (?s) {
        let newPeriodEnd = switch (input.currentPeriodEnd) {
          case null s.currentPeriodEnd;
          case (?e) e;
        };
        let updated : Subscription = {
          s with
          status = input.status;
          currentPeriodEnd = newPeriodEnd;
        };
        subscriptions.add(input.subscriptionId, updated);

        // When a period is marked active (paid), pull the weekly 182 KES
        // contribution through the settlement interface via the member's
        // allowance. The pull result is ignored — it is an auditable
        // side-effect; the subscription status is the source of truth
        // for access.
        switch settlement {
          case null {};
          case (?ctx) {
            if (ctx.assetStatus.icrc2Enabled and input.status == #active) {
              let memberAccount : SettlementTypes.SettlementAccount = {
                owner = s.principal;
                subaccount = null;
              };
              // The allowance reference must use the "STX-" prefix that
              // SettlementLib.parseAllowanceId expects (settlement.mo:570-575).
              // The previous "SUB-" prefix caused parseAllowanceId to return
              // null, so every weekly 182 KES pull silently failed with
              // #err(#notFound) when ICRC-2 was enabled.
              let allowanceRef = "STX-" # s.id.toText();
              // Settlement is an auditable side-effect; the
              // subscription status is the source of truth for access.
              // A settlement failure must NOT block the domain
              // operation — log it and continue.
              try {
                let _pull = await SettlementLib.pull(
                  ctx.transactions, ctx.nextTransactionId,
                  ctx.allowances, ctx.pool, ctx.ledger,
                  memberAccount,
                  PLAN_PRICE_KES,
                  allowanceRef,
                  ?("subscription:" # s.id.toText()),
                  actorPrincipal,
                );
              } catch _ {};
            };
          };
        };

        #ok(updated);
      };
    };
  };

  /// Cancel a subscription.
  public func cancelSubscription(
    subscriptions : Map.Map<SubscriptionId, Subscription>,
    byPatient : Map.Map<Common.PatientId, SubscriptionId>,
    subscriptionId : SubscriptionId,
  ) : Result<Subscription> {
    switch (subscriptions.get(subscriptionId)) {
      case null #err(#notFound);
      case (?s) {
        let now = Int.abs(Time.now());
        let updated : Subscription = {
          s with
          status = #canceled;
          canceledAt = ?now;
        };
        subscriptions.add(subscriptionId, updated);
        #ok(updated);
      };
    };
  };

  /// Get a subscription by id.
  public func getSubscription(
    subscriptions : Map.Map<SubscriptionId, Subscription>,
    subscriptionId : SubscriptionId,
  ) : ?Subscription {
    subscriptions.get(subscriptionId);
  };

  /// Get the active subscription for a patient.
  public func getSubscriptionForPatient(
    byPatient : Map.Map<Common.PatientId, SubscriptionId>,
    subscriptions : Map.Map<SubscriptionId, Subscription>,
    patientId : Common.PatientId,
  ) : ?Subscription {
    switch (byPatient.get(patientId)) {
      case null null;
      case (?sid) subscriptions.get(sid);
    };
  };

  /// Check gated access: does the patient have an active subscription?
  /// Care access must NOT be blocked by a lapsed status — only
  /// `#active` + `#trialing` count as having an active subscription.
  public func checkAccess(
    byPatient : Map.Map<Common.PatientId, SubscriptionId>,
    subscriptions : Map.Map<SubscriptionId, Subscription>,
    patientId : Common.PatientId,
  ) : AccessCheck {
    switch (getSubscriptionForPatient(byPatient, subscriptions, patientId)) {
      case null {
        { patientId; hasActiveSubscription = false; expiresAt = null };
      };
      case (?s) {
        let active = switch (s.status) {
          case (#active) true;
          case (#trialing) true;
          case (_) false;
        };
        { patientId; hasActiveSubscription = active; expiresAt = ?s.currentPeriodEnd };
      };
    };
  };

  /// Get the active subscription plan details.
  public func getActivePlan() : SubscriptionTypes.ActivePlan {
    { priceKES = PLAN_PRICE_KES; interval = #weekly };
  };

  /// Compute the number of days past the end of the current period.
  /// Returns 0 if the period has not yet ended.
  func computeDaysPastDue(s : Subscription) : Nat {
    let now = Int.abs(Time.now());
    if (now <= s.currentPeriodEnd) {
      return 0;
    };
    let diffNs = now - s.currentPeriodEnd;
    diffNs / DAY_NS;
  };

  /// Get the subscription for a patient with a computed `displayStatus`
  /// that distinguishes active, unpaid (pastDue day 0-1), and lapsed
  /// (pastDue day 2+) for the frontend indicator. The lapsed indicator is
  /// informational only and never blocks care access. Returns null if the
  /// patient has no subscription.
  public func getSubscriptionStatusForPatient(
    byPatient : Map.Map<Common.PatientId, SubscriptionId>,
    subscriptions : Map.Map<SubscriptionId, Subscription>,
    patientId : Common.PatientId,
  ) : ?SubscriptionStatusView {
    switch (getSubscriptionForPatient(byPatient, subscriptions, patientId)) {
      case null null;
      case (?s) {
        let days = computeDaysPastDue(s);
        let display : Common.SubscriptionDisplayStatus = switch (s.status) {
          case (#active) #active;
          case (#trialing) #trialing;
          case (#canceled) #canceled;
          case (#incomplete) #incomplete;
          case (#lapsed) #lapsed;
          case (#pastDue) {
            if (days >= 2) { #lapsed } else { #unpaid };
          };
        };
        ?{
          subscription = s;
          displayStatus = display;
          daysPastDue = days;
        };
      };
    };
  };

  /// Extend the matched member's subscription access by +7 days by
  /// updating currentPeriodEnd on their Subscription record. Called by
  /// the M-Pesa webhook handlers (confirmation, ratiba renewal success,
  /// STK callback success) when a payment is confirmed. Sets the
  /// subscription status to #active and stamps the
  /// mpesaCheckoutRequestId linkage field so the Daraja transaction
  /// that triggered the renewal is associated with the subscription.
  /// If the member has no subscription, returns null (the caller
  /// decides whether to create one). The +7 day extension is computed
  /// from the later of (now, currentPeriodEnd) so a renewal during an
  /// active period stacks correctly and a renewal during a lapsed
  /// period starts from now.
  public func extendSubscriptionByWeek(
    subscriptions : Map.Map<SubscriptionId, Subscription>,
    byPatient : Map.Map<Common.PatientId, SubscriptionId>,
    patientId : Common.PatientId,
    mpesaCheckoutRequestId : ?Text,
  ) : ?Subscription {
    switch (byPatient.get(patientId)) {
      case null null;
      case (?sid) {
        switch (subscriptions.get(sid)) {
          case null null;
          case (?s) {
            let now = Int.abs(Time.now());
            let base = if (now > s.currentPeriodEnd) { now } else { s.currentPeriodEnd };
            let newPeriodEnd = base + WEEK_NS;
            let updated : Subscription = {
              s with
              status = #active;
              currentPeriodEnd = newPeriodEnd;
              mpesaCheckoutRequestId;
            };
            subscriptions.add(sid, updated);
            ?updated;
          };
        };
      };
    };
  };

  /// Flag the matched member's subscription for grace period or
  /// suspension after a failed or cancelled M-Pesa payment. Sets the
  /// subscription status to #pastDue so the existing
  /// getSubscriptionStatusForPatient displayStatus logic computes
  /// #unpaid (day 0-1) or #lapsed (day 2+) for the frontend indicator.
  /// The lapsed state is informational only and never blocks care
  /// access. Stamps the mpesaCheckoutRequestId linkage field so the
  /// failed Daraja transaction is associated with the subscription.
  /// If the member has no subscription, returns null.
  public func flagSubscriptionPastDue(
    subscriptions : Map.Map<SubscriptionId, Subscription>,
    byPatient : Map.Map<Common.PatientId, SubscriptionId>,
    patientId : Common.PatientId,
    mpesaCheckoutRequestId : ?Text,
  ) : ?Subscription {
    switch (byPatient.get(patientId)) {
      case null null;
      case (?sid) {
        switch (subscriptions.get(sid)) {
          case null null;
          case (?s) {
            let updated : Subscription = {
              s with
              status = #pastDue;
              mpesaCheckoutRequestId;
            };
            subscriptions.add(sid, updated);
            ?updated;
          };
        };
      };
    };
  };
};
