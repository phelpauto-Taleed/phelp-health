// Ambulance evacuation billing domain types.
//
// This domain layers a rate-card + itemized-billing model on top of the
// existing ambulance dispatch domain. Each ambulance owner/driver sets a
// rate card (base fare, per-kilometer rate, optional surcharges). When an
// evacuation (ambulance dispatch) completes, a bill is generated from the
// assigned ambulance's rate card and the actual distance traveled. Bills
// are itemized and tied to the evacuation's unique tracking code so
// ambulance, patient, and admin can all trace billing and payments.
//
// Payment settlement itself (M-Pesa, card, etc.) is intentionally out of
// scope here — only the payment *status* of each bill is tracked.

import Common "common";

module {
  public type AmbulanceId = Common.AmbulanceId;
  public type PatientId = Common.PatientId;
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// A unique tracking code for one emergency evacuation. This is the
  /// join key across dispatch, billing, and payment tracking — analogous to
  /// a ride-hailing trip code. Generated when a bill is created and
  /// surfaced to ambulance, patient, and admin.
  public type EvacuationCode = Text;

  /// Surcharges an ambulance owner may layer on top of the base fare +
  /// per-kilometer rate. Each surcharge is a flat KES amount applied when
  /// its condition holds. All fields are optional; an ambulance may set
  /// only the ones it wants to charge.
  public type RateCardSurcharges = {
    /// Flat surcharge for night-time evacuations (e.g. 22:00–06:00).
    nightSurchargeKES : ?Nat;
    /// Flat surcharge applied to every emergency evacuation.
    emergencySurchargeKES : ?Nat;
    /// Flat surcharge for on-scene waiting time beyond a free threshold.
    waitingSurchargeKES : ?Nat;
  };

  /// A rate card owned by one ambulance unit. Defines how bills are
  /// computed for that ambulance's evacuations: a base fare, a
  /// per-kilometer rate, and optional flat surcharges. One rate card per
  /// ambulance; setting it again replaces the previous version.
  public type RateCard = {
    ambulanceId : AmbulanceId;
    baseFareKES : Nat;
    perKilometerKES : Nat;
    surcharges : RateCardSurcharges;
    updatedAt : Timestamp;
  };

  /// Input used by `setRateCard`. The ambulance owner supplies the base
  /// fare, per-kilometer rate, and optional surcharges.
  public type RateCardInput = {
    ambulanceId : AmbulanceId;
    baseFareKES : Nat;
    perKilometerKES : Nat;
    surcharges : RateCardSurcharges;
  };

  /// The kind of charge a single bill line item represents. Used so the
  /// itemized bill can distinguish the base fare, the distance charge, and
  /// each applied surcharge.
  public type BillLineKind = {
    #baseFare;
    #distance;
    #nightSurcharge;
    #emergencySurcharge;
    #waitingSurcharge;
  };

  /// One itemized line on an evacuation bill. The bill is the sum of its
  /// line items; each line carries its kind, a human-readable description,
  /// and the KES amount.
  public type BillLineItem = {
    kind : BillLineKind;
    description : Text;
    amountKES : Nat;
  };

  /// Payment status of an evacuation bill. Tracked per evacuation and
  /// visible to ambulance, patient, and admin.
  public type PaymentStatus = {
    #pending; // no payment recorded yet
    #partial; // some but not all of the total has been paid
    #paid; // the full total has been paid
  };

  /// An evacuation bill. Generated when a dispatch completes, using the
  /// assigned ambulance's rate card and the actual distance traveled.
  /// Tied to the evacuation by `evacuationCode` (the unique tracking code)
  /// and to the underlying dispatch by `dispatchId`.
  public type EvacuationBill = {
    id : Nat;
    evacuationCode : EvacuationCode;
    dispatchId : Nat;
    ambulanceId : AmbulanceId;
    patientId : PatientId;
    /// Actual distance traveled for the evacuation, in meters, captured
    /// at billing time from the dispatch record.
    distanceMeters : Nat;
    /// Itemized breakdown: base fare, distance charge, and each applied
    /// surcharge. The sum of `lineItems` equals `totalKES`.
    lineItems : [BillLineItem];
    totalKES : Nat;
    /// Amount paid so far toward this bill. `totalKES - amountPaidKES` is
    /// the outstanding balance.
    amountPaidKES : Nat;
    paymentStatus : PaymentStatus;
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  /// Input used by `recordPayment` to record a partial or full payment
  /// against an evacuation bill. Only the payment *status* is updated; no
  /// money is moved by this canister.
  public type PaymentInput = {
    evacuationCode : EvacuationCode;
    amountKES : Nat;
  };

  /// Filter criteria for the admin billing list. All fields are optional;
  /// when a field is `null` it is not used to filter. Multiple set fields
  /// are AND-combined.
  public type BillingFilter = {
    ambulanceId : ?AmbulanceId;
    /// Inclusive start timestamp (nanoseconds). `null` = no lower bound.
    fromDate : ?Timestamp;
    /// Inclusive end timestamp (nanoseconds). `null` = no upper bound.
    toDate : ?Timestamp;
    paymentStatus : ?PaymentStatus;
  };
};
