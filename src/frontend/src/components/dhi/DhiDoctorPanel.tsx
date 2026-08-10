import type {
  DhiIcd11SearchResult,
  DhiPreAuthRequest,
  DhiPrescriptionLine,
  DhiTariffCalculation,
} from "@/backend";
import {
  useCalculateDhiTariff,
  useRequestDhiPreAuth,
  useSearchDhiIcd11,
} from "@/hooks/use-dhi-dashboard";
import { useT } from "@/hooks/use-t";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

/**
 * DhiDoctorPanel — the Doctor role panel for the SHA & Pharmacy DHI Dashboard.
 *
 * Four-stage workflow:
 *   1. ICD-11 searchable auto-complete — debounced text input →
 *      useSearchDhiIcd11 returns {code, description} results; selecting one
 *      stores it as the active diagnosis anchor.
 *   2. Drug prescription grid — add/remove lines, each with drugName, shaCode,
 *      dosage, frequency, duration, route text inputs.
 *   3. Live tariff calculator — useEffect watches lines, calls
 *      useCalculateDhiTariff().mutate(lines), displays per-line SHA MRU vs
 *      facility price + running total, color-coded with
 *      bg-dhi-status-covered / pending / preauth.
 *   4. Pre-auth trigger — for requiresPreAuth lines, show
 *      bg-dhi-status-preauth badge + Request Pre-Auth button calling
 *      useRequestDhiPreAuth().mutate({patientId, clinicianId, procedureCode,
 *      clinicalJustification, estimatedCostKes}), toast on success/failure.
 *
 * Module-scoped slate-grey clinical theme (--dhi-* tokens). Touch targets are
 * at least 44px tall for WCAG 2.1 AA. Bilingual EN/SW via useT().
 */

const ROUTE_OPTIONS = [
  "PO",
  "IV",
  "IM",
  "SC",
  "TOP",
  "INH",
  "PR",
  "SL",
] as const;
const DEBOUNCE_MS = 350;

/** Format a bigint KES amount as a readable Kenyan shilling string. */
function formatKes(value: bigint): string {
  const n = Number(value);
  if (Number.isNaN(n)) return "KES 0";
  return `KES ${n.toLocaleString("en-KE")}`;
}

/** Empty prescription line factory. */
function emptyLine(): DhiPrescriptionLine {
  return {
    drugName: "",
    shaCode: "",
    dosage: "",
    frequency: "",
    duration: "",
    route: "PO",
    shaMruPrice: 0n,
    facilityPrice: 0n,
    requiresPreAuth: false,
  };
}

