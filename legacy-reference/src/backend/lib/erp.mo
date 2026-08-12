import Array "mo:core/Array";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Time "mo:core/Time";

import Common "../types/common";
import ErpTypes "../types/erp";

module {
  public type Employee = ErpTypes.Employee;
  public type EmployeeId = ErpTypes.EmployeeId;
  public type PayrollRecord = ErpTypes.PayrollRecord;
  public type Benefit = ErpTypes.Benefit;
  public type PerformanceReview = ErpTypes.PerformanceReview;
  public type LedgerEntry = ErpTypes.LedgerEntry;
  public type Budget = ErpTypes.Budget;
  public type MarketingCampaign = ErpTypes.MarketingCampaign;
  public type SalesTarget = ErpTypes.SalesTarget;
  public type SalesClient = ErpTypes.SalesClient;
  public type KRATaxFiling = ErpTypes.KRATaxFiling;
  public type Result<T> = ErpTypes.Result<T>;

  /// Onboard a new employee (HR module).
  public func onboardEmployee(
    employees : Map.Map<EmployeeId, Employee>,
    nextId : { var next : Nat },
    input : ErpTypes.EmployeeInput,
  ) : Result<Employee> {
    if (input.name.size() == 0 or input.email.size() == 0) {
      return #err(#invalidInput);
    };
    let now = Time.now().toNat();
    let id = nextId.next;
    nextId.next := id + 1;
    let emp : Employee = {
      id;
      principal = null;
      name = input.name;
      email = input.email;
      role = input.role;
      department = input.department;
      salaryKES = input.salaryKES;
      active = true;
      hiredAt = now;
    };
    employees.add(id, emp);
    #ok(emp);
  };

  /// Get an employee by id.
  public func getEmployee(
    employees : Map.Map<EmployeeId, Employee>,
    employeeId : EmployeeId,
  ) : ?Employee {
    employees.get(employeeId);
  };

  /// List all employees.
  public func listEmployees(
    employees : Map.Map<EmployeeId, Employee>,
  ) : [Employee] {
    let arr = employees.toArray();
    let n = arr.size();
    Array.tabulate(n, func(i : Nat) : Employee { arr[i].1 });
  };

  /// Assign a healthcare role to an employee.
  public func assignRole(
    employees : Map.Map<EmployeeId, Employee>,
    employeeId : EmployeeId,
    role : Common.HealthcareRole,
  ) : Result<Employee> {
    switch (employees.get(employeeId)) {
      case null #err(#notFound);
      case (?e) {
        let updated : Employee = { e with role };
        employees.add(employeeId, updated);
        #ok(updated);
      };
    };
  };

  /// Create a payroll record.
  public func createPayroll(
    payroll : Map.Map<Nat, PayrollRecord>,
    nextId : { var next : Nat },
    employeeId : EmployeeId,
    grossKES : Nat,
    deductionsKES : Nat,
    period : Text,
  ) : Result<PayrollRecord> {
    let id = nextId.next;
    nextId.next := id + 1;
    let netKES = if (grossKES >= deductionsKES) { grossKES - deductionsKES } else { 0 };
    let rec : PayrollRecord = {
      id;
      employeeId;
      grossKES;
      deductionsKES;
      netKES;
      period;
      paidAt = null;
    };
    payroll.add(id, rec);
    #ok(rec);
  };

  /// Add a benefit for an employee.
  public func addBenefit(
    benefits : Map.Map<Nat, Benefit>,
    nextId : { var next : Nat },
    employeeId : EmployeeId,
    type_ : Text,
    description : Text,
    valueKES : Nat,
  ) : Result<Benefit> {
    let id = nextId.next;
    nextId.next := id + 1;
    let b : Benefit = {
      id;
      employeeId;
      benefitType = type_;
      description;
      valueKES;
    };
    benefits.add(id, b);
    #ok(b);
  };

  /// Create a performance review.
  public func createPerformanceReview(
    reviews : Map.Map<Nat, PerformanceReview>,
    nextId : { var next : Nat },
    employeeId : EmployeeId,
    period : Text,
    rating : Nat,
    comments : Text,
  ) : Result<PerformanceReview> {
    let now = Time.now().toNat();
    let id = nextId.next;
    nextId.next := id + 1;
    let r : PerformanceReview = {
      id;
      employeeId;
      period;
      rating;
      comments;
      reviewedAt = now;
    };
    reviews.add(id, r);
    #ok(r);
  };

  /// Add a ledger entry (Accountant module).
  public func addLedgerEntry(
    ledger : Map.Map<Nat, LedgerEntry>,
    nextId : { var next : Nat },
    account : Text,
    description : Text,
    debitKES : Nat,
    creditKES : Nat,
  ) : Result<LedgerEntry> {
    let now = Time.now().toNat();
    let id = nextId.next;
    nextId.next := id + 1;
    let e : LedgerEntry = {
      id;
      account;
      description;
      debitKES;
      creditKES;
      timestamp = now;
    };
    ledger.add(id, e);
    #ok(e);
  };

  /// Create/update a budget.
  public func setBudget(
    budgets : Map.Map<Nat, Budget>,
    nextId : { var next : Nat },
    department : Text,
    period : Text,
    allocatedKES : Nat,
  ) : Result<Budget> {
    let id = nextId.next;
    nextId.next := id + 1;
    let b : Budget = {
      id;
      department;
      period;
      allocatedKES;
      spentKES = 0;
    };
    budgets.add(id, b);
    #ok(b);
  };

  /// Create a marketing campaign.
  public func createCampaign(
    campaigns : Map.Map<Nat, MarketingCampaign>,
    nextId : { var next : Nat },
    name : Text,
    channel : Text,
    budgetKES : Nat,
    targetKES : Nat,
  ) : Result<MarketingCampaign> {
    let now = Time.now().toNat();
    let id = nextId.next;
    nextId.next := id + 1;
    let c : MarketingCampaign = {
      id;
      name;
      channel;
      budgetKES;
      targetKES;
      realizedKES = 0;
      startDate = now;
      endDate = null;
    };
    campaigns.add(id, c);
    #ok(c);
  };

  /// Set a sales target/quota.
  public func setSalesTarget(
    targets : Map.Map<Nat, SalesTarget>,
    nextId : { var next : Nat },
    employeeId : EmployeeId,
    period : Text,
    quotaKES : Nat,
  ) : Result<SalesTarget> {
    let id = nextId.next;
    nextId.next := id + 1;
    let t : SalesTarget = {
      id;
      employeeId;
      period;
      quotaKES;
      realizedKES = 0;
    };
    targets.add(id, t);
    #ok(t);
  };

  /// Onboard a new sales client.
  public func onboardSalesClient(
    clients : Map.Map<Nat, SalesClient>,
    nextId : { var next : Nat },
    name : Text,
    contact : Text,
    region : Text,
    onboardedBy : EmployeeId,
  ) : Result<SalesClient> {
    let now = Time.now().toNat();
    let id = nextId.next;
    nextId.next := id + 1;
    let c : SalesClient = {
      id;
      name;
      contact;
      region;
      onboardedBy;
      status = #onboarded;
      createdAt = now;
    };
    clients.add(id, c);
    #ok(c);
  };

  /// Create a KRA tax filing.
  public func createKRATaxFiling(
    filings : Map.Map<Nat, KRATaxFiling>,
    nextId : { var next : Nat },
    period : Text,
    type_ : Text,
    amountKES : Nat,
  ) : Result<KRATaxFiling> {
    let now = Time.now().toNat();
    let id = nextId.next;
    nextId.next := id + 1;
    let f : KRATaxFiling = {
      id;
      period;
      filingType = type_;
      amountKES;
      filedAt = now;
      status = #draft;
    };
    filings.add(id, f);
    #ok(f);
  };
};
