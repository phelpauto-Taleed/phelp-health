import { useMutation, useQuery } from "@tanstack/react-query";
import { useBackend } from "./use-backend";

export function useEpisode() {
  const { actor } = useBackend();

  const startEpisode = useMutation({
    mutationFn: async (input: any) => {
      if (!actor) throw new Error("Actor not available");
      return actor.startEpisode(input);
    },
  });

  const escalateEpisodeToDoctor = useMutation({
    mutationFn: async (input: any) => {
      if (!actor) throw new Error("Actor not available");
      return actor.escalateEpisodeToDoctor(input);
    },
  });

  const createPrescriptionWithQrPin = useMutation({
    mutationFn: async (input: any) => {
      if (!actor) throw new Error("Actor not available");
      return actor.createPrescriptionWithQrPin(input);
    },
  });

  return {
    startEpisode,
    escalateEpisodeToDoctor,
    createPrescriptionWithQrPin,
  };
}

export function useEpisodeTimeline(episodeUuid: string) {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["episode-timeline", episodeUuid],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.getEpisodeTimeline(episodeUuid);
    },
    enabled: !!actor && !!episodeUuid,
  });
}
