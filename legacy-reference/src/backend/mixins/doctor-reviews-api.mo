// Doctor reviews domain public API mixin.
//
// Delegates to lib/doctor-reviews.mo. The mixin receives the doctorReviews
// stable map, the nextReviewId counter, and the telemedicine calls map (for
// consultation-completion verification) as parameters. Caller authentication
// is enforced on submitDoctorReview via { caller }; anonymous callers are
// rejected with #unauthorized. Query functions are open to any caller.

import Principal "mo:core/Principal";
import Map "mo:core/Map";

import ReviewTypes "../types/doctor-reviews";
import ReviewLib "../lib/doctor-reviews";
import TelemedicineTypes "../types/telemedicine";

mixin (
  doctorReviews : ReviewLib.ReviewMap,
  nextReviewId : { var next : Nat },
  calls : Map.Map<Nat, TelemedicineTypes.TelemedicineCall>,
) {
  /// Submit a review for a doctor. Caller must be an authenticated
  /// (non-anonymous) member; one review per consultation is enforced.
  public shared ({ caller }) func submitDoctorReview(input : ReviewTypes.DoctorReviewInput) : async ReviewTypes.Result<ReviewTypes.DoctorReview> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    ReviewLib.submitReview(doctorReviews, nextReviewId, calls, input);
  };

  /// Look up a review by id.
  public query func getDoctorReview(id : Text) : async ?ReviewTypes.DoctorReview {
    ReviewLib.getReview(doctorReviews, id);
  };

  /// List reviews for a doctor, newest-first.
  public query func listDoctorReviews(doctorId : ReviewTypes.DoctorId) : async [ReviewTypes.DoctorReview] {
    ReviewLib.listReviewsForDoctor(doctorReviews, doctorId);
  };

  /// Compute the aggregate rating summary for a doctor.
  public query func doctorRatingSummary(doctorId : ReviewTypes.DoctorId) : async ReviewTypes.DoctorRatingSummary {
    ReviewLib.ratingSummaryForDoctor(doctorReviews, doctorId);
  };
};
