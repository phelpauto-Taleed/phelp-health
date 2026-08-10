import { useMutation, useQuery } from "@tanstack/react-query";
import { useBackend } from "./use-backend";

export function useRiderQueue() {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["rider-queue"],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.getRiderQueue();
    },
    enabled: !!actor,
  });
}

export function useRider() {
  const { actor } = useBackend();

  const registerRider = useMutation({
    mutationFn: async (input: any) => {
      if (!actor) throw new Error("Actor not available");
      return actor.registerRider(input);
    },
  });

  const setRiderAvailability = useMutation({
    mutationFn: async (isAvailable: boolean) => {
      if (!actor) throw new Error("Actor not available");
      return actor.setRiderAvailability(isAvailable);
    },
  });

  const requestDelivery = useMutation({
    mutationFn: async (input: any) => {
      if (!actor) throw new Error("Actor not available");
      return actor.requestDelivery(input);
    },
  });

  const assignRider = useMutation({
    mutationFn: async ({
      deliveryId,
      riderId,
    }: { deliveryId: bigint; riderId: bigint }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.assignRider(deliveryId, riderId);
    },
  });

  const requestDeliveryOtp = useMutation({
    mutationFn: async (deliveryId: bigint) => {
      if (!actor) throw new Error("Actor not available");
      return actor.requestDeliveryOtp(deliveryId);
    },
  });

  const verifyDeliveryOtp = useMutation({
    mutationFn: async ({
      deliveryId,
      suppliedOtp,
    }: { deliveryId: bigint; suppliedOtp: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.verifyDeliveryOtp(deliveryId, suppliedOtp);
    },
  });

  return {
    registerRider,
    setRiderAvailability,
    requestDelivery,
    assignRider,
    requestDeliveryOtp,
    verifyDeliveryOtp,
  };
}
