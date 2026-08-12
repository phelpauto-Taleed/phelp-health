import { useMutation, useQuery } from "@tanstack/react-query";

import { useBackend } from "./use-backend";

import type {
  AuditOutcome,
  RepairHistoryEntry,
  SystemHealthActor,
  SystemHealthReport,
  SystemHealthResult,
} from "@/types/system-health";

function unwrap<T>(result: SystemHealthResult<T>): T {
  if ("ok" in result && result.ok) return result.value;
  throw new Error(result.err || "Backend error");
}

export function useSystemHealthCheck() {
  const { actor } = useBackend();
  return useMutation({
    mutationFn: async (): Promise<SystemHealthReport> => {
      const typed = actor as unknown as Partial<SystemHealthActor>;
      if (typeof typed.runSystemHealthCheck !== "function")
        throw new Error("runSystemHealthCheck not available");
      const result = await typed.runSystemHealthCheck();
      return unwrap(result);
    },
  });
}

export function useRecordSystemHealthRepair() {
  const { actor } = useBackend();
  return useMutation({
    mutationFn: async (params: {
      outcome: AuditOutcome;
      repairDescription: string;
    }): Promise<void> => {
      const typed = actor as unknown as Partial<SystemHealthActor>;
      if (typeof typed.recordSystemHealthRepair !== "function")
        throw new Error("recordSystemHealthRepair not available");
      const result = await typed.recordSystemHealthRepair(
        params.outcome,
        params.repairDescription,
      );
      unwrap(result);
    },
  });
}

export function useSystemHealthRepairHistory(limit = 50) {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["system-health-repair-history", limit],
    queryFn: async (): Promise<RepairHistoryEntry[]> => {
      const typed = actor as unknown as Partial<SystemHealthActor>;
      if (typeof typed.getSystemHealthRepairHistory !== "function")
        throw new Error("getSystemHealthRepairHistory not available");
      const result = await typed.getSystemHealthRepairHistory(limit);
      return unwrap(result);
    },
    enabled: !!actor,
  });
}
