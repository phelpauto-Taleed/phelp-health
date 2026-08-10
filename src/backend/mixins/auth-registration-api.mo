// Auth-registration domain public API mixin.
//
// Exposes the master credential recognition / linking / role-switching and
// the duplicate registration guards as public canister methods. The mixin
// receives the persisted masterRoleSelections map plus the patient and
// pharmacy maps needed for duplicate checks.

import Map "mo:core/Map";
import Principal "mo:core/Principal";

import Common "../types/common";
import PatientTypes "../types/patient";
import PharmacyTypes "../types/pharmacy";
import AuthRegistrationTypes "../types/auth-registration";
import AuthRegistrationLib "../lib/auth-registration";

mixin (
  masterRoleSelections : Map.Map<Principal, AuthRegistrationTypes.MasterRoleSelection>,
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
) {
  /// Recognize the caller at sign-in by phone number. Returns `#master`
  /// with the linked principal (if any) and the active role when the phone
  /// matches the master credential; `#regular` otherwise. Query so the
  /// frontend can call it on every sign-in without an update round-trip.
  public query func recognizeMaster(
    phone : Text,
  ) : async AuthRegistrationTypes.MasterRecognition {
    AuthRegistrationLib.recognizeMaster(masterRoleSelections, phone);
  };

  /// Link the caller's principal to the master account. Called once at the
  /// first sign-in of the master credential (when `recognizeMaster` returns
  /// `#master` with `linkedPrincipal = null`). Stores a role selection
  /// seeded with the default role. Returns the stored selection.
  public shared ({ caller }) func linkMasterPrincipal() : async AuthRegistrationTypes.MasterRoleSelection {
    if (caller.isAnonymous()) {
      return {
        principal = caller;
        activeRole = AuthRegistrationLib.defaultMasterRole;
        selectedAt = 0;
      };
    };
    AuthRegistrationLib.linkMasterPrincipal(masterRoleSelections, caller);
  };

  /// Switch the master account's active role. Updates the persisted
  /// selection so the new role is restored on subsequent sign-ins. Returns
  /// the updated selection. Only the linked master principal may call this.
  public shared ({ caller }) func switchMasterRole(
    role : AuthRegistrationTypes.MasterRole,
  ) : async AuthRegistrationTypes.MasterRoleSelection {
    AuthRegistrationLib.switchMasterRole(masterRoleSelections, caller, role);
  };

  /// Get the master account's currently active role for the caller. Returns
  /// null if the caller is not the linked master.
  public query ({ caller }) func getMasterActiveRole() : async ?AuthRegistrationTypes.MasterRole {
    AuthRegistrationLib.getMasterActiveRole(masterRoleSelections, caller);
  };

  /// True if the caller is the linked master account.
  public query ({ caller }) func isMasterAccount() : async Bool {
    AuthRegistrationLib.isMasterPrincipal(masterRoleSelections, caller);
  };

  /// Check whether a phone number already exists across all registered
  /// users. Returns `#duplicate` with a ready-to-show message directing the
  /// user to the staff chat helpdesk when a collision is found.
  public query func checkDuplicatePhone(
    phone : Text,
  ) : async AuthRegistrationTypes.DuplicateCheckResult {
    AuthRegistrationLib.checkDuplicatePhone(patients, pharmacies, phone);
  };

  /// Check whether a national ID already exists across all registered
  /// users. Returns `#duplicate` with a ready-to-show message directing the
  /// user to the staff chat helpdesk when a collision is found.
  public query func checkDuplicateNationalId(
    nationalId : Text,
  ) : async AuthRegistrationTypes.DuplicateCheckResult {
    AuthRegistrationLib.checkDuplicateNationalId(patients, nationalId);
  };

  /// Combined duplicate check for member (patient) registration. Checks
  /// both phone and national ID; the first collision wins.
  public query func checkMemberRegistrationDuplicates(
    phone : Text,
    nationalId : Text,
  ) : async AuthRegistrationTypes.DuplicateCheckResult {
    AuthRegistrationLib.checkMemberRegistrationDuplicates(patients, pharmacies, phone, nationalId);
  };

  /// Combined duplicate check for provider registration. Phone is checked
  /// only when supplied (pharmacies carry a phone); national ID is checked
  /// only when supplied.
  public query func checkProviderRegistrationDuplicates(
    phone : ?Text,
    nationalId : ?Text,
  ) : async AuthRegistrationTypes.DuplicateCheckResult {
    AuthRegistrationLib.checkProviderRegistrationDuplicates(patients, pharmacies, phone, nationalId);
  };
};
