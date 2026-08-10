// Internal ERP / HRMS domain types with RBAC.

import Common "common";

module {
  public type EmployeeId = Common.EmployeeId;
  public type Timestamp = Common.Timestamp;
  public type HealthcareRole = Common.HealthcareRole;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Employee onboarding input (HR module).
  public type EmployeeInput = {
    name : Text;
    email : Text;
    role : HealthcareRole;
    department : Text;
    salaryKES : Nat;
  };

  /// Employee record.
  public type Employee = {
    id : EmployeeId;
    principal : ?Principal;
    name : Text;
    email : Text;
    role : HealthcareRole;
    department : Text;
    salaryKES : Nat;
    active : Bool;
    hiredAt : Timestamp;
  };

  /// Payroll record.
  public type PayrollRecord = {
    id : Nat;
    employeeId : EmployeeId;
    grossKES : Nat;
    deductionsKES : Nat;
    netKES : Nat;
    period : Text; // e.g. "2026-07"
    paidAt : ?Timestamp;
  };

  /// Benefits record.
  public type Benefit = {
    id : Nat;
    employeeId : EmployeeId;
    benefitType : Text; // e.g. "health", "pension"
    description : Text;
    valueKES : Nat;
  };

  /// Performance evaluation record.
  public type PerformanceReview = {
    id : Nat;
    employeeId : EmployeeId;
    period : Text;
    rating : Nat; // 1-5
    comments : Text;
    reviewedAt : Timestamp;
  };

  /// Financial ledger entry (Accountant module).
  public type LedgerEntry = {
    id : Nat;
    account : Text;
    description : Text;
    debitKES : Nat;
    creditKES : Nat;
    timestamp : Timestamp;
  };

  /// Budget record.
  public type Budget = {
    id : Nat;
    department : Text;
    period : Text;
    allocatedKES : Nat;
    spentKES : Nat;
  };

  /// Marketing campaign record.
  public type MarketingCampaign = {
    id : Nat;
    name : Text;
    channel : Text;
    budgetKES : Nat;
    targetKES : Nat;
    realizedKES : Nat;
    startDate : Timestamp;
    endDate : ?Timestamp;
  };

  /// Sales target/quota record.
  public type SalesTarget = {
    id : Nat;
    employeeId : EmployeeId;
    period : Text;
    quotaKES : Nat;
    realizedKES : Nat;
  };

  /// Sales client onboarding record.
  public type SalesClient = {
    id : Nat;
    name : Text;
    contact : Text;
    region : Text;
    onboardedBy : EmployeeId;
    status : { #prospective; #onboarded; #churned };
    createdAt : Timestamp;
  };

  /// KRA tax filing record.
  public type KRATaxFiling = {
    id : Nat;
    period : Text;
    filingType : Text; // e.g. "VAT", "PAYE", "income"
    amountKES : Nat;
    filedAt : Timestamp;
    status : { #draft; #filed; #paid };
  };
};
