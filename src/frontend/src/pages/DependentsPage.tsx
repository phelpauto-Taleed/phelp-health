import type {
  Dependent,
  DependentInput,
  DependentUpdateInput,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import {
  DependentForm,
  type DependentFormValues,
} from "@/components/DependentForm";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { useAuth } from "@/stores/auth-store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Trash2, UserPlus, Users } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

/**
 * Map a runtime relationship string to its literal TranslationKey.
 * Template-literal keys like `profile.dependents.relationships.${rel}`
 * cannot be passed to `t(key: TranslationKey)` — a mapping helper is required.
 */
function relationshipLabelKey(rel: string): TranslationKey {
  switch (rel) {
    case "spouse":
      return "profile.dependents.relationships.spouse";
    case "child":
      return "profile.dependents.relationships.child";
    case "parent":
      return "profile.dependents.relationships.parent";
    case "sibling":
      return "profile.dependents.relationships.sibling";
    case "other":
      return "profile.dependents.relationships.other";
    default:
      return "profile.dependents.relationships.other";
  }
}

/** Map a runtime gender string to its literal TranslationKey. */
function genderLabelKey(g: string): TranslationKey {
  switch (g) {
    case "male":
      return "profile.dependents.genders.male";
    case "female":
      return "profile.dependents.genders.female";
    case "other":
      return "profile.dependents.genders.other";
    default:
      return "profile.dependents.genders.other";
  }
}

/** Convert a YYYY-MM-DD date string to backend nanosecond timestamp. */
function toBirthDateNs(birthDate: string): bigint | undefined {
  if (!birthDate) return undefined;
  const ms = Date.parse(birthDate);
  if (Number.isNaN(ms)) return undefined;
  return BigInt(ms) * 1_000_000n;
}

/** Convert a backend Dependent into initial form values for edit mode. */
function dependentToFormValues(dep: Dependent): DependentFormValues {
  return {
    name: dep.name ?? "",
    relationship: dep.relationship ?? "",
    birthDate: dep.birthDate
      ? new Date(Number(dep.birthDate) / 1_000_000).toISOString().slice(0, 10)
      : "",
    gender: dep.gender ?? "",
    phone: dep.phone ?? "",
    nationalId: dep.nationalId ?? "",
  };
}

export default function DependentsPage() {
  const t = useT();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { actor } = useBackend();

  const patientId = user?.patientId;

  const [editingDependent, setEditingDependent] = useState<Dependent | null>(
    null,
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [removingId, setRemovingId] = useState<bigint | null>(null);

  const dependentsQuery = useQuery({
    queryKey: ["my-dependents", patientId],
    queryFn: async () => {
      if (!actor || patientId === undefined) return [];
      const res = await actor.listDependents(patientId);
      if (res.__kind__ === "err") throw res.err;
      return res.ok;
    },
    enabled: !!actor && patientId !== undefined,
  });

  const addMutation = useMutation({
    mutationFn: async (input: DependentInput) => {
      if (!actor || patientId === undefined) throw new Error("Not ready");
      const res = await actor.addDependent(patientId, input);
      if (res.__kind__ === "err") throw res.err;
      return res.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-dependents"] });
      queryClient.invalidateQueries({ queryKey: ["my-patient-profile"] });
      toast.success(t("profile.dependents.toast.added"));
      closeForm();
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      dependentId,
      input,
    }: {
      dependentId: bigint;
      input: DependentUpdateInput;
    }) => {
      if (!actor || patientId === undefined) throw new Error("Not ready");
      const res = await actor.updateDependent(patientId, dependentId, input);
      if (res.__kind__ === "err") throw res.err;
      return res.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-dependents"] });
      queryClient.invalidateQueries({ queryKey: ["my-patient-profile"] });
      toast.success(t("profile.dependents.toast.updated"));
      closeForm();
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(message);
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (dependentId: bigint) => {
      if (!actor || patientId === undefined) throw new Error("Not ready");
      const res = await actor.removeDependent(patientId, dependentId);
      if (res.__kind__ === "err") throw res.err;
      return res.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-dependents"] });
      queryClient.invalidateQueries({ queryKey: ["my-patient-profile"] });
      toast.success(t("profile.dependents.toast.removed"));
      setRemovingId(null);
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(message);
    },
  });

  const dependents: Dependent[] = dependentsQuery.data ?? [];
  const isLoading = dependentsQuery.isLoading;
  const submitting = addMutation.isPending || updateMutation.isPending;

  function closeForm() {
    setEditingDependent(null);
    setShowAddForm(false);
  }

  function openAddForm() {
    setEditingDependent(null);
    setShowAddForm(true);
  }

  function handleEdit(dep: Dependent) {
    setEditingDependent(dep);
    setShowAddForm(false);
  }

  function handleRemove(dep: Dependent) {
    setRemovingId(dep.id);
  }

  function confirmRemove() {
    if (removingId === null) return;
    removeMutation.mutate(removingId);
  }

  function handleSubmit(values: DependentFormValues) {
    const birthDateNs = toBirthDateNs(values.birthDate);
    const trimmedName = values.name.trim();
    const trimmedPhone = values.phone.trim();
    const trimmedNationalId = values.nationalId.trim();

    if (editingDependent !== null) {
      const input: DependentUpdateInput = {
        name: trimmedName,
        relationship: values.relationship,
        gender: values.gender,
        ...(birthDateNs !== undefined ? { birthDate: birthDateNs } : {}),
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
        ...(trimmedNationalId ? { nationalId: trimmedNationalId } : {}),
      };
      updateMutation.mutate({ dependentId: editingDependent.id, input });
    } else {
      const input: DependentInput = {
        name: trimmedName,
        relationship: values.relationship,
        gender: values.gender,
        ...(birthDateNs !== undefined ? { birthDate: birthDateNs } : {}),
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
        ...(trimmedNationalId ? { nationalId: trimmedNationalId } : {}),
      };
      addMutation.mutate(input);
    }
  }

  const showForm = showAddForm || editingDependent !== null;
  const formMode: "add" | "edit" = editingDependent !== null ? "edit" : "add";

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="space-y-6"
        >
          <div className="flex items-center gap-3">
            <BackButton fallback="/profile" marker="dependents.back" />
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
                {t("profile.dependents.title")}
              </h1>
              <p className="text-muted-foreground">
                {t("profile.dependents.subtitle")}
              </p>
            </div>
            {!showForm && (
              <Button
                onClick={openAddForm}
                className="bg-primary text-primary-foreground shadow-crimson hover:bg-primary/90"
                data-ocid="dependents.add_button"
              >
                <Plus className="mr-2 h-4 w-4" />
                {t("profile.dependents.add")}
              </Button>
            )}
          </div>

          <Separator />

          {isLoading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span>{t("profile.dependents.loading")}</span>
            </div>
          ) : dependents.length === 0 && !showForm ? (
            <Card className="border-dashed border-primary/30 bg-primary/5">
              <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <Users className="h-8 w-8 text-primary" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-xl font-semibold text-foreground">
                    {t("profile.dependents.empty.title")}
                  </h2>
                  <p className="max-w-sm text-muted-foreground">
                    {t("profile.dependents.empty.description")}
                  </p>
                </div>
                <Button
                  onClick={openAddForm}
                  className="bg-primary text-primary-foreground shadow-crimson hover:bg-primary/90"
                  data-ocid="dependents.empty.add_button"
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  {t("profile.dependents.empty.add")}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {showForm && (
                <Card className="border-primary/30 shadow-crimson">
                  <CardContent className="pt-6">
                    <DependentForm
                      mode={formMode}
                      initialValues={
                        editingDependent !== null
                          ? dependentToFormValues(editingDependent)
                          : undefined
                      }
                      existingDependents={dependents}
                      excludeName={editingDependent?.name}
                      submitting={submitting}
                      onSubmit={handleSubmit}
                      onCancel={closeForm}
                    />
                  </CardContent>
                </Card>
              )}

              {dependents.length > 0 && (
                <div className="space-y-3">
                  {dependents.map((dep, index) => (
                    <Card
                      key={dep.id.toString()}
                      className="border-border bg-card transition-smooth hover:border-primary/30"
                    >
                      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-lg font-semibold text-foreground">
                              {dep.name}
                            </h3>
                            <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                              {t(relationshipLabelKey(dep.relationship))}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
                            {dep.birthDate && (
                              <span>
                                <span className="font-medium text-foreground">
                                  {t("profile.dependents.fields.birthDate")}:
                                </span>{" "}
                                {new Date(
                                  Number(dep.birthDate) / 1_000_000,
                                ).toLocaleDateString()}
                              </span>
                            )}
                            <span>
                              <span className="font-medium text-foreground">
                                {t("profile.dependents.fields.gender")}:
                              </span>{" "}
                              {t(genderLabelKey(dep.gender))}
                            </span>
                            {dep.phone && (
                              <span>
                                <span className="font-medium text-foreground">
                                  {t("profile.dependents.fields.phone")}:
                                </span>{" "}
                                {dep.phone}
                              </span>
                            )}
                            {dep.nationalId && (
                              <span>
                                <span className="font-medium text-foreground">
                                  {t("profile.dependents.fields.nationalId")}:
                                </span>{" "}
                                {dep.nationalId}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(dep)}
                            disabled={submitting}
                            className="border-primary/30 text-primary hover:bg-primary/10"
                            data-ocid={`dependents.item.${index + 1}.edit_button`}
                          >
                            <Pencil className="mr-1 h-3.5 w-3.5" />
                            {t("profile.dependents.edit")}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRemove(dep)}
                            disabled={submitting}
                            className="border-destructive/30 text-destructive hover:bg-destructive/10"
                            data-ocid={`dependents.item.${index + 1}.delete_button`}
                          >
                            <Trash2 className="mr-1 h-3.5 w-3.5" />
                            {t("profile.dependents.remove")}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>

      <AlertDialog
        open={removingId !== null}
        onOpenChange={(open) => {
          if (!open) setRemovingId(null);
        }}
      >
        <AlertDialogContent data-ocid="dependents.confirm.dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("profile.dependents.confirmRemove")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("profile.dependents.confirmRemoveDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={removeMutation.isPending}
              data-ocid="dependents.confirm.cancel_button"
            >
              {t("profile.dependents.confirmRemoveCancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemove}
              disabled={removeMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-ocid="dependents.confirm.confirm_button"
            >
              {removeMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("profile.dependents.submitting")}
                </>
              ) : (
                t("profile.dependents.confirmRemoveConfirm")
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
