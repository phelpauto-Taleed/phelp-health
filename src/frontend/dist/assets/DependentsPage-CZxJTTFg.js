import { u as useT, a as useQueryClient, b as useAuth, c as useBackend, r as reactExports, d as useQuery, e as useMutation, j as jsxRuntimeExports, m as motion, B as BackButton, f as Button, P as Plus, S as Separator, L as LoaderCircle, C as Card, g as CardContent, U as Users, h as UserPlus, D as DependentForm, T as Trash2, i as ue } from "./index-DYgF3ZOO.js";
import { P as Pencil, A as AlertDialog, a as AlertDialogContent, b as AlertDialogHeader, c as AlertDialogTitle, d as AlertDialogDescription, e as AlertDialogFooter, f as AlertDialogCancel, g as AlertDialogAction } from "./alert-dialog-DrsA1zMF.js";
function relationshipLabelKey(rel) {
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
function genderLabelKey(g) {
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
function toBirthDateNs(birthDate) {
  if (!birthDate) return void 0;
  const ms = Date.parse(birthDate);
  if (Number.isNaN(ms)) return void 0;
  return BigInt(ms) * 1000000n;
}
function dependentToFormValues(dep) {
  return {
    name: dep.name ?? "",
    relationship: dep.relationship ?? "",
    birthDate: dep.birthDate ? new Date(Number(dep.birthDate) / 1e6).toISOString().slice(0, 10) : "",
    gender: dep.gender ?? "",
    phone: dep.phone ?? "",
    nationalId: dep.nationalId ?? ""
  };
}
function DependentsPage() {
  const t = useT();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { actor } = useBackend();
  const patientId = user == null ? void 0 : user.patientId;
  const [editingDependent, setEditingDependent] = reactExports.useState(
    null
  );
  const [showAddForm, setShowAddForm] = reactExports.useState(false);
  const [removingId, setRemovingId] = reactExports.useState(null);
  const dependentsQuery = useQuery({
    queryKey: ["my-dependents", patientId],
    queryFn: async () => {
      if (!actor || patientId === void 0) return [];
      const res = await actor.listDependents(patientId);
      if (res.__kind__ === "err") throw res.err;
      return res.ok;
    },
    enabled: !!actor && patientId !== void 0
  });
  const addMutation = useMutation({
    mutationFn: async (input) => {
      if (!actor || patientId === void 0) throw new Error("Not ready");
      const res = await actor.addDependent(patientId, input);
      if (res.__kind__ === "err") throw res.err;
      return res.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-dependents"] });
      queryClient.invalidateQueries({ queryKey: ["my-patient-profile"] });
      ue.success(t("profile.dependents.toast.added"));
      closeForm();
    },
    onError: (err) => {
      const message = err instanceof Error ? err.message : String(err);
      ue.error(message);
    }
  });
  const updateMutation = useMutation({
    mutationFn: async ({
      dependentId,
      input
    }) => {
      if (!actor || patientId === void 0) throw new Error("Not ready");
      const res = await actor.updateDependent(patientId, dependentId, input);
      if (res.__kind__ === "err") throw res.err;
      return res.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-dependents"] });
      queryClient.invalidateQueries({ queryKey: ["my-patient-profile"] });
      ue.success(t("profile.dependents.toast.updated"));
      closeForm();
    },
    onError: (err) => {
      const message = err instanceof Error ? err.message : String(err);
      ue.error(message);
    }
  });
  const removeMutation = useMutation({
    mutationFn: async (dependentId) => {
      if (!actor || patientId === void 0) throw new Error("Not ready");
      const res = await actor.removeDependent(patientId, dependentId);
      if (res.__kind__ === "err") throw res.err;
      return res.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-dependents"] });
      queryClient.invalidateQueries({ queryKey: ["my-patient-profile"] });
      ue.success(t("profile.dependents.toast.removed"));
      setRemovingId(null);
    },
    onError: (err) => {
      const message = err instanceof Error ? err.message : String(err);
      ue.error(message);
    }
  });
  const dependents = dependentsQuery.data ?? [];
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
  function handleEdit(dep) {
    setEditingDependent(dep);
    setShowAddForm(false);
  }
  function handleRemove(dep) {
    setRemovingId(dep.id);
  }
  function confirmRemove() {
    if (removingId === null) return;
    removeMutation.mutate(removingId);
  }
  function handleSubmit(values) {
    const birthDateNs = toBirthDateNs(values.birthDate);
    const trimmedName = values.name.trim();
    const trimmedPhone = values.phone.trim();
    const trimmedNationalId = values.nationalId.trim();
    if (editingDependent !== null) {
      const input = {
        name: trimmedName,
        relationship: values.relationship,
        gender: values.gender,
        ...birthDateNs !== void 0 ? { birthDate: birthDateNs } : {},
        ...trimmedPhone ? { phone: trimmedPhone } : {},
        ...trimmedNationalId ? { nationalId: trimmedNationalId } : {}
      };
      updateMutation.mutate({ dependentId: editingDependent.id, input });
    } else {
      const input = {
        name: trimmedName,
        relationship: values.relationship,
        gender: values.gender,
        ...birthDateNs !== void 0 ? { birthDate: birthDateNs } : {},
        ...trimmedPhone ? { phone: trimmedPhone } : {},
        ...trimmedNationalId ? { nationalId: trimmedNationalId } : {}
      };
      addMutation.mutate(input);
    }
  }
  const showForm = showAddForm || editingDependent !== null;
  const formMode = editingDependent !== null ? "edit" : "add";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-screen bg-background", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
      motion.div,
      {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, ease: "easeOut" },
        className: "space-y-6",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-3", children: /* @__PURE__ */ jsxRuntimeExports.jsx(BackButton, { fallback: "/profile", marker: "dependents.back" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-3xl font-bold tracking-tight text-foreground", children: t("profile.dependents.title") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground", children: t("profile.dependents.subtitle") })
            ] }),
            !showForm && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Button,
              {
                onClick: openAddForm,
                className: "bg-primary text-primary-foreground shadow-crimson hover:bg-primary/90",
                "data-ocid": "dependents.add_button",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "mr-2 h-4 w-4" }),
                  t("profile.dependents.add")
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Separator, {}),
          isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-center gap-3 py-16 text-muted-foreground", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-5 w-5 animate-spin text-primary" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("profile.dependents.loading") })
          ] }) : dependents.length === 0 && !showForm ? /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "border-dashed border-primary/30 bg-primary/5", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col items-center justify-center gap-4 py-16 text-center", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-16 w-16 items-center justify-center rounded-full bg-primary/10", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { className: "h-8 w-8 text-primary" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-xl font-semibold text-foreground", children: t("profile.dependents.empty.title") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "max-w-sm text-muted-foreground", children: t("profile.dependents.empty.description") })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Button,
              {
                onClick: openAddForm,
                className: "bg-primary text-primary-foreground shadow-crimson hover:bg-primary/90",
                "data-ocid": "dependents.empty.add_button",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(UserPlus, { className: "mr-2 h-4 w-4" }),
                  t("profile.dependents.empty.add")
                ]
              }
            )
          ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
            showForm && /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "border-primary/30 shadow-crimson", children: /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { className: "pt-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              DependentForm,
              {
                mode: formMode,
                initialValues: editingDependent !== null ? dependentToFormValues(editingDependent) : void 0,
                existingDependents: dependents,
                excludeName: editingDependent == null ? void 0 : editingDependent.name,
                submitting,
                onSubmit: handleSubmit,
                onCancel: closeForm
              }
            ) }) }),
            dependents.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: dependents.map((dep, index) => /* @__PURE__ */ jsxRuntimeExports.jsx(
              Card,
              {
                className: "border-border bg-card transition-smooth hover:border-primary/30",
                children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 space-y-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-lg font-semibold text-foreground", children: dep.name }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary", children: t(relationshipLabelKey(dep.relationship)) })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground", children: [
                      dep.birthDate && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-foreground", children: [
                          t("profile.dependents.fields.birthDate"),
                          ":"
                        ] }),
                        " ",
                        new Date(
                          Number(dep.birthDate) / 1e6
                        ).toLocaleDateString()
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-foreground", children: [
                          t("profile.dependents.fields.gender"),
                          ":"
                        ] }),
                        " ",
                        t(genderLabelKey(dep.gender))
                      ] }),
                      dep.phone && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-foreground", children: [
                          t("profile.dependents.fields.phone"),
                          ":"
                        ] }),
                        " ",
                        dep.phone
                      ] }),
                      dep.nationalId && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-foreground", children: [
                          t("profile.dependents.fields.nationalId"),
                          ":"
                        ] }),
                        " ",
                        dep.nationalId
                      ] })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      Button,
                      {
                        variant: "outline",
                        size: "sm",
                        onClick: () => handleEdit(dep),
                        disabled: submitting,
                        className: "border-primary/30 text-primary hover:bg-primary/10",
                        "data-ocid": `dependents.item.${index + 1}.edit_button`,
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Pencil, { className: "mr-1 h-3.5 w-3.5" }),
                          t("profile.dependents.edit")
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      Button,
                      {
                        variant: "outline",
                        size: "sm",
                        onClick: () => handleRemove(dep),
                        disabled: submitting,
                        className: "border-destructive/30 text-destructive hover:bg-destructive/10",
                        "data-ocid": `dependents.item.${index + 1}.delete_button`,
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "mr-1 h-3.5 w-3.5" }),
                          t("profile.dependents.remove")
                        ]
                      }
                    )
                  ] })
                ] })
              },
              dep.id.toString()
            )) })
          ] })
        ]
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      AlertDialog,
      {
        open: removingId !== null,
        onOpenChange: (open) => {
          if (!open) setRemovingId(null);
        },
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDialogContent, { "data-ocid": "dependents.confirm.dialog", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDialogHeader, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDialogTitle, { children: t("profile.dependents.confirmRemove") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDialogDescription, { children: t("profile.dependents.confirmRemoveDescription") })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDialogFooter, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              AlertDialogCancel,
              {
                disabled: removeMutation.isPending,
                "data-ocid": "dependents.confirm.cancel_button",
                children: t("profile.dependents.confirmRemoveCancel")
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              AlertDialogAction,
              {
                onClick: confirmRemove,
                disabled: removeMutation.isPending,
                className: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
                "data-ocid": "dependents.confirm.confirm_button",
                children: removeMutation.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "mr-2 h-4 w-4 animate-spin" }),
                  t("profile.dependents.submitting")
                ] }) : t("profile.dependents.confirmRemoveConfirm")
              }
            )
          ] })
        ] })
      }
    )
  ] });
}
export {
  DependentsPage as default
};
