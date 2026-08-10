/**
 * PharmacyBillingPage — provider-scoped pharmacy billing at
 * /provider/pharmacy/billing.
 *
 * Auto-builds a SHA claim directly from a pharmacy dispense record
 * (medication + SHA intervention code + servicedPeriod) with the pharmacy
 * as the billing organization. On success the generated claimReference is
 * shown as copyable font-mono text (NOT linked to the staff-guarded
 * /compliance/claims/$claimReference route — a provider-scoped page cannot
 * link there). Below the form, recent dispenses for the selected pharmacy
 * are listed with their linked claim references.
 *
 * Backend surface:
 *   - listPharmacies()                       → pharmacy dropdown (shaPharmacyId)
 *   - listPatients()                         → patient search by name/member number
 *   - useInterventionCodes()                 → SHA intervention code select
 *   - useBillPharmacyDispense()              → auto-build SHA claim from dispense
 *   - usePharmacyDispenses(pharmacyId)       → recent dispenses list
 *
 * i18n: useI18nStore() + local tf(key, fallback) wrapper mirroring ChatWidget.
 * Theme: red-and-white Clinical Crimson OKLCH tokens.
 */
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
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
import { useBackend } from "@/hooks/use-backend";
import {
  useBillPharmacyDispense,
  useInterventionCodes,
  usePharmacyDispenses,
} from "@/hooks/use-sha-hie";
import { useI18nStore } from "@/stores/i18n-store";
import type { PharmacyBillingInput } from "@/types/new-features";
import { useQuery } from "@tanstack/react-query";
import {
  Check,
  Copy,
  Loader2,
  PackageCheck,
  Pill,
  ReceiptText,
  Search,
  Store,
  User,
} from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

/* ----------------------------- i18n helpers ----------------------------- */

