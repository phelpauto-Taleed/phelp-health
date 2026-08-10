// Auth-registration domain types.
//
// Two concerns live here:
//   1. Master credential — a single special account (Antony James,
//      +254701148243) recognized at sign-in as a role-switcher that can move
//      between Member, Ambulance Driver, Admin, and Customer Service views
//      without re-authentication.
//   2. Duplicate registration guards — member and provider registration must
//      reject a phone number or national ID that already exists across all
//      registered users, with a message directing the user to the staff chat
//      helpdesk.
//
// The master credential is matched by phone number at sign-in time. Once
// recognized, the master principal is linked to the master profile and a
// per-principal active role selection is stored so the role-switcher state
// persists across sessions.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;

  /// The four views the master credential can switch between. These map to
  /// the platform's role surfaces (member app, ambulance driver app, admin
  /// console, customer-service shared inbox) without re-authentication.
  public type MasterRole = {
    #member;
    #driver;
    #admin;
    #customerService;
  };

  /// The fixed master credential profile. There is exactly one master
  /// account; its identity is the phone number, and its principal is linked
  /// at first sign-in.
  public type MasterCredential = {
    name : Text;
    phone : Text;
  };

  /// Recognition result returned at sign-in. `#master` carries the linked
  /// principal (if any) and the currently active role; `#regular` means the
  /// caller is not the master account.
  public type MasterRecognition = {
    #master : {
      linkedPrincipal : ?Principal;
      activeRole : MasterRole;
    };
    #regular;
  };

  /// Which field collided during a duplicate registration check.
  public type DuplicateField = {
    #phone;
    #nationalId;
  };

  /// Result of a duplicate registration check. `#ok` means no collision;
  /// `#duplicate` carries the field that collided and a ready-to-show
  /// message that directs the user to the staff chat helpdesk.
  public type DuplicateCheckResult = {
    #ok;
    #duplicate : {
      field : DuplicateField;
      message : Text;
    };
  };

  /// Persisted per-principal master role selection. One row per principal
  /// that has been linked as the master account; `activeRole` is the last
  /// role the master switched to and is restored on subsequent sign-ins.
  public type MasterRoleSelection = {
    principal : Principal;
    activeRole : MasterRole;
    selectedAt : Timestamp;
  };
};
