import Map "mo:core/Map";

import Common "../types/common";
import AmbulanceTypes "../types/ambulance";
import AmbulanceBillingTypes "../types/ambulance-billing";
import AmbulanceBillingLib "../lib/ambulance-billing";

mixin (
  rateCards : Map.Map<Common.AmbulanceId, AmbulanceBillingTypes.RateCard>,
  bills : Map.Map<Nat, AmbulanceBillingTypes.EvacuationBill>,
  billsByCode : Map.Map<AmbulanceBillingTypes.EvacuationCode, Nat>,
  nextBillId : { var next : Nat },
  dispatches : Map.Map<Nat, AmbulanceTypes.AmbulanceDispatch>,
  settlement : ?AmbulanceBillingLib.SettlementCtx,
) {
  /// Set (or replace) the rate card for an ambulance. The ambulance
  /// owner/driver supplies the base fare, per-kilometer rate, and optional
  /// surcharges (night, emergency, waiting).
  public shared ({ caller }) func setAmbulanceRateCard(
    input : AmbulanceBillingTypes.RateCardInput,
  ) : async AmbulanceBillingTypes.Result<AmbulanceBillingTypes.RateCard> {
    ignore caller;
    AmbulanceBillingLib.setRateCard(rateCards, input);
  };

  /// Get the rate card for an ambulance, if one has been set.
  public query func getAmbulanceRateCard(
    ambulanceId : Common.AmbulanceId,
  ) : async ?AmbulanceBillingTypes.RateCard {
    AmbulanceBillingLib.getRateCard(rateCards, ambulanceId);
  };

  /// Generate an evacuation bill for a completed dispatch, using the
  /// assigned ambulance's rate card and the actual distance traveled.
  /// Produces a unique `evacuationCode` tracking code. Requires a rate
  /// card to exist for the ambulance.
  public shared ({ caller }) func createEvacuationBill(
    dispatchId : Nat,
    ambulanceId : Common.AmbulanceId,
    patientId : Common.PatientId,
    distanceMeters : Nat,
  ) : async AmbulanceBillingTypes.Result<AmbulanceBillingTypes.EvacuationBill> {
    ignore caller;
    let dispatch = switch (dispatches.get(dispatchId)) {
      case null return #err(#notFound);
      case (?d) d;
    };
    AmbulanceBillingLib.createBill(
      bills, billsByCode, rateCards, nextBillId,
      dispatchId, ambulanceId, patientId, distanceMeters,
      dispatch.trackingCode,
    );
  };

  /// Get a bill by its id.
  public query func getEvacuationBill(
    billId : Nat,
  ) : async ?AmbulanceBillingTypes.EvacuationBill {
    AmbulanceBillingLib.getBill(bills, billId);
  };

  /// Get a bill by its evacuation tracking code. Used by ambulance,
  /// patient, and admin to look up billing for a specific evacuation.
  public query func getEvacuationBillByCode(
    evacuationCode : AmbulanceBillingTypes.EvacuationCode,
  ) : async ?AmbulanceBillingTypes.EvacuationBill {
    AmbulanceBillingLib.getBillByCode(bills, billsByCode, evacuationCode);
  };

  /// Record a payment against an evacuation bill. Updates `amountPaidKES`
  /// and recomputes `paymentStatus` (pending → partial → paid). When the
  /// bill is marked #paid or #partial, routes the paid amount to the
  /// ambulance provider's account through the settlement interface.
  public shared ({ caller }) func recordEvacuationPayment(
    input : AmbulanceBillingTypes.PaymentInput,
  ) : async AmbulanceBillingTypes.Result<AmbulanceBillingTypes.EvacuationBill> {
    await AmbulanceBillingLib.recordPayment(bills, billsByCode, input, caller, settlement);
  };

  /// List all bills for one ambulance (the ambulance driver's billing
  /// history view: tracking code, date, amount, payment status).
  public query func listEvacuationBillsByAmbulance(
    ambulanceId : Common.AmbulanceId,
  ) : async [AmbulanceBillingTypes.EvacuationBill] {
    AmbulanceBillingLib.listBillsByAmbulance(bills, ambulanceId);
  };

  /// List all bills for one patient (the patient's evacuation billing
  /// history view).
  public query func listEvacuationBillsByPatient(
    patientId : Common.PatientId,
  ) : async [AmbulanceBillingTypes.EvacuationBill] {
    AmbulanceBillingLib.listBillsByPatient(bills, patientId);
  };

  /// List all evacuation bills across all ambulances, optionally filtered
  /// by ambulance, date range, and payment status (the admin billing view).
  public query func listAllEvacuationBills(
    filter : AmbulanceBillingTypes.BillingFilter,
  ) : async [AmbulanceBillingTypes.EvacuationBill] {
    AmbulanceBillingLib.listAllBills(bills, filter);
  };
};
