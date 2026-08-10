// Patient onboarding & profile domain types.

import Common "common";
import PatientPhoto "patient-photo";

module {
  public type PatientId = Common.PatientId;
  public type Timestamp = Common.Timestamp;
  public type OnboardingPhase = Common.OnboardingPhase;
  public type Dependent = Common.Dependent;
  public type SHAInsurance = Common.SHAInsurance;
  public type PhotoMetadata = PatientPhoto.PhotoMetadata;
  public type PhotoEmbedding = PatientPhoto.PhotoEmbedding;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Phase 1 minimal signup payload (phone OTP-verified + name).
  public type PatientSignupInput = {
    phone : Text;
    name : Text;
    otpCode : Text;
  };

  /// Phase 2 profile completion payload.
  public type ProfileCompletionInput = {
    nationalId : ?Text;
    passportNumber : ?Text;
    dependents : [Dependent];
    sha : ?SHAInsurance;
  };

  /// Patient profile record (shared type for API boundary).
  ///
  /// `photoMetadata` and `photoEmbeddings` attach the patient's profile
  /// photo and facial embedding vector to their primary CR-ID / Patient
  /// Profile record. The photo bytes are stored off-chain via the platform
  /// object-storage extension (Storage.ExternalBlob reference lives inside
  /// PhotoMetadata.blob); the backend persists only the reference plus the
  /// derived embedding used by the emergency facial lookup and biometric
  /// confirmation flows. Both fields are optional — a patient may not yet
  /// have a profile photo. MVP scope: capture + store + display only (rich
  /// photo management and multi-photo galleries are excluded by the build
  /// contract).
  public type Patient = {
    id : PatientId;
    principal : Principal;
    phone : Text;
    name : Text;
    nationalId : ?Text;
    passportNumber : ?Text;
    dependents : [Dependent];
    sha : ?SHAInsurance;
    onboardingPhase : OnboardingPhase;
    photoMetadata : ?PhotoMetadata;
    photoEmbeddings : [PhotoEmbedding];
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  /// Patient profile update payload. Dependents are NOT mutated here —
  /// they are managed only via the dedicated addDependent /
  /// updateDependent / removeDependent / listDependents endpoints.
  public type PatientUpdateInput = {
    name : ?Text;
    nationalId : ?Text;
    passportNumber : ?Text;
    sha : ?SHAInsurance;
  };

  /// Input payload for adding a new dependent. `id` is assigned by the
  /// backend (auto-incremented per patient). `gender` is normalized to
  /// "male" / "female" / "other"; `relationship` is normalized to
  /// "spouse" / "child" / "parent" / "other". `phone` and `nationalId`
  /// are optional.
  public type DependentInput = {
    name : Text;
    relationship : Text;
    birthDate : ?Timestamp;
    gender : Text;
    phone : ?Text;
    nationalId : ?Text;
  };

  /// Input payload for updating an existing dependent by id. All fields
  /// are optional; omitted fields preserve the existing value.
  public type DependentUpdateInput = {
    name : ?Text;
    relationship : ?Text;
    birthDate : ?Timestamp;
    gender : ?Text;
    phone : ?Text;
    nationalId : ?Text;
  };
};
