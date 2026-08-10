import Map "mo:core/Map";
import Result "mo:core/Result";

import AdherenceTypes "../types/adherence";
import AdherenceLib "../lib/adherence";
import CommonTypes "../types/common";

mixin (
  adherenceSchedules : Map.Map<AdherenceTypes.AdherenceScheduleId, AdherenceTypes.AdherenceSchedule>,
  nextAdherenceScheduleId : { var next : Nat },
  postCareCheckIns : Map.Map<AdherenceTypes.PostCareCheckInId, AdherenceTypes.PostCareCheckIn>,
  nextPostCareCheckInId : { var next : Nat },
  refillPrompts : Map.Map<AdherenceTypes.RefillPromptId, AdherenceTypes.RefillPrompt>,
  nextRefillPromptId : { var next : Nat },
  patientsByPrincipal : Map.Map<Principal, CommonTypes.PatientId>,
) {

  public shared func scheduleAdherence(input : AdherenceTypes.AdherenceScheduleInput) : async AdherenceTypes.Result<AdherenceTypes.AdherenceSchedule> {
    AdherenceLib.scheduleAdherence(adherenceSchedules, nextAdherenceScheduleId, input);
  };

  public shared func getAdherenceSchedule(episodeUuid : Text) : async ?AdherenceTypes.AdherenceSchedule {
    AdherenceLib.getAdherenceScheduleByEpisode(adherenceSchedules, episodeUuid);
  };

  public shared func confirmAdherenceDose(scheduleId : AdherenceTypes.AdherenceScheduleId, doseNumber : Nat) : async AdherenceTypes.Result<AdherenceTypes.AdherenceSchedule> {
    AdherenceLib.confirmDose(adherenceSchedules, scheduleId, doseNumber);
  };

  public shared func triggerPostCareCheckIn(episodeUuid : Text, patientId : CommonTypes.PatientId, prescriptionId : ?CommonTypes.PrescriptionId) : async AdherenceTypes.PostCareCheckInResult {
    AdherenceLib.triggerPostCareCheckIn(postCareCheckIns, nextPostCareCheckInId, episodeUuid, patientId, prescriptionId);
  };

  public shared func requestSmartRefill(episodeUuid : Text, patientId : CommonTypes.PatientId, prescriptionId : ?CommonTypes.PrescriptionId, medicationName : Text) : async AdherenceTypes.RefillPromptResult {
    AdherenceLib.requestSmartRefill(refillPrompts, nextRefillPromptId, episodeUuid, patientId, prescriptionId, medicationName);
  };

};
