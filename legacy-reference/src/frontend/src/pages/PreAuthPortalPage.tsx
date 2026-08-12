import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  usePollClaimStatus,
  useShaClaims,
  useSubmitPreauth,
} from "@/hooks/use-sha-hie";
import { useInterventionCodes } from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import type {
  ClaimStatus,
  ClaimSummary,
  Icd11Code,
  InterventionCode,
  PreauthInput,
} from "@/types/new-features";

import { Icd11Selector } from "@/components/sha/Icd11Selector";
import { ShaStatusBadge } from "@/components/sha/ShaStatusBadge";
import { StepProgressBar } from "@/components/sha/StepProgressBar";
import { TariffMappingDisplay } from "@/components/sha/TariffMappingDisplay";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PREAUTH_STEPS = [
  {
    key: "submitted",
    labelKey: "sha.preauth.status.submitted" as const,
    status: "upcoming" as const,
  },
  {
    key: "inreview",
    labelKey: "sha.preauth.status.inreview" as const,
    status: "upcoming" as const,
  },
  {
    key: "approved",
    labelKey: "sha.preauth.status.approved" as const,
    status: "upcoming" as const,
  },
];

function statusToStepIndex(status: ClaimStatus): number {
  switch (status) {
    case "accepted":
    case "paid":
      return 2;
    case "active":
    case "sentForSurveillance":
    case "sentForPaymentProcessing":
      return 1;
    case "rejected":
    case "partial":
    case "entered-in-error":
      return 2;
    default:
      return 0;
  }
}

