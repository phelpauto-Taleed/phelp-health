// Crowdfunding API mixin — campaigns, contributions, settlement routing.
//
// Exposes the public crowdfunding endpoints. State (campaigns, contributions,
// id counters, settlement context, patient principal index, and platform
// access-control state) is injected from main.mo.
//
// Authorization model:
//   - createCrowdfundingCampaign: caller must be the patient identified by the
//     hospitalization referenced in `input.hospitalizationId` (matched via
//     patientsByPrincipal against the hospitalization's patientId) or an
//     admin. The lib sets patientId = 0; the mixin resolves the real
//     patientId from the hospitalization record for the ownership check.
//   - getCrowdfundingCampaign / listPublicCampaigns /
//     listContributionsForCampaign: public reads (campaign transparency).
//   - contributeToCampaign: any non-anonymous authenticated caller (public
//     donation flow).
//   - closeCrowdfundingCampaign: admin or the campaign owner (the patient the
//     campaign was opened for, matched via patientsByPrincipal against the
//     campaign's patientId).

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";
import OutCall "mo:caffeineai-http-outcalls/outcall";
import Stripe "mo:caffeineai-stripe/stripe";

import Common "../types/common";
import ComplianceTypes "../types/compliance";
import CrowdfundingTypes "../types/crowdfunding";
import HospitalizationTypes "../types/hospitalization";
import PatientTypes "../types/patient";
import ComplianceLib "../lib/compliance";
import CrowdfundingLib "../lib/crowdfunding";

mixin (
  campaigns : Map.Map<Common.CampaignId, CrowdfundingTypes.CrowdfundingCampaign>,
  contributions : Map.Map<Nat, Common.Contribution>,
  nextCampaignId : { var next : Nat },
  nextContributionId : { var next : Nat },
  settlement : ?CrowdfundingLib.SettlementCtx,
  accessControlState : AccessControl.AccessControlState,
  patientsByPrincipal : Map.Map<Principal, Common.PatientId>,
  hospitalizations : Map.Map<Common.HospitalizationId, HospitalizationTypes.Hospitalization>,
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  stripeConfig : { var value : ?Stripe.StripeConfiguration },
  stripeHttpTransform : OutCall.Transform,
  consents : Map.Map<Nat, ComplianceTypes.ConsentRecord>,
) {
  /// Open a crowdfunding campaign when bills exceed SHA limits. Caller must
  /// be the patient identified by the hospitalization referenced in
  /// `input.hospitalizationId` (matched via patientsByPrincipal against the
  /// hospitalization's patientId) or an admin.
  public shared ({ caller }) func createCrowdfundingCampaign(
    input : CrowdfundingTypes.CampaignCreateInput,
  ) : async CrowdfundingTypes.Result<CrowdfundingTypes.CrowdfundingCampaign> {
    if (not crowdfundingIsHospPatientOrAdmin(caller, input.hospitalizationId)) {
      return #err(#forbidden);
    };
    CrowdfundingLib.createCampaign(campaigns, nextCampaignId, input);
  };

  /// Get a campaign by id.
  public query func getCrowdfundingCampaign(
    campaignId : Common.CampaignId,
  ) : async ?CrowdfundingTypes.CrowdfundingCampaign {
    CrowdfundingLib.getCampaign(campaigns, campaignId);
  };

  /// List public campaigns.
  public query func listPublicCampaigns() : async [CrowdfundingTypes.CrowdfundingCampaign] {
    CrowdfundingLib.listPublicCampaigns(campaigns);
  };

  /// Contribute to a campaign. Routes the contribution into the campaign
  /// pool through the settlement interface. Any non-anonymous authenticated
  /// caller may contribute (public donation flow).
  public shared ({ caller }) func contributeToCampaign(
    input : CrowdfundingTypes.ContributionInput,
  ) : async CrowdfundingTypes.Result<Common.Contribution> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    await CrowdfundingLib.contribute(campaigns, contributions, nextContributionId, input, ?caller, caller, settlement);
  };

  /// List contributions for a campaign.
  public query func listContributionsForCampaign(
    campaignId : Common.CampaignId,
  ) : async [Common.Contribution] {
    CrowdfundingLib.listContributionsForCampaign(contributions, campaignId);
  };

  /// Close a campaign. Caller must be an admin or the campaign owner (the
  /// patient the campaign was opened for, matched via patientsByPrincipal
  /// against the campaign's patientId).
  public shared ({ caller }) func closeCrowdfundingCampaign(
    campaignId : Common.CampaignId,
  ) : async CrowdfundingTypes.Result<CrowdfundingTypes.CrowdfundingCampaign> {
    if (not crowdfundingIsCampaignOwnerOrAdmin(caller, campaignId)) {
      return #err(#forbidden);
    };
    CrowdfundingLib.closeCampaign(campaigns, campaignId);
  };

  /// Auto-populate a crowdfunding campaign draft from a hospitalization's
  /// computed out-of-pocket deficit. The deficit is the 3-term formula:
  ///   max(0, totalBilledKES - (shaCoveredKES + privateInsuranceApprovedKES))
  /// The campaign title is derived from the patient + admission, the
  /// description from the verified ICD-11 diagnosis (when available), the
  /// goalKES from the computed deficit, the consent flag is set from the
  /// patient's consent state, and the hospitalizationId links the campaign
  /// back to the admission. Caller must be the patient identified by the
  /// hospitalization (matched via patientsByPrincipal against the
  /// hospitalization's patientId) or an admin. Returns the created
  /// campaign.
  ///
  /// Contract stub — the develop wave fills in the implementation.
  public shared ({ caller }) func createCampaignFromDeficit(
    hospitalizationId : Common.HospitalizationId,
  ) : async CrowdfundingTypes.Result<CrowdfundingTypes.CrowdfundingCampaign> {
    let ?hosp = hospitalizations.get(hospitalizationId) else return #err(#notFound);
    let consent = ComplianceLib.hasConsent(consents, hosp.patientId, #claimsSubmission);
    await CrowdfundingLib.createCampaignFromDeficit(
      campaigns, nextCampaignId, hospitalizations, patients,
      hospitalizationId, consent, caller, stripeConfig, stripeHttpTransform,
    );
  };

  // --- Authorization helpers ---

  /// True if the caller is the patient of the hospitalization identified by
  /// `hospitalizationId` (matched via patientsByPrincipal against the
  /// hospitalization's patientId) or an admin.
  func crowdfundingIsHospPatientOrAdmin(
    caller : Principal,
    hospitalizationId : Common.HospitalizationId,
  ) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (hospitalizations.get(hospitalizationId)) {
      case null false;
      case (?h) {
        switch (patientsByPrincipal.get(caller)) {
          case (?pid) pid == h.patientId;
          case null false;
        };
      };
    };
  };

  /// True if the caller is an admin or the patient the campaign was opened
  /// for (matched via patientsByPrincipal against the campaign's patientId).
  func crowdfundingIsCampaignOwnerOrAdmin(
    caller : Principal,
    campaignId : Common.CampaignId,
  ) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (campaigns.get(campaignId)) {
      case null false;
      case (?c) {
        switch (patientsByPrincipal.get(caller)) {
          case (?pid) pid == c.patientId;
          case null false;
        };
      };
    };
  };
};
