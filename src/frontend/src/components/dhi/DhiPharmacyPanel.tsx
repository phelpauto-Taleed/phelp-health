import type {
  DhiAuthMethod,
  DhiAuthResult,
  DhiDigitalReceipt,
  DhiDispenseLine,
  DhiDispenseVerification,
} from "@/backend";
import { DhiAuthMethod as DhiAuthMethodEnum } from "@/backend";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useGenerateDhiReceipt,
  useLookupDhiMedicationRequest,
  useVerifyDhiDispense,
} from "@/hooks/use-dhi-dashboard";
import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  Fingerprint,
  Loader2,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
  Users,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

/**
 * DhiPharmacyPanel — the Pharmacist role panel for the SHA & Pharmacy DHI
 * Dashboard.
 *
 * Four-stage workflow:
 *   1. SHR Prescription Lookup — QR code or CR-ID text input → backend
 *      lookupDhiMedicationRequest returns a DhiDispenseVerification.
 *   2. Dispense Verification Table — editable dispensed quantities, backend-
 *      computed SHA coverage / patient copay, totals row, per-line dispense.
 *   3. Patient Authentication Modal — shadcn Dialog with four large method
 *      cards (biometric / mpesaOtp / guardian / payerOverride) →
 *      verifyDhiDispense then generateDhiReceipt on success.
 *   4. Digital Receipt card — receipt ID, dispensed items, coverage split,
 *      copay, signature line, timestamp, Done button.
 *
 * Module-scoped slate-grey clinical theme (--dhi-* tokens). Touch targets are
 * at least 44px tall for WCAG 2.1 AA. Bilingual EN/SW via useT().
 */

const AUTH_METHODS: ReadonlyArray<{
  method: DhiAuthMethod;
  icon: typeof Fingerprint;
  labelKey:
    | "dhi.pharmacy.biometric"
    | "dhi.pharmacy.mpesaOtp"
    | "dhi.pharmacy.guardian"
    | "dhi.pharmacy.payerOverride";
  marker: string;
}> = [
  {
    method: DhiAuthMethodEnum.biometric,
    icon: Fingerprint,
    labelKey: "dhi.pharmacy.biometric",
    marker: "dhi.pharmacy.auth.card.biometric",
  },
  {
    method: DhiAuthMethodEnum.mpesaOtp,
    icon: Smartphone,
    labelKey: "dhi.pharmacy.mpesaOtp",
    marker: "dhi.pharmacy.auth.card.mpesaOtp",
  },
  {
    method: DhiAuthMethodEnum.guardian,
    icon: Users,
    labelKey: "dhi.pharmacy.guardian",
    marker: "dhi.pharmacy.auth.card.guardian",
  },
  {
    method: DhiAuthMethodEnum.payerOverride,
    icon: ShieldCheck,
    labelKey: "dhi.pharmacy.payerOverride",
    marker: "dhi.pharmacy.auth.card.payerOverride",
  },
];

/** Format a bigint KES amount as a readable Kenyan shilling string. */
function formatKes(value: bigint): string {
  const n = Number(value);
  if (Number.isNaN(n)) return "KES 0";
  return `KES ${n.toLocaleString("en-KE")}`;
}

/** Format a backend Timestamp (nanos since epoch) as a localized date string. */
function formatTimestamp(nanos: bigint): string {
  const ms = Number(nanos) / 1_000_000;
  if (Number.isNaN(ms) || ms <= 0) return "—";
  return new Date(ms).toLocaleString();
}

