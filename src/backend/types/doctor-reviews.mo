// Doctor reviews domain types.
//
// Models patient-submitted ratings and reviews of doctors, plus a
// per-doctor aggregate rating summary. Members can leave one review per
// consultation (linked by `consultationId`), rating the doctor 1-5 and
// optionally supplying free-text review content. The aggregate
// `DoctorRatingSummary` is computed by the lib layer over all reviews
// for a doctor and surfaced on the doctor profile and directory.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;
  public type DoctorId = Common.DoctorId;
  public type PatientId = Common.PatientId;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// A patient-submitted review of a doctor. `id` is the unique Text
  /// identifier; `doctorId` is the reviewed doctor; `memberId` is the
  /// reviewing member (Text to mirror the auth-credentials member
  /// identifier convention); `rating` is the 1-5 star rating (Nat8,
  /// clamped to [1,5] by the lib); `reviewText` is the optional
  /// free-text review body (empty string when none); `consultationId`
  /// links the review to the telemedicine consultation that triggered
  /// the review prompt so the lib can enforce one-review-per-consult;
  /// `createdAt` is the nanosecond timestamp of submission.
  public type DoctorReview = {
    id : Text;
    doctorId : DoctorId;
    memberId : Text;
    rating : Nat8;
    reviewText : Text;
    consultationId : Text;
    createdAt : Timestamp;
  };

  /// Aggregate rating summary for a doctor. `doctorId` is the doctor;
  /// `averageRating` is the mean of all review ratings for the doctor
  /// (0.0 when no reviews); `reviewCount` is the total number of
  /// reviews. Computed by the lib layer over the reviews map and cached
  /// / returned on demand (not stored as a separate stable map).
  public type DoctorRatingSummary = {
    doctorId : DoctorId;
    averageRating : Float;
    reviewCount : Nat;
  };

  /// Input for submitting a review. The lib assigns the id and createdAt
  /// on create.
  public type DoctorReviewInput = {
    doctorId : DoctorId;
    memberId : Text;
    rating : Nat8;
    reviewText : Text;
    consultationId : Text;
  };
};
