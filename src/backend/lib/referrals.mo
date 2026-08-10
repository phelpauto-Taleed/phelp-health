// Referrals domain logic.
//
// Implements inter-doctor specialist referrals: a referring doctor creates a
// referral with a priority (routine / urgent / emergency) and the receiving
// doctor accepts / declines / completes it. Referrals are keyed by a Text id
// generated from a Nat counter; createdAt / updatedAt are nanosecond
// timestamps (Int.abs(Time.now())). The state Map is owned by main.mo and
// passed in as a parameter; this lib module owns only the domain logic.

import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Iter "mo:core/Iter";
import Array "mo:core/Array";

import ReferralTypes "../types/referrals";

module {
  public type Referral = ReferralTypes.Referral;
  public type ReferralInput = ReferralTypes.ReferralInput;
  public type ReferralPriority = ReferralTypes.ReferralPriority;
  public type ReferralStatus = ReferralTypes.ReferralStatus;
  public type Result<T> = ReferralTypes.Result<T>;

  public type ReferralMap = Map.Map<Text, Referral>;

  /// Create a new referral. The lib assigns the id (Nat counter → Text) and
  /// timestamps (createdAt = updatedAt = now). Initial status is #pending.
  public func createReferral(referrals : ReferralMap, nextId : { var next : Nat }, input : ReferralInput) : Result<Referral> {
    let id : Text = nextId.next.toText();
    nextId.next += 1;
    let now : ReferralTypes.Timestamp = Int.abs(Time.now());
    let referral : Referral = {
      id;
      fromDoctorId = input.fromDoctorId;
      toDoctorId = input.toDoctorId;
      patientId = input.patientId;
      reason = input.reason;
      priority = input.priority;
      status = #pending;
      createdAt = now;
      updatedAt = now;
    };
    referrals.add(id, referral);
    #ok(referral);
  };

  /// Look up a referral by id.
  public func getReferral(referrals : ReferralMap, id : Text) : ?Referral {
    referrals.get(id);
  };

  /// List referrals, optionally filtered by doctor (from or to) and / or
  /// status. Returns an array (newest-first by createdAt) of matching
  /// referrals.
  public func listReferrals(referrals : ReferralMap, doctorId : ?ReferralTypes.DoctorId, status : ?ReferralStatus) : [Referral] {
    let filtered = referrals.entries().filterMap(
      func((_, r)) {
        let doctorMatch = switch (doctorId) {
          case null true;
          case (?d) { r.fromDoctorId == d or r.toDoctorId == d };
        };
        let statusMatch = switch (status) {
          case null true;
          case (?s) { r.status == s };
        };
        if (doctorMatch and statusMatch) { ?r } else { null };
      },
    );
    let arr = filtered.toArray();
    arr.sort(func(a, b) { Int.compare(b.createdAt : Int, a.createdAt : Int) });
  };

  /// Update a referral's status (accept / decline / complete). Refreshes
  /// `updatedAt`. Returns #err(#notFound) when the referral id does not
  /// exist.
  public func updateReferralStatus(referrals : ReferralMap, id : Text, status : ReferralStatus) : Result<Referral> {
    switch (referrals.get(id)) {
      case null { #err(#notFound) };
      case (?existing) {
        let now : ReferralTypes.Timestamp = Int.abs(Time.now());
        let updated : Referral = { existing with status; updatedAt = now };
        referrals.add(id, updated);
        #ok(updated);
      };
    };
  };
};
