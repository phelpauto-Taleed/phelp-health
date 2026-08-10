import type { PatientId } from "@/backend";
/**
 * CreateClaimPage — multi-section SHA claim creation form at
 * /compliance/claims/new (guarded: staff). Walks the user through the
 * 5 DHI Claims Processing Sequence pillars: patient search → provider
 * (hospital/doctor or pharmacy) → ICD-11 diagnosis → line items →
 * billable period → review & submit.
 *
 * On success navigates to /compliance/claims/$claimReference using the
 * returned claim.claimReference. Red-and-white Clinical Crimson theme.
 */
import { BackButton } from "@/components/BackButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  useHospitalsDirectory,
  usePharmaciesDirectory,
} from "@/hooks/use-facilities";
import {
  useCheckEligibility,
  useCreateClaim,
  useIcd11Search,
  useInterventionCodes,
  useLookupClientRegistry,
} from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import type {
  ClaimType,
  ClientRegistryResult,
  Icd11Code,
  InterventionCode,
  ShaClaimInput,
} from "@/types/new-features";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type ProviderType = "hospitalDoctor" | "pharmacy";

interface LineItem {
  interventionCodeId: string; // InterventionCode.id as string
  servicedStart: string; // ISO date
  servicedEnd: string; // ISO date
  quantity: number;
}

