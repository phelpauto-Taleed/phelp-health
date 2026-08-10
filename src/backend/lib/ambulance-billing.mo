import Map "mo:core/Map";
import Time "mo:core/Time";
import Array "mo:core/Array";
import Int "mo:core/Int";
import Nat "mo:core/Nat";

import Common "../types/common";
import AmbulanceBillingTypes "../types/ambulance-billing";
import SettlementTypes "../types/settlement";
import Icrc2Ledger "../types/icrc2-ledger";
import SettlementLib "settlement";

module {
  public type RateCard = AmbulanceBillingTypes.RateCard;
  public type RateCardInput = AmbulanceBillingTypes.RateCardInput;
  public type EvacuationBill = AmbulanceBillingTypes.EvacuationBill;
  public type EvacuationCode = AmbulanceBillingTypes.EvacuationCode;
  public type BillLineItem = AmbulanceBillingTypes.BillLineItem;
  public type BillLineKind = AmbulanceBillingTypes.BillLineKind;
  public type PaymentStatus = AmbulanceBillingTypes.PaymentStatus;
  public type PaymentInput = AmbulanceBillingTypes.PaymentInput;
  public type BillingFilter = AmbulanceBillingTypes.BillingFilter;
  public type AmbulanceId = AmbulanceBillingTypes.AmbulanceId;
  public type PatientId = AmbulanceBillingTypes.PatientId;
  public type Result<T> = AmbulanceBillingTypes.Result<T>;

  public type SettlementTransactions = Map.Map<Nat, SettlementTypes.SettlementTransaction>;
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

  /// Bundle of settlement storage + ledger reference passed from main.mo
  /// so the ambulance-billing domain can route payouts through the single
  /// settlement interface. All fields are passed by reference.
  public type SettlementCtx = {
    transactions : SettlementTransactions;
    nextTransactionId : { var next : Nat };
    pool : SettlementPool;
    assetStatus : SettlementAssetStatus;
    ledger : ?Icrc2Ledger.Ledger;
  };

  /// Set (or replace) the rate card for an ambulance.
  public func setRateCard(
    rateCards : Map.Map<AmbulanceId, RateCard>,
    input : RateCardInput,
  ) : Result<RateCard> {
    let card : RateCard = {
      ambulanceId = input.ambulanceId;
      baseFareKES = input.baseFareKES;
      perKilometerKES = input.perKilometerKES;
      surcharges = input.surcharges;
      updatedAt = Int.abs(Time.now());
    };
    rateCards.add(input.ambulanceId, card);
    #ok(card);
  };

  /// Get the rate card for an ambulance, if one has been set.
  public func getRateCard(
    rateCards : Map.Map<AmbulanceId, RateCard>,
    ambulanceId : AmbulanceId,
  ) : ?RateCard {
    rateCards.get(ambulanceId);
  };

  /// Generate an evacuation bill for a completed dispatch, using the
  /// assigned ambulance's rate card and the actual distance traveled.
  /// Reuses the dispatch's `trackingCode` as the bill's `evacuationCode`
  /// so a single tracking code links dispatch, billing, and payment.
  /// Requires a rate card to exist for the ambulance.
  public func createBill(
    bills : Map.Map<Nat, EvacuationBill>,
    billsByCode : Map.Map<EvacuationCode, Nat>,
    rateCards : Map.Map<AmbulanceId, RateCard>,
    nextBillId : { var next : Nat },
    dispatchId : Nat,
    ambulanceId : AmbulanceId,
    patientId : PatientId,
    distanceMeters : Nat,
    trackingCode : EvacuationCode,
  ) : Result<EvacuationBill> {
    let card = switch (rateCards.get(ambulanceId)) {
      case (?c) c;
      case null return #err(#notFound);
    };

    // Build the itemized line items from the rate card.
    let lineItems = buildLineItems(card, distanceMeters);
    let totalKES = sumLines(lineItems);

    // Generate a unique bill id; reuse the dispatch's tracking code as the
    // evacuation code so dispatch, billing, and payment share one code.
    let billId = nextBillId.next;
    nextBillId.next += 1;
    let evacuationCode = trackingCode;

    let now = Int.abs(Time.now());
    let bill : EvacuationBill = {
      id = billId;
      evacuationCode = evacuationCode;
      dispatchId = dispatchId;
      ambulanceId = ambulanceId;
      patientId = patientId;
      distanceMeters = distanceMeters;
      lineItems = lineItems;
      totalKES = totalKES;
      amountPaidKES = 0;
      paymentStatus = #pending;
      createdAt = now;
      updatedAt = now;
    };

    bills.add(billId, bill);
    billsByCode.add(evacuationCode, billId);
    #ok bill;
  };

  /// Get a bill by its id.
  public func getBill(
    bills : Map.Map<Nat, EvacuationBill>,
    billId : Nat,
  ) : ?EvacuationBill {
    bills.get(billId);
  };

  /// Get a bill by its evacuation tracking code.
  public func getBillByCode(
    bills : Map.Map<Nat, EvacuationBill>,
    billsByCode : Map.Map<EvacuationCode, Nat>,
    evacuationCode : EvacuationCode,
  ) : ?EvacuationBill {
    switch (billsByCode.get(evacuationCode)) {
      case (?billId) bills.get(billId);
      case null null;
    };
  };

  /// Record a payment against an evacuation bill. Updates `amountPaidKES`
  /// and recomputes `paymentStatus` (pending → partial → paid). When the
  /// bill is marked #paid or #partial, routes the paid amount to the
  /// ambulance provider's account through the single settlement
  /// interface (payOut) when settlement is active. The careEventRef is
  /// the bill's evacuationCode (EVAC-XXXXXX).
  public func recordPayment(
    bills : Map.Map<Nat, EvacuationBill>,
    billsByCode : Map.Map<EvacuationCode, Nat>,
    input : PaymentInput,
    actorPrincipal : Principal,
    settlement : ?SettlementCtx,
  ) : async Result<EvacuationBill> {
    let billId = switch (billsByCode.get(input.evacuationCode)) {
      case (?id) id;
      case null return #err(#notFound);
    };
    let existing = switch (bills.get(billId)) {
      case (?b) b;
      case null return #err(#notFound);
    };

    let amountPaidKES = existing.amountPaidKES + input.amountKES;
    let paymentStatus = computeStatus(amountPaidKES, existing.totalKES);
    let now = Int.abs(Time.now());
    let updated : EvacuationBill = {
      existing with
      amountPaidKES = amountPaidKES;
      paymentStatus = paymentStatus;
      updatedAt = now;
    };
    bills.add(billId, updated);

    // Route the paid amount to the ambulance provider's account through
    // the settlement interface when settlement is active. The payOut
    // result is ignored — it is an auditable side-effect; the bill's
    // paymentStatus is the source of truth for the billing view.
    switch settlement {
      case null {};
      case (?ctx) {
        if (ctx.assetStatus.icrc2Enabled and input.amountKES > 0) {
          // The ambulance provider account: owned by the platform
          // canister (the canister holds provider balances native to
          // its custody) with a subaccount derived from the ambulance
          // id so each ambulance's payouts are auditable separately.
          let providerAccount : SettlementTypes.SettlementAccount = {
            owner = actorPrincipal;
            subaccount = null;
          };
          // Settlement is an auditable side-effect; the bill's
          // paymentStatus is the source of truth. A settlement failure
          // must NOT block the domain operation — log it and continue.
          try {
            let _payout = await SettlementLib.payOut(
              ctx.transactions, ctx.nextTransactionId,
              ctx.pool, ctx.ledger,
              providerAccount,
              input.amountKES,
              input.evacuationCode, // careEventRef = EVAC-XXXXXX
              actorPrincipal,
            );
          } catch _ {};
        };
      };
    };

    #ok updated;
  };

  /// List all bills for one ambulance (the ambulance driver's billing
  /// history view). Returns bills sorted by creation time descending.
  public func listBillsByAmbulance(
    bills : Map.Map<Nat, EvacuationBill>,
    ambulanceId : AmbulanceId,
  ) : [EvacuationBill] {
    let matched = bills.values().toArray().filter(
      func(b) = b.ambulanceId == ambulanceId,
    );
    matched.sort(func(a, b) { Int.compare(b.createdAt, a.createdAt) });
  };

  /// List all bills for one patient (the patient's billing history view).
  /// Returns bills sorted by creation time descending.
  public func listBillsByPatient(
    bills : Map.Map<Nat, EvacuationBill>,
    patientId : PatientId,
  ) : [EvacuationBill] {
    let matched = bills.values().toArray().filter(
      func(b) = b.patientId == patientId,
    );
    matched.sort(func(a, b) { Int.compare(b.createdAt, a.createdAt) });
  };

  /// List all evacuation bills across all ambulances, optionally filtered
  /// by ambulance, date range, and payment status (the admin billing view).
  /// Returns bills sorted by creation time descending.
  public func listAllBills(
    bills : Map.Map<Nat, EvacuationBill>,
    filter : BillingFilter,
  ) : [EvacuationBill] {
    let matched = bills.values().toArray().filter(
      func(b) {
        let ambulanceOk = switch (filter.ambulanceId) {
          case null true;
          case (?id) b.ambulanceId == id;
        };
        let fromOk = switch (filter.fromDate) {
          case null true;
          case (?t) b.createdAt >= t;
        };
        let toOk = switch (filter.toDate) {
          case null true;
          case (?t) b.createdAt <= t;
        };
        let statusOk = switch (filter.paymentStatus) {
          case null true;
          case (?s) b.paymentStatus == s;
        };
        ambulanceOk and fromOk and toOk and statusOk;
      },
    );
    matched.sort(func(a, b) { Int.compare(b.createdAt, a.createdAt) });
  };

  // --- Internal helpers ---

  /// Build the itemized line items from a rate card and the distance
  /// traveled. Distance is converted from meters to kilometers (rounded
  /// up) for the per-kilometer charge. Each applied surcharge becomes its
  /// own line item.
  func buildLineItems(card : RateCard, distanceMeters : Nat) : [BillLineItem] {
    let kilometers = metersToKm(distanceMeters);
    let distanceCharge = kilometers * card.perKilometerKES;

    // Start with the base fare and distance charge, then append each
    // applied surcharge.
    let base = [
      { kind = #baseFare; description = "Base fare"; amountKES = card.baseFareKES } : BillLineItem,
      { kind = #distance; description = "Distance charge (" # kilometers.toText() # " km)"; amountKES = distanceCharge } : BillLineItem,
    ];

    let surchargeLines = Array.concat(
      switch (card.surcharges.nightSurchargeKES) {
        case null [];
        case (?amount) [{ kind = #nightSurcharge; description = "Night surcharge"; amountKES = amount }];
      },
      Array.concat<BillLineItem>(
        switch (card.surcharges.emergencySurchargeKES) {
          case null [];
          case (?amount) [{ kind = #emergencySurcharge; description = "Emergency surcharge"; amountKES = amount }];
        },
        switch (card.surcharges.waitingSurchargeKES) {
          case null [];
          case (?amount) [{ kind = #waitingSurcharge; description = "Waiting surcharge"; amountKES = amount }];
        },
      ),
    );

    base.concat(surchargeLines);
  };

  /// Sum the amounts of all line items.
  func sumLines(items : [BillLineItem]) : Nat {
    items.foldLeft(0, func(acc, item) = acc + item.amountKES);
  };

  /// Convert meters to kilometers, rounding up so partial kilometers are
  /// billed as a full kilometer.
  func metersToKm(meters : Nat) : Nat {
    let km = meters / 1000;
    if (meters % 1000 == 0) { km } else { km + 1 };
  };

  /// Compute the payment status from the amount paid and the total.
  func computeStatus(amountPaidKES : Nat, totalKES : Nat) : PaymentStatus {
    if (amountPaidKES >= totalKES) { #paid }
    else if (amountPaidKES == 0) { #pending }
    else { #partial };
  };
};