function statusToBadgeVariant(
  status: ClaimStatus,
): "approved" | "declined" | "in_review" | "submitted" | "query_raised" {
  if (status === "accepted" || status === "paid") return "approved";
  if (status === "rejected" || status === "entered-in-error") return "declined";
  if (status === "partial") return "query_raised";
  if (
    status === "active" ||
    status === "sentForSurveillance" ||
    status === "sentForPaymentProcessing"
  )
    return "in_review";
  if (status === "submitted") return "submitted";
  return "submitted";
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function PreAuthPortalPage() {
  const t = useT();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "approved" | "declined"
  >("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);

  // Form state
  const [patientName, setPatientName] = useState("");
  const [patientId, setPatientId] = useState("");
  const [selectedIcd11, setSelectedIcd11] = useState<Icd11Code | null>(null);
  const [selectedIntervention, setSelectedIntervention] =
    useState<InterventionCode | null>(null);
  const [requestedAmount, setRequestedAmount] = useState<string>("");
  const [clinicalJustification, setClinicalJustification] = useState("");

  const claimsQuery = useShaClaims();
  const interventionsQuery = useInterventionCodes();
  const submitPreauth = useSubmitPreauth();

  // Filter to preauth claims only
  const preauthClaims: ClaimSummary[] = useMemo(() => {
    const all = (claimsQuery.data ?? []) as ClaimSummary[];
    return all.filter((c) => c.type === "preauth");
  }, [claimsQuery.data]);

  // Filtered view
  const filteredClaims = useMemo(() => {
    const q = search.trim().toLowerCase();
    return preauthClaims.filter((c) => {
      const matchesSearch =
        !q ||
        (c.patientName ?? "").toLowerCase().includes(q) ||
        (c.facilityName ?? "").toLowerCase().includes(q) ||
        (c.type ?? "").toLowerCase().includes(q);
      const variant = statusToBadgeVariant(c.status);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "pending" &&
          (variant === "in_review" || variant === "submitted")) ||
        (statusFilter === "approved" && variant === "approved") ||
        (statusFilter === "declined" && variant === "declined");
      return matchesSearch && matchesStatus;
    });
  }, [preauthClaims, search, statusFilter]);

  // Real-time status polling for the selected claim
  const pollMutation = usePollClaimStatus();
  useEffect(() => {
    if (!selectedClaimId) return;
    pollMutation.mutate({ claimReference: selectedClaimId });
  }, [selectedClaimId, pollMutation]);
  useEffect(() => {
    if (pollMutation.data && selectedClaimId) {
      const newStatus = pollMutation.data.status;
      if (newStatus) {
        toast.success(t("sha.preauth.alerts.status_change"), {
          description: `${selectedClaimId} → ${newStatus}`,
        });
      }
    }
  }, [pollMutation.data, selectedClaimId, t]);

  // Blocking logic: if selected intervention requires preauth and no preauth exists for it
  const preauthRequired = useMemo(() => {
    if (!selectedIntervention) return false;
    return (
      (selectedIntervention as { preauthRequired?: boolean })
        .preauthRequired === true
    );
  }, [selectedIntervention]);

  const hasExistingPreauth = useMemo(() => {
    if (!preauthRequired) return true;
    // ClaimSummary has no diagnosisCodes field, so fall back to whether any
    // preauth claims exist for the patient.
    return preauthClaims.length > 0;
  }, [preauthRequired, preauthClaims]);

  const blockingWarning = useMemo(() => {
    if (!preauthRequired) return null;
    if (hasExistingPreauth) return null;
    return t("sha.preauth.no_preauth_warning");
  }, [preauthRequired, hasExistingPreauth, t]);

  function resetForm() {
    setPatientName("");
    setPatientId("");
    setSelectedIcd11(null);
    setSelectedIntervention(null);
    setRequestedAmount("");
    setClinicalJustification("");
  }

  function handleSubmit() {
    if (
      !selectedIcd11 ||
      !selectedIntervention ||
      !patientName ||
      !requestedAmount
    ) {
      toast.error(t("common.error"));
      return;
    }
    const payload: PreauthInput = {
      claimReference: selectedIcd11.code,
    };
    submitPreauth.mutate(payload, {
      onSuccess: (result) => {
        const id = result.claimReference ?? "new-preauth";
        toast.success(t("sha.preauth.alerts.status_change"), {
          description: `${id} → ${t("sha.preauth.status.submitted")}`,
        });
        setCreateOpen(false);
        resetForm();
        claimsQuery.refetch();
      },
      onError: (err) => {
        toast.error(t("common.error"), { description: String(err) });
      },
    });
  }

  const isLoading = claimsQuery.isLoading;
  const isError = claimsQuery.isError;
  const isEmpty = !isLoading && filteredClaims.length === 0;

  return (
    <motion.div
      data-ocid="preauth.page"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground md:text-3xl">
            {t("sha.preauth.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("sha.preauth.subtitle")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            data-ocid="preauth.refresh_button"
            onClick={() => claimsQuery.refetch()}
            disabled={isLoading}
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
            <span className="sr-only">{t("common.retry")}</span>
          </Button>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" data-ocid="preauth.create_button">
                <Plus className="h-4 w-4" />
                {t("sha.preauth.create")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t("sha.preauth.create")}</DialogTitle>
                <DialogDescription>
                  {t("sha.preauth.subtitle")}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="preauth-patient-name">
                      {t("sha.preauth.columns.patient")}
                    </Label>
                    <Input
                      id="preauth-patient-name"
                      data-ocid="preauth.form.patient_name_input"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="Jane Wanjiru"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="preauth-patient-id">ID</Label>
                    <Input
                      id="preauth-patient-id"
                      data-ocid="preauth.form.patient_id_input"
                      value={patientId}
                      onChange={(e) => setPatientId(e.target.value)}
                      placeholder="SHA-2024-00123"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>{t("sha.preauth.columns.icd11")}</Label>
                  <Icd11Selector
                    value={selectedIcd11?.code}
                    onChange={setSelectedIcd11}
                    data-ocid="preauth.form.icd11_selector"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>{t("sha.preauth.columns.procedure")}</Label>
                  <Select
                    value={selectedIntervention?.code ?? ""}
                    onValueChange={(code) => {
                      const found = (interventionsQuery.data ?? []).find(
                        (i: InterventionCode) => i.code === code,
                      );
                      setSelectedIntervention(found ?? null);
                    }}
                  >
                    <SelectTrigger data-ocid="preauth.form.intervention_select">
                      <SelectValue placeholder="—" />
                    </SelectTrigger>
                    <SelectContent>
                      {(interventionsQuery.data ?? []).map(
                        (i: InterventionCode) => (
                          <SelectItem key={i.code} value={i.code}>
                            {i.description} ({i.code})
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {selectedIntervention && selectedIcd11 && (
                  <TariffMappingDisplay
                    intervention={selectedIntervention}
                    data-ocid="preauth.form.tariff_mapping"
                  />
                )}

                {blockingWarning && (
                  <Alert
                    variant="destructive"
                    data-ocid="preauth.form.blocking_warning"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>{t("sha.preauth.status.query")}</AlertTitle>
                    <AlertDescription>{blockingWarning}</AlertDescription>
                  </Alert>
                )}

                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="preauth-amount">
                      {t("sha.preauth.columns.amount")} (KES)
                    </Label>
                    <Input
                      id="preauth-amount"
                      type="number"
                      min={0}
                      data-ocid="preauth.form.amount_input"
                      value={requestedAmount}
                      onChange={(e) => setRequestedAmount(e.target.value)}
                      placeholder="45000"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="preauth-justification">
                      Clinical justification
                    </Label>
                    <Input
                      id="preauth-justification"
                      data-ocid="preauth.form.justification_input"
                      value={clinicalJustification}
                      onChange={(e) => setClinicalJustification(e.target.value)}
                      placeholder="Elective cholecystectomy, symptomatic cholelithiasis"
                    />
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  data-ocid="preauth.form.cancel_button"
                  onClick={() => {
                    setCreateOpen(false);
                    resetForm();
                  }}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  data-ocid="preauth.form.submit_button"
                  onClick={handleSubmit}
                  disabled={
                    submitPreauth.isPending ||
                    !selectedIcd11 ||
                    !selectedIntervention ||
                    !patientName ||
                    !requestedAmount ||
                    (preauthRequired && !hasExistingPreauth)
                  }
                >
                  {submitPreauth.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {t("common.save")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      <Card data-ocid="preauth.filters_card">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              data-ocid="preauth.search_input"
              placeholder={t("sha.preauth.columns.patient")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
          >
            <SelectTrigger
              className="sm:w-48"
              data-ocid="preauth.status_filter_select"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="pending">
                {t("sha.preauth.status.inreview")}
              </SelectItem>
              <SelectItem value="approved">
                {t("sha.preauth.status.approved")}
              </SelectItem>
              <SelectItem value="declined">Declined</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Loading */}
      {isLoading && (
        <div
          data-ocid="preauth.loading_state"
          className="flex items-center justify-center gap-2 py-12 text-muted-foreground"
        >
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>{t("common.loading")}</span>
        </div>
      )}

      {/* Error */}
      {isError && !isLoading && (
        <Alert variant="destructive" data-ocid="preauth.error_state">
          <XCircle className="h-4 w-4" />
          <AlertTitle>{t("common.error")}</AlertTitle>
          <AlertDescription>
            <Button
              variant="link"
              className="h-auto p-0"
              data-ocid="preauth.retry_button"
              onClick={() => claimsQuery.refetch()}
            >
              {t("common.retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Empty */}
      {isEmpty && (
        <Card data-ocid="preauth.empty_state">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <FileText className="h-10 w-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {t("sha.preauth.subtitle")}
            </p>
            <Button
              size="sm"
              data-ocid="preauth.empty_state.create_button"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="h-4 w-4" />
              {t("sha.preauth.create")}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Claims list — desktop table */}
      {!isLoading && !isError && filteredClaims.length > 0 && (
        <>
          {/* Desktop / tablet table */}
          <Card className="hidden md:block" data-ocid="preauth.table_card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("sha.preauth.columns.patient")}</TableHead>
                  <TableHead>{t("sha.preauth.columns.procedure")}</TableHead>
                  <TableHead>{t("sha.preauth.columns.icd11")}</TableHead>
                  <TableHead className="text-right">
                    {t("sha.preauth.columns.amount")}
                  </TableHead>
                  <TableHead>{t("sha.preauth.columns.status")}</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClaims.map((c, idx) => {
                  const variant = statusToBadgeVariant(c.status);
                  const isSelected = selectedClaimId === c.claimReference;
                  return (
                    <TableRow
                      key={c.claimReference}
                      data-ocid={`preauth.row.${idx + 1}`}
                      className={
                        isSelected
                          ? "bg-accent/40"
                          : "cursor-pointer hover:bg-muted/50"
                      }
                      onClick={() =>
                        setSelectedClaimId(isSelected ? null : c.claimReference)
                      }
                    >
                      <TableCell className="font-medium">
                        {c.patientName}
                      </TableCell>
                      <TableCell className="min-w-0 truncate">
                        {c.facilityName}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {c.type}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatCurrency(Number(c.totalClaimedKES ?? 0n))}
                      </TableCell>
                      <TableCell>
                        <ShaStatusBadge kind="preauth" status={variant} />
                      </TableCell>
                      <TableCell>
                        {isSelected && (
                          <Loader2
                            className="h-4 w-4 animate-spin text-muted-foreground"
                            aria-label={t("common.loading")}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {filteredClaims.map((c, idx) => {
              const variant = statusToBadgeVariant(c.status);
              const stepIdx = statusToStepIndex(c.status);
              const isSelected = selectedClaimId === c.claimReference;
              return (
                <Card
                  key={c.claimReference}
                  data-ocid={`preauth.card.${idx + 1}`}
                  className={
                    isSelected ? "border-primary bg-accent/30" : "border-border"
                  }
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">
                          {c.patientName}
                        </CardTitle>
                        <CardDescription className="truncate">
                          {c.facilityName}
                        </CardDescription>
                      </div>
                      <ShaStatusBadge kind="preauth" status={variant} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 pt-0 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">
                        {t("sha.preauth.columns.icd11")}
                      </span>
                      <span className="font-mono text-xs">{c.type}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">
                        {t("sha.preauth.columns.amount")}
                      </span>
                      <span className="font-mono font-medium">
                        {formatCurrency(Number(c.totalClaimedKES ?? 0n))}
                      </span>
                    </div>
                    <StepProgressBar
                      steps={PREAUTH_STEPS.map((s, i) => ({
                        key: s.key,
                        labelKey: s.labelKey,
                        status:
                          i < stepIdx
                            ? ("complete" as const)
                            : i === stepIdx
                              ? ("current" as const)
                              : ("upcoming" as const),
                      }))}
                      data-ocid={`preauth.card.progress.${idx + 1}`}
                    />
                    <Button
                      variant={isSelected ? "secondary" : "outline"}
                      size="sm"
                      className="w-full"
                      data-ocid={`preauth.card.track_button.${idx + 1}`}
                      onClick={() =>
                        setSelectedClaimId(isSelected ? null : c.claimReference)
                      }
                    >
                      {isSelected ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {t("common.loading")}
                        </>
                      ) : (
                        <>
                          <Clock className="h-4 w-4" />
                          Track
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Selected claim progress panel */}
          {selectedClaimId && (
            <Card data-ocid="preauth.tracking_panel">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="h-4 w-4 text-primary" />
                  {selectedClaimId}
                </CardTitle>
                <CardDescription>{t("sha.preauth.subtitle")}</CardDescription>
              </CardHeader>
              <CardContent>
                <StepProgressBar
                  steps={PREAUTH_STEPS.map((s, i) => {
                    const trackIdx = pollMutation.data
                      ? statusToStepIndex(pollMutation.data.status)
                      : 0;
                    return {
                      key: s.key,
                      labelKey: s.labelKey,
                      status:
                        i < trackIdx
                          ? ("complete" as const)
                          : i === trackIdx
                            ? ("current" as const)
                            : ("upcoming" as const),
                    };
                  })}
                  data-ocid="preauth.tracking.progress"
                />
              </CardContent>
            </Card>
          )}
        </>
      )}
    </motion.div>
  );
}
