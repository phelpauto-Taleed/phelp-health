// Doctor reviews domain logic.
//
// Implements patient-submitted ratings and reviews of doctors plus the
// per-doctor aggregate rating summary. Members can leave one review per
// consultation (linked by consultationId); the lib verifies the consultation
// completed (calls map lookup, Nat.fromText(consultationId), endedAt != null),
// enforces one-review-per-consultation (scan doctorReviews), and clamps the
// rating to [1,5]. The aggregate DoctorRatingSummary is computed on demand
// over the reviews map (averageRating via foldLeft, reviewCount).

import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Iter "mo:core/Iter";
import Array "mo:core/Array";

import ReviewTypes "../types/doctor-reviews";
import TelemedicineTypes "../types/telemedicine";

module {
  public type DoctorReview = ReviewTypes.DoctorReview;
  public type DoctorRatingSummary = ReviewTypes.DoctorRatingSummary;
  public type DoctorReviewInput = ReviewTypes.DoctorReviewInput;
  public type Result<T> = ReviewTypes.Result<T>;

  public type ReviewMap = Map.Map<Text, DoctorReview>;
  public type CallMap = Map.Map<Nat, TelemedicineTypes.TelemedicineCall>;

  /// Submit a review for a doctor. The lib:
  ///   1. Verifies the consultation completed — looks up the call by
  ///      Nat.fromText(consultationId) in the calls map and checks endedAt
  ///      != null (TelemedicineCall has no status field; completed =
  ///      endedAt != null).
  ///   2. Enforces one-review-per-consultation — scans doctorReviews.values()
  ///      for any review with a matching consultationId.
  ///   3. Clamps the rating to [1,5] — rejects with #invalidInput if outside.
  ///   4. Creates the DoctorReview with id (Nat counter → Text) and
  ///      createdAt = Int.abs(Time.now()).
  public func submitReview(reviews : ReviewMap, nextId : { var next : Nat }, calls : CallMap, input : DoctorReviewInput) : Result<DoctorReview> {
    // Clamp rating to [1,5].
    let rating = input.rating;
    if (rating < 1 or rating > 5) {
      return #err(#invalidInput);
    };

    // Verify consultation completed: consultationId (Text) → CallId (Nat).
    let callId : ?Nat = Nat.fromText(input.consultationId);
    let consultationCompleted : Bool = switch (callId) {
      case null false;
      case (?cid) {
        switch (calls.get(cid)) {
          case null false;
          case (?call) { call.endedAt != null };
        };
      };
    };
    if (not consultationCompleted) {
      return #err(#invalidInput);
    };

    // Enforce one-review-per-consultation.
    let alreadyReviewed = reviews.values().find(
      func(r : DoctorReview) : Bool { r.consultationId == input.consultationId },
    ) != null;
    if (alreadyReviewed) {
      return #err(#alreadyExists);
    };

    let id : Text = nextId.next.toText();
    nextId.next += 1;
    let now : ReviewTypes.Timestamp = Int.abs(Time.now());
    let review : DoctorReview = {
      id;
      doctorId = input.doctorId;
      memberId = input.memberId;
      rating;
      reviewText = input.reviewText;
      consultationId = input.consultationId;
      createdAt = now;
    };
    reviews.add(id, review);
    #ok(review);
  };

  /// Look up a review by id.
  public func getReview(reviews : ReviewMap, id : Text) : ?DoctorReview {
    reviews.get(id);
  };

  /// List reviews for a doctor, newest-first (by createdAt descending).
  public func listReviewsForDoctor(reviews : ReviewMap, doctorId : ReviewTypes.DoctorId) : [DoctorReview] {
    let filtered = reviews.values().filterMap(
      func(r) {
        if (r.doctorId == doctorId) { ?r } else { null };
      },
    );
    let arr = filtered.toArray();
    arr.sort(func(a, b) { Int.compare(b.createdAt : Int, a.createdAt : Int) });
  };

  /// Compute the aggregate rating summary for a doctor (average rating
  /// and review count) over all reviews for the doctor. averageRating is
  /// 0.0 when there are no reviews.
  public func ratingSummaryForDoctor(reviews : ReviewMap, doctorId : ReviewTypes.DoctorId) : DoctorRatingSummary {
    let doctorReviews = reviews.values().filter(
      func(r) { r.doctorId == doctorId },
    );
    let acc = doctorReviews.foldLeft(
      { sum = 0.0; count = 0 },
      func(acc, r) {
        {
          sum = acc.sum + Nat.fromNat8(r.rating).toFloat();
          count = acc.count + 1;
        };
      },
    );
    let average : Float = if (acc.count == 0) { 0.0 } else { acc.sum / acc.count.toFloat() };
    {
      doctorId;
      averageRating = average;
      reviewCount = acc.count;
    };
  };
};
