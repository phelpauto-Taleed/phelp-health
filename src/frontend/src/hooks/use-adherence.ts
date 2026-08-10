import { useMutation, useQuery } from "@tanstack/react-query";
import { useBackend } from "./use-backend";

export function useAdherenceSchedule(episodeUuid: string) {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["adherence-schedule", episodeUuid],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.getAdherenceSchedule(episodeUuid);
    },
    enabled: !!actor && !!episodeUuid,
  });
}

export function useAdherence() {
  const { actor } = useBackend();

  const scheduleAdherence = useMutation({
    mutationFn: async (input: any) => {
      if (!actor) throw new Error("Actor not available");
      return actor.scheduleAdherence(input);
    },
  });

  const confirmAdherenceDose = useMutation({
    mutationFn: async ({
      scheduleId,
      doseNumber,
    }: { scheduleId: bigint; doseNumber: bigint }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.confirmAdherenceDose(scheduleId, doseNumber);
    },
  });

  const triggerPostCareCheckIn = useMutation({
    mutationFn: async ({
      episodeUuid,
      patientId,
      prescriptionId,
    }: { episodeUuid: string; patientId: bigint; prescriptionId?: bigint }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.triggerPostCareCheckIn(
        episodeUuid,
        patientId,
        prescriptionId ?? 0n,
      );
    },
  });

  const requestSmartRefill = useMutation({
    mutationFn: async ({
      episodeUuid,
      patientId,
      prescriptionId,
      medicationName,
    }: {
      episodeUuid: string;
      patientId: bigint;
      prescriptionId?: bigint;
      medicationName: string;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.requestSmartRefill(
        episodeUuid,
        patientId,
        prescriptionId ?? 0n,
        medicationName,
      );
    },
  });

  return {
    scheduleAdherence,
    confirmAdherenceDose,
    triggerPostCareCheckIn,
    requestSmartRefill,
  };
}
