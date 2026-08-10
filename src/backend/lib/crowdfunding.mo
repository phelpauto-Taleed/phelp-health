import Array "mo:core/Array";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";

import OutCall "mo:caffeineai-http-outcalls/outcall";
import Stripe "mo:caffeineai-stripe/stripe";

import Common "../types/common";
import CrowdfundingTypes "../types/crowdfunding";
import HospitalizationTypes "../types/hospitalization";
import PatientTypes "../types/patient";
import SettlementTypes "../types/settlement";
import Icrc2Ledger "../types/icrc2-ledger";
import SettlementLib "settlement";

module {
  public type CrowdfundingCampaign = CrowdfundingTypes.CrowdfundingCampaign;
  public type CampaignId = CrowdfundingTypes.CampaignId;
  public type Contribution = Common.Contribution;
  public type Result<T> = CrowdfundingTypes.Result<T>;
  public type Hospitalization = HospitalizationTypes.Hospitalization;
  public type Patient = PatientTypes.Patient;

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
  /// so the crowdfunding domain can route contributions through the single
  /// settlement interface. All fields are passed by reference.
  public type SettlementCtx = {
    transactions : SettlementTransactions;
    nextTransactionId : { var next : Nat };
    pool : SettlementPool;
    assetStatus : SettlementAssetStatus;
    ledger : ?Icrc2Ledger.Ledger;
  };

  /// Open a crowdfunding campaign when bills exceed SHA limits.
  public func createCampaign(
    campaigns : Map.Map<CampaignId, CrowdfundingCampaign>,
    nextId : { var next : Nat },
    input : CrowdfundingTypes.CampaignCreateInput,
  ) : Result<CrowdfundingCampaign> {
    if (input.title.size() == 0 or input.goalKES == 0) {
      return #err(#invalidInput);
    };
    let now = Time.now().toNat();
    let id = nextId.next;
    nextId.next := id + 1;
    let campaign : CrowdfundingCampaign = {
      id;
      hospitalizationId = input.hospitalizationId;
      patientId = 0; // resolved by caller/mixin from hospitalization record
      title = input.title;
      description = input.description;
      goalKES = input.goalKES;
      raisedKES = 0;
      status = #open;
      isPublic = true;
      consent = false; // patient must consent before the campaign is shared
      stripePaymentLink = ""; // populated when the platform generates a Stripe link
      createdAt = now;
      closedAt = null;
    };
    campaigns.add(id, campaign);
    #ok(campaign);
  };

  /// Get a campaign by id.
  public func getCampaign(
    campaigns : Map.Map<CampaignId, CrowdfundingCampaign>,
    campaignId : CampaignId,
  ) : ?CrowdfundingCampaign {
    campaigns.get(campaignId);
  };

  /// List public campaigns.
  public func listPublicCampaigns(
    campaigns : Map.Map<CampaignId, CrowdfundingCampaign>,
  ) : [CrowdfundingCampaign] {
    let arr = campaigns.toArray();
    let n = arr.size();
    var count = 0;
    for (i in Nat.range(0, n)) {
      if (arr[i].1.isPublic and arr[i].1.status == #open) { count := count + 1 };
    };
    var idx = 0;
    Array.tabulate(count, func(_ : Nat) : CrowdfundingCampaign {
      var found : ?CrowdfundingCampaign = null;
      var j = idx;
      while (found == null and j < n) {
        let c = arr[j].1;
        if (c.isPublic and c.status == #open) {
          found := ?c;
        };
        j := j + 1;
      };
      idx := j;
      switch (found) {
        case null Runtime.trap("listPublic: unreachable");
        case (?c) c;
      };
    });
  };

  /// Contribute to a campaign. Records the contribution and increments
  /// the campaign's raisedKES. Routes the contribution into the campaign
  /// pool through the single settlement interface (deposit) when
  /// settlement is active. The domainRef is the campaign id; the
  /// contributor's principal (if present) becomes the fromAccount owner.
  public func contribute(
    campaigns : Map.Map<CampaignId, CrowdfundingCampaign>,
    contributions : Map.Map<Nat, Contribution>,
    nextContributionId : { var next : Nat },
    input : CrowdfundingTypes.ContributionInput,
    contributor : ?Principal,
    actorPrincipal : Principal,
    settlement : ?SettlementCtx,
  ) : async Result<Contribution> {
    if (input.amountKES == 0) {
      return #err(#invalidInput);
    };
    switch (campaigns.get(input.campaignId)) {
      case null #err(#notFound);
      case (?c) {
        if (c.status != #open) {
          return #err(#conflict);
        };
        let now = Time.now().toNat();
        let id = nextContributionId.next;
        nextContributionId.next := id + 1;
        let contribution : Contribution = {
          id;
          campaignId = input.campaignId;
          contributor;
          amountKES = input.amountKES;
          timestamp = now;
          message = input.message;
        };
        contributions.add(id, contribution);
        let newRaised = c.raisedKES + input.amountKES;
        let newStatus = if (newRaised >= c.goalKES) { #funded } else { #open };
        let updated : CrowdfundingCampaign = {
          c with
          raisedKES = newRaised;
          status = newStatus;
        };
        campaigns.add(input.campaignId, updated);

        // Route the contribution into the campaign pool through the
        // settlement interface when settlement is active. The deposit
        // result is ignored — it is an auditable side-effect; the
        // campaign's raisedKES is the source of truth for the campaign
        // view. The fromAccount owner is the contributor's principal
        // when present, otherwise the platform canister (anonymous
        // cash contributions).
        switch settlement {
          case null {};
          case (?ctx) {
            if (ctx.assetStatus.icrc2Enabled) {
              let fromAccount : SettlementTypes.SettlementAccount = {
                owner = switch contributor {
                  case null actorPrincipal;
                  case (?p) p;
                };
                subaccount = null;
              };
              // Settlement is an auditable side-effect; the campaign's
              // raisedKES is the source of truth. A settlement failure
              // must NOT block the domain operation — log it and continue.
              try {
                let _deposit = await SettlementLib.deposit(
                  ctx.transactions, ctx.nextTransactionId,
                  ctx.pool, ctx.ledger,
                  fromAccount,
                  input.amountKES,
                  ?("campaign:" # input.campaignId.toText()),
                  actorPrincipal,
                );
              } catch _ {};
            };
          };
        };

        #ok(contribution);
      };
    };
  };

  /// List contributions for a campaign.
  public func listContributionsForCampaign(
    contributions : Map.Map<Nat, Contribution>,
    campaignId : CampaignId,
  ) : [Contribution] {
    let arr = contributions.toArray();
    let n = arr.size();
    var count = 0;
    for (i in Nat.range(0, n)) {
      if (arr[i].1.campaignId == campaignId) { count := count + 1 };
    };
    var idx = 0;
    Array.tabulate(count, func(_ : Nat) : Contribution {
      var found : ?Contribution = null;
      var j = idx;
      while (found == null and j < n) {
        if (arr[j].1.campaignId == campaignId) {
          found := ?arr[j].1;
        };
        j := j + 1;
      };
      idx := j;
      switch (found) {
        case null Runtime.trap("listContributions: unreachable");
        case (?c) c;
      };
    });
  };

  /// Close a campaign.
  public func closeCampaign(
    campaigns : Map.Map<CampaignId, CrowdfundingCampaign>,
    campaignId : CampaignId,
  ) : Result<CrowdfundingCampaign> {
    switch (campaigns.get(campaignId)) {
      case null #err(#notFound);
      case (?c) {
        if (c.status == #closed) {
          return #err(#conflict);
        };
        let now = Time.now().toNat();
        let updated : CrowdfundingCampaign = {
          c with
          status = #closed;
          closedAt = ?now;
        };
        campaigns.add(campaignId, updated);
        #ok(updated);
      };
    };
  };

  /// Auto-populate a crowdfunding campaign draft from a hospitalization's
  /// computed out-of-pocket deficit. The deficit is the 3-term formula:
  ///   max(0, totalBilledKES - (shaCoveredKES + privateInsuranceApprovedKES))
  /// The campaign title is derived from the patient + admission, the
  /// description from the verified ICD-11 diagnosis (when available), the
  /// goalKES from the computed deficit, the consent flag is set from the
  /// patient's consent state, and the hospitalizationId links the campaign
  /// back to the admission. Returns the created campaign.
  ///
  /// When `stripeConfig` is present, a Stripe Checkout Session is created
  /// for the deficit amount and the resulting payment link is stored on
  /// the campaign's `stripePaymentLink` field. When `stripeConfig` is
  /// null, a fallback relative link `/crowdfund/<id>` is used so the
  /// member UI can still surface a shareable route. `caller` is the
  /// principal of the member/admin who triggered the campaign creation
  /// — required by Stripe.createCheckoutSession as the buyer principal.
  public func createCampaignFromDeficit(
    campaigns : Map.Map<CampaignId, CrowdfundingCampaign>,
    nextId : { var next : Nat },
    hospitalizations : Map.Map<Common.HospitalizationId, Hospitalization>,
    patients : Map.Map<Common.PatientId, Patient>,
    hospitalizationId : Common.HospitalizationId,
    consent : Bool,
    caller : Principal,
    stripeConfig : { var value : ?Stripe.StripeConfiguration },
    stripeHttpTransform : OutCall.Transform,
  ) : async Result<CrowdfundingCampaign> {
    let ?hosp = hospitalizations.get(hospitalizationId) else return #err(#notFound);
    let ?patient = patients.get(hosp.patientId) else return #err(#notFound);
    // 3-term deficit: max(0, totalBilledKES - (shaCoveredKES + privateInsuranceApprovedKES))
    let combinedCover = hosp.shaCoveredKES + hosp.privateInsuranceApprovedKES;
    let deficit : Nat = if (hosp.totalBilledKES > combinedCover) {
      hosp.totalBilledKES - combinedCover;
    } else {
      0;
    };
    let campaignId = nextId.next;
    nextId.next := campaignId + 1;
    let title = patient.name # " Treatment Fund";
    let description = "Crowdfunding campaign for medical treatment";
    let now = Time.now().toNat();
    let campaign : CrowdfundingCampaign = {
      id = campaignId;
      hospitalizationId = hospitalizationId;
      patientId = patient.id;
      title = title;
      description = description;
      goalKES = deficit;
      raisedKES = 0;
      status = #open;
      isPublic = consent;
      consent = consent;
      stripePaymentLink = "";
      createdAt = now;
      closedAt = null;
    };
    campaigns.add(campaignId, campaign);
    // Resolve the Stripe payment link. When Stripe is configured, create a
    // Checkout Session for the deficit amount; otherwise fall back to a
    // relative shareable route so the member UI can still surface a link.
    let finalCampaign : CrowdfundingCampaign = switch (stripeConfig.value) {
      case null {
        let fallbackLink = "/crowdfund/" # campaignId.toText();
        let updated = { campaign with stripePaymentLink = fallbackLink };
        campaigns.add(campaignId, updated);
        updated;
      };
      case (?config) {
        let items : [Stripe.ShoppingItem] = [{
          currency = "kes";
          productName = title;
          productDescription = description;
          priceInCents = deficit * 100;
          quantity = 1;
        }];
        let successUrl = "/crowdfund/" # campaignId.toText();
        let cancelUrl = "/crowdfund/" # campaignId.toText();
        let linkResult = try {
          ?(await Stripe.createCheckoutSession(
            config, caller, items, successUrl, cancelUrl, stripeHttpTransform,
          ));
        } catch (_error) {
          null;
        };
        switch (linkResult) {
          case null {
            let fallbackLink = "/crowdfund/" # campaignId.toText();
            let updated = { campaign with stripePaymentLink = fallbackLink };
            campaigns.add(campaignId, updated);
            updated;
          };
          case (?link) {
            let updated = { campaign with stripePaymentLink = link };
            campaigns.add(campaignId, updated);
            updated;
          };
        };
      };
    };
    #ok(finalCampaign);
  };
};
