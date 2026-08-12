import Map "mo:core/Map";
import Result "mo:core/Result";
import Time "mo:core/Time";
import Int "mo:core/Int";

import AccessControl "mo:caffeineai-authorization/access-control";
import EpisodeTypes "../types/episode";
import EpisodeLib "../lib/episode";
import CommonTypes "../types/common";
import CaseTypes "../types/case";
import TriageTypes "../types/triage";
import TelemedicineTypes "../types/telemedicine";
import PharmacyTypes "../types/pharmacy";
import RiderTypes "../types/rider";

mixin (
  cases : Map.Map<CaseTypes.CaseId, CaseTypes.Case>,
  nextCaseId : { var next : Nat },
  triageSessions : Map.Map<TriageTypes.TriageSessionId, TriageTypes.TriageSession>,
  calls : Map.Map<TelemedicineTypes.CallId, TelemedicineTypes.TelemedicineCall>,
  prescriptions : Map.Map<TelemedicineTypes.PrescriptionId, TelemedicineTypes.Prescription>,
  pharmacyDispenses : Map.Map<Nat, PharmacyTypes.PharmacyDispense>,
  deliveries : Map.Map<RiderTypes.DeliveryId, RiderTypes.DeliveryRequest>,
  episodeLinks : Map.Map<CaseTypes.CaseId, EpisodeTypes.EpisodeLink>,
  prescriptionQrPins : Map.Map<TelemedicineTypes.PrescriptionId, EpisodeTypes.PrescriptionQrPin>,
  patientsByPrincipal : Map.Map<Principal, CommonTypes.PatientId>,
  accessControlState : AccessControl.AccessControlState,
  nextPrescriptionId : { var next : Nat },
) {

  public shared func startEpisode(input : EpisodeTypes.StartEpisodeInput) : async Result.Result<CaseTypes.Case, Text> {
    switch (EpisodeLib.startEpisode(cases, nextCaseId, episodeLinks, input)) {
      case (#ok c) #ok c;
      case (#err e) #err(EpisodeLib.errorToText(e));
    };
  };

  public shared func getEpisodeTimeline(episodeUuid : Text) : async Result.Result<EpisodeTypes.EpisodeTimeline, Text> {
    switch (EpisodeLib.getEpisodeTimeline(cases, episodeLinks, episodeUuid)) {
      case (#ok t) #ok t;
      case (#err e) #err(EpisodeLib.errorToText(e));
    };
  };

  public shared func escalateEpisodeToDoctor(input : EpisodeTypes.EscalateToDoctorInput) : async Result.Result<CaseTypes.Case, Text> {
    switch (EpisodeLib.escalateToDoctor(cases, episodeLinks, input)) {
      case (#ok c) #ok c;
      case (#err e) #err(EpisodeLib.errorToText(e));
    };
  };

  public shared func createPrescriptionWithQrPin(input : EpisodeTypes.CreatePrescriptionWithQrPinInput) : async Result.Result<TelemedicineTypes.Prescription, Text> {
    let id = nextPrescriptionId.next;
    nextPrescriptionId.next := nextPrescriptionId.next + 1;
    let p : TelemedicineTypes.Prescription = {
      id;
      callId = input.callId;
      patientId = input.patientId;
      doctorId = input.doctorId;
      medication = input.medication;
      dosage = input.dosage;
      instructions = input.instructions;
      createdAt = Int.abs(Time.now());
      shaInterventionCode = input.shaInterventionCode;
    };
    prescriptions.add(id, p);
    let pin = EpisodeLib.generateSixDigitPin();
    let qr = "data:image/png;base64,PHNELC" # Int.toText(id);
    prescriptionQrPins.add(id, { qrCode = qr; prescriptionPin = pin; episodeUuid = input.episodeUuid });
    // Link prescription to episode by resolving the caseId via the
    // episodeUuid, then delegating to lib/episode.mo's linkPrescriptionToEpisode.
    switch (EpisodeLib.findCaseIdByEpisodeUuid(episodeLinks, input.episodeUuid)) {
      case (?caseId) {
        switch (EpisodeLib.linkPrescriptionToEpisode(episodeLinks, caseId, id)) {
          case (#ok _) #ok(p);
          case (#err e) #err(EpisodeLib.errorToText(e));
        };
      };
      case null #ok(p); // No episode link recorded yet — prescription still created.
    };
  };

};
