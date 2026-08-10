import Array "mo:core/Array";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Text "mo:core/Text";
import Time "mo:core/Time";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import PatientTypes "../types/patient";
import TelemedicineTypes "../types/telemedicine";
import AttachmentTypes "../types/attachment";
import PharmacyTypes "../types/pharmacy";
import HospitalizationTypes "../types/hospitalization";
import AmbulanceTypes "../types/ambulance";
import ErpTypes "../types/erp";
  import RegistrationTypes "../types/registration";
  import AuthCredentialsTypes "../types/auth-credentials";
  import StaffApprovalAuditTypes "../types/staff-approval-audit";
  import StaffApprovalTypes "../types/staff-approval";

import PatientLib "patient";
import TelemedicineLib "telemedicine";
import PharmacyLib "pharmacy";
import HospitalizationLib "hospitalization";
import AmbulanceLib "ambulance";
import ErpLib "erp";
import AuthCredentialsLib "auth-credentials";
import AuthRegistrationLib "auth-registration";
import StaffApprovalAuditLib "staff-approval-audit";

module {
  public type StaffRegistrationRequest = RegistrationTypes.StaffRegistrationRequest;
  public type StaffRequestId = Common.StaffRequestId;
  public type Result<T> = RegistrationTypes.Result<T>;
  public type StaffRegistrationResult = RegistrationTypes.StaffRegistrationResult;

  /// Map a StaffRole to the corresponding HealthcareRole for employee
  /// onboarding. #admin has no HealthcareRole equivalent and is mapped to
  /// #case_handler as a fallback (platform admin privileges come from the
  /// AccessControl UserRole, not the HealthcareRole).
  func staffRoleToHealthcareRole(role : Common.StaffRole) : Common.HealthcareRole {
    switch (role) {
      case (#caseHandler) #case_handler;
      case (#ceo) #ceo;
      case (#hr) #hr;
      case (#accountant) #accountant;
      case (#marketing) #marketing;
      case (#sales) #sales;
      case (#admin) #case_handler;
    };
  };

  /// Map a StaffRole to the platform-level AccessControl UserRole. Only #admin
  /// staff get the platform #admin role; all others get #user.
  func staffRoleToUserRole(role : Common.StaffRole) : AccessControl.UserRole {
    switch (role) {
      case (#admin) #admin;
      case _ #user;
    };
  };

  /// Register a member (single-step patient signup consolidating phase1+phase2).
  /// Delegates to the existing patient domain logic, then promotes the
  /// onboardingPhase to #complete since name+phone+ID are captured in one form.
  /// After the patient record is created, a MemberCredential is stored keyed
  /// by phone so the member can sign in with phone + password (custom
  /// password or National ID as the default).
  ///
  /// Validation order (each returns a precise, field-level error so the
  /// frontend can show which field is invalid instead of a generic
  /// `#invalidInput`):
  ///   1. Required fields (name, phone, nationalId) — `#fieldError`
  ///   2. Password strength (custom password or nationalId fallback) —
  ///      `#weakPassword`
  ///   3. Duplicate phone + national ID across all registered users —
  ///      `#duplicatePhone` / `#duplicateNationalId`
  ///   4. Patient signup + profile completion + credential creation —
  ///      upstream errors are surfaced, never swallowed.
  public func registerMember(
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    byPrincipal : Map.Map<Principal, Common.PatientId>,
    nextPatientId : { var next : Nat },
    memberCredentials : Map.Map<Text, AuthCredentialsTypes.MemberCredential>,
    pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
    caller : Principal,
    input : RegistrationTypes.MemberRegistrationInput,
  ) : Result<Common.PatientId> {
    // 1. Required-field validation with field-level messages.
    if (input.name.size() == 0) {
      return #err(#fieldError({ field = "name"; message = "name is required" }));
    };
    if (input.phone.size() == 0) {
      return #err(#fieldError({ field = "phone"; message = "phone is required" }));
    };
    if (input.nationalId.size() == 0) {
      return #err(#fieldError({ field = "nationalId"; message = "national ID is required" }));
    };
    // Normalize the national ID up front (trim whitespace) so the SAME
    // normalized value is used for the patient record, the credential
    // nationalId field, the default-password hash, and the duplicate check.
    // This guarantees the value hashed at registration is the value the
    // sign-in flow will compare against when the member types their national
    // ID as the default password — no divergence between registration and a
    // later SignInPage sign-in.
    let normalizedNationalId = AuthCredentialsLib.normalizeNationalId(input.nationalId);
    if (normalizedNationalId.size() == 0) {
      return #err(#fieldError({ field = "nationalId"; message = "national ID is required" }));
    };
    // Build a normalized input copy so every downstream call (effectivePassword,
    // createCredential, completeProfile, duplicate check) uses the trimmed
    // national ID. The custom password (when supplied) is passed through
    // unchanged — only the nationalId fallback is normalized.
    let normalizedInput : RegistrationTypes.MemberRegistrationInput = {
      input with
      nationalId = normalizedNationalId;
    };
    // 2. Password strength. The effective password is the custom password if
    //    supplied, otherwise the normalized nationalId. Validate the effective
    //    password so a member who relies on the nationalId fallback is still
    //    guarded (a nationalId shorter than MIN_PASSWORD_LENGTH is rejected
    //    as weak).
    let effectivePwd = AuthCredentialsLib.effectivePassword(normalizedInput);
    switch (AuthCredentialsLib.validatePassword(effectivePwd)) {
      case (?msg) return #err(#weakPassword({ message = msg }));
      case null {};
    };
    // 3. Duplicate phone + national ID across all registered users. The
    //    duplicate-check helpers normalize the phone with the shared
    //    normalizePhone helper, so a non-canonical input matches the
    //    canonical key the credential was stored under. The national ID is
    //    checked against the normalized value so a whitespace-padded ID does
    //    not bypass the duplicate guard.
    switch (
      AuthRegistrationLib.checkMemberRegistrationDuplicates(
        patients, pharmacies, input.phone, normalizedNationalId,
      )
    ) {
      case (#ok) {};
      case (#duplicate d) {
        switch (d.field) {
          case (#phone) return #err(#duplicatePhone({ message = d.message }));
          case (#nationalId) return #err(#duplicateNationalId({ message = d.message }));
        };
      };
    };
    // Phase 1: phone + name. OTP is not part of the consolidated registration
    // flow; pass a placeholder to satisfy the existing signup validation.
    let signupInput : PatientTypes.PatientSignupInput = {
      phone = input.phone;
      name = input.name;
      otpCode = "registration";
    };
    switch (PatientLib.signup(patients, byPrincipal, nextPatientId, caller, signupInput)) {
      case (#err e) return #err(e);
      case (#ok patient) {
        // Phase 2: national ID. Dependents and SHA are not captured at
        // registration time; they default to empty/null. The normalized
        // national ID is stored on the patient record so it matches the
        // credential's nationalId field exactly.
        let completionInput : PatientTypes.ProfileCompletionInput = {
          nationalId = ?normalizedNationalId;
          passportNumber = null;
          dependents = [];
          sha = null;
        };
        switch (PatientLib.completeProfile(patients, patient.id, completionInput)) {
          case (#err e) return #err(e);
          case (#ok updated) {
            // Promote onboardingPhase to #complete (completeProfile sets #phase2).
            let now = Time.now().toNat();
            let complete : PatientTypes.Patient = {
              updated with
              onboardingPhase = #complete;
              updatedAt = now;
            };
            patients.add(patient.id, complete);
            // Store the member credential so the member can sign in with
            // phone + password. The effective password is the custom
            // password if supplied, otherwise the normalized National ID.
            // credentialKind = #member so signInWithPassword dispatches to
            // signInMember. The credential is created AFTER the patient
            // record is fully committed so a patient-creation failure never
            // leaves an orphaned credential.
            //
            // Atomicity: if the credential cannot be persisted, the patient
            // record is rolled back (removed) and a clear #internalError is
            // returned so the registration does not silently succeed with a
            // patient record but no credential (which would block sign-in
            // with a misleading 'no account found' error). A trap inside
            // createCredential would abort the whole message (Motoko
            // message-level atomicity rolls back all state changes), but the
            // explicit read-back check covers any non-trapping failure path.
            let credential = AuthCredentialsLib.createCredential(memberCredentials, normalizedInput, patient.id, #member);
            let credentialKey = AuthCredentialsLib.normalizePhone(normalizedInput.phone);
            switch (memberCredentials.get(credentialKey)) {
              case null {
                // Credential was not persisted — roll back the patient
                // record so the registration is atomic and the caller gets a
                // clear error instead of an orphaned patient record.
                patients.remove(patient.id);
                return #err(#internalError);
              };
              case (?stored) {
                // Confirm the persisted credential carries the patient id we
                // just created (defensive — guards against a future
                // createCredential change that ignores the patientId arg).
                if (stored.patientId != patient.id) {
                  patients.remove(patient.id);
                  memberCredentials.remove(credentialKey);
                  return #err(#internalError);
                };
                #ok(patient.id);
              };
            };
          };
        };
      };
    };
  };

  /// Register a service provider. Dispatches to the existing domain-specific
  /// registration logic based on `providerType`, with verification status
  /// pending. Returns the provider ID.
  ///
  /// `gpsPin` is optional: doctors omit it; hospital and ambulance providers
  /// must supply it (validated here in the dispatch logic). Doctors reference
  /// a hospital by `hospitalId` and an optional `branchName`. Hospitals may
  /// define one or more `branches` at registration time.
  public func registerProvider(
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    doctors : Map.Map<Common.DoctorId, TelemedicineTypes.Doctor>,
    pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
    hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
    ambulances : Map.Map<Common.AmbulanceId, AmbulanceTypes.Ambulance>,
    attachments : Map.Map<TelemedicineLib.AttachmentKey, AttachmentTypes.DoctorHospitalAttachment>,
    nextDoctorId : { var next : Nat },
    nextPharmacyId : { var next : Nat },
    nextHospitalId : { var next : Nat },
    nextAmbulanceId : { var next : Nat },
    memberCredentials : Map.Map<Text, AuthCredentialsTypes.MemberCredential>,
    input : RegistrationTypes.ProviderRegistrationInput,
  ) : Result<Nat> {
    // Required-field validation with field-level messages.
    if (input.name.size() == 0) {
      return #err(#fieldError({ field = "name"; message = "name is required" }));
    };
    if (input.regNumber.size() == 0) {
      return #err(#fieldError({ field = "regNumber"; message = "registration number is required" }));
    };
    if (input.region.size() == 0) {
      return #err(#fieldError({ field = "region"; message = "region is required" }));
    };
    // Duplicate phone check for the pharmacy path (the only provider type
    // that carries a phone). National ID is not collected for any provider
    // type, so only the phone duplicate guard runs here.
    switch (input.providerType) {
      case (#pharmacy) {
        switch (input.phone) {
          case null {
            return #err(#fieldError({ field = "phone"; message = "phone is required" }));
          };
          case (?p) {
            switch (
              AuthRegistrationLib.checkProviderRegistrationDuplicates(
                patients, pharmacies, ?p, null,
              )
            ) {
              case (#ok) {};
              case (#duplicate d) {
                switch (d.field) {
                  case (#phone) return #err(#duplicatePhone({ message = d.message }));
                  case (#nationalId) return #err(#duplicateNationalId({ message = d.message }));
                };
              };
            };
          };
        };
      };
      case _ {};
    };
    switch (input.providerType) {
      case (#doctor) {
        // Doctors reference a hospital by id and an optional branch; no GPS pin.
        let hospitalId = switch (input.hospitalId) {
          case null return #err(#invalidInput);
          case (?h) h;
        };
        let specialization = switch (input.specialization) {
          case null return #err(#invalidInput);
          case (?s) s;
        };
        let doctorInput : TelemedicineTypes.DoctorRegistrationInput = {
          name = input.name;
          registrationNumber = input.regNumber;
          hospitalId;
          branchName = input.branchName;
          region = input.region;
          specialization;
          shaPuid = input.shaPuid;
          additionalHospitals = null; // single-hospital self-registration path
        };
        switch (TelemedicineLib.registerDoctor(doctors, hospitals, attachments, nextDoctorId, doctorInput)) {
          case (#err e) #err(e);
          case (#ok d) #ok(d.id);
        };
      };
      case (#hospital) {
        // Hospitals may register with or without a GPS pin. `gpsPin` is
        // optional; when omitted the hospital is stored with gps = null
        // and excluded from nearest-hospital search.
        switch (
          HospitalizationLib.registerHospital(
            hospitals, nextHospitalId,
            input.name, input.region, input.gpsPin, input.regNumber, input.branches,
            input.shaFid,
          )
        ) {
          case (#err e) #err(e);
          case (#ok h) #ok(h.id);
        };
      };
      case (#ambulance) {
        // Ambulances no longer require a static GPS pin — they are located
        // exclusively by live device coordinates reported via
        // `updateAmbulanceLocation`. `gpsPin` is optional and passed through
        // as `homeLocation` (?GeoPoint); when omitted the ambulance starts
        // with `currentLocation = null` until the first live update.
        let vehicleType = switch (input.vehicleType) {
          case null return #err(#invalidInput);
          case (?v) v;
        };
        let vehicleCount = switch (input.vehicleCount) {
          case null return #err(#invalidInput);
          case (?c) c;
        };
        ignore vehicleCount;
        // Register the first ambulance unit using the provided vehicle type as
        // the unitId and the provider name as the driverName placeholder.
        // `attendantName` and `registrationPlate` are not collected at
        // provider-registration time; they default to empty and can be
        // updated later by an admin.
        let ambulanceInput : AmbulanceTypes.AmbulanceRegistrationInput = {
          unitId = vehicleType;
          driverName = input.name;
          attendantName = "";
          registrationPlate = "";
          homeLocation = input.gpsPin;
          homeRegion = input.region;
        };
        switch (
          AmbulanceLib.registerAmbulance(
            ambulances, nextAmbulanceId, ambulanceInput,
          )
        ) {
          case (#err e) #err(e);
          case (#ok a) #ok(a.id);
        };
      };
      case (#pharmacy) {
        // Pharmacies require a phone. `gpsPin` is optional; when omitted
        // the pharmacy is stored with gps = null and excluded from
        // nearest-pharmacy search.
        let phone = switch (input.phone) {
          case null return #err(#invalidInput);
          case (?p) p;
        };
        let pharmacyInput : PharmacyTypes.PharmacyRegistrationInput = {
          name = input.name;
          registrationNumber = input.regNumber;
          region = input.region;
          gps = input.gpsPin;
          phone;
          open24Hours = null;
          lateNight = null;
          shaPharmacyId = input.shaPharmacyId;
        };
        switch (PharmacyLib.registerPharmacy(pharmacies, nextPharmacyId, pharmacyInput)) {
          case (#err e) #err(e);
          case (#ok p) {
            // Store a #provider credential keyed by the normalized phone so
            // the pharmacy can sign in with phone + password. The provider
            // password is the registration number (the only secret-like
            // field collected at provider-registration time); pharmacies
            // sign in with phone + regNumber. patientId = 0 marks this as
            // a non-member credential so signInProvider skips the patient
            // lookup. Only pharmacies collect a phone, so only the
            // pharmacy branch creates a provider credential; doctors,
            // hospitals, and ambulances have no phone and no sign-in
            // credential is created for them.
            ignore AuthCredentialsLib.createCredentialFromRaw(
              memberCredentials, phone, input.regNumber, "", 0, #provider,
            );
            #ok(p.id);
          };
        };
      };
    };
  };

  /// Submit a staff registration request (pending admin approval). Does NOT
  /// assign any role yet — that happens on approval.
  ///
  /// A pending MemberCredential is created at submission time keyed by the
  /// normalized phone with passwordHash derived from the nationalId and
  /// patientId = 0. This lets the newly registered staff member authenticate
  /// immediately via signInWithPassword so they can reach /staff/pending and
  /// poll getMyStaffRegistration for their approval status. Without this
  /// credential, pending staff cannot sign in at all (the only other
  /// credential-creation site is approveStaffRegistration, which runs after
  /// approval). On approval, approveStaffRegistration updates this credential
  /// in place rather than overwriting it.
  public func registerStaff(
    requests : Map.Map<StaffRequestId, StaffRegistrationRequest>,
    nextId : { var next : Nat },
    memberCredentials : Map.Map<Text, AuthCredentialsTypes.MemberCredential>,
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
    accessControlState : AccessControl.AccessControlState,
    caller : Principal,
    input : RegistrationTypes.StaffRegistrationInput,
  ) : StaffRegistrationResult {
    // Required-field validation with field-level messages.
    if (input.name.size() == 0) {
      return #err(#fieldError({ field = "name"; message = "name is required" }));
    };
    if (input.phone.size() == 0) {
      return #err(#fieldError({ field = "phone"; message = "phone is required" }));
    };
    if (input.nationalId.size() == 0) {
      return #err(#fieldError({ field = "nationalId"; message = "national ID is required" }));
    };
    // Password strength. Staff sign in with phone + nationalId, so the
    // nationalId IS the password. Validate it with the shared helper so a
    // short nationalId is rejected as a weak password up front.
    switch (AuthCredentialsLib.validatePassword(input.nationalId)) {
      case (?msg) return #err(#weakPassword({ message = msg }));
      case null {};
    };
    // Duplicate phone + national ID across all registered users. Staff
    // registration requests are pending approval and are not counted as
    // registered users, but a phone/nationalId that already belongs to a
    // registered member or pharmacy must still be rejected.
    switch (
      AuthRegistrationLib.checkMemberRegistrationDuplicates(
        patients, pharmacies, input.phone, input.nationalId,
      )
    ) {
      case (#ok) {};
      case (#duplicate d) {
        switch (d.field) {
          case (#phone) return #err(#duplicatePhone({ message = d.message }));
          case (#nationalId) return #err(#duplicateNationalId({ message = d.message }));
        };
      };
    };
    // Prevent duplicate pending requests from the same principal.
    let arr = requests.toArray();
    let existing = arr.find(func((_, r) : (StaffRequestId, StaffRegistrationRequest)) : Bool {
      switch (r.principal) {
        case null { false };
        case (?p) { Principal.equal(p, caller) and r.status == #pending };
      };
    });
    if (existing != null) {
      return #err(#alreadyExists);
    };
    let now = Time.now().toNat();
    let id = nextId.next;
    nextId.next := id + 1;
    // Master-admin bypass: when BOTH the normalized phone matches the
    // master phone (+254713053152) AND the national ID matches the master
    // national ID (22932481), grant UserRole #admin directly instead of
    // storing a #pending request. This mirrors the bootstrapMasterAdmin
    // direct-write pattern: AccessControl.assignRole traps when the caller
    // is not already an admin (the bootstrap gap), so the role is written
    // directly to accessControlState.userRoles and adminAssigned is flipped
    // to true. A partial match (master phone but wrong ID, or master ID but
    // wrong phone) falls through to the normal #pending flow.
    let normalizedPhone = AuthCredentialsLib.normalizePhone(input.phone);
    let isMasterBypass =
      normalizedPhone == "+254713053152"
      and input.nationalId == StaffApprovalTypes.masterNationalId;
    let requestStatus : RegistrationTypes.StaffRegistrationStatus =
      if (isMasterBypass) { #approved } else { #pending };
    let request : StaffRegistrationRequest = {
      id;
      principal = ?caller;
      name = input.name;
      phone = input.phone;
      nationalId = input.nationalId;
      staffRole = input.staffRole;
      status = requestStatus;
      submittedAt = now;
      reviewedBy = if (isMasterBypass) ?caller else null;
      reviewedAt = if (isMasterBypass) ?now else null;
    };
    requests.add(id, request);
    // Create the MemberCredential keyed by normalized phone so the staff
    // member can authenticate immediately. The password hash is derived
    // from the nationalId (staff sign in with phone + nationalId).
    // patientId = 0 marks this as a staff credential so signInWithPassword
    // skips the patient lookup. The phone key is normalized with the
    // shared helper so a staff member who registered with a
    // whitespace-padded phone can still sign in.
    let staffPhoneKey = normalizedPhone;
    let credential : AuthCredentialsTypes.MemberCredential = {
      phone = staffPhoneKey;
      passwordHash = AuthCredentialsLib.hashPassword(input.nationalId);
      nationalId = input.nationalId;
      patientId = 0;
      credentialKind = #staff;
      createdAt = now;
      updatedAt = now;
    };
    memberCredentials.add(staffPhoneKey, credential);
    if (isMasterBypass) {
      // Grant UserRole #admin directly via the bootstrap direct-write
      // pattern (AccessControl.assignRole traps when the caller is not
      // already an admin — the bootstrap gap this bypass closes).
      accessControlState.userRoles.add(caller, #admin);
      accessControlState.adminAssigned := true;
      #masterAdminGranted(id);
    } else {
      #ok(id);
    };
  };

  /// Get a staff registration request by id.
  public func getStaffRegistrationStatus(
    requests : Map.Map<StaffRequestId, StaffRegistrationRequest>,
    requestId : StaffRequestId,
  ) : Result<StaffRegistrationRequest> {
    switch (requests.get(requestId)) {
      case null #err(#notFound);
      case (?r) #ok(r);
    };
  };

  /// List all pending staff registration requests (admin view).
  public func listPendingStaffRegistrations(
    requests : Map.Map<StaffRequestId, StaffRegistrationRequest>,
  ) : [StaffRegistrationRequest] {
    let arr = requests.toArray();
    let n = arr.size();
    var count = 0;
    for (i in Nat.range(0, n)) {
      if (arr[i].1.status == #pending) { count := count + 1 };
    };
    var idx = 0;
    Array.tabulate(count, func(_ : Nat) : StaffRegistrationRequest {
      var found : ?StaffRegistrationRequest = null;
      var j = idx;
      while (found == null and j < n) {
        if (arr[j].1.status == #pending) {
          found := ?arr[j].1;
        };
        j := j + 1;
      };
      idx := j;
      switch (found) {
        case null { Runtime.trap("listPending: unreachable") };
        case (?r) r;
      };
    });
  };

  /// List all approved staff registration requests where the staff role is
  /// #admin (admin view). Mirrors listPendingStaffRegistrations but filters
  /// by status === #approved AND staffRole === #admin.
  public func listApprovedStaffRegistrations(
    requests : Map.Map<StaffRequestId, StaffRegistrationRequest>,
  ) : [StaffRegistrationRequest] {
    let arr = requests.toArray();
    let n = arr.size();
    var count = 0;
    for (i in Nat.range(0, n)) {
      if (arr[i].1.status == #approved and arr[i].1.staffRole == #admin) {
        count := count + 1;
      };
    };
    var idx = 0;
    Array.tabulate(count, func(_ : Nat) : StaffRegistrationRequest {
      var found : ?StaffRegistrationRequest = null;
      var j = idx;
      while (found == null and j < n) {
        if (arr[j].1.status == #approved and arr[j].1.staffRole == #admin) {
          found := ?arr[j].1;
        };
        j := j + 1;
      };
      idx := j;
      switch (found) {
        case null { Runtime.trap("listApproved: unreachable") };
        case (?r) r;
      };
    });
  };

  /// Approve a staff registration request. On approval the staff role is
  /// assigned via the platform AccessControl role assignment and an employee
  /// record is created via the ERP onboarding logic. Only admins can approve.
  /// A #approve StaffApprovalAuditEntry is appended to the staff-approval
  /// audit log so the approval is captured in the tamper-evident audit trail
  /// surfaced on the /admin/approval-audit page.
  public func approveStaffRegistration(
    requests : Map.Map<StaffRequestId, StaffRegistrationRequest>,
    accessControlState : AccessControl.AccessControlState,
    employees : Map.Map<Common.EmployeeId, ErpTypes.Employee>,
    nextEmployeeId : { var next : Nat },
    memberCredentials : Map.Map<Text, AuthCredentialsTypes.MemberCredential>,
    staffApprovalAuditLog : Map.Map<Nat, StaffApprovalAuditTypes.StaffApprovalAuditEntry>,
    staffApprovalAuditNextId : { var next : Nat },
    reviewer : Principal,
    requestId : StaffRequestId,
  ) : Result<StaffRegistrationRequest> {
    if (not AccessControl.isAdmin(accessControlState, reviewer)) {
      return #err(#forbidden);
    };
    switch (requests.get(requestId)) {
      case null #err(#notFound);
      case (?r) {
        if (r.status != #pending) {
          return #err(#conflict);
        };
        let now = Time.now().toNat();
        // Assign the platform-level UserRole to the requesting principal.
        let targetPrincipal = switch (r.principal) {
          case null reviewer;
          case (?p) p;
        };
        AccessControl.assignRole(accessControlState, reviewer, targetPrincipal, staffRoleToUserRole(r.staffRole));
        // Onboard an employee record with the corresponding HealthcareRole.
        let empInput : ErpTypes.EmployeeInput = {
          name = r.name;
          email = r.phone; // phone used as contact identifier; email not captured at registration
          role = staffRoleToHealthcareRole(r.staffRole);
          department = "Operations";
          salaryKES = 0;
        };
        switch (ErpLib.onboardEmployee(employees, nextEmployeeId, empInput)) {
          case (#err e) return #err(e);
          case (#ok _) {};
        };
        // Create or refresh the MemberCredential keyed by phone carrying the
        // captured nationalId so the staff member can sign in with phone +
        // nationalId. Staff have no patient record, so patientId is 0. The
        // password hash is derived from the nationalId (staff sign in with
        // phone + nationalId). The phone key is normalized with the shared
        // helper so a staff member approved with a phone containing
        // whitespace can still sign in. registerStaff already created a
        // pending credential at submission time; `add` overwrites it in
        // place with the same shape (passwordHash/nationalId are unchanged),
        // so the credential remains valid and the staff member can continue
        // to sign in without re-registering.
        let staffPhoneKey = AuthCredentialsLib.normalizePhone(r.phone);
        let credential : AuthCredentialsTypes.MemberCredential = {
          phone = staffPhoneKey;
          passwordHash = AuthCredentialsLib.hashPassword(r.nationalId);
          nationalId = r.nationalId;
          patientId = 0;
          credentialKind = #staff;
          createdAt = now;
          updatedAt = now;
        };
        memberCredentials.add(staffPhoneKey, credential);
        let updated : StaffRegistrationRequest = {
          r with
          status = #approved;
          reviewedBy = ?reviewer;
          reviewedAt = ?now;
        };
        requests.add(requestId, updated);
        // Append a #approve StaffApprovalAuditEntry. The approver name is
        // the reviewer's principal text (the admin who approved); the
        // target info comes from the approved request. The audit log is
        // append-only and tamper-evident.
        StaffApprovalAuditLib.appendAuditEntry(
          staffApprovalAuditLog, staffApprovalAuditNextId,
          reviewer.toText(),
          reviewer.toText(),
          targetPrincipal.toText(),
          r.name,
          r.phone,
          r.staffRole,
          #approve,
          now,
        );
        #ok(updated);
      };
    };
  };

  /// Reject a staff registration request. Only admins can reject. A #reject
  /// StaffApprovalAuditEntry is appended to the staff-approval audit log so
  /// the rejection is captured in the tamper-evident audit trail surfaced on
  /// the /admin/approval-audit page.
  public func rejectStaffRegistration(
    requests : Map.Map<StaffRequestId, StaffRegistrationRequest>,
    accessControlState : AccessControl.AccessControlState,
    staffApprovalAuditLog : Map.Map<Nat, StaffApprovalAuditTypes.StaffApprovalAuditEntry>,
    staffApprovalAuditNextId : { var next : Nat },
    reviewer : Principal,
    requestId : StaffRequestId,
  ) : Result<StaffRegistrationRequest> {
    if (not AccessControl.isAdmin(accessControlState, reviewer)) {
      return #err(#forbidden);
    };
    switch (requests.get(requestId)) {
      case null #err(#notFound);
      case (?r) {
        if (r.status != #pending) {
          return #err(#conflict);
        };
        let now = Time.now().toNat();
        let updated : StaffRegistrationRequest = {
          r with
          status = #rejected;
          reviewedBy = ?reviewer;
          reviewedAt = ?now;
        };
        requests.add(requestId, updated);
        // Append a #reject StaffApprovalAuditEntry. The target principal is
        // the staff registration's stored principal (or the reviewer as a
        // fallback when null, mirroring the approve path). The audit log is
        // append-only and tamper-evident.
        let targetPrincipal = switch (r.principal) {
          case null reviewer;
          case (?p) p;
        };
        StaffApprovalAuditLib.appendAuditEntry(
          staffApprovalAuditLog, staffApprovalAuditNextId,
          reviewer.toText(),
          reviewer.toText(),
          targetPrincipal.toText(),
          r.name,
          r.phone,
          r.staffRole,
          #reject,
          now,
        );
        #ok(updated);
      };
    };
  };

  /// Get the caller's own staff registration request (if any). Returns the
  /// most recent request matching the caller's principal.
  ///
  /// `phone` is optional. When provided (non-null), the lookup matches staff
  /// requests by normalized phone instead of by principal. This is the path
  /// used by phone-authenticated staff: their caller principal at sign-in is
  /// the actor identity, NOT the II principal stored on the request at
  /// registration time, so a principal-based match would return #notFound
  /// even for approved staff. Passing the phone just used to sign in lets
  /// the phone-based match recognize the staff record. When `phone` is null
  /// the lookup falls back to the original principal-based match (preserves
  /// the II-path behavior used by the staff pending page when the caller is
  /// the original II principal).
  public func getMyStaffRegistration(
    requests : Map.Map<StaffRequestId, StaffRegistrationRequest>,
    caller : Principal,
    phone : ?Text,
  ) : Result<StaffRegistrationRequest> {
    let arr = requests.toArray();
    let n = arr.size();
    // Wrap the match result in a mutable record so the inner while-loop
    // assignment updates the SAME binding the outer switch reads. A bare
    // `found := ?r;` inside the loop body shadows the outer `found` in Motoko
    // (a new local is created, the outer binding is never updated), which
    // previously caused the phone-authenticated staff lookup to ALWAYS return
    // #notFound. The record wrapper is passed by reference, so writes inside
    // the loop propagate to the outer scope.
    let result : { var value : ?StaffRegistrationRequest } = { var value = null };
    var i = 0;
    switch (phone) {
      case null {
        // Original principal-based match (II path).
        while (i < n) {
          let r = arr[i].1;
          switch (r.principal) {
            case null ();
            case (?p) {
              if (Principal.equal(p, caller)) {
                result.value := ?r;
              };
            };
          };
          i := i + 1;
        };
      };
      case (?ph) {
        // Phone-based match (phone-authenticated staff path). Normalize the
        // supplied phone with the shared helper so a whitespace-padded phone
        // still matches the request's phone field.
        let normalized = AuthCredentialsLib.normalizePhone(ph);
        while (i < n) {
          let r = arr[i].1;
          if (AuthCredentialsLib.normalizePhone(r.phone) == normalized) {
            result.value := ?r;
          };
          i := i + 1;
        };
      };
    };
    switch (result.value) {
      case null #err(#notFound);
      case (?r) #ok(r);
    };
  };
};