const STRINGS = {
  "pharmacyBilling.title": {
    english: "Pharmacy SHA Billing",
    swahili: "Bili ya SHA ya Duka la Dawa",
  },
  "pharmacyBilling.subtitle": {
    english:
      "Auto-build a SHA claim from a dispense record. The pharmacy is the billing organization.",
    swahili:
      "Jenga dai la SHA moja kwa moja kutoka kwa rekodi ya ugawanyaji. Duka la dawa ndilo shirika linalolipia.",
  },
  "pharmacyBilling.pharmacyLabel": {
    english: "Pharmacy",
    swahili: "Duka la Dawa",
  },
  "pharmacyBilling.pharmacyPlaceholder": {
    english: "Select a pharmacy",
    swahili: "Chagua duka la dawa",
  },
  "pharmacyBilling.patientLabel": {
    english: "Patient",
    swahili: "Mgonjwa",
  },
  "pharmacyBilling.patientPlaceholder": {
    english: "Search by name or member number",
    swahili: "Tafuta kwa jina au namba ya wanachama",
  },
  "pharmacyBilling.medicationLabel": {
    english: "Medication name",
    swahili: "Jina la dawa",
  },
  "pharmacyBilling.medicationPlaceholder": {
    english: "e.g. Amoxicillin 500mg",
    swahili: "K.m. Amoxicillin 500mg",
  },
  "pharmacyBilling.interventionLabel": {
    english: "SHA intervention code",
    swahili: "Msimbo wa tathmini wa SHA",
  },
  "pharmacyBilling.interventionPlaceholder": {
    english: "Select intervention code",
    swahili: "Chagua msimbo wa tathmini",
  },
  "pharmacyBilling.quantityLabel": {
    english: "Quantity",
    swahili: "Kiasi",
  },
  "pharmacyBilling.quantityPlaceholder": {
    english: "e.g. 30 tablets",
    swahili: "K.m. tembe 30",
  },
  "pharmacyBilling.servicedStartLabel": {
    english: "Serviced period start",
    swahili: "Mwanzo wa kipindi cha huduma",
  },
  "pharmacyBilling.servicedEndLabel": {
    english: "Serviced period end",
    swahili: "Mwisho wa kipindi cha huduma",
  },
  "pharmacyBilling.prescriptionRefLabel": {
    english: "Prescription reference (optional)",
    swahili: "Rejeleo la mapazia (hiari)",
  },
  "pharmacyBilling.prescriptionRefPlaceholder": {
    english: "e.g. RX-2026-0001",
    swahili: "K.m. RX-2026-0001",
  },
  "pharmacyBilling.billButton": {
    english: "Bill SHA",
    swahili: "Tuma Bili ya SHA",
  },
  "pharmacyBilling.billing": {
    english: "Building claim…",
    swahili: "Inajenga dai…",
  },
  "pharmacyBilling.successTitle": {
    english: "SHA claim created",
    swahili: "Dai la SHA limeundwa",
  },
  "pharmacyBilling.successDescription": {
    english: "Claim reference copied to clipboard.",
    swahili: "Rejeleo la dai limekopwa.",
  },
  "pharmacyBilling.copyButton": {
    english: "Copy",
    swahili: "Kopwa",
  },
  "pharmacyBilling.copied": {
    english: "Copied",
    swahili: "Imekopwa",
  },
  "pharmacyBilling.claimRefLabel": {
    english: "Claim reference",
    swahili: "Rejeleo la dai",
  },
  "pharmacyBilling.errorTitle": {
    english: "Billing failed",
    swahili: "Ukomo wa bili umeshindikana",
  },
  "pharmacyBilling.recentTitle": {
    english: "Recent dispenses",
    swahili: "Ugawanyaji wa hivi karibuni",
  },
  "pharmacyBilling.recentSubtitle": {
    english: "Latest dispenses with their linked SHA claims.",
    swahili: "Ugawanyaji wa hivi karibuni na madai yao ya SHA.",
  },
  "pharmacyBilling.colMedication": {
    english: "Medication",
    swahili: "Dawa",
  },
  "pharmacyBilling.colIntervention": {
    english: "Intervention",
    swahili: "Tathmini",
  },
  "pharmacyBilling.colQuantity": {
    english: "Quantity",
    swahili: "Kiasi",
  },
  "pharmacyBilling.colBilled": {
    english: "Billed KES",
    swahili: "KES Iliyolipwa",
  },
  "pharmacyBilling.colClaimRef": {
    english: "Claim reference",
    swahili: "Rejeleo la dai",
  },
  "pharmacyBilling.colDate": {
    english: "Dispensed",
    swahili: "Imegawanywa",
  },
  "pharmacyBilling.noPharmacy": {
    english: "Select a pharmacy to begin billing.",
    swahili: "Chagua duka la dawa kuanza bili.",
  },
  "pharmacyBilling.noDispenses": {
    english: "No dispenses recorded for this pharmacy yet.",
    swahili: "Hakuna ugawanyaji uliorekodiwa kwa duka hili la dawa bado.",
  },
  "pharmacyBilling.noPatient": {
    english: "Select a patient",
    swahili: "Chagua mgonjwa",
  },
  "pharmacyBilling.noIntervention": {
    english: "Select an intervention code",
    swahili: "Chagua msimbo wa tathmini",
  },
  "pharmacyBilling.loadingPharmacies": {
    english: "Loading pharmacies…",
    swahili: "Inapakia maduka ya dawa…",
  },
  "pharmacyBilling.loadingPatients": {
    english: "Loading patients…",
    swahili: "Inapakia wagonjwa…",
  },
  "pharmacyBilling.loadingCodes": {
    english: "Loading intervention codes…",
    swahili: "Inapakia misimbo ya tathmini…",
  },
} as const;

/* ----------------------------- Page component ----------------------------- */