interface FormErrors {
  patient?: string;
  provider?: string;
  diagnosis?: string;
  lineItems?: string;
  period?: string;
  total?: string;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatKES(kes: bigint): string {
  return `KES ${Number(kes).toLocaleString("en-KE")}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function CreateClaimPage() {
  const t = useT();
  const navigate = useNavigate();

  // ---- Patient search ----
  const [patientQuery, setPatientQuery] = useState("");
  const [patient, setPatient] = useState<ClientRegistryResult | null>(null);
  const [patientId, setPatientId] = useState<PatientId | null>(null);
  const lookupClient = useLookupClientRegistry();

  // ---- Provider ----
  const [providerType, setProviderType] =
    useState<ProviderType>("hospitalDoctor");
  const [providerId, setProviderId] = useState<string>("");
  const hospitalsQuery = useHospitalsDirectory();
  const pharmaciesQuery = usePharmaciesDirectory();

  // ---- Diagnosis (ICD-11) ----
  const [diagnosisQuery, setDiagnosisQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedDiagnoses, setSelectedDiagnoses] = useState<Icd11Code[]>([]);
  const icd11Query = useIcd11Search(debouncedQuery);

  // ---- Line items ----
  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      interventionCodeId: "",
      servicedStart: todayISO(),
      servicedEnd: todayISO(),
      quantity: 1,
    },
  ]);
  const interventionsQuery = useInterventionCodes();

  // ---- Billable period ----
  const [billableStart, setBillableStart] = useState(todayISO());
  const [billableEnd, setBillableEnd] = useState(todayISO());

  // ---- Claim type ----
  const [claimType, setClaimType] = useState<ClaimType>("claim");

  // ---- Validation ----
  const [errors, setErrors] = useState<FormErrors>({});

  // ---- Eligibility check ----
  const eligibility = useCheckEligibility();

  // ---- Submit ----
  const createClaim = useCreateClaim();

  // Debounce ICD-11 search.
  useEffect(() => {
    const handle = setTimeout(() => setDebouncedQuery(diagnosisQuery), 350);
    return () => clearTimeout(handle);
  }, [diagnosisQuery]);

  // Reset provider when switching type.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally resets providerId when providerType changes
  useEffect(() => {
    setProviderId("");
  }, [providerType]);

  // ---- Derived: selected provider + SHA identifier ----
  const selectedHospital = useMemo(
    () =>
      providerType === "hospitalDoctor"
        ? (hospitalsQuery.data ?? []).find((h) => String(h.id) === providerId)
        : undefined,
    [providerType, providerId, hospitalsQuery.data],
  );
  const selectedPharmacy = useMemo(
    () =>
      providerType === "pharmacy"
        ? (pharmaciesQuery.data ?? []).find((p) => String(p.id) === providerId)
        : undefined,
    [providerType, providerId, pharmaciesQuery.data],
  );
  const facilityCode = useMemo(() => {
    if (providerType === "hospitalDoctor")
      return selectedHospital?.shaFid ?? "";
    return selectedPharmacy?.shaPharmacyId ?? "";
  }, [providerType, selectedHospital, selectedPharmacy]);

  // ---- Derived: total claimed KES (sum of intervention tariff × qty) ----
  const interventions = interventionsQuery.data ?? [];
  const totalClaimedKES = useMemo(() => {
    let sum = 0n;
    for (const item of lineItems) {
      if (!item.interventionCodeId) continue;
      const code = interventions.find(
        (c) => String(c.id) === item.interventionCodeId,
      );
      if (!code) continue;
      sum += code.tariffKES * BigInt(Math.max(1, item.quantity));
    }
    return sum;
  }, [lineItems, interventions]);

  // ---- Patient search handlers ----
  const handleSearchPatient = () => {
    if (!patientQuery.trim()) return;
    // Use sandbox environment by default for client-registry lookups.
    lookupClient.mutate(
      { environment: "sandbox", identifier: patientQuery.trim() },
      {
        onSuccess: (result) => {
          setPatient(result);
          if (result.found && result.memberNumber) {
            // Use a deterministic patient id derived from member number for
            // the claim input (the backend resolves it via the registry).
            setPatientId(BigInt(result.memberNumber.replace(/\D/g, "") || "1"));
          } else {
            setPatientId(null);
          }
        },
        onError: (err) => {
          toast.error(t("compliance.claims.create.patient.error"), {
            description: err.message,
          });
          setPatient(null);
          setPatientId(null);
        },
      },
    );
  };

  const handleCheckEligibility = () => {
    if (!patientId || !patient?.memberNumber) return;
    eligibility.mutate(
      { patientId, memberNumber: patient.memberNumber },
      {
        onSuccess: (res) => {
          if (res.eligible) {
            toast.success(
              `Eligible — ${res.scheme.toUpperCase()} cover ${formatKES(res.coverRemainingKES ?? 0n)} remaining`,
            );
          } else {
            toast.warning(`Not eligible: ${res.reason ?? "no cover"}`);
          }
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  // ---- Diagnosis handlers ----
  const handleAddDiagnosis = (code: Icd11Code) => {
    if (selectedDiagnoses.some((d) => d.code === code.code)) return;
    setSelectedDiagnoses((prev) => [...prev, code]);
    setDiagnosisQuery("");
  };
  const handleRemoveDiagnosis = (code: string) => {
    setSelectedDiagnoses((prev) => prev.filter((d) => d.code !== code));
  };

  // ---- Line item handlers ----
  const handleAddLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      {
        interventionCodeId: "",
        servicedStart: billableStart,
        servicedEnd: billableEnd,
        quantity: 1,
      },
    ]);
  };
  const handleRemoveLineItem = (index: number) => {
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };
  const handleLineItemChange = (index: number, patch: Partial<LineItem>) => {
    setLineItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  };

  // ---- Validation ----
  const validate = (): FormErrors => {
    const e: FormErrors = {};
    if (!patientId || !patient?.found) {
      e.patient = t("compliance.claims.create.error.patientRequired");
    }
    if (!providerId || !facilityCode) {
      e.provider = t("compliance.claims.create.error.providerRequired");
    }
    if (selectedDiagnoses.length === 0) {
      e.diagnosis = t("compliance.claims.create.error.diagnosisRequired");
    }
    const hasValidItem = lineItems.some(
      (li) => li.interventionCodeId && li.servicedStart && li.servicedEnd,
    );
    if (!hasValidItem) {
      e.lineItems = t("compliance.claims.create.error.lineItemRequired");
    }
    if (!billableStart || !billableEnd) {
      e.period = t("compliance.claims.create.error.periodRequired");
    }
    if (totalClaimedKES <= 0n) {
      e.total = t("compliance.claims.create.error.totalInvalid");
    }
    return e;
  };

  // ---- Submit ----
  const handleSubmit = () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) {
      toast.error("Please fix the highlighted fields before submitting.");
      return;
    }
    if (!patientId) return; // narrowed by validate()

    const interventionCodes = lineItems
      .filter((li) => li.interventionCodeId)
      .map((li) => {
        const code = interventions.find(
          (c) => String(c.id) === li.interventionCodeId,
        );
        return code?.code ?? "";
      })
      .filter(Boolean);

    const input: ShaClaimInput = {
      patientId,
      facilityCode,
      type: claimType,
      diagnosisCodes: selectedDiagnoses.map((d) => d.code),
      interventionCodes,
      totalClaimedKES,
    };
    createClaim.mutate(input, {
      onSuccess: (claim) => {
        toast.success(
          t("compliance.claims.create.success").replace(
            "{{ref}}",
            claim.claimReference,
          ),
        );
        void navigate({
          to: "/compliance/claims/$claimReference",
          params: { claimReference: claim.claimReference },
        });
      },
      onError: (err) => {
        toast.error(t("compliance.claims.create.error"), {
          description: err.message,
        });
      },
    });
  };

  const icd11Results = icd11Query.data?.codes ?? [];

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton className="mb-6" fallback="/compliance/claims" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          {t("compliance.claims.create.title")}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {t("compliance.claims.create.subtitle")}
        </p>
      </motion.header>

      <div className="flex flex-col gap-6">
        {/* ---------------- Patient ---------------- */}
        <SectionCard
          marker="compliance.claims.create.section.patient"
          title={t("compliance.claims.create.section.patient")}
        >
          <Label htmlFor="patient-search">
            {t("compliance.claims.create.patient.searchLabel")}
          </Label>
          <div className="flex gap-2">
            <Input
              id="patient-search"
              value={patientQuery}
              onChange={(e) => setPatientQuery(e.target.value)}
              placeholder={t(
                "compliance.claims.create.patient.searchPlaceholder",
              )}
              data-ocid="compliance.claims.create.patient.search_input"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSearchPatient();
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleSearchPatient}
              disabled={lookupClient.isPending || !patientQuery.trim()}
              data-ocid="compliance.claims.create.patient.search_button"
              className="gap-1.5"
            >
              {lookupClient.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Search className="size-4" />
              )}
              {lookupClient.isPending
                ? t("compliance.claims.create.patient.searching")
                : t("compliance.claims.create.patient.searchButton")}
            </Button>
          </div>

          {lookupClient.isError && (
            <FieldError
              marker="compliance.claims.create.patient.error_state"
              message={t("compliance.claims.create.patient.error")}
            />
          )}

          {patient && !patient.found && (
            <FieldError
              marker="compliance.claims.create.patient.not_found"
              message={t("compliance.claims.create.patient.notFound")}
            />
          )}

          {patient?.found && (
            <div
              className="bg-compliance-ok-soft border-compliance-ok/30 mt-4 rounded-lg border p-4"
              data-ocid="compliance.claims.create.patient.result"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  <DetailRow
                    label={t("compliance.claims.create.patient.memberNumber")}
                    value={patient.memberNumber ?? "—"}
                  />
                  <DetailRow
                    label={t("compliance.claims.create.patient.fullName")}
                    value={patient.fullName ?? "—"}
                  />
                  <DetailRow
                    label={t("compliance.claims.create.patient.scheme")}
                    value={patient.scheme ?? "—"}
                  />
                  <DetailRow
                    label={t("compliance.claims.create.patient.status")}
                    value={patient.status ?? "—"}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCheckEligibility}
                  disabled={eligibility.isPending || !patient.memberNumber}
                  data-ocid="compliance.claims.create.patient.eligibility_button"
                >
                  {eligibility.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-3.5" />
                  )}
                  Check eligibility
                </Button>
              </div>
            </div>
          )}

          {errors.patient && (
            <FieldError
              marker="compliance.claims.create.patient.field_error"
              message={errors.patient}
            />
          )}
        </SectionCard>

        {/* ---------------- Provider ---------------- */}
        <SectionCard
          marker="compliance.claims.create.section.provider"
          title={t("compliance.claims.create.section.provider")}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>{t("compliance.claims.create.provider.type")}</Label>
              <Select
                value={providerType}
                onValueChange={(v) => setProviderType(v as ProviderType)}
              >
                <SelectTrigger data-ocid="compliance.claims.create.provider.type.select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    value="hospitalDoctor"
                    data-ocid="compliance.claims.create.provider.type.hospital_doctor"
                  >
                    {t("compliance.claims.create.provider.type.hospitalDoctor")}
                  </SelectItem>
                  <SelectItem
                    value="pharmacy"
                    data-ocid="compliance.claims.create.provider.type.pharmacy"
                  >
                    {t("compliance.claims.create.provider.type.pharmacy")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>{t("compliance.claims.create.provider.select")}</Label>
              <Select value={providerId} onValueChange={setProviderId}>
                <SelectTrigger data-ocid="compliance.claims.create.provider.select.input">
                  <SelectValue
                    placeholder={t(
                      "compliance.claims.create.provider.placeholder",
                    )}
                  />
                </SelectTrigger>
                <SelectContent>
                  {providerType === "hospitalDoctor"
                    ? (hospitalsQuery.data ?? []).map((h) => (
                        <SelectItem
                          key={String(h.id)}
                          value={String(h.id)}
                          data-ocid={`compliance.claims.create.provider.option.${h.id}`}
                        >
                          {h.name}
                        </SelectItem>
                      ))
                    : (pharmaciesQuery.data ?? []).map((p) => (
                        <SelectItem
                          key={String(p.id)}
                          value={String(p.id)}
                          data-ocid={`compliance.claims.create.provider.option.${p.id}`}
                        >
                          {p.name}
                        </SelectItem>
                      ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {providerId && (
            <div
              className="bg-primary/10 border-primary/30 mt-4 rounded-lg border p-3"
              data-ocid="compliance.claims.create.provider.sha_id"
            >
              <p className="text-muted-foreground text-xs">
                {t("compliance.claims.create.provider.shaId")}
              </p>
              <p className="text-primary font-mono text-sm font-medium">
                {facilityCode ||
                  t("compliance.claims.create.provider.noSelection")}
              </p>
            </div>
          )}

          {errors.provider && (
            <FieldError
              marker="compliance.claims.create.provider.field_error"
              message={errors.provider}
            />
          )}
        </SectionCard>

        {/* ---------------- Diagnosis ---------------- */}
        <SectionCard
          marker="compliance.claims.create.section.diagnosis"
          title={t("compliance.claims.create.section.diagnosis")}
        >
          <Label htmlFor="icd11-search">
            {t("compliance.claims.create.diagnosis.searchLabel")}
          </Label>
          <Input
            id="icd11-search"
            value={diagnosisQuery}
            onChange={(e) => setDiagnosisQuery(e.target.value)}
            placeholder={t(
              "compliance.claims.create.diagnosis.searchPlaceholder",
            )}
            data-ocid="compliance.claims.create.diagnosis.search_input"
          />

          {icd11Query.isLoading && debouncedQuery && (
            <div className="text-muted-foreground mt-2 flex items-center gap-2 text-xs">
              <Loader2 className="size-3 animate-spin" /> Searching ICD-11…
            </div>
          )}

          {icd11Results.length > 0 && (
            <div
              className="mt-3 max-h-56 overflow-y-auto rounded-lg border border-border"
              data-ocid="compliance.claims.create.diagnosis.results"
            >
              {icd11Results.map((code, i) => (
                <button
                  key={code.code}
                  type="button"
                  onClick={() => handleAddDiagnosis(code)}
                  data-ocid={`compliance.claims.create.diagnosis.result.${i + 1}`}
                  className="hover:bg-muted/40 flex w-full items-center justify-between gap-3 border-b border-border px-3 py-2 text-left transition-smooth last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="text-foreground font-mono text-sm font-medium">
                      {code.code}
                    </p>
                    <p className="text-muted-foreground truncate text-xs">
                      {code.title}
                    </p>
                  </div>
                  <Plus className="text-primary size-4 shrink-0" />
                </button>
              ))}
            </div>
          )}

          {selectedDiagnoses.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {selectedDiagnoses.map((d) => (
                <span
                  key={d.code}
                  className="bg-primary/10 text-primary border-primary/30 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium"
                  data-ocid={`compliance.claims.create.diagnosis.chip.${d.code}`}
                >
                  <span className="font-mono">{d.code}</span>
                  <span className="text-muted-foreground">·</span>
                  <span className="truncate max-w-[160px]">{d.title}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDiagnosis(d.code)}
                    data-ocid={`compliance.claims.create.diagnosis.remove.${d.code}`}
                    aria-label={t("compliance.claims.create.diagnosis.remove")}
                    className="hover:text-compliance-fail"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {errors.diagnosis && (
            <FieldError
              marker="compliance.claims.create.diagnosis.field_error"
              message={errors.diagnosis}
            />
          )}
        </SectionCard>

        {/* ---------------- Line items ---------------- */}
        <SectionCard
          marker="compliance.claims.create.section.lineItems"
          title={t("compliance.claims.create.section.lineItems")}
        >
          <div className="flex flex-col gap-4">
            {lineItems.map((item, index) => (
              <LineItemRow
                key={`${item.interventionCodeId}-${index}`}
                index={index}
                item={item}
                interventions={interventions}
                onChange={(patch) => handleLineItemChange(index, patch)}
                onRemove={() => handleRemoveLineItem(index)}
                canRemove={lineItems.length > 1}
                t={t}
              />
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddLineItem}
            className="mt-4 gap-1.5"
            data-ocid="compliance.claims.create.line_items.add_button"
          >
            <Plus className="size-4" />
            {t("compliance.claims.create.lineItems.add")}
          </Button>

          {errors.lineItems && (
            <FieldError
              marker="compliance.claims.create.line_items.field_error"
              message={errors.lineItems}
            />
          )}
        </SectionCard>

        {/* ---------------- Billable period ---------------- */}
        <SectionCard
          marker="compliance.claims.create.section.period"
          title={t("compliance.claims.create.section.period")}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="billable-start">
                {t("compliance.claims.create.period.billableStart")}
              </Label>
              <Input
                id="billable-start"
                type="date"
                value={billableStart}
                onChange={(e) => setBillableStart(e.target.value)}
                data-ocid="compliance.claims.create.period.start_input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="billable-end">
                {t("compliance.claims.create.period.billableEnd")}
              </Label>
              <Input
                id="billable-end"
                type="date"
                value={billableEnd}
                onChange={(e) => setBillableEnd(e.target.value)}
                data-ocid="compliance.claims.create.period.end_input"
              />
            </div>
          </div>
          <p className="text-muted-foreground mt-2 text-xs">
            {t("compliance.claims.create.period.hint")}
          </p>
          {errors.period && (
            <FieldError
              marker="compliance.claims.create.period.field_error"
              message={errors.period}
            />
          )}
        </SectionCard>

        {/* ---------------- Review & submit ---------------- */}
        <SectionCard
          marker="compliance.claims.create.section.review"
          title={t("compliance.claims.create.section.review")}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>{t("compliance.claims.create.review.type")}</Label>
              <Select
                value={claimType}
                onValueChange={(v) => setClaimType(v as ClaimType)}
              >
                <SelectTrigger data-ocid="compliance.claims.create.review.type.select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    value="preauth"
                    data-ocid="compliance.claims.create.review.type.preauth"
                  >
                    {t("compliance.claims.create.review.type.preauth")}
                  </SelectItem>
                  <SelectItem
                    value="claim"
                    data-ocid="compliance.claims.create.review.type.claim"
                  >
                    {t("compliance.claims.create.review.type.claim")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-sm">
                {t("compliance.claims.create.review.totalLabel")}
              </span>
              <span
                className="text-primary font-display text-2xl font-bold tabular-nums"
                data-ocid="compliance.claims.create.review.total"
              >
                {formatKES(totalClaimedKES)}
              </span>
            </div>

            {errors.total && (
              <FieldError
                marker="compliance.claims.create.review.total_error"
                message={errors.total}
              />
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate({ to: "/compliance/claims" })}
                data-ocid="compliance.claims.create.cancel_button"
              >
                {t("compliance.claims.create.cancel")}
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={createClaim.isPending}
                data-ocid="compliance.claims.create.submit_button"
                className="gap-1.5"
              >
                {createClaim.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-4" />
                )}
                {createClaim.isPending
                  ? t("compliance.claims.create.submitting")
                  : t("compliance.claims.create.submit")}
              </Button>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* LineItemRow sub-component                                          */
/* ------------------------------------------------------------------ */

function LineItemRow({
  index,
  item,
  interventions,
  onChange,
  onRemove,
  canRemove,
  t,
}: {
  index: number;
  item: LineItem;
  interventions: InterventionCode[];
  onChange: (patch: Partial<LineItem>) => void;
  onRemove: () => void;
  canRemove: boolean;
  t: (key: TranslationKey) => string;
}) {
  const selected = interventions.find(
    (c) => String(c.id) === item.interventionCodeId,
  );
  return (
    <div
      className="border-border bg-muted/30 rounded-lg border p-4"
      data-ocid={`compliance.claims.create.line_item.${index + 1}`}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1.5 lg:col-span-1">
          <Label className="text-xs">
            {t("compliance.claims.create.lineItems.code")}
          </Label>
          <Select
            value={item.interventionCodeId}
            onValueChange={(v) => onChange({ interventionCodeId: v })}
          >
            <SelectTrigger
              data-ocid={`compliance.claims.create.line_item.${index + 1}.code_select`}
            >
              <SelectValue
                placeholder={t(
                  "compliance.claims.create.lineItems.placeholder",
                )}
              />
            </SelectTrigger>
            <SelectContent>
              {interventions
                .filter((c) => c.active)
                .map((c) => (
                  <SelectItem
                    key={String(c.id)}
                    value={String(c.id)}
                    data-ocid={`compliance.claims.create.line_item.${index + 1}.option.${c.id}`}
                  >
                    {c.code} — {c.description}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">
            {t("compliance.claims.create.lineItems.tariff")}
          </Label>
          <Input
            value={selected ? formatKES(selected.tariffKES) : "—"}
            readOnly
            className="bg-background"
            data-ocid={`compliance.claims.create.line_item.${index + 1}.tariff`}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">
            {t("compliance.claims.create.lineItems.servicedStart")}
          </Label>
          <Input
            type="date"
            value={item.servicedStart}
            onChange={(e) => onChange({ servicedStart: e.target.value })}
            data-ocid={`compliance.claims.create.line_item.${index + 1}.start_input`}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">
            {t("compliance.claims.create.lineItems.servicedEnd")}
          </Label>
          <Input
            type="date"
            value={item.servicedEnd}
            onChange={(e) => onChange({ servicedEnd: e.target.value })}
            data-ocid={`compliance.claims.create.line_item.${index + 1}.end_input`}
          />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Label className="text-xs">Qty</Label>
          <Input
            type="number"
            min={1}
            value={item.quantity}
            onChange={(e) =>
              onChange({ quantity: Math.max(1, Number(e.target.value) || 1) })
            }
            className="w-20"
            data-ocid={`compliance.claims.create.line_item.${index + 1}.qty_input`}
          />
        </div>
        {canRemove && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRemove}
            className="text-compliance-fail hover:text-compliance-fill gap-1.5"
            data-ocid={`compliance.claims.create.line_item.${index + 1}.remove_button`}
          >
            <Trash2 className="size-3.5" />
            {t("compliance.claims.create.lineItems.remove")}
          </Button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small shared sub-components                                        */
/* ------------------------------------------------------------------ */

function SectionCard({
  title,
  marker,
  children,
}: {
  title: string;
  marker: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card data-ocid={marker}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">{children}</CardContent>
      </Card>
    </motion.div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="text-foreground text-sm font-medium">{value}</span>
    </div>
  );
}

function FieldError({ message, marker }: { message: string; marker: string }) {
  return (
    <p
      className="text-compliance-fail mt-2 flex items-center gap-1.5 text-xs"
      data-ocid={marker}
    >
      <AlertCircle className="size-3.5" />
      {message}
    </p>
  );
}
