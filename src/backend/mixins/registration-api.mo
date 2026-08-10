import Map "mo:core/Map";
import Principal "mo:core/Principal";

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
import RegistrationLib "../lib/registration";
import TelemedicineLib "../lib/telemedicine";

mixin (
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  patientsByPrincipal : Map.Map<Principal, Common.PatientId>,
  nextPatientId : { var next : Nat },
  doctors : Map.Map<Common.DoctorId, TelemedicineTypes.Doctor>,
  pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
  hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
  ambulances : Map.Map<Common.AmbulanceId, AmbulanceTypes.Ambulance>,
  attachments : Map.Map<TelemedicineLib.AttachmentKey, AttachmentTypes.DoctorHospitalAttachment>,
  nextDoctorId : { var next : Nat },
  nextPharmacyId : { var next : Nat },
  nextHospitalId : { var next : Nat },
  nextAmbulanceId : { var next : Nat },
  staffRegistrationRequests : Map.Map<Common.StaffRequestId, RegistrationTypes.StaffRegistrationRequest>,
  nextStaffRequestId : { var next : Nat },
  accessControlState : AccessControl.AccessControlState,
  employees : Map.Map<Common.EmployeeId, ErpTypes.Employee>,
  nextEmployeeId : { var next : Nat },
  memberCredentials : Map.Map<Text, AuthCredentialsTypes.MemberCredential>,
  staffApprovalAuditLog : Map.Map<Nat, StaffApprovalAuditTypes.StaffApprovalAuditEntry>,
  staffApprovalAuditNextId : { var next : Nat },
) {
  /// Register a member (single-step patient signup). Returns the patientId
  /// so the frontend can route directly to the AI triage agent.
  public shared ({ caller }) func registerMember(
    input : RegistrationTypes.MemberRegistrationInput,
  ) : async RegistrationTypes.Result<Common.PatientId> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    RegistrationLib.registerMember(
      patients, patientsByPrincipal, nextPatientId, memberCredentials, pharmacies, caller, input,
    );
  };

  /// Register a service provider. Dispatches to the existing domain-specific
  /// registration logic based on providerType, with verification status pending.
  public shared ({ caller }) func registerProvider(
    input : RegistrationTypes.ProviderRegistrationInput,
  ) : async RegistrationTypes.Result<Nat> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    RegistrationLib.registerProvider(
      patients, doctors, pharmacies, hospitals, ambulances, attachments,
      nextDoctorId, nextPharmacyId, nextHospitalId, nextAmbulanceId,
      memberCredentials,
      input,
    );
  };

  /// Submit a staff registration request. Returns:
  ///   - `#ok(id)` for the normal pending-approval flow.
  ///   - `#masterAdminGranted(id)` when the registrant matched BOTH the
  ///     master phone (+254713053152) and the master national ID (22932481),
  ///     in which case UserRole #admin was granted directly (no approval
  ///     step) and the StaffRegistrationRequest was stored with status
  ///     #approved. The frontend branches on this variant to route straight
  ///     to /admin with a "Super-admin access granted" message.
  ///   - `#err(...)` for validation or duplicate errors.
  public shared ({ caller }) func registerStaff(
    input : RegistrationTypes.StaffRegistrationInput,
  ) : async RegistrationTypes.StaffRegistrationResult {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    RegistrationLib.registerStaff(
      staffRegistrationRequests, nextStaffRequestId, memberCredentials,
      patients, pharmacies, accessControlState, caller, input,
    );
  };

  /// Get a staff registration request by id.
  public query func getStaffRegistrationStatus(
    requestId : Common.StaffRequestId,
  ) : async RegistrationTypes.Result<RegistrationTypes.StaffRegistrationRequest> {
    RegistrationLib.getStaffRegistrationStatus(staffRegistrationRequests, requestId);
  };

  /// List all pending staff registration requests (admin view).
  public query func listPendingStaffRegistrations() : async [RegistrationTypes.StaffRegistrationRequest] {
    RegistrationLib.listPendingStaffRegistrations(staffRegistrationRequests);
  };

  /// List all approved staff registration requests where the staff role is
  /// #admin (admin view). Mirrors listPendingStaffRegistrations.
  public query func listApprovedStaffRegistrations() : async [RegistrationTypes.StaffRegistrationRequest] {
    RegistrationLib.listApprovedStaffRegistrations(staffRegistrationRequests);
  };

  /// Approve a staff registration request (admin only). On approval the
  /// staff role is assigned via the platform AccessControl role assignment
  /// and an employee record is created via ERP onboarding. A #approve
  /// StaffApprovalAuditEntry is appended to the staff-approval audit log.
  public shared ({ caller }) func approveStaffRegistration(
    requestId : Common.StaffRequestId,
  ) : async RegistrationTypes.Result<RegistrationTypes.StaffRegistrationRequest> {
    RegistrationLib.approveStaffRegistration(
      staffRegistrationRequests, accessControlState,
      employees, nextEmployeeId, memberCredentials,
      staffApprovalAuditLog, staffApprovalAuditNextId,
      caller, requestId,
    );
  };

  /// Reject a staff registration request (admin only). A #reject
  /// StaffApprovalAuditEntry is appended to the staff-approval audit log.
  public shared ({ caller }) func rejectStaffRegistration(
    requestId : Common.StaffRequestId,
  ) : async RegistrationTypes.Result<RegistrationTypes.StaffRegistrationRequest> {
    RegistrationLib.rejectStaffRegistration(
      staffRegistrationRequests, accessControlState,
      staffApprovalAuditLog, staffApprovalAuditNextId,
      caller, requestId,
    );
  };

  /// Get the caller's own staff registration request (if any). The optional
  /// `phone` parameter selects the phone-based match path used by
  /// phone-authenticated staff (whose caller principal at sign-in differs
  /// from the II principal stored on the request at registration time). When
  /// `phone` is null the lookup falls back to the principal-based match.
  public query ({ caller }) func getMyStaffRegistration(
    phone : ?Text,
  ) : async RegistrationTypes.Result<RegistrationTypes.StaffRegistrationRequest> {
    RegistrationLib.getMyStaffRegistration(staffRegistrationRequests, caller, phone);
  };
};