export function PharmacyBillingPage() {
  const { locale } = useI18nStore();

  // Local fallback translator for keys not in the global dictionary.
  const t = useCallback(
    (key: keyof typeof STRINGS) => {
      const entry = STRINGS[key];
      return entry ? entry[locale] : key;
    },
    [locale],
  );

  const { actor } = useBackend();

  // ---- Pharmacies ----
  const pharmaciesQuery = useQuery({
    queryKey: ["pharmacy-billing", "pharmacies"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPharmacies();
    },
    enabled: !!actor,
  });

  const [pharmacyId, setPharmacyId] = useState<number | null>(null);
  const selectedPharmacy = useMemo(
    () =>
      (pharmaciesQuery.data ?? []).find((p) => Number(p.id) === pharmacyId) ??
      null,
    [pharmaciesQuery.data, pharmacyId],
  );

  // ---- Patients ----
  const patientsQuery = useQuery({
    queryKey: ["pharmacy-billing", "patients"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPatients();
    },
    enabled: !!actor,
  });

  const [patientQuery, setPatientQuery] = useState("");
  const [patientId, setPatientId] = useState<number | null>(null);
  const filteredPatients = useMemo(() => {
    const list = patientsQuery.data ?? [];
    const q = patientQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((p) => {
      const name = p.name.toLowerCase();
      const nationalId = (p.nationalId ?? "").toLowerCase();
      return name.includes(q) || nationalId.includes(q);
    });
  }, [patientsQuery.data, patientQuery]);
  const selectedPatient = useMemo(
    () => filteredPatients.find((p) => Number(p.id) === patientId) ?? null,
    [filteredPatients, patientId],
  );

  // ---- Intervention codes ----
  const interventionCodesQuery = useInterventionCodes();
  const [interventionCode, setInterventionCode] = useState<string>("");
  const selectedIntervention = useMemo(
    () =>
      (interventionCodesQuery.data ?? []).find(
        (c) => c.code === interventionCode,
      ) ?? null,
    [interventionCodesQuery.data, interventionCode],
  );

  // ---- Form state ----
  const [medication, setMedication] = useState("");
  const [quantity, setQuantity] = useState("");
  const [servicedStart, setServicedStart] = useState("");
  const [servicedEnd, setServicedEnd] = useState("");
  const [prescriptionRef, setPrescriptionRef] = useState("");
  const [resultRef, setResultRef] = useState<string | null>(null);
  const [resultStatus, setResultStatus] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // ---- Recent dispenses ----
  const dispensesQuery = usePharmacyDispenses(pharmacyId);

  // ---- Billing mutation ----
  const billMutation = useBillPharmacyDispense();

  const resetResult = () => {
    setResultRef(null);
    setResultStatus(null);
    setFormError(null);
    setCopied(false);
  };

  const handleBill = () => {
    resetResult();
    if (
      pharmacyId === null ||
      patientId === null ||
      !medication.trim() ||
      !interventionCode ||
      !quantity.trim() ||
      !servicedStart ||
      !servicedEnd ||
      !selectedPatient
    ) {
      setFormError(t("pharmacyBilling.errorTitle"));
      return;
    }
    const totalKES = selectedIntervention?.tariffKES ?? BigInt(0);
    const input: PharmacyBillingInput = {
      pharmacyId: BigInt(pharmacyId),
      patientId: BigInt(patientId),
      memberNumber: selectedPatient.nationalId ?? String(selectedPatient.id),
      medication: medication.trim(),
      interventionCode,
      quantity: quantity.trim(),
      servicedPeriodStart: new Date(servicedStart).toISOString(),
      servicedPeriodEnd: new Date(servicedEnd).toISOString(),
      totalKES,
    };
    billMutation.mutate(input, {
      onSuccess: (res) => {
        setResultRef(res.claimReference);
        setResultStatus(res.claimStatus);
        toast.success(t("pharmacyBilling.successTitle"), {
          description: t("pharmacyBilling.successDescription"),
        });
      },
      onError: (err: Error) => {
        setFormError(err.message);
        toast.error(t("pharmacyBilling.errorTitle"), {
          description: err.message,
        });
      },
    });
  };

  const handleCopy = async () => {
    if (!resultRef) return;
    try {
      await navigator.clipboard.writeText(resultRef);
      setCopied(true);
      toast.success(t("pharmacyBilling.copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("pharmacyBilling.errorTitle"));
    }
  };

  const canSubmit =
    pharmacyId !== null &&
    patientId !== null &&
    medication.trim() !== "" &&
    interventionCode !== "" &&
    quantity.trim() !== "" &&
    servicedStart !== "" &&
    servicedEnd !== "" &&
    !billMutation.isPending;

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton fallback="/provider/pharmacy" className="mb-6" />

      {/* ---- Header (red accent) ---- */}
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl">
          <ReceiptText className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          {t("pharmacyBilling.title")}
        </h1>
        <p className="text-muted-foreground mt-1">
          {t("pharmacyBilling.subtitle")}
        </p>
      </motion.header>

      {/* ---- Billing form ---- */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
      >
        <Card
          className="border-primary/20 shadow-crimson"
          data-ocid="provider.pharmacy.billing.form.card"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Pill className="text-primary size-5" />
              {t("pharmacyBilling.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {/* Pharmacy + SHA pharmacy id strip */}
            <div className="grid gap-2">
              <Label htmlFor="pharmacy-billing-pharmacy">
                {t("pharmacyBilling.pharmacyLabel")}
              </Label>
              {pharmaciesQuery.isLoading ? (
                <div className="text-muted-foreground flex items-center gap-2 text-sm">
                  <Loader2 className="size-4 animate-spin" />
                  {t("pharmacyBilling.loadingPharmacies")}
                </div>
              ) : (
                <Select
                  value={pharmacyId !== null ? String(pharmacyId) : ""}
                  onValueChange={(v) => {
                    setPharmacyId(Number(v));
                    resetResult();
                  }}
                >
                  <SelectTrigger
                    id="pharmacy-billing-pharmacy"
                    data-ocid="provider.pharmacy.billing.pharmacy.select"
                  >
                    <SelectValue
                      placeholder={t("pharmacyBilling.pharmacyPlaceholder")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {(pharmaciesQuery.data ?? []).map((p) => (
                      <SelectItem
                        key={String(p.id)}
                        value={String(p.id)}
                        data-ocid={`provider.pharmacy.billing.pharmacy.item.${Number(p.id)}`}
                      >
                        {p.name}
                        {p.shaPharmacyId ? ` · SHA #${p.shaPharmacyId}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {selectedPharmacy?.shaPharmacyId && (
                <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <Store className="size-3.5" />
                  SHA Pharmacy ID:{" "}
                  <span className="text-foreground font-mono font-medium">
                    {selectedPharmacy.shaPharmacyId}
                  </span>
                </div>
              )}
            </div>

            {/* Patient search */}
            <div className="grid gap-2">
              <Label htmlFor="pharmacy-billing-patient-search">
                {t("pharmacyBilling.patientLabel")}
              </Label>
              <div className="relative">
                <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
                <Input
                  id="pharmacy-billing-patient-search"
                  value={patientQuery}
                  onChange={(e) => {
                    setPatientQuery(e.target.value);
                    setPatientId(null);
                    resetResult();
                  }}
                  placeholder={t("pharmacyBilling.patientPlaceholder")}
                  className="pl-9"
                  data-ocid="provider.pharmacy.billing.patient.search_input"
                />
              </div>
              {patientQuery.trim() !== "" && (
                <div className="border-border bg-card max-h-56 overflow-auto rounded-lg border shadow-sm">
                  {patientsQuery.isLoading ? (
                    <div className="text-muted-foreground flex items-center gap-2 px-3 py-2 text-sm">
                      <Loader2 className="size-4 animate-spin" />
                      {t("pharmacyBilling.loadingPatients")}
                    </div>
                  ) : filteredPatients.length === 0 ? (
                    <div
                      className="text-muted-foreground px-3 py-2 text-sm"
                      data-ocid="provider.pharmacy.billing.patient.empty_state"
                    >
                      {t("pharmacyBilling.noPatient")}
                    </div>
                  ) : (
                    filteredPatients.slice(0, 8).map((p, i) => (
                      <button
                        key={String(p.id)}
                        type="button"
                        onClick={() => {
                          setPatientId(Number(p.id));
                          setPatientQuery(p.name);
                          resetResult();
                        }}
                        className={`hover:bg-primary/5 flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors ${
                          patientId === Number(p.id)
                            ? "bg-primary/10 text-primary"
                            : ""
                        }`}
                        data-ocid={`provider.pharmacy.billing.patient.item.${i + 1}`}
                      >
                        <User className="text-muted-foreground size-3.5" />
                        <span className="text-foreground font-medium">
                          {p.name}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          {p.nationalId ? `· ${p.nationalId}` : ""}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
              {selectedPatient && (
                <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <User className="size-3.5" />
                  Member number:{" "}
                  <span className="text-foreground font-mono font-medium">
                    {selectedPatient.nationalId ?? String(selectedPatient.id)}
                  </span>
                </div>
              )}
            </div>

            {/* Medication + intervention code */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="pharmacy-billing-medication">
                  {t("pharmacyBilling.medicationLabel")}
                </Label>
                <Input
                  id="pharmacy-billing-medication"
                  value={medication}
                  onChange={(e) => {
                    setMedication(e.target.value);
                    resetResult();
                  }}
                  placeholder={t("pharmacyBilling.medicationPlaceholder")}
                  data-ocid="provider.pharmacy.billing.medication.input"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pharmacy-billing-intervention">
                  {t("pharmacyBilling.interventionLabel")}
                </Label>
                {interventionCodesQuery.isLoading ? (
                  <div className="text-muted-foreground flex items-center gap-2 text-sm">
                    <Loader2 className="size-4 animate-spin" />
                    {t("pharmacyBilling.loadingCodes")}
                  </div>
                ) : (
                  <Select
                    value={interventionCode}
                    onValueChange={(v) => {
                      setInterventionCode(v);
                      resetResult();
                    }}
                  >
                    <SelectTrigger
                      id="pharmacy-billing-intervention"
                      data-ocid="provider.pharmacy.billing.intervention.select"
                    >
                      <SelectValue
                        placeholder={t(
                          "pharmacyBilling.interventionPlaceholder",
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {(interventionCodesQuery.data ?? []).map((c) => (
                        <SelectItem
                          key={c.code}
                          value={c.code}
                          data-ocid={`provider.pharmacy.billing.intervention.item.${c.code}`}
                        >
                          {c.code} · {c.description} · KES{" "}
                          {Number(c.tariffKES).toLocaleString()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {selectedIntervention && (
                  <div className="text-muted-foreground text-xs">
                    Tariff: KES{" "}
                    {Number(selectedIntervention.tariffKES).toLocaleString()} ·{" "}
                    {selectedIntervention.category}
                  </div>
                )}
              </div>
            </div>

            {/* Quantity + serviced period */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="pharmacy-billing-quantity">
                  {t("pharmacyBilling.quantityLabel")}
                </Label>
                <Input
                  id="pharmacy-billing-quantity"
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                    resetResult();
                  }}
                  placeholder={t("pharmacyBilling.quantityPlaceholder")}
                  data-ocid="provider.pharmacy.billing.quantity.input"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pharmacy-billing-prescription-ref">
                  {t("pharmacyBilling.prescriptionRefLabel")}
                </Label>
                <Input
                  id="pharmacy-billing-prescription-ref"
                  value={prescriptionRef}
                  onChange={(e) => setPrescriptionRef(e.target.value)}
                  placeholder={t("pharmacyBilling.prescriptionRefPlaceholder")}
                  data-ocid="provider.pharmacy.billing.prescription_ref.input"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="pharmacy-billing-serviced-start">
                  {t("pharmacyBilling.servicedStartLabel")}
                </Label>
                <Input
                  id="pharmacy-billing-serviced-start"
                  type="datetime-local"
                  value={servicedStart}
                  onChange={(e) => {
                    setServicedStart(e.target.value);
                    resetResult();
                  }}
                  data-ocid="provider.pharmacy.billing.serviced_start.input"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pharmacy-billing-serviced-end">
                  {t("pharmacyBilling.servicedEndLabel")}
                </Label>
                <Input
                  id="pharmacy-billing-serviced-end"
                  type="datetime-local"
                  value={servicedEnd}
                  onChange={(e) => {
                    setServicedEnd(e.target.value);
                    resetResult();
                  }}
                  data-ocid="provider.pharmacy.billing.serviced_end.input"
                />
              </div>
            </div>

            {/* Submit */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                type="button"
                onClick={handleBill}
                disabled={!canSubmit}
                className="shadow-crimson"
                data-ocid="provider.pharmacy.billing.submit_button"
              >
                {billMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ReceiptText className="size-4" />
                )}
                {billMutation.isPending
                  ? t("pharmacyBilling.billing")
                  : t("pharmacyBilling.billButton")}
              </Button>
              {!canSubmit && !billMutation.isPending && (
                <span className="text-muted-foreground text-xs">
                  {pharmacyId === null
                    ? t("pharmacyBilling.noPharmacy")
                    : patientId === null
                      ? t("pharmacyBilling.noPatient")
                      : interventionCode === ""
                        ? t("pharmacyBilling.noIntervention")
                        : t("pharmacyBilling.errorTitle")}
                </span>
              )}
            </div>

            {/* Inline error */}
            {formError && !billMutation.isPending && (
              <div
                className="border-primary/30 bg-primary/5 text-primary flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                data-ocid="provider.pharmacy.billing.error_state"
              >
                {formError}
              </div>
            )}

            {/* Success: claim reference as copyable text (NOT a route link) */}
            {resultRef && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="border-success/30 bg-success/5 flex flex-col gap-3 rounded-lg border p-4"
                data-ocid="provider.pharmacy.billing.success_state"
              >
                <div className="flex items-center gap-2">
                  <PackageCheck className="text-success size-5" />
                  <p className="text-foreground font-semibold">
                    {t("pharmacyBilling.successTitle")}
                  </p>
                  {resultStatus && (
                    <Badge
                      variant="secondary"
                      className="bg-primary/10 text-primary"
                      data-ocid="provider.pharmacy.billing.claim_status.badge"
                    >
                      {resultStatus}
                    </Badge>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-muted-foreground text-xs">
                    {t("pharmacyBilling.claimRefLabel")}
                  </span>
                  <div className="flex items-center gap-2">
                    <code
                      className="bg-muted/60 text-foreground font-mono rounded px-2 py-1 text-sm font-medium"
                      data-ocid="provider.pharmacy.billing.claim_reference.text"
                    >
                      {resultRef}
                    </code>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleCopy}
                      data-ocid="provider.pharmacy.billing.copy_button"
                    >
                      {copied ? (
                        <Check className="text-success size-3.5" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                      {copied
                        ? t("pharmacyBilling.copied")
                        : t("pharmacyBilling.copyButton")}
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ---- Recent dispenses ---- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="mt-8"
      >
        <div className="mb-3 flex items-center gap-2">
          <PackageCheck className="text-primary size-5" />
          <h2 className="font-display text-xl font-semibold text-foreground">
            {t("pharmacyBilling.recentTitle")}
          </h2>
        </div>
        <p className="text-muted-foreground mb-4 text-sm">
          {t("pharmacyBilling.recentSubtitle")}
        </p>

        {pharmacyId === null ? (
          <Card
            className="border-dashed"
            data-ocid="provider.pharmacy.billing.recent.empty_state"
          >
            <CardContent className="text-muted-foreground py-8 text-center text-sm">
              {t("pharmacyBilling.noPharmacy")}
            </CardContent>
          </Card>
        ) : dispensesQuery.isLoading ? (
          <div
            className="flex items-center justify-center gap-2 py-8"
            data-ocid="provider.pharmacy.billing.recent.loading_state"
          >
            <Loader2 className="text-primary size-5 animate-spin" />
            <span className="text-muted-foreground text-sm">
              {t("pharmacyBilling.loadingCodes")}
            </span>
          </div>
        ) : (dispensesQuery.data ?? []).length === 0 ? (
          <Card
            className="border-dashed"
            data-ocid="provider.pharmacy.billing.recent.empty_state"
          >
            <CardContent className="text-muted-foreground py-8 text-center text-sm">
              {t("pharmacyBilling.noDispenses")}
            </CardContent>
          </Card>
        ) : (
          <Card
            className="border-primary/20 overflow-hidden"
            data-ocid="provider.pharmacy.billing.recent.card"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-muted-foreground border-border border-b text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">
                      {t("pharmacyBilling.colMedication")}
                    </th>
                    <th className="px-4 py-3 text-left font-medium">
                      {t("pharmacyBilling.colIntervention")}
                    </th>
                    <th className="px-4 py-3 text-left font-medium">
                      {t("pharmacyBilling.colQuantity")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t("pharmacyBilling.colBilled")}
                    </th>
                    <th className="px-4 py-3 text-left font-medium">
                      {t("pharmacyBilling.colClaimRef")}
                    </th>
                    <th className="px-4 py-3 text-left font-medium">
                      {t("pharmacyBilling.colDate")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {(dispensesQuery.data ?? []).map((d, i) => (
                    <DispenseRow
                      key={String(d.id)}
                      dispense={d}
                      index={i}
                      onCopyRef={async (ref) => {
                        try {
                          await navigator.clipboard.writeText(ref);
                          toast.success(t("pharmacyBilling.copied"));
                        } catch {
                          toast.error(t("pharmacyBilling.errorTitle"));
                        }
                      }}
                      copyLabel={t("pharmacyBilling.copyButton")}
                      copiedLabel={t("pharmacyBilling.copied")}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </motion.section>
    </div>
  );
}

/* ----------------------------- Sub-components ----------------------------- */

function DispenseRow({
  dispense,
  index,
  onCopyRef,
  copyLabel,
  copiedLabel,
}: {
  dispense: import("@/types/new-features").PharmacyDispense;
  index: number;
  onCopyRef: (ref: string) => void;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);
  const dispensedDate = new Date(Number(dispense.dispensedAt)).toLocaleString();
  const billedKES = Number(dispense.totalKES).toLocaleString();

  const handleCopy = () => {
    if (!dispense.claimReference) return;
    onCopyRef(dispense.claimReference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <tr
      className="hover:bg-muted/30 transition-colors"
      data-ocid={`provider.pharmacy.billing.recent.row.${index + 1}`}
    >
      <td className="text-foreground px-4 py-3 font-medium">
        {dispense.medication}
      </td>
      <td className="text-muted-foreground px-4 py-3 font-mono text-xs">
        {dispense.interventionCode}
      </td>
      <td className="text-foreground px-4 py-3">{dispense.quantity}</td>
      <td className="text-foreground px-4 py-3 text-right font-mono">
        {billedKES}
      </td>
      <td className="px-4 py-3">
        {dispense.claimReference ? (
          <div className="flex items-center gap-1.5">
            <code
              className="bg-muted/60 text-foreground font-mono rounded px-1.5 py-0.5 text-xs"
              data-ocid={`provider.pharmacy.billing.recent.claim_reference.text.${index + 1}`}
            >
              {dispense.claimReference}
            </code>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-6 px-1.5"
              onClick={handleCopy}
              aria-label={copyLabel}
              data-ocid={`provider.pharmacy.billing.recent.copy_button.${index + 1}`}
            >
              {copied ? (
                <Check className="text-success size-3" />
              ) : (
                <Copy className="size-3" />
              )}
            </Button>
            {copied && (
              <span className="text-success text-xs">{copiedLabel}</span>
            )}
          </div>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        )}
      </td>
      <td className="text-muted-foreground px-4 py-3 text-xs">
        {dispensedDate}
      </td>
    </tr>
  );
}
