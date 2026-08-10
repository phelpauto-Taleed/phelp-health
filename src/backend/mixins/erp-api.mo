// ERP / HRMS API mixin — employees, payroll, benefits, ledger, budgets,
// marketing, sales, KRA filings.
//
// Exposes the public ERP endpoints. State (all ERP maps, id counters, and
// platform access-control state) is injected from main.mo.
//
// Authorization model:
//   ERP is internal staff-only. Every endpoint — mutation AND read — is
//   admin-only. The ERP domain holds sensitive HR and financial data
//   (salaries, payroll, benefits, performance reviews, ledger, budgets,
//   sales targets, KRA filings) that must never be exposed to members or
//   providers. There are no public directory reads in this domain.

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import ErpTypes "../types/erp";
import ErpLib "../lib/erp";

mixin (
  employees : Map.Map<Common.EmployeeId, ErpTypes.Employee>,
  payroll : Map.Map<Nat, ErpTypes.PayrollRecord>,
  benefits : Map.Map<Nat, ErpTypes.Benefit>,
  performanceReviews : Map.Map<Nat, ErpTypes.PerformanceReview>,
  ledger : Map.Map<Nat, ErpTypes.LedgerEntry>,
  budgets : Map.Map<Nat, ErpTypes.Budget>,
  marketingCampaigns : Map.Map<Nat, ErpTypes.MarketingCampaign>,
  salesTargets : Map.Map<Nat, ErpTypes.SalesTarget>,
  salesClients : Map.Map<Nat, ErpTypes.SalesClient>,
  kraFilings : Map.Map<Nat, ErpTypes.KRATaxFiling>,
  nextEmployeeId : { var next : Nat },
  nextPayrollId : { var next : Nat },
  nextBenefitId : { var next : Nat },
  nextReviewId : { var next : Nat },
  nextLedgerId : { var next : Nat },
  nextBudgetId : { var next : Nat },
  nextMarketingCampaignId : { var next : Nat },
  nextSalesTargetId : { var next : Nat },
  nextSalesClientId : { var next : Nat },
  nextKraFilingId : { var next : Nat },
  accessControlState : AccessControl.AccessControlState,
) {
  /// Onboard a new employee (HR module). Admin only.
  public shared ({ caller }) func onboardEmployee(
    input : ErpTypes.EmployeeInput,
  ) : async ErpTypes.Result<ErpTypes.Employee> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("onboardEmployee: admin only");
    };
    ErpLib.onboardEmployee(employees, nextEmployeeId, input);
  };

  /// Get an employee by id. Admin only.
  public query ({ caller }) func getEmployee(
    employeeId : Common.EmployeeId,
  ) : async ?ErpTypes.Employee {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getEmployee: admin only");
    };
    ErpLib.getEmployee(employees, employeeId);
  };

  /// List all employees. Admin only.
  public query ({ caller }) func listEmployees() : async [ErpTypes.Employee] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listEmployees: admin only");
    };
    ErpLib.listEmployees(employees);
  };

  /// Assign a healthcare role to an employee. Admin only.
  public shared ({ caller }) func assignEmployeeRole(
    employeeId : Common.EmployeeId,
    role : Common.HealthcareRole,
  ) : async ErpTypes.Result<ErpTypes.Employee> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("assignEmployeeRole: admin only");
    };
    ErpLib.assignRole(employees, employeeId, role);
  };

  /// Create a payroll record. Admin only.
  public shared ({ caller }) func createPayroll(
    employeeId : Common.EmployeeId,
    grossKES : Nat,
    deductionsKES : Nat,
    period : Text,
  ) : async ErpTypes.Result<ErpTypes.PayrollRecord> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("createPayroll: admin only");
    };
    ErpLib.createPayroll(payroll, nextPayrollId, employeeId, grossKES, deductionsKES, period);
  };

  /// Add a benefit for an employee. Admin only.
  public shared ({ caller }) func addBenefit(
    employeeId : Common.EmployeeId,
    type_ : Text,
    description : Text,
    valueKES : Nat,
  ) : async ErpTypes.Result<ErpTypes.Benefit> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("addBenefit: admin only");
    };
    ErpLib.addBenefit(benefits, nextBenefitId, employeeId, type_, description, valueKES);
  };

  /// Create a performance review. Admin only.
  public shared ({ caller }) func createPerformanceReview(
    employeeId : Common.EmployeeId,
    period : Text,
    rating : Nat,
    comments : Text,
  ) : async ErpTypes.Result<ErpTypes.PerformanceReview> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("createPerformanceReview: admin only");
    };
    ErpLib.createPerformanceReview(performanceReviews, nextReviewId, employeeId, period, rating, comments);
  };

  /// Add a ledger entry (Accountant module). Admin only.
  public shared ({ caller }) func addLedgerEntry(
    account : Text,
    description : Text,
    debitKES : Nat,
    creditKES : Nat,
  ) : async ErpTypes.Result<ErpTypes.LedgerEntry> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("addLedgerEntry: admin only");
    };
    ErpLib.addLedgerEntry(ledger, nextLedgerId, account, description, debitKES, creditKES);
  };

  /// Set a budget. Admin only.
  public shared ({ caller }) func setBudget(
    department : Text,
    period : Text,
    allocatedKES : Nat,
  ) : async ErpTypes.Result<ErpTypes.Budget> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("setBudget: admin only");
    };
    ErpLib.setBudget(budgets, nextBudgetId, department, period, allocatedKES);
  };

  /// Create a marketing campaign. Admin only.
  public shared ({ caller }) func createMarketingCampaign(
    name : Text,
    channel : Text,
    budgetKES : Nat,
    targetKES : Nat,
  ) : async ErpTypes.Result<ErpTypes.MarketingCampaign> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("createMarketingCampaign: admin only");
    };
    ErpLib.createCampaign(marketingCampaigns, nextMarketingCampaignId, name, channel, budgetKES, targetKES);
  };

  /// Set a sales target/quota. Admin only.
  public shared ({ caller }) func setSalesTarget(
    employeeId : Common.EmployeeId,
    period : Text,
    quotaKES : Nat,
  ) : async ErpTypes.Result<ErpTypes.SalesTarget> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("setSalesTarget: admin only");
    };
    ErpLib.setSalesTarget(salesTargets, nextSalesTargetId, employeeId, period, quotaKES);
  };

  /// Onboard a new sales client. Admin only.
  public shared ({ caller }) func onboardSalesClient(
    name : Text,
    contact : Text,
    region : Text,
    onboardedBy : Common.EmployeeId,
  ) : async ErpTypes.Result<ErpTypes.SalesClient> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("onboardSalesClient: admin only");
    };
    ErpLib.onboardSalesClient(salesClients, nextSalesClientId, name, contact, region, onboardedBy);
  };

  /// Create a KRA tax filing. Admin only.
  public shared ({ caller }) func createKRATaxFiling(
    period : Text,
    type_ : Text,
    amountKES : Nat,
  ) : async ErpTypes.Result<ErpTypes.KRATaxFiling> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("createKRATaxFiling: admin only");
    };
    ErpLib.createKRATaxFiling(kraFilings, nextKraFilingId, period, type_, amountKES);
  };
};