export function DhiPharmacyPanel() {
  const t = useT();

  // Stage 1 — lookup inputs.
  const [qrCode, setQrCode] = useState("");
  const [crId, setCrId] = useState("");

  // Stage 2 — dispense verification (backend-owned totals; editable dispensed qty).
  const [verification, setVerification] =
    useState<DhiDispenseVerification | null>(null);
  const [dispensedQtys, setDispensedQtys] = useState<bigint[]>([]);

  // Stage 3 — auth modal + in-flight auth method.
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingMethod, setPendingMethod] = useState<DhiAuthMethod | null>(
    null,
  );

  // Stage 4 — generated receipt.
  const [receipt, setReceipt] = useState<DhiDigitalReceipt | null>(null);

  const lookup = useLookupDhiMedicationRequest();
  const verify = useVerifyDhiDispense();
  const generate = useGenerateDhiReceipt();

  // Reset dispensed-qty edits whenever a new verification arrives.
  useEffect(() => {
    if (verification) {
      setDispensedQtys(verification.lines.map((l) => l.dispensedQty));
    }
  }, [verification]);

  // Recompute net SHA claim + out-of-pocket from the edited dispensed qty.
  // The backend pre-computes these for the prescribed dispense; we recompute a
  // client-side preview so the totals row reflects the pharmacist's edits.
  // The authoritative totals remain the backend's on submit.
  const previewTotals = useMemo(() => {
    if (!verification || verification.lines.length === 0) {
      return { netSha: 0n, copay: 0n };
    }
    let netSha = 0n;
    let copay = 0n;
    verification.lines.forEach((line, i) => {
      const dispensed = dispensedQtys[i] ?? line.dispensedQty;
      const ratio =
        line.prescribedQty === 0n
          ? 1
          : Number(dispensed) / Number(line.prescribedQty);
      const lineCoverage = BigInt(
        Math.round(Number(line.shaCoverageKes) * ratio),
      );
      const lineCopay = BigInt(
        Math.round(Number(line.patientCopayKes) * ratio),
      );
      netSha += lineCoverage;
      copay += lineCopay;
    });
    return { netSha, copay };
  }, [verification, dispensedQtys]);

  function handleLookupSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!qrCode.trim() && !crId.trim()) {
      toast.error(t("dhi.pharmacy.noPrescription"));
      return;
    }
    lookup.mutate(
      {
        qrCode: qrCode.trim() || undefined,
        crId: crId.trim() || undefined,
      },
      {
        onSuccess: (v) => {
          setVerification(v);
          setReceipt(null);
          toast.success(t("dhi.pharmacy.lookup"));
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : String(err));
          setVerification(null);
        },
      },
    );
  }

  function handleDispensedQtyChange(index: number, raw: string) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed < 0) return;
    setDispensedQtys((prev) => {
      const next = [...prev];
      next[index] = BigInt(parsed);
      return next;
    });
  }

  function openAuthModal() {
    if (!verification) return;
    setAuthOpen(true);
  }

  function handleAuthMethod(method: DhiAuthMethod) {
    if (!verification) return;
    setPendingMethod(method);
    verify.mutate(
      { method, verification },
      {
        onSuccess: (authResult: DhiAuthResult) => {
          if (!authResult.verified) {
            toast.error(t("dhi.pharmacy.verificationFailed"));
            setPendingMethod(null);
            return;
          }
          generate.mutate(
            { verification, authResult },
            {
              onSuccess: (digitalReceipt) => {
                setReceipt(digitalReceipt);
                setAuthOpen(false);
                setPendingMethod(null);
                toast.success(t("dhi.pharmacy.receipt"));
              },
              onError: (err) => {
                toast.error(err instanceof Error ? err.message : String(err));
                setPendingMethod(null);
              },
            },
          );
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : String(err));
          setPendingMethod(null);
        },
      },
    );
  }

  function handleDone() {
    setReceipt(null);
    setVerification(null);
    setQrCode("");
    setCrId("");
    setDispensedQtys([]);
  }

  return (
    <section
      data-ocid="dhi.panel.pharmacist"
      className="bg-dhi-card border-dhi shadow-dhi grid grid-cols-1 gap-6 rounded-2xl border p-6 lg:grid-cols-12"
    >
      <div className="lg:col-span-12">
        <h2
          data-ocid="dhi.panel.pharmacist.title"
          className="text-dhi-primary text-lg font-semibold"
          style={{ fontFamily: "var(--dhi-font-display)" }}
        >
          {t("dhi.pharmacy.title")}
        </h2>
      </div>

      {/* Stage 1 — SHR Prescription Lookup */}
      <div className="lg:col-span-12" data-ocid="dhi.pharmacy.lookup.section">
        <form
          onSubmit={handleLookupSubmit}
          className="bg-dhi-surface border-dhi grid grid-cols-1 gap-4 rounded-xl border p-4 sm:grid-cols-12"
        >
          <div className="sm:col-span-5">
            <label
              htmlFor="dhi-pharmacy-qr"
              className="text-dhi-secondary mb-1 block text-xs font-semibold uppercase tracking-wide"
            >
              {t("dhi.pharmacy.qrScan")}
            </label>
            <div className="relative">
              <QrCode
                className="text-dhi-secondary pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                aria-hidden
              />
              <input
                id="dhi-pharmacy-qr"
                type="text"
                value={qrCode}
                onChange={(e) => setQrCode(e.target.value)}
                placeholder="SHR-QR-XXXX"
                data-ocid="dhi.pharmacy.qr.input"
                className="border-dhi text-dhi-primary placeholder:text-dhi-secondary/60 focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-full rounded-lg border py-2 pr-3 pl-9 text-sm focus-visible:ring-2 focus-visible:outline-none"
              />
            </div>
          </div>
          <div className="sm:col-span-5">
            <label
              htmlFor="dhi-pharmacy-crid"
              className="text-dhi-secondary mb-1 block text-xs font-semibold uppercase tracking-wide"
            >
              {t("dhi.pharmacy.crIdEntry")}
            </label>
            <input
              id="dhi-pharmacy-crid"
              type="text"
              value={crId}
              onChange={(e) => setCrId(e.target.value)}
              placeholder={t("dhi.pharmacy.crIdPlaceholder")}
              data-ocid="dhi.pharmacy.crId.input"
              className="border-dhi text-dhi-primary placeholder:text-dhi-secondary/60 focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-full rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={lookup.isPending}
              data-ocid="dhi.pharmacy.lookup.button"
              className="bg-dhi-status-covered text-white focus-visible:ring-[oklch(var(--nav-dhi))] hover:opacity-90 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {lookup.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Search className="size-4" aria-hidden />
              )}
              {t("dhi.pharmacy.lookupButton")}
            </button>
          </div>
          {lookup.isError && (
            <p
              role="alert"
              data-ocid="dhi.pharmacy.lookup.error"
              className="text-dhi-status-rejected sm:col-span-12 text-sm"
            >
              {lookup.error instanceof Error
                ? lookup.error.message
                : t("dhi.pharmacy.noPrescription")}
            </p>
          )}
        </form>
      </div>

      {/* Stage 2 — Dispense Verification Table */}
      {verification && !receipt && (
        <div
          className="lg:col-span-12"
          data-ocid="dhi.pharmacy.dispense.section"
        >
          <h3
            className="text-dhi-primary mb-3 text-sm font-semibold uppercase tracking-wide"
            style={{ fontFamily: "var(--dhi-font-display)" }}
          >
            {t("dhi.pharmacy.dispenseTable")}
          </h3>
          <div className="bg-dhi-surface border-dhi overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[860px] border-collapse text-sm">
              <thead>
                <tr className="text-dhi-secondary border-dhi border-b text-left text-xs uppercase tracking-wide">
                  <th className="px-3 py-2 font-semibold">
                    {t("dhi.pharmacy.itemDescription")}
                  </th>
                  <th className="px-3 py-2 text-right font-semibold">
                    {t("dhi.pharmacy.prescribedQty")}
                  </th>
                  <th className="px-3 py-2 text-right font-semibold">
                    {t("dhi.pharmacy.dispensedQty")}
                  </th>
                  <th className="px-3 py-2 text-right font-semibold">
                    {t("dhi.pharmacy.unitPrice")}
                  </th>
                  <th className="px-3 py-2 text-right font-semibold">
                    {t("dhi.pharmacy.shaCoverage")}
                  </th>
                  <th className="px-3 py-2 text-right font-semibold">
                    {t("dhi.pharmacy.patientCopay")}
                  </th>
                  <th className="px-3 py-2 text-right font-semibold">
                    {t("dhi.pharmacy.action")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {verification.lines.map((line, i) => (
                  <DispenseRow
                    key={`${line.itemDescription}-${i}`}
                    line={line}
                    index={i}
                    dispensedQty={dispensedQtys[i] ?? line.dispensedQty}
                    onQtyChange={handleDispensedQtyChange}
                  />
                ))}
              </tbody>
              <tfoot>
                <tr className="text-dhi-primary border-dhi border-t bg-dhi-card font-semibold">
                  <td className="px-3 py-3" colSpan={4}>
                    {t("dhi.pharmacy.netShaClaim")}
                  </td>
                  <td
                    className="bg-dhi-status-covered/10 px-3 py-3 text-right text-dhi-status-covered"
                    data-ocid="dhi.pharmacy.totals.netSha"
                  >
                    {formatKes(previewTotals.netSha)}
                  </td>
                  <td
                    className="bg-dhi-status-pending/10 px-3 py-3 text-right text-dhi-status-pending"
                    data-ocid="dhi.pharmacy.totals.copay"
                  >
                    {formatKes(previewTotals.copay)}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span className="text-dhi-secondary text-xs">
                      {t("dhi.pharmacy.outOfPocket")}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={openAuthModal}
              data-ocid="dhi.pharmacy.authenticate.button"
              className="bg-dhi-status-preauth text-white focus-visible:ring-[oklch(var(--nav-dhi))] hover:opacity-90 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none"
            >
              <ShieldCheck className="size-4" aria-hidden />
              {t("dhi.pharmacy.authenticate")}
            </button>
          </div>
        </div>
      )}

      {/* Empty state — no prescription loaded yet */}
      {!verification && !receipt && !lookup.isPending && (
        <div className="lg:col-span-12" data-ocid="dhi.pharmacy.empty_state">
          <div className="bg-dhi-surface border-dhi text-dhi-secondary flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-xl border p-6 text-center">
            <QrCode className="text-dhi-secondary/60 size-8" aria-hidden />
            <p className="text-sm">{t("dhi.pharmacy.noPrescription")}</p>
          </div>
        </div>
      )}

      {/* Stage 3 — Patient Authentication Modal */}
      <Dialog open={authOpen} onOpenChange={setAuthOpen}>
        <DialogContent
          className="bg-dhi-card border-dhi text-dhi-primary sm:max-w-2xl"
          data-ocid="dhi.pharmacy.auth.modal"
        >
          <DialogHeader>
            <DialogTitle
              className="text-dhi-primary"
              style={{ fontFamily: "var(--dhi-font-display)" }}
            >
              {t("dhi.pharmacy.authenticate")}
            </DialogTitle>
            <DialogDescription className="text-dhi-secondary">
              {t("dhi.pharmacy.verifying")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {AUTH_METHODS.map(({ method, icon: Icon, labelKey, marker }) => {
              const active = pendingMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => handleAuthMethod(method)}
                  disabled={verify.isPending || generate.isPending}
                  data-ocid={marker}
                  aria-pressed={active}
                  className={cn(
                    "border-dhi bg-dhi-surface focus-visible:ring-[oklch(var(--nav-dhi))] hover:border-dhi-status-preauth flex min-h-[88px] items-center gap-3 rounded-xl border p-4 text-left transition-smooth focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                    active && "border-dhi-status-preauth",
                  )}
                >
                  <span className="bg-dhi-status-preauth/10 text-dhi-status-preauth inline-flex size-10 shrink-0 items-center justify-center rounded-lg">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="text-dhi-primary text-sm font-semibold">
                      {t(labelKey)}
                    </span>
                    {active && (
                      <span className="text-dhi-secondary inline-flex items-center gap-1 text-xs">
                        <Loader2 className="size-3 animate-spin" aria-hidden />
                        {t("dhi.pharmacy.verifying")}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setAuthOpen(false)}
              disabled={verify.isPending || generate.isPending}
              data-ocid="dhi.pharmacy.auth.cancel"
              className="border-dhi text-dhi-primary focus-visible:ring-[oklch(var(--nav-dhi))] hover:bg-dhi-surface inline-flex min-h-[44px] items-center justify-center rounded-lg border px-4 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
            >
              {t("dhi.pharmacy.verificationFailed") ===
              "dhi.pharmacy.verificationFailed"
                ? "Cancel"
                : "Cancel"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stage 4 — Digital Receipt */}
      {receipt && (
        <div
          className="lg:col-span-12"
          data-ocid="dhi.pharmacy.receipt.section"
        >
          <div className="bg-dhi-surface border-dhi rounded-xl border p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  className="text-dhi-primary text-base font-semibold"
                  style={{ fontFamily: "var(--dhi-font-display)" }}
                >
                  {t("dhi.pharmacy.receipt")}
                </h3>
                <p
                  className="text-dhi-secondary mt-1 text-xs uppercase tracking-wide"
                  data-ocid="dhi.pharmacy.receipt.id"
                >
                  {t("dhi.pharmacy.receiptId")}: {receipt.receiptId}
                </p>
              </div>
              <span
                className="bg-dhi-status-covered/10 text-dhi-status-covered inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold"
                data-ocid="dhi.pharmacy.receipt.verified"
              >
                <CheckCircle2 className="size-4" aria-hidden />
                {t("dhi.pharmacy.verified")}
              </span>
            </div>

            <div className="border-dhi mt-4 border-t pt-4">
              <ul className="flex flex-col gap-2">
                {receipt.dispenseVerification.lines.map((line, i) => (
                  <li
                    key={`${line.itemDescription}-${i}`}
                    data-ocid={`dhi.pharmacy.receipt.item.${i}`}
                    className="text-dhi-primary flex items-center justify-between text-sm"
                  >
                    <span className="min-w-0 truncate pr-2">
                      {line.itemDescription}
                    </span>
                    <span className="text-dhi-secondary shrink-0 text-xs">
                      {Number(line.dispensedQty)} ×{" "}
                      {formatKes(line.unitPriceKes)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-dhi mt-4 grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-2">
              <div
                className="bg-dhi-status-covered/10 rounded-lg p-3"
                data-ocid="dhi.pharmacy.receipt.shaCoverage"
              >
                <p className="text-dhi-secondary text-xs uppercase tracking-wide">
                  {t("dhi.pharmacy.shaCoverage")}
                </p>
                <p className="text-dhi-status-covered text-lg font-semibold">
                  {formatKes(receipt.dispenseVerification.netShaClaimAmount)}
                </p>
              </div>
              <div
                className="bg-dhi-status-pending/10 rounded-lg p-3"
                data-ocid="dhi.pharmacy.receipt.copay"
              >
                <p className="text-dhi-secondary text-xs uppercase tracking-wide">
                  {t("dhi.pharmacy.outOfPocket")}
                </p>
                <p className="text-dhi-status-pending text-lg font-semibold">
                  {formatKes(receipt.dispenseVerification.outOfPocketCopay)}
                </p>
              </div>
            </div>

            <div className="border-dhi mt-4 border-t pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-dhi-secondary">
                  {t("dhi.pharmacy.generatedAt")}
                </span>
                <span className="text-dhi-primary font-medium">
                  {formatTimestamp(receipt.generatedAt)}
                </span>
              </div>
              <div className="mt-4 flex items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <div className="border-dhi h-8 w-48 border-b" aria-hidden />
                  <span className="text-dhi-secondary text-xs">
                    {t("dhi.pharmacy.signature")}
                  </span>
                </div>
                <span className="text-dhi-secondary inline-flex items-center gap-1 text-xs">
                  <Printer className="size-3" aria-hidden />
                  {receipt.authResult.method}
                </span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleDone}
                data-ocid="dhi.pharmacy.done.button"
                className="bg-dhi-status-covered text-white focus-visible:ring-[oklch(var(--nav-dhi))] hover:opacity-90 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none"
              >
                <CheckCircle2 className="size-4" aria-hidden />
                {t("dhi.pharmacy.done")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verification failure toast helper — kept inline for screen readers */}
      {verify.isError && (
        <span className="sr-only" data-ocid="dhi.pharmacy.auth.error">
          <XCircle className="sr-only" aria-hidden />
          {t("dhi.pharmacy.verificationFailed")}
        </span>
      )}
    </section>
  );
}

/**
 * DispenseRow — a single dispense line in the verification table. The
 * dispensed quantity is editable; coverage and copay are color-coded with the
 * dhi-status-covered / dhi-status-pending tokens.
 */
function DispenseRow({
  line,
  index,
  dispensedQty,
  onQtyChange,
}: {
  line: DhiDispenseLine;
  index: number;
  dispensedQty: bigint;
  onQtyChange: (index: number, raw: string) => void;
}) {
  const t = useT();
  const ratio =
    line.prescribedQty === 0n
      ? 1
      : Number(dispensedQty) / Number(line.prescribedQty);
  const lineCoverage = BigInt(Math.round(Number(line.shaCoverageKes) * ratio));
  const lineCopay = BigInt(Math.round(Number(line.patientCopayKes) * ratio));
  const fullyCovered = lineCopay === 0n;

  return (
    <tr
      className="text-dhi-primary border-dhi border-b last:border-b-0"
      data-ocid={`dhi.pharmacy.dispense.row.${index}`}
    >
      <td className="px-3 py-2 text-sm">{line.itemDescription}</td>
      <td className="px-3 py-2 text-right text-sm tabular-nums">
        {Number(line.prescribedQty)}
      </td>
      <td className="px-3 py-2 text-right">
        <input
          type="number"
          min={0}
          max={Number(line.prescribedQty)}
          value={Number(dispensedQty)}
          onChange={(e) => onQtyChange(index, e.target.value)}
          aria-label={`${line.itemDescription} ${t("dhi.pharmacy.dispensedQty")}`}
          data-ocid={`dhi.pharmacy.dispense.qty.${index}`}
          className="border-dhi text-dhi-primary focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-20 rounded-lg border px-2 py-1 text-right text-sm tabular-nums focus-visible:ring-2 focus-visible:outline-none"
        />
      </td>
      <td className="px-3 py-2 text-right text-sm tabular-nums">
        {formatKes(line.unitPriceKes)}
      </td>
      <td
        className={cn(
          "px-3 py-2 text-right text-sm tabular-nums",
          "text-dhi-status-covered",
        )}
      >
        {formatKes(lineCoverage)}
      </td>
      <td
        className={cn(
          "px-3 py-2 text-right text-sm tabular-nums",
          fullyCovered ? "text-dhi-status-covered" : "text-dhi-status-pending",
        )}
      >
        {formatKes(lineCopay)}
      </td>
      <td className="px-3 py-2 text-right">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
            fullyCovered
              ? "bg-dhi-status-covered/10 text-dhi-status-covered"
              : "bg-dhi-status-pending/10 text-dhi-status-pending",
          )}
          data-ocid={`dhi.pharmacy.dispense.status.${index}`}
        >
          {fullyCovered ? (
            <CheckCircle2 className="size-3" aria-hidden />
          ) : (
            <ShieldCheck className="size-3" aria-hidden />
          )}
          {t("dhi.pharmacy.dispense")}
        </span>
      </td>
    </tr>
  );
}
