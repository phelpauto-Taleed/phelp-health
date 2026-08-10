import type {
  DepositRequestInput,
  DepositRequestStatus,
  HospitalizationId,
} from "@/backend";
import { useBackend } from "@/hooks/use-backend";
// src/frontend/src/hooks/use-crowdfund-deficit.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export function useRequestDeposit() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: DepositRequestInput) => {
      if (!actor) throw new Error("No actor");
      const res = await actor.requestDeposit(input);
      if (res.__kind__ === "ok") return res.ok;
      throw new Error(String(res.err));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["depositRequests"] }),
  });
}

export function useGetDepositRequest(id: string | null) {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["depositRequest", id],
    enabled: !!actor && !!id,
    queryFn: async () => {
      if (!actor || !id) return null;
      return await actor.getDepositRequest(id);
    },
  });
}

export function useListDepositRequests(hospitalizationId: bigint | null) {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["depositRequests", hospitalizationId?.toString()],
    enabled: !!actor && !!hospitalizationId,
    queryFn: async () => {
      if (!actor || !hospitalizationId) return [];
      const res =
        await actor.listDepositRequestsForHospitalization(hospitalizationId);
      return res;
    },
  });
}

export function useUpdateDepositStatus() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      status,
    }: { id: string; status: DepositRequestStatus }) => {
      if (!actor) throw new Error("No actor");
      const res = await actor.updateDepositStatus(id, status);
      if (res.__kind__ === "ok") return res.ok;
      throw new Error(String(res.err));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["depositRequests"] }),
  });
}

export function useCreateCampaignFromDeficit() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (hospitalizationId: bigint) => {
      if (!actor) throw new Error("No actor");
      const res = await actor.createCampaignFromDeficit(hospitalizationId);
      if (res.__kind__ === "ok") return res.ok;
      throw new Error(String(res.err));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      qc.invalidateQueries({ queryKey: ["hospitalizations"] });
    },
  });
}

export function useIsStripeConfigured() {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["stripeConfigured"],
    enabled: !!actor,
    queryFn: async () => {
      if (!actor) return false;
      return await actor.isStripeConfigured();
    },
  });
}

export function useUpdatePrivateInsuranceCover() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      hospitalizationId,
      approvedAmountKES,
    }: { hospitalizationId: bigint; approvedAmountKES: bigint }) => {
      if (!actor) throw new Error("No actor");
      const res = await actor.updatePrivateInsuranceCover(
        hospitalizationId,
        approvedAmountKES,
      );
      if (res.__kind__ === "ok") return res.ok;
      throw new Error(String(res.err));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["hospitalizations"] }),
  });
}
