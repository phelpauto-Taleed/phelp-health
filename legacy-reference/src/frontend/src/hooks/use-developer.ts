import { useAuthStore } from "@/stores/auth-store";
import { asDeveloperFeedback } from "@/types/new-features";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "./use-backend";

// Unwrap Candid Result variants
function unwrap<T>(
  res: { __kind__: "ok"; ok: T } | { __kind__: "err"; err: unknown },
): T {
  if (res.__kind__ === "ok") return res.ok;
  throw new Error(JSON.stringify(res.err));
}

export function useSubmitFeedback() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["submitFeedback"],
    mutationFn: async (input: {
      category: string;
      description: string;
      impactedWorkflow: string;
      pageUrl: string;
      screenshotId?: string | null;
    }) => {
      if (!actor) throw new Error("Backend not available");
      const user = useAuthStore.getState().user;
      const res = await asDeveloperFeedback(actor).submitFeedback(
        user?.phone ?? "",
        user?.role ?? "",
        input.category as any,
        input.description,
        input.impactedWorkflow,
        input.pageUrl,
        input.screenshotId ?? null,
      );
      return unwrap(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myFeedback"] });
    },
  });
}

export function useListFeedback() {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["feedback"],
    enabled: !!actor,
    queryFn: async () => {
      if (!actor) return [];
      const user = useAuthStore.getState().user;
      const res = await asDeveloperFeedback(actor).listFeedback(
        (user as any)?.nationalId ?? "22932481",
      );
      return unwrap(res as any);
    },
  });
}

export function useListMyFeedback() {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["myFeedback"],
    enabled: !!actor,
    queryFn: async () => {
      if (!actor) return [];
      return await asDeveloperFeedback(actor).listMyFeedback();
    },
  });
}

export function useUpdateFeedbackStatus() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["updateFeedbackStatus"],
    mutationFn: async (input: {
      nationalId: string;
      submissionId: string;
      newStatus: string;
      adminNotes?: string | null;
      dismissReason?: string | null;
    }) => {
      if (!actor) throw new Error("Backend not available");
      const res = await asDeveloperFeedback(actor).updateFeedbackStatus(
        input.nationalId,
        input.submissionId,
        input.newStatus as any,
        input.adminNotes ?? null,
        input.dismissReason ?? null,
      );
      return unwrap(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["feedback"] });
      qc.invalidateQueries({ queryKey: ["myFeedback"] });
    },
  });
}

export function useEditFeedbackSpec() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["editFeedbackSpec"],
    mutationFn: async (input: {
      nationalId: string;
      submissionId: string;
      description: string;
      adminNotes?: string | null;
    }) => {
      if (!actor) throw new Error("Backend not available");
      const res = await asDeveloperFeedback(actor).editFeedbackSpec(
        input.nationalId,
        input.submissionId,
        input.description,
        input.adminNotes ?? null,
      );
      return unwrap(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["feedback"] });
    },
  });
}

export function useCreateFeatureDraft() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["createFeatureDraft"],
    mutationFn: async (input: { title: string; compiledPrompt: string }) => {
      if (!actor) throw new Error("Backend not available");
      const res = await asDeveloperFeedback(actor).createFeatureDraft(
        input.title,
        input.compiledPrompt,
      );
      return unwrap(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["featureDrafts"] });
    },
  });
}

export function useListFeatureDrafts() {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["featureDrafts"],
    enabled: !!actor,
    queryFn: async () => {
      if (!actor) return [];
      return await asDeveloperFeedback(actor).listFeatureDrafts();
    },
  });
}

export function useDeleteFeatureDraft() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["deleteFeatureDraft"],
    mutationFn: async (draftId: string) => {
      if (!actor) throw new Error("Backend not available");
      const res = await asDeveloperFeedback(actor).deleteFeatureDraft(draftId);
      return unwrap(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["featureDrafts"] });
    },
  });
}

export function useCreateDeveloperNote() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["createDeveloperNote"],
    mutationFn: async (input: {
      title: string;
      category: string;
      affectedView: string;
      description: string;
      compiledPrompt: string;
    }) => {
      if (!actor) throw new Error("Backend not available");
      const res = await asDeveloperFeedback(actor).createDeveloperNote(
        input.title,
        input.category as any,
        input.affectedView,
        input.description,
        input.compiledPrompt,
      );
      return unwrap(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["developerNotes"] });
    },
  });
}

export function useListDeveloperNotes() {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["developerNotes"],
    enabled: !!actor,
    queryFn: async () => {
      if (!actor) return [];
      return await asDeveloperFeedback(actor).listDeveloperNotes();
    },
  });
}

export function useDeleteDeveloperNote() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["deleteDeveloperNote"],
    mutationFn: async (noteId: string) => {
      if (!actor) throw new Error("Backend not available");
      const res = await asDeveloperFeedback(actor).deleteDeveloperNote(noteId);
      return unwrap(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["developerNotes"] });
    },
  });
}