export function DhiDoctorPanel() {
  const t = useT();
  const { user } = useAuth();
  const patientId = user?.patientId ?? 0n;
  const clinicianId = user?.principal ?? "";

  // Stage 1 — ICD-11 diagnosis search.
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [diagnosis, setDiagnosis] = useState<DhiIcd11SearchResult | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Stage 2 — prescription lines.
  const [lines, setLines] = useState<DhiPrescriptionLine[]>([emptyLine()]);

  // Stage 3 — live tariff calculation (backend-owned authoritative totals).
  const [tariff, setTariff] = useState<DhiTariffCalculation | null>(null);
  const calculate = useCalculateDhiTariff();

  // Stage 4 — pre-auth justification per line.
  const [justifications, setJustifications] = useState<Record<number, string>>(
    {},
  );
  const requestPreAuth = useRequestDhiPreAuth();

  const search = useSearchDhiIcd11(debouncedQuery);

  // Debounce the search query.
  useEffect(() => {
    const handle = setTimeout(
      () => setDebouncedQuery(searchQuery),
      DEBOUNCE_MS,
    );
    return () => clearTimeout(handle);
  }, [searchQuery]);

  // Live tariff recalculation whenever lines change. Skip empty grids so we
  // don't fire on the initial blank line.
  // biome-ignore lint/correctness/useExhaustiveDependencies: calculate.mutate is stable.
  useEffect(() => {
    const hasContent = lines.some(
      (l) => l.drugName.trim() !== "" || l.shaCode.trim() !== "",
    );
    if (!hasContent) {
      setTariff(null);
      return;
    }
    calculate.mutate(lines, {
      onSuccess: (result) => setTariff(result),
      onError: () => setTariff(null),
    });
  }, [lines]);

  // Mirror backend tariff lines back into local lines so requiresPreAuth /
  // price fields stay authoritative from the backend.
  useEffect(() => {
    if (!tariff || tariff.lines.length === 0) return;
    setLines((prev) =>
      prev.map((line, i) => {
        const computed = tariff.lines[i];
        if (!computed) return line;
        return {
          ...line,
          shaMruPrice: computed.shaMruPrice,
          facilityPrice: computed.facilityPrice,
          requiresPreAuth: computed.requiresPreAuth,
        };
      }),
    );
  }, [tariff]);

  const runningTotal = useMemo(() => {
    if (!tariff) return 0n;
    return tariff.runningTotalKes;
  }, [tariff]);

  function handleSearchFocus() {
    if (blurTimer.current) {
      clearTimeout(blurTimer.current);
      blurTimer.current = null;
    }
    setDropdownOpen(true);
  }

  function handleSearchBlur() {
    blurTimer.current = setTimeout(() => setDropdownOpen(false), 150);
  }

  function selectDiagnosis(result: DhiIcd11SearchResult) {
    setDiagnosis(result);
    setSearchQuery(`${result.code} — ${result.description}`);
    setDropdownOpen(false);
  }

  function clearDiagnosis() {
    setDiagnosis(null);
    setSearchQuery("");
  }

  function updateLine(index: number, patch: Partial<DhiPrescriptionLine>) {
    setLines((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  }

  function addLine() {
    setLines((prev) => [...prev, emptyLine()]);
  }

  function removeLine(index: number) {
    setLines((prev) => {
      if (prev.length === 1) return [emptyLine()];
      return prev.filter((_, i) => i !== index);
    });
    setJustifications((prev) => {
      const next: Record<number, string> = {};
      for (const [k, v] of Object.entries(prev)) {
        const n = Number(k);
        if (n < index) next[n] = v;
        else if (n > index) next[n - 1] = v;
      }
      return next;
    });
  }

  function handlePreAuth(index: number, line: DhiPrescriptionLine) {
    if (!line.shaCode.trim()) {
      toast.error(t("dhi.doctor.preAuthMissingCode" as never));
      return;
    }
    const justification = justifications[index]?.trim();
    if (!justification) {
      toast.error(t("dhi.doctor.preAuthMissingJustification" as never));
      return;
    }
    const request: DhiPreAuthRequest = {
      patientId,
      clinicianId,
      procedureCode: line.shaCode,
      clinicalJustification: justification,
      estimatedCostKes: line.facilityPrice,
    };
    requestPreAuth.mutate(request, {
      onSuccess: () => {
        toast.success(t("dhi.doctor.preAuthSuccess" as never));
        setJustifications((prev) => {
          const next = { ...prev };
          delete next[index];
          return next;
        });
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : String(err));
      },
    });
  }

  const showDropdown =
    dropdownOpen && debouncedQuery.trim().length > 0 && !diagnosis;

  return (
    <section
      data-ocid="dhi.panel.doctor"
      className="bg-dhi-card border-dhi shadow-dhi grid grid-cols-1 gap-6 rounded-2xl border p-6 lg:grid-cols-12"
    >
      <div className="lg:col-span-12">
        <h2
          data-ocid="dhi.panel.doctor.title"
          className="text-dhi-primary text-lg font-semibold"
          style={{ fontFamily: "var(--dhi-font-display)" }}
        >
          {t("dhi.doctor.title" as never)}
        </h2>
        <p className="text-dhi-secondary mt-1 text-sm">
          {t("dhi.doctor.subtitle" as never)}
        </p>
      </div>

      {/* Stage 1 — ICD-11 searchable auto-complete */}
      <div className="lg:col-span-12" data-ocid="dhi.doctor.diagnosis.section">
        <h3
          className="text-dhi-primary mb-2 text-sm font-semibold uppercase tracking-wide"
          style={{ fontFamily: "var(--dhi-font-display)" }}
        >
          {t("dhi.doctor.diagnosis" as never)}
        </h3>
        <div className="bg-dhi-surface border-dhi rounded-xl border p-4">
          <label
            htmlFor="dhi-doctor-icd-search"
            className="text-dhi-secondary mb-1 block text-xs font-semibold uppercase tracking-wide"
          >
            {t("dhi.doctor.icdSearch" as never)}
          </label>
          <div className="relative">
            <Stethoscope
              className="text-dhi-secondary pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden
            />
            <input
              id="dhi-doctor-icd-search"
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (diagnosis) setDiagnosis(null);
              }}
              onFocus={handleSearchFocus}
              onBlur={handleSearchBlur}
              placeholder={t("dhi.doctor.icdPlaceholder" as never)}
              data-ocid="dhi.doctor.icd.search_input"
              className="border-dhi text-dhi-primary placeholder:text-dhi-secondary/60 focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-full rounded-lg border py-2 pr-9 pl-9 text-sm focus-visible:ring-2 focus-visible:outline-none"
            />
            {diagnosis && (
              <button
                type="button"
                onClick={clearDiagnosis}
                aria-label={t("dhi.doctor.clearDiagnosis" as never)}
                data-ocid="dhi.doctor.icd.clear_button"
                className="text-dhi-secondary hover:text-dhi-primary absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 transition-smooth focus-visible:ring-[oklch(var(--nav-dhi))] focus-visible:ring-2 focus-visible:outline-none"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            )}
          </div>

          {showDropdown && (
            <div
              data-ocid="dhi.doctor.icd.dropdown"
              tabIndex={0}
              className="border-dhi bg-dhi-card absolute z-20 mt-1 max-h-72 w-full max-w-md overflow-auto rounded-lg border shadow-lg"
              // biome-ignore lint/a11y/useSemanticElements: custom autocomplete dropdown above the role attributes.
              role="listbox"
            >
              {search.isPending && (
                <div
                  data-ocid="dhi.doctor.icd.loading_state"
                  className="text-dhi-secondary flex items-center gap-2 px-3 py-2 text-sm"
                >
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  {t("dhi.doctor.searching" as never)}
                </div>
              )}
              {!search.isPending && search.isError && (
                <div
                  data-ocid="dhi.doctor.icd.error_state"
                  className="text-dhi-status-rejected px-3 py-2 text-sm"
                  role="alert"
                >
                  {t("dhi.doctor.searchError" as never)}
                </div>
              )}
              {!search.isPending &&
                !search.isError &&
                (search.data?.length ?? 0) === 0 && (
                  <div
                    data-ocid="dhi.doctor.icd.empty_state"
                    className="text-dhi-secondary px-3 py-2 text-sm"
                  >
                    {t("dhi.doctor.noResults" as never)}
                  </div>
                )}
              {!search.isPending &&
                !search.isError &&
                (search.data ?? []).map((result, i) => (
                  <button
                    key={`${result.code}-${i}`}
                    type="button"
                    onClick={() => selectDiagnosis(result)}
                    data-ocid={`dhi.doctor.icd.item.${i}`}
                    // biome-ignore lint/a11y/useSemanticElements: custom autocomplete dropdown above the role attributes.
                    role="option"
                    aria-selected={false}
                    className="border-dhi hover:bg-dhi-surface flex w-full items-start gap-2 border-b px-3 py-2 text-left text-sm last:border-b-0 transition-smooth focus-visible:ring-[oklch(var(--nav-dhi))] focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <span className="text-dhi-status-preauth shrink-0 font-mono text-xs font-semibold">
                      {result.code}
                    </span>
                    <span className="text-dhi-primary min-w-0">
                      {result.description}
                    </span>
                  </button>
                ))}
            </div>
          )}

          {diagnosis && (
            <div
              data-ocid="dhi.doctor.diagnosis.selected"
              className="bg-dhi-status-covered/10 border-dhi mt-3 flex items-center gap-2 rounded-lg border p-3"
            >
              <CheckCircle2
                className="text-dhi-status-covered size-4 shrink-0"
                aria-hidden
              />
              <span className="text-dhi-status-preauth font-mono text-xs font-semibold">
                {diagnosis.code}
              </span>
              <span className="text-dhi-primary text-sm">
                {diagnosis.description}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Stage 2 — Drug prescription grid */}
      <div
        className="lg:col-span-12"
        data-ocid="dhi.doctor.prescription.section"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3
            className="text-dhi-primary text-sm font-semibold uppercase tracking-wide"
            style={{ fontFamily: "var(--dhi-font-display)" }}
          >
            {t("dhi.doctor.prescription" as never)}
          </h3>
          <button
            type="button"
            onClick={addLine}
            data-ocid="dhi.doctor.prescription.add_button"
            className="border-dhi text-dhi-primary hover:bg-dhi-surface focus-visible:ring-[oklch(var(--nav-dhi))] inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none"
          >
            <Plus className="size-4" aria-hidden />
            {t("dhi.doctor.addLine" as never)}
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {lines.map((line, i) => (
            <PrescriptionLineRow
              key={`${line.shaCode}-${i}`}
              line={line}
              index={i}
              tariffLine={tariff?.lines[i] ?? null}
              justification={justifications[i] ?? ""}
              onJustificationChange={(v) =>
                setJustifications((prev) => ({ ...prev, [i]: v }))
              }
              onChange={(patch) => updateLine(i, patch)}
              onRemove={() => removeLine(i)}
              onPreAuth={() => handlePreAuth(i, line)}
              preAuthPending={
                requestPreAuth.isPending &&
                requestPreAuth.variables?.procedureCode === line.shaCode
              }
            />
          ))}
        </div>
      </div>

      {/* Stage 3 — Live tariff calculator running total */}
      <div className="lg:col-span-12" data-ocid="dhi.doctor.tariff.section">
        <h3
          className="text-dhi-primary mb-2 text-sm font-semibold uppercase tracking-wide"
          style={{ fontFamily: "var(--dhi-font-display)" }}
        >
          {t("dhi.doctor.tariff" as never)}
        </h3>
        <div className="bg-dhi-surface border-dhi rounded-xl border p-4">
          {calculate.isPending && !tariff && (
            <div
              data-ocid="dhi.doctor.tariff.loading_state"
              className="text-dhi-secondary flex items-center gap-2 text-sm"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t("dhi.doctor.calculating" as never)}
            </div>
          )}
          {tariff && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-dhi-secondary text-xs uppercase tracking-wide">
                  {t("dhi.doctor.runningTotal" as never)}
                </span>
                <span
                  data-ocid="dhi.doctor.tariff.total"
                  className="text-dhi-primary text-2xl font-semibold tabular-nums"
                  style={{ fontFamily: "var(--dhi-font-display)" }}
                >
                  {formatKes(runningTotal)}
                </span>
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                <span
                  data-ocid="dhi.doctor.tariff.legend.covered"
                  className="bg-dhi-status-covered/10 text-dhi-status-covered inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold"
                >
                  <CheckCircle2 className="size-3" aria-hidden />
                  {t("dhi.doctor.covered" as never)}
                </span>
                <span
                  data-ocid="dhi.doctor.tariff.legend.pending"
                  className="bg-dhi-status-pending/10 text-dhi-status-pending inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold"
                >
                  <AlertCircle className="size-3" aria-hidden />
                  {t("dhi.doctor.pending" as never)}
                </span>
                <span
                  data-ocid="dhi.doctor.tariff.legend.preauth"
                  className="bg-dhi-status-preauth/10 text-dhi-status-preauth inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold"
                >
                  <ShieldAlert className="size-3" aria-hidden />
                  {t("dhi.doctor.preAuth" as never)}
                </span>
              </div>
            </div>
          )}
          {!tariff && !calculate.isPending && (
            <p
              data-ocid="dhi.doctor.tariff.empty_state"
              className="text-dhi-secondary text-sm"
            >
              {t("dhi.doctor.tariffEmpty" as never)}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * PrescriptionLineRow — a single editable prescription line with live tariff
 * display and pre-auth trigger. Mirrors the per-row pattern from
 * DhiPharmacyPanel's DispenseRow but with editable text inputs.
 */
function PrescriptionLineRow({
  line,
  index,
  tariffLine,
  justification,
  onJustificationChange,
  onChange,
  onRemove,
  onPreAuth,
  preAuthPending,
}: {
  line: DhiPrescriptionLine;
  index: number;
  tariffLine: DhiPrescriptionLine | null;
  justification: string;
  onJustificationChange: (value: string) => void;
  onChange: (patch: Partial<DhiPrescriptionLine>) => void;
  onRemove: () => void;
  onPreAuth: () => void;
  preAuthPending: boolean;
}) {
  const t = useT();
  const requiresPreAuth = tariffLine?.requiresPreAuth ?? line.requiresPreAuth;
  const shaMru = tariffLine?.shaMruPrice ?? line.shaMruPrice;
  const facilityPrice = tariffLine?.facilityPrice ?? line.facilityPrice;

  const inputClass =
    "border-dhi text-dhi-primary placeholder:text-dhi-secondary/60 focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-full rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none";
  const labelClass =
    "text-dhi-secondary mb-1 block text-xs font-semibold uppercase tracking-wide";

  return (
    <div
      data-ocid={`dhi.doctor.prescription.row.${index}`}
      className={cn(
        "bg-dhi-surface border-dhi rounded-xl border p-4",
        requiresPreAuth && "border-dhi-status-preauth",
      )}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-4">
          <label htmlFor={`dhi-doctor-drug-${index}`} className={labelClass}>
            {t("dhi.doctor.drugName" as never)}
          </label>
          <input
            id={`dhi-doctor-drug-${index}`}
            type="text"
            value={line.drugName}
            onChange={(e) => onChange({ drugName: e.target.value })}
            placeholder={t("dhi.doctor.drugNamePlaceholder" as never)}
            data-ocid={`dhi.doctor.prescription.drug_input.${index}`}
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`dhi-doctor-sha-${index}`} className={labelClass}>
            {t("dhi.doctor.shaCode" as never)}
          </label>
          <input
            id={`dhi-doctor-sha-${index}`}
            type="text"
            value={line.shaCode}
            onChange={(e) => onChange({ shaCode: e.target.value })}
            placeholder="SHA-XXXX"
            data-ocid={`dhi.doctor.prescription.sha_input.${index}`}
            className={cn(inputClass, "font-mono")}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`dhi-doctor-dose-${index}`} className={labelClass}>
            {t("dhi.doctor.dosage" as never)}
          </label>
          <input
            id={`dhi-doctor-dose-${index}`}
            type="text"
            value={line.dosage}
            onChange={(e) => onChange({ dosage: e.target.value })}
            placeholder="500 mg"
            data-ocid={`dhi.doctor.prescription.dosage_input.${index}`}
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`dhi-doctor-freq-${index}`} className={labelClass}>
            {t("dhi.doctor.frequency" as never)}
          </label>
          <input
            id={`dhi-doctor-freq-${index}`}
            type="text"
            value={line.frequency}
            onChange={(e) => onChange({ frequency: e.target.value })}
            placeholder="BD"
            data-ocid={`dhi.doctor.prescription.frequency_input.${index}`}
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-1">
          <label htmlFor={`dhi-doctor-dur-${index}`} className={labelClass}>
            {t("dhi.doctor.duration" as never)}
          </label>
          <input
            id={`dhi-doctor-dur-${index}`}
            type="text"
            value={line.duration}
            onChange={(e) => onChange({ duration: e.target.value })}
            placeholder="5d"
            data-ocid={`dhi.doctor.prescription.duration_input.${index}`}
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-1">
          <label htmlFor={`dhi-doctor-route-${index}`} className={labelClass}>
            {t("dhi.doctor.route" as never)}
          </label>
          <select
            id={`dhi-doctor-route-${index}`}
            value={line.route}
            onChange={(e) => onChange({ route: e.target.value })}
            data-ocid={`dhi.doctor.prescription.route_select.${index}`}
            className={inputClass}
          >
            {ROUTE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live tariff display + pre-auth trigger */}
      <div className="border-dhi mt-3 grid grid-cols-1 gap-3 border-t pt-3 sm:grid-cols-12">
        <div
          className="bg-dhi-card border-dhi rounded-lg border p-2 sm:col-span-3"
          data-ocid={`dhi.doctor.prescription.shaMru.${index}`}
        >
          <p className="text-dhi-secondary text-xs uppercase tracking-wide">
            {t("dhi.doctor.shaMru" as never)}
          </p>
          <p className="text-dhi-status-covered text-sm font-semibold tabular-nums">
            {formatKes(shaMru)}
          </p>
        </div>
        <div
          className="bg-dhi-card border-dhi rounded-lg border p-2 sm:col-span-3"
          data-ocid={`dhi.doctor.prescription.facilityPrice.${index}`}
        >
          <p className="text-dhi-secondary text-xs uppercase tracking-wide">
            {t("dhi.doctor.facilityPrice" as never)}
          </p>
          <p className="text-dhi-primary text-sm font-semibold tabular-nums">
            {formatKes(facilityPrice)}
          </p>
        </div>
        <div className="sm:col-span-6">
          {requiresPreAuth ? (
            <div
              data-ocid={`dhi.doctor.prescription.preauth.${index}`}
              className="flex flex-col gap-2"
            >
              <span className="bg-dhi-status-preauth/10 text-dhi-status-preauth inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold">
                <ShieldAlert className="size-3" aria-hidden />
                {t("dhi.doctor.preAuthRequired" as never)}
              </span>
              <textarea
                value={justification}
                onChange={(e) => onJustificationChange(e.target.value)}
                placeholder={t("dhi.doctor.justificationPlaceholder" as never)}
                data-ocid={`dhi.doctor.prescription.justification_input.${index}`}
                aria-label={t("dhi.doctor.clinicalJustification" as never)}
                rows={2}
                className="border-dhi text-dhi-primary placeholder:text-dhi-secondary/60 focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-full rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onPreAuth}
                  disabled={preAuthPending}
                  data-ocid={`dhi.doctor.prescription.preauth_button.${index}`}
                  className="bg-dhi-status-preauth text-white focus-visible:ring-[oklch(var(--nav-dhi))] hover:opacity-90 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {preAuthPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <ShieldAlert className="size-4" aria-hidden />
                  )}
                  {t("dhi.doctor.requestPreAuth" as never)}
                </button>
                <button
                  type="button"
                  onClick={onRemove}
                  data-ocid={`dhi.doctor.prescription.remove_button.${index}`}
                  aria-label={t("dhi.doctor.removeLine" as never)}
                  className="border-dhi text-dhi-status-rejected hover:bg-dhi-status-rejected/10 focus-visible:ring-[oklch(var(--nav-dhi))] inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span
                data-ocid={`dhi.doctor.prescription.status.${index}`}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold",
                  facilityPrice > 0n
                    ? "bg-dhi-status-covered/10 text-dhi-status-covered"
                    : "bg-dhi-status-pending/10 text-dhi-status-pending",
                )}
              >
                {facilityPrice > 0n ? (
                  <CheckCircle2 className="size-3" aria-hidden />
                ) : (
                  <AlertCircle className="size-3" aria-hidden />
                )}
                {facilityPrice > 0n
                  ? t("dhi.doctor.covered" as never)
                  : t("dhi.doctor.pending" as never)}
              </span>
              <button
                type="button"
                onClick={onRemove}
                data-ocid={`dhi.doctor.prescription.remove_button.${index}`}
                aria-label={t("dhi.doctor.removeLine" as never)}
                className="border-dhi text-dhi-status-rejected hover:bg-dhi-status-rejected/10 focus-visible:ring-[oklch(var(--nav-dhi))] inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
