// Episode domain logic — Episode-UUID generation, Case anchoring, and
// timeline assembly.
//
// The Episode-UUID is anchored on the existing Case record (types/case.mo)
// via a TRANSIENT `episodeLinks` map keyed by CaseId. No episode fields
// live on the stable Case record itself, so no new stable types or
// migrations are introduced. The episode id is a deterministic UUID
// v5-style Text generated at triage escalation, reusing the
// deterministicUuidV5 pattern from lib/sha-claims.mo.

import Array "mo:core/Array";
import Char "mo:core/Char";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat32 "mo:core/Nat32";
import Nat64 "mo:core/Nat64";
import Time "mo:core/Time";

import Common "../types/common";
import CaseTypes "../types/case";
import EpisodeTypes "../types/episode";

module {
  public type EpisodeUuid = EpisodeTypes.EpisodeUuid;
  public type EpisodeLink = EpisodeTypes.EpisodeLink;
  public type EpisodeTimeline = EpisodeTypes.EpisodeTimeline;
  public type Result<T> = EpisodeTypes.Result<T>;

  // ---------------------------------------------------------------------------
  // FNV-1a + UUID v5 helpers (reuses the pattern from lib/sha-claims.mo).
  // SHA-1 is unavailable in mo:core@2.6.0, so FNV-1a is the deterministic
  // hash of choice. The same seed always yields the same UUID, so the
  // episode id is stable across re-submissions and replicas.
  // ---------------------------------------------------------------------------

  /// FNV-1a 32-bit hash over a Text. Iterates the UTF-8 code units and
  /// folds each byte into the hash with the standard FNV-1a multiply-xor
  /// step. Returns a Nat32 that is stable across runs.
  func fnv1a32(t : Text) : Nat32 {
    let offsetBasis : Nat32 = 2_166_136_261;
    let prime : Nat32 = 16_777_619;
    var hash : Nat32 = offsetBasis;
    for (c in t.chars()) {
      let cp : Nat32 = c.toNat32();
      let bytes = utf8Bytes(cp);
      for (b in bytes.values()) {
        hash := hash ^ (b & 0xFF);
        hash := hash *% prime;
      };
    };
    hash;
  };

  /// Encode a Unicode code point as its UTF-8 byte sequence (1-4 bytes),
  /// returned as a [Nat32] of byte values (each 0-255).
  func utf8Bytes(cp : Nat32) : [Nat32] {
    if (cp <= 0x7F) {
      [cp];
    } else if (cp <= 0x7FF) {
      [
        0xC0 | (cp / 64),
        0x80 | (cp % 64),
      ];
    } else if (cp <= 0xFFFF) {
      [
        0xE0 | (cp / 4096),
        0x80 | ((cp / 64) % 64),
        0x80 | (cp % 64),
      ];
    } else {
      [
        0xF0 | (cp / 262_144),
        0x80 | ((cp / 4096) % 64),
        0x80 | ((cp / 64) % 64),
        0x80 | (cp % 64),
      ];
    };
  };

  /// Render a single hex digit (0-15) as a character.
  func hexDigit(d : Nat32) : Text {
    if (d < 10) {
      Char.fromNat32(48 + d).toText(); // '0'..'9'
    } else {
      Char.fromNat32(87 + d).toText(); // 'a'..'f'
    };
  };

  /// Render the low 2 hex digits of a Nat32.
  func toHex2(n : Nat32) : Text {
    hexDigit((n / 16) % 16) # hexDigit(n % 16);
  };

  /// Render the low 4 hex digits of a Nat32.
  func toHex4(n : Nat32) : Text {
    toHex2((n / 256) % 256) # toHex2(n % 256);
  };

  /// Render the low 8 hex digits of a Nat32.
  func toHex8(n : Nat32) : Text {
    toHex4(n / 65536) # toHex4(n % 65536);
  };

  /// Render the low 12 hex digits (48 bits) of a Nat. Used for the final
  /// UUID group; we synthesize 48 bits from a Nat by splitting into three
  /// 16-bit lanes.
  func toHex12(n : Nat) : Text {
    toHex4(Nat32.fromNat((n / 4_294_967_296) % 65536))
    # toHex4(Nat32.fromNat((n / 65536) % 65536))
    # toHex4(Nat32.fromNat(n % 65536));
  };

  /// Derive a deterministic UUID v5-style string from a seed Text using
  /// FNV-1a. Produces a 128-bit identifier formatted as 8-4-4-4-12 hex
  /// groups. The same seed always yields the same UUID.
  func deterministicUuidV5(seed : Text) : Text {
    let h0 = fnv1a32("v5:" # seed);
    let h1 = fnv1a32("v5:1:" # seed);
    let h2 = fnv1a32("v5:2:" # seed);
    let h3 = fnv1a32("v5:3:" # seed);
    let timeHi = (h2 & 0x0FFF) | 0x5000; // version 5
    let clockSeqHi = (h3 & 0x3F) | 0x80; // variant 10
    let clockSeqLo = h3 / 256;
    toHex8(h0) # "-"
    # toHex4(h1 & 0xFFFF) # "-"
    # toHex4(timeHi) # "-"
    # toHex2(clockSeqHi) # toHex2(clockSeqLo & 0xFF) # "-"
    # toHex12(Nat32.toNat(((h3 / 65536) & 0xFFFF)) * 65536 + Nat32.toNat(h1 / 65536));
  };

  /// Generate a deterministic UUID v5-style Text from a seed. The same
  /// seed always yields the same UUID, so the episode id is stable across
  /// re-submissions and replicas.
  public func generateEpisodeUuid(seed : Text) : EpisodeUuid {
    deterministicUuidV5(seed);
  };

  /// Start a new episode: generate the episodeUuid from the seed
  /// (patientId + triageSessionId + timestamp), create a Case, and record
  /// the EpisodeLink in the transient `episodeLinks` map keyed by the new
  /// CaseId. Returns the created Case.
  public func startEpisode(
    cases : Map.Map<Common.CaseId, CaseTypes.Case>,
    nextCaseId : { var next : Nat },
    episodeLinks : Map.Map<Common.CaseId, EpisodeLink>,
    input : EpisodeTypes.StartEpisodeInput,
  ) : Result<CaseTypes.Case> {
    let now : Common.Timestamp = Int.abs(Time.now());
    let caseId : Common.CaseId = nextCaseId.next;
    let seed : Text = Nat64.fromNat(input.patientId).toText() # ":"
    # (switch (input.triageSessionId) { case (?t) Nat64.fromNat(t).toText(); case null "none" })
    # ":" # Nat64.fromNat(now).toText();
    let episodeUuid : EpisodeUuid = deterministicUuidV5(seed);
    let caseRecord : CaseTypes.Case = {
      id = caseId;
      patientId = input.patientId;
      caseHandlerId = null;
      doctorId = null;
      ambulanceId = null;
      triageSessionId = input.triageSessionId;
      status = #open;
      summary = input.summary;
      createdAt = now;
      updatedAt = now;
      closedAt = null;
    };
    cases.add(caseId, caseRecord);
    let link : EpisodeLink = {
      episodeUuid = episodeUuid;
      caseId = caseId;
      patientId = input.patientId;
      prescriptionId = null;
      pharmacyDispenseId = null;
      deliveryId = null;
    };
    episodeLinks.add(caseId, link);
    nextCaseId.next := nextCaseId.next + 1;
    #ok caseRecord;
  };

  /// Find the CaseId for an episodeUuid by scanning the transient
  /// `episodeLinks` map. Returns null if no link is recorded for the
  /// episode. Public so the episode-api mixin can resolve the caseId
  /// before calling linkPrescriptionToEpisode (M0228: mixin files
  /// cannot host top-level helper functions outside the mixin block).
  public func findCaseIdByEpisodeUuid(
    episodeLinks : Map.Map<Common.CaseId, EpisodeLink>,
    episodeUuid : EpisodeUuid,
  ) : ?Common.CaseId {
    var found : ?Common.CaseId = null;
    for ((caseId, link) in episodeLinks.entries()) {
      if (link.episodeUuid == episodeUuid) {
        found := ?caseId;
      };
    };
    found;
  };

  /// Map a structured CommonTypes.Error variant to a human-readable
  /// Text. The lib's Result type uses the structured CommonTypes.Error
  /// so lib callers can pattern-match precisely; the public mixin API
  /// surfaces a flat Text error for the frontend. Public so the
  /// episode-api mixin can call it as EpisodeLib.errorToText (M0228).
  public func errorToText(e : Common.Error) : Text {
    switch (e) {
      case (#notFound) "not found";
      case (#unauthorized) "unauthorized";
      case (#forbidden) "forbidden";
      case (#invalidInput) "invalid input";
      case (#alreadyExists) "already exists";
      case (#conflict) "conflict";
      case (#paymentRequired) "payment required";
      case (#internalError) "internal error";
      case (#notImplemented) "not implemented";
      case (#fieldError { field; message }) "field error: " # field # " — " # message;
      case (#duplicatePhone { message }) message;
      case (#duplicateNationalId { message }) message;
      case (#weakPassword { message }) message;
      case (#aiConfigError { message }) message;
    };
  };

  /// Generate a deterministic 6-digit PIN from the current timestamp.
  /// Reuses the FNV-1a-flavoured fold pattern from this module so the
  /// PIN is a stable 6-digit string. Public so the episode-api mixin
  /// can call it as EpisodeLib.generateSixDigitPin (M0228).
  public func generateSixDigitPin() : Text {
    let now : Nat = Int.abs(Time.now());
    let pin : Nat = (now % 900_000) + 100_000; // 100000..999999
    Nat32.fromNat(pin).toText();
  };

  /// Get the full episode timeline by episodeUuid. Resolves the Case by
  /// episodeUuid via the transient `episodeLinks` map, then assembles the
  /// ordered timeline from the link's stage references. Only stages whose
  /// references are present on the link are included.
  public func getEpisodeTimeline(
    cases : Map.Map<Common.CaseId, CaseTypes.Case>,
    episodeLinks : Map.Map<Common.CaseId, EpisodeLink>,
    episodeUuid : EpisodeUuid,
  ) : Result<EpisodeTimeline> {
    switch (findCaseIdByEpisodeUuid(episodeLinks, episodeUuid)) {
      case (?caseId) {
        switch (cases.get(caseId)) {
          case (?caseRecord) {
            let link : EpisodeLink = switch (episodeLinks.get(caseId)) {
              case (?l) l;
              case null {
                return #err(#notFound);
              };
            };
            var entries : [EpisodeTypes.EpisodeTimelineEntry] = [];
            // Triage stage — anchored by the Case's triageSessionId.
            switch (caseRecord.triageSessionId) {
              case (?tsId) {
                entries := entries.concat([{
                  stage = #triage;
                  referenceId = tsId;
                  timestamp = caseRecord.createdAt;
                  summary = "Triage session " # Nat64.fromNat(tsId).toText();
                }]);
              };
              case null {};
            };
            // Prescription stage — anchored by the link's prescriptionId.
            switch (link.prescriptionId) {
              case (?pId) {
                entries := entries.concat([{
                  stage = #prescription;
                  referenceId = pId;
                  timestamp = caseRecord.updatedAt;
                  summary = "e-Prescription " # Nat64.fromNat(pId).toText();
                }]);
              };
              case null {};
            };
            // Dispense stage — anchored by the link's pharmacyDispenseId.
            switch (link.pharmacyDispenseId) {
              case (?dId) {
                entries := entries.concat([{
                  stage = #dispense;
                  referenceId = dId;
                  timestamp = caseRecord.updatedAt;
                  summary = "Pharmacy dispense " # Nat64.fromNat(dId).toText();
                }]);
              };
              case null {};
            };
            // Delivery stage — anchored by the link's deliveryId.
            switch (link.deliveryId) {
              case (?dId) {
                entries := entries.concat([{
                  stage = #delivery;
                  referenceId = dId;
                  timestamp = caseRecord.updatedAt;
                  summary = "Delivery " # Nat64.fromNat(dId).toText();
                }]);
              };
              case null {};
            };
            #ok {
              episodeUuid = episodeUuid;
              caseId = caseId;
              patientId = caseRecord.patientId;
              entries = entries;
            };
          };
          case null #err(#notFound);
        };
      };
      case null #err(#notFound);
    };
  };

  /// Escalate a triage session to a doctor, linking the triage to the
  /// episode. Updates the Case status to #escalated.
  public func escalateToDoctor(
    cases : Map.Map<Common.CaseId, CaseTypes.Case>,
    episodeLinks : Map.Map<Common.CaseId, EpisodeLink>,
    input : EpisodeTypes.EscalateToDoctorInput,
  ) : Result<CaseTypes.Case> {
    switch (findCaseIdByEpisodeUuid(episodeLinks, input.episodeUuid)) {
      case (?caseId) {
        switch (cases.get(caseId)) {
          case (?caseRecord) {
            let now : Common.Timestamp = Int.abs(Time.now());
            let updated : CaseTypes.Case = {
              id = caseRecord.id;
              patientId = caseRecord.patientId;
              caseHandlerId = caseRecord.caseHandlerId;
              doctorId = caseRecord.doctorId;
              ambulanceId = caseRecord.ambulanceId;
              triageSessionId = ?input.triageSessionId;
              status = #escalated;
              summary = caseRecord.summary;
              createdAt = caseRecord.createdAt;
              updatedAt = now;
              closedAt = caseRecord.closedAt;
            };
            cases.add(caseId, updated);
            #ok updated;
          };
          case null #err(#notFound);
        };
      };
      case null #err(#notFound);
    };
  };

  /// Link a prescription back to the Case record by episodeUuid. Updates
  /// the EpisodeLink's prescriptionId field so the episode timeline
  /// persists the e-Prescription stage.
  public func linkPrescriptionToEpisode(
    episodeLinks : Map.Map<Common.CaseId, EpisodeLink>,
    caseId : Common.CaseId,
    prescriptionId : Common.PrescriptionId,
  ) : Result<EpisodeLink> {
    switch (episodeLinks.get(caseId)) {
      case (?link) {
        let updated : EpisodeLink = {
          episodeUuid = link.episodeUuid;
          caseId = link.caseId;
          patientId = link.patientId;
          prescriptionId = ?prescriptionId;
          pharmacyDispenseId = link.pharmacyDispenseId;
          deliveryId = link.deliveryId;
        };
        episodeLinks.add(caseId, updated);
        #ok updated;
      };
      case null #err(#notFound);
    };
  };

  /// Link a pharmacy dispense back to the Case record by episodeUuid.
  /// Updates the EpisodeLink's pharmacyDispenseId field so the episode
  /// timeline persists the Dispense stage.
  public func linkDispenseToEpisode(
    episodeLinks : Map.Map<Common.CaseId, EpisodeLink>,
    caseId : Common.CaseId,
    dispenseId : Nat,
  ) : Result<EpisodeLink> {
    switch (episodeLinks.get(caseId)) {
      case (?link) {
        let updated : EpisodeLink = {
          episodeUuid = link.episodeUuid;
          caseId = link.caseId;
          patientId = link.patientId;
          prescriptionId = link.prescriptionId;
          pharmacyDispenseId = ?dispenseId;
          deliveryId = link.deliveryId;
        };
        episodeLinks.add(caseId, updated);
        #ok updated;
      };
      case null #err(#notFound);
    };
  };

  /// Link a delivery back to the Case record by episodeUuid. Updates the
  /// EpisodeLink's deliveryId field so the episode timeline persists the
  /// Delivery stage.
  public func linkDeliveryToEpisode(
    episodeLinks : Map.Map<Common.CaseId, EpisodeLink>,
    caseId : Common.CaseId,
    deliveryId : Nat,
  ) : Result<EpisodeLink> {
    switch (episodeLinks.get(caseId)) {
      case (?link) {
        let updated : EpisodeLink = {
          episodeUuid = link.episodeUuid;
          caseId = link.caseId;
          patientId = link.patientId;
          prescriptionId = link.prescriptionId;
          pharmacyDispenseId = link.pharmacyDispenseId;
          deliveryId = ?deliveryId;
        };
        episodeLinks.add(caseId, updated);
        #ok updated;
      };
      case null #err(#notFound);
    };
  };
};
