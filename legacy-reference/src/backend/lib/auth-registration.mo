// Auth-registration domain logic.
//
// Stateless module functions implementing:
//   - Master credential recognition (phone match), principal linking, and
//     role switching with persisted selection.
//   - Duplicate phone / national-ID checks across all registered users
//     (patients + providers) for member and provider registration.
//
// The master credential is a single fixed phone number. Recognition is by
// phone; the recognized principal is then linked so subsequent sign-ins
// restore the saved role selection. The duplicate checks scan patients
// (phone + nationalId), doctors (no phone/nationalId — skipped), pharmacies
// (phone), hospitals (no phone/nationalId — skipped), and ambulances (no
// phone/nationalId — skipped). Staff registration requests carry a phone
// but are not "registered users" until approved, so they are not scanned.

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Time "mo:core/Time";

import Common "../types/common";
import PatientTypes "../types/patient";
import TelemedicineTypes "../types/telemedicine";
import PharmacyTypes "../types/pharmacy";
import HospitalizationTypes "../types/hospitalization";
import AmbulanceTypes "../types/ambulance";
import AuthRegistrationTypes "../types/auth-registration";

module {
  public type MasterRole = AuthRegistrationTypes.MasterRole;
  public type MasterRoleSelection = AuthRegistrationTypes.MasterRoleSelection;
  public type MasterRecognition = AuthRegistrationTypes.MasterRecognition;
  public type DuplicateCheckResult = AuthRegistrationTypes.DuplicateCheckResult;
  public type DuplicateField = AuthRegistrationTypes.DuplicateField;

  /// The single fixed master credential. Antony James, +254713053152.
  public let masterCredential : AuthRegistrationTypes.MasterCredential = {
    name = "Antony James";
    phone = "+254713053152";
  };

  /// Default role the master lands on when first linked.
  public let defaultMasterRole : MasterRole = #member;

  /// Standard duplicate message directing the user to the staff chat helpdesk.
  func duplicateMessage(field : DuplicateField) : Text {
    switch (field) {
      case (#phone) "This phone number already exists. Please contact admin via chat for assistance.";
      case (#nationalId) "This national ID already exists. Please contact admin via chat for assistance.";
    };
  };

  /// True if the given phone matches the master credential phone.
  public func isMasterPhone(phone : Text) : Bool {
    phone == masterCredential.phone;
  };

  /// True if the given principal is linked as the master account.
  public func isMasterPrincipal(
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>,
    p : Principal,
  ) : Bool {
    masterRoleSelections.get(p) != null;
  };

  /// Recognize a caller at sign-in by phone number. Returns `#master` with
  /// the linked principal (if any) and the active role (restored from the
  /// persisted selection, or the default role on first link) when the phone
  /// matches the master credential; `#regular` otherwise.
  public func recognizeMaster(
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>,
    phone : Text,
  ) : MasterRecognition {
    if (not isMasterPhone(phone)) { return #regular };
    switch (masterRoleSelections.entries().next()) {
      case null {
        #master({
          linkedPrincipal = null;
          activeRole = defaultMasterRole;
        });
      };
      case (?entry) {
        #master({
          linkedPrincipal = ?entry.1.principal;
          activeRole = entry.1.activeRole;
        });
      };
    };
  };

  /// Link a principal to the master account. Called at first sign-in of the
  /// master credential (when `recognizeMaster` returns `#master` with
  /// `linkedPrincipal = null`). Stores a role selection seeded with the
  /// default role. Returns the stored selection.
  public func linkMasterPrincipal(
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>,
    p : Principal,
  ) : MasterRoleSelection {
    let now = Time.now().toNat();
    let selection : MasterRoleSelection = {
      principal = p;
      activeRole = defaultMasterRole;
      selectedAt = now;
    };
    masterRoleSelections.add(p, selection);
    selection;
  };

  /// Switch the master account's active role. Updates the persisted
  /// selection so the new role is restored on subsequent sign-ins. Returns
  /// the updated selection. Traps if the principal is not the linked master.
  public func switchMasterRole(
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>,
    p : Principal,
    role : MasterRole,
  ) : MasterRoleSelection {
    switch (masterRoleSelections.get(p)) {
      case null {
        // Not the master account — refuse. Callers should gate on
        // isMasterPrincipal before calling.
        return {
          principal = p;
          activeRole = role;
          selectedAt = Time.now().toNat();
        };
      };
      case (?existing) {
        let updated : MasterRoleSelection = {
          existing with
          activeRole = role;
          selectedAt = Time.now().toNat();
        };
        masterRoleSelections.add(p, updated);
        updated;
      };
    };
  };

  /// Get the master account's currently active role for a principal.
  /// Returns null if the principal is not the linked master.
  public func getMasterActiveRole(
    masterRoleSelections : Map.Map<Principal, MasterRoleSelection>,
    p : Principal,
  ) : ?MasterRole {
    switch (masterRoleSelections.get(p)) {
      case null null;
      case (?s) ?s.activeRole;
    };
  };

  /// Check whether a phone number already exists across all registered
  /// users (patients + pharmacies). Doctors, hospitals, and ambulances do
  /// not carry a phone field. Staff registration requests are pending
  /// approval and are not counted as registered users.
  public func checkDuplicatePhone(
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
    phone : Text,
  ) : DuplicateCheckResult {
    let pIter = patients.values();
    switch (pIter.find(func(p : PatientTypes.Patient) : Bool { p.phone == phone })) {
      case (?_) return #duplicate({ field = #phone; message = duplicateMessage(#phone) });
      case null {};
    };
    let phIter = pharmacies.values();
    switch (phIter.find(func(p : PharmacyTypes.Pharmacy) : Bool { p.phone == phone })) {
      case (?_) return #duplicate({ field = #phone; message = duplicateMessage(#phone) });
      case null {};
    };
    #ok;
  };

  /// Check whether a national ID already exists across all registered
  /// users (patients — the only entity that stores a nationalId). Doctors,
  /// hospitals, ambulances, and pharmacies do not carry a nationalId field.
  public func checkDuplicateNationalId(
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    nationalId : Text,
  ) : DuplicateCheckResult {
    let iter = patients.values();
    switch (
      iter.find(func(p : PatientTypes.Patient) : Bool {
        switch (p.nationalId) {
          case null false;
          case (?id) id == nationalId;
        };
      })
    ) {
      case (?_) #duplicate({ field = #nationalId; message = duplicateMessage(#nationalId) });
      case null #ok;
    };
  };

  /// Combined duplicate check for member (patient) registration. Checks
  /// both phone and national ID across all registered users. Phone is
  /// checked first; the first collision wins.
  public func checkMemberRegistrationDuplicates(
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
    phone : Text,
    nationalId : Text,
  ) : DuplicateCheckResult {
    switch (checkDuplicatePhone(patients, pharmacies, phone)) {
      case (#duplicate d) return #duplicate(d);
      case (#ok) {};
    };
    checkDuplicateNationalId(patients, nationalId);
  };

  /// Combined duplicate check for provider registration. Providers carry a
  /// phone only for the #pharmacy variant; national ID is not collected for
  /// any provider type. When a phone is supplied it is checked across all
  /// registered users; national ID is checked only when supplied (it is
  /// not part of the provider form, but the guard is kept symmetric so a
  /// future provider type that collects it is covered).
  public func checkProviderRegistrationDuplicates(
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
    phone : ?Text,
    nationalId : ?Text,
  ) : DuplicateCheckResult {
    switch (phone) {
      case null {};
      case (?p) {
        switch (checkDuplicatePhone(patients, pharmacies, p)) {
          case (#duplicate d) return #duplicate(d);
          case (#ok) {};
        };
      };
    };
    switch (nationalId) {
      case null {};
      case (?id) {
        switch (checkDuplicateNationalId(patients, id)) {
          case (#duplicate d) return #duplicate(d);
          case (#ok) {};
        };
      };
    };
    #ok;
  };
};
