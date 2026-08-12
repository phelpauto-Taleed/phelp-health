// Auth-credentials domain public API mixin.
//
// Exposes phone + password sign-in, password reset, and the internal
// credential-by-phone lookup as public canister methods. The mixin
// receives the stable credential and reset-token maps plus the patient
// map needed to hydrate the member session on successful sign-in.

import Map "mo:core/Map";

import Common "../types/common";
import PatientTypes "../types/patient";
import PharmacyTypes "../types/pharmacy";
import RegistrationTypes "../types/registration";
import AuthCredentialsTypes "../types/auth-credentials";
import AuthCredentialsLib "../lib/auth-credentials";

mixin (
  memberCredentials : Map.Map<Text, AuthCredentialsTypes.MemberCredential>,
  passwordResetTokens : Map.Map<Text, AuthCredentialsTypes.ResetToken>,
  nextResetTokenSeed : { var next : Nat },
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
  staffRegistrationRequests : Map.Map<Common.StaffRequestId, RegistrationTypes.StaffRegistrationRequest>,
  sessions : Map.Map<Text, AuthCredentialsTypes.SessionRecord>,
  nextSessionTokenSeed : { var next : Nat },
) {
  /// Sign in a member with phone + password + nationalId. Validates the
  /// credential, creates a server-side session record in the sessions
  /// stable map keyed by phone (90-day rolling expiry), and returns the
  /// member session PLUS the opaque session token the frontend stores in a
  /// persistent secure cookie. The cookie is presented to `validateSession`
  /// on every subsequent boot / page reload to hydrate the authenticated
  /// user across devices without re-prompting for credentials. One session
  /// per phone: signing in on a new device rotates the token on the same
  /// record (the old cookie becomes invalid).
  ///
  /// The session `name` is resolved from the matched record for every
  /// credential kind: members from patient.name (via patient lookup),
  /// providers from the matched pharmacy record by phone, staff from the
  /// matched StaffRegistrationRequest by phone. When no matching record is
  /// found the name is left EMPTY (never defaulted to a placeholder) so the
  /// frontend can detect the gap and prompt rather than show a wrong name.
  public shared ({ caller }) func signInWithPassword(
    phone : Text,
    password : Text,
    nationalId : Text,
  ) : async AuthCredentialsTypes.AuthResult<AuthCredentialsTypes.SignInResult> {
    AuthCredentialsLib.signInWithPassword(
      memberCredentials, patients, pharmacies, staffRegistrationRequests,
      sessions, nextSessionTokenSeed,
      caller, phone, password, nationalId,
    );
  };

  /// Revoke the session record for the given phone by deleting it from the
  /// sessions stable map. Called by the frontend's sign-out flow so the
  /// persistent cookie becomes invalid immediately. Idempotent — revoking
  /// a non-existent session returns #sessionRevoked (already signed out).
  public shared func signOut(
    phone : Text,
  ) : async AuthCredentialsTypes.AuthResult<()> {
    AuthCredentialsLib.signOut(sessions, phone);
  };

  /// Issue a single-use reset token for a verified member phone. Returns
  /// the reset token (opaque secret + expiry) on success, or #memberNotFound
  /// when no credential exists for the phone. Used by the phone-verified
  /// recovery flow.
  public shared func requestPasswordReset(
    phone : Text,
  ) : async AuthCredentialsTypes.AuthResult<AuthCredentialsTypes.ResetToken> {
    AuthCredentialsLib.requestPasswordReset(
      memberCredentials, passwordResetTokens, nextResetTokenSeed, phone,
    );
  };

  /// Consume a valid reset token and update the stored password credential.
  /// Returns #ok (unit) on success, or #tokenInvalid / #tokenExpired on
  /// failure.
  public shared func resetPassword(
    resetToken : Text,
    newPassword : Text,
  ) : async AuthCredentialsTypes.AuthResult<()> {
    AuthCredentialsLib.resetPassword(
      memberCredentials, passwordResetTokens, resetToken, newPassword,
    );
  };

  /// Look up a member credential by phone. Admin / internal use so the auth
  /// store can hydrate a signed-in member from phone + password. Returns
  /// null when no credential is stored for the phone.
  public query func getMemberCredentialByPhone(
    phone : Text,
  ) : async ?AuthCredentialsTypes.MemberCredential {
    AuthCredentialsLib.getCredentialByPhone(memberCredentials, phone);
  };
};
