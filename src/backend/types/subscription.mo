// Subscription & monetization domain types.

import Common "common";

module {
  public type SubscriptionId = Common.SubscriptionId;
  public type PatientId = Common.PatientId;
  public type Timestamp = Common.Timestamp;
  public type SubscriptionStatus = Common.SubscriptionStatus;
  public type SubscriptionDisplayStatus = Common.SubscriptionDisplayStatus;
  public type PaymentChannel = Common.PaymentChannel;
  public type SubscriptionPlan = Common.SubscriptionPlan;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// The active subscription plan: 182 KES/week via Stripe.
  public type ActivePlan = {
    priceKES : Nat;
    interval : { #weekly; #monthly };
  };

  /// Subscription record synced across channels. `lastPromptedAt` records
  /// when the last payment prompt was sent to the member; `daysPastDue`
  /// tracks how many days payment has been overdue. The `#lapsed` status
  /// is reached when `daysPastDue >= 2` and prompts remain unacted upon.
  /// The lapsed state is informational only and must NOT block care.
  /// `mpesaCheckoutRequestId` is the optional linkage field that
  /// associates the subscription with the most recent M-Pesa Daraja
  /// transaction that renewed it. It is null for subscriptions that
  /// have not been renewed via M-Pesa (e.g. Stripe-only or trial).
  public type Subscription = {
    id : SubscriptionId;
    patientId : PatientId;
    principal : Principal;
    status : SubscriptionStatus;
    channel : PaymentChannel;
    stripeCustomerId : ?Text;
    stripeSubscriptionId : ?Text;
    currentPeriodStart : Timestamp;
    currentPeriodEnd : Timestamp;
    createdAt : Timestamp;
    canceledAt : ?Timestamp;
    lastPromptedAt : ?Timestamp;
    daysPastDue : Nat;
    mpesaCheckoutRequestId : ?Text;
  };

  /// Input to create/activate a subscription.
  public type SubscriptionCreateInput = {
    patientId : PatientId;
    channel : PaymentChannel;
    stripePaymentMethodId : ?Text;
  };

  /// Input to update subscription status (e.g. from Stripe webhook).
  public type SubscriptionStatusUpdate = {
    subscriptionId : SubscriptionId;
    status : SubscriptionStatus;
    currentPeriodEnd : ?Timestamp;
  };

  /// Gated-access check result.
  public type AccessCheck = {
    patientId : PatientId;
    hasActiveSubscription : Bool;
    expiresAt : ?Timestamp;
  };

  /// Status view returned by `getSubscriptionStatusForPatient`. Carries the
  /// raw subscription plus a computed `displayStatus` that distinguishes
  /// active, unpaid (pastDue day 0-1), and lapsed (pastDue day 2+) for the
  /// frontend indicator. The lapsed indicator is informational only and
  /// never blocks care access.
  public type SubscriptionStatusView = {
    subscription : Subscription;
    displayStatus : SubscriptionDisplayStatus;
    daysPastDue : Nat;
  };
};
