// Crowdfunding campaign domain types.

import Common "common";

module {
  public type CampaignId = Common.CampaignId;
  public type HospitalizationId = Common.HospitalizationId;
  public type PatientId = Common.PatientId;
  public type Timestamp = Common.Timestamp;
  public type Contribution = Common.Contribution;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Crowdfunding campaign status.
  public type CampaignStatus = {
    #open;
    #funded;
    #closed;
    #expired;
  };

  /// Crowdfunding campaign record. Opened when verified hospital bills exceed
  /// the patient's SHA + private insurance cover limits.
  ///
  /// `consent` is the patient's consent flag for the campaign (required
  /// before the campaign is made public / shareable). `stripePaymentLink`
  /// is the Stripe payment link for live card contributions (empty until
  /// the platform generates one). Both default to `false` / `""` for
  /// existing records (carried over by the stable migration).
  public type CrowdfundingCampaign = {
    id : CampaignId;
    hospitalizationId : HospitalizationId;
    patientId : PatientId;
    title : Text;
    description : Text;
    goalKES : Nat;
    raisedKES : Nat;
    status : CampaignStatus;
    isPublic : Bool;
    consent : Bool;
    stripePaymentLink : Text;
    createdAt : Timestamp;
    closedAt : ?Timestamp;
  };

  /// Input to create a new crowdfunding campaign.
  public type CampaignCreateInput = {
    hospitalizationId : HospitalizationId;
    title : Text;
    description : Text;
    goalKES : Nat;
  };

  /// Input to contribute to a campaign.
  public type ContributionInput = {
    campaignId : CampaignId;
    amountKES : Nat;
    message : ?Text;
  };
};
