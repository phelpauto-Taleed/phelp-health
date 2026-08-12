import {
  Building2,
  Download,
  MapPin,
  Pill,
  ShieldCheck,
  Truck,
  Wallet,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";

type Prescription = {
  id: string;
  medication: string;
  dosage: string;
  instructions: string;
  doctor: string;
  date: string;
  pin: string;
  shaCovered: number;
  coPay: number;
  qrPayload: string;
};

const MOCK_PRESCRIPTIONS: Prescription[] = [
  {
    id: "rx-001",
    medication: "Amoxicillin",
    dosage: "500 mg · 3× daily",
    instructions: "Take with meals for 7 days. Complete the full course.",
    doctor: "Dr. Wanjiru Kamau",
    date: "2026-08-04",
    pin: "482915",
    shaCovered: 2400,
    coPay: 600,
    qrPayload:
      "RX|EPISODE-7F3A-9C21|AMOX500|DR-KAMAU|2026-08-04|SHA-COVERED-2400|COPAY-600|PIN-482915",
  },
  {
    id: "rx-002",
    medication: "Metformin",
    dosage: "850 mg · 2× daily",
    instructions: "Take after breakfast and dinner. Monitor blood glucose.",
    doctor: "Dr. Achieng Otieno",
    date: "2026-08-05",
    pin: "731048",
    shaCovered: 1800,
    coPay: 450,
    qrPayload:
      "RX|EPISODE-7F3A-9C21|MET850|DR-OTIENO|2026-08-05|SHA-COVERED-1800|COPAY-450|PIN-731048",
  },
  {
    id: "rx-003",
    medication: "Salbutamol Inhaler",
    dosage: "100 mcg · 2 puffs as needed",
    instructions: "Use for acute wheezing. Max 8 puffs per day.",
    doctor: "Dr. Faith Mwende",
    date: "2026-08-06",
    pin: "619273",
    shaCovered: 1200,
    coPay: 300,
    qrPayload:
      "RX|EPISODE-7F3A-9C21|SALB100|DR-MWENDE|2026-08-06|SHA-COVERED-1200|COPAY-300|PIN-619273",
  },
];

const EPISODE_UUID = "EP-7F3A-9C21-4B8D";

type FulfillmentMode = "delivery" | "pickup";

function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString("en-KE")}`;
}

export default function PrescriptionWalletPage() {
  const [fulfillment, setFulfillment] = useState<
    Record<string, FulfillmentMode>
  >({
    "rx-001": "delivery",
    "rx-002": "pickup",
    "rx-003": "delivery",
  });

  const setMode = (id: string, mode: FulfillmentMode) =>
    setFulfillment((prev) => ({ ...prev, [id]: mode }));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header
          className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          data-ocid="page.header"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Pill className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                My Prescriptions
              </h1>
              <p className="text-sm text-muted-foreground">
                Secure e-prescriptions linked to your episode
              </p>
            </div>
          </div>
          <div
            className="inline-flex items-center gap-2 self-start rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary sm:self-auto"
            data-ocid="page.episode_badge"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono tracking-wide">{EPISODE_UUID}</span>
          </div>
        </header>

        {/* Prescription list */}
        <div className="grid gap-6">
          {MOCK_PRESCRIPTIONS.map((rx, index) => {
            const mode = fulfillment[rx.id] ?? "delivery";
            return (
              <article
                key={rx.id}
                className="overflow-hidden rounded-2xl border border-border bg-card shadow-subtle"
                data-ocid={`prescription.card.${index + 1}`}
              >
                {/* Card header: medication + dosage */}
                <div className="flex items-start justify-between gap-4 border-b border-border bg-card px-5 py-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-lg font-semibold text-foreground">
                        {rx.medication}
                      </h2>
                      <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        {rx.dosage}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {rx.instructions}
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-xs text-muted-foreground">
                    <p className="font-medium text-foreground">{rx.doctor}</p>
                    <p>{rx.date}</p>
                  </div>
                </div>

                {/* Body: QR + PIN + actions */}
                <div className="grid gap-5 px-5 py-5 sm:grid-cols-[auto_1fr]">
                  {/* QR + PIN */}
                  <div className="flex flex-col items-center gap-3">
                    <div
                      className="rounded-xl border border-border bg-background p-3"
                      data-ocid={`prescription.qr.${index + 1}`}
                    >
                      <QRCodeSVG
                        value={rx.qrPayload}
                        size={128}
                        level="H"
                        includeMargin={false}
                        bgColor="#ffffff"
                        fgColor="#7f1d1d"
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        Prescription PIN
                      </p>
                      <div
                        className="mt-1 inline-block rounded-lg border-2 border-primary/40 bg-primary/5 px-3 py-1.5 font-mono text-lg font-bold tracking-[0.3em] text-primary"
                        data-ocid={`prescription.pin.${index + 1}`}
                      >
                        {rx.pin}
                      </div>
                    </div>
                  </div>

                  {/* Right column: coverage + fulfillment */}
                  <div className="flex flex-col gap-4">
                    {/* SHA Coverage Breakdown */}
                    <div
                      className="rounded-xl border border-border bg-muted/30 p-4"
                      data-ocid={`prescription.coverage.${index + 1}`}
                    >
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <ShieldCheck
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        SHA Coverage
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          SHA Covered
                        </span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatKes(rx.shaCovered)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Co-Pay</span>
                        <span className="font-semibold text-amber-600 dark:text-amber-400">
                          {formatKes(rx.coPay)}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        data-ocid={`prescription.pay_copay_button.${index + 1}`}
                      >
                        <Wallet className="h-4 w-4" aria-hidden="true" />
                        Pay Co-Pay via M-Pesa
                      </button>
                    </div>

                    {/* Fulfillment selection */}
                    <div
                      className="rounded-xl border border-border bg-card p-4"
                      data-ocid={`prescription.fulfillment.${index + 1}`}
                    >
                      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                        Fulfillment
                      </div>
                      <div
                        className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-1"
                        role="tablist"
                        data-ocid={`prescription.fulfillment_toggle.${index + 1}`}
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={mode === "delivery"}
                          onClick={() => setMode(rx.id, "delivery")}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            mode === "delivery"
                              ? "bg-card text-primary shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                          data-ocid={`prescription.delivery_tab.${index + 1}`}
                        >
                          <Truck className="h-4 w-4" aria-hidden="true" />
                          Doorstep Rider
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={mode === "pickup"}
                          onClick={() => setMode(rx.id, "pickup")}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            mode === "pickup"
                              ? "bg-card text-primary shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                          data-ocid={`prescription.pickup_tab.${index + 1}`}
                        >
                          <Building2 className="h-4 w-4" aria-hidden="true" />
                          Pharmacy Pickup
                        </button>
                      </div>

                      {mode === "delivery" ? (
                        <div
                          className="mt-3"
                          data-ocid={`prescription.address.${index + 1}`}
                        >
                          <label
                            htmlFor={`address-${rx.id}`}
                            className="mb-1.5 block text-xs font-medium text-muted-foreground"
                          >
                            Select delivery address
                          </label>
                          <div className="relative">
                            <MapPin
                              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <input
                              id={`address-${rx.id}`}
                              type="text"
                              placeholder="Enter or select GPS address"
                              className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              data-ocid={`prescription.address_input.${index + 1}`}
                            />
                          </div>
                        </div>
                      ) : (
                        <div
                          className="mt-3 flex items-center gap-2 rounded-lg bg-muted/40 px-3 py-2.5 text-sm text-foreground"
                          data-ocid={`prescription.pharmacy.${index + 1}`}
                        >
                          <Building2
                            className="h-4 w-4 text-primary"
                            aria-hidden="true"
                          />
                          <span>
                            Nearest pharmacy:{" "}
                            <span className="font-medium">Nairobi CBD</span>
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Download PDF */}
                    <button
                      type="button"
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      data-ocid={`prescription.download_pdf_button.${index + 1}`}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Download PDF
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
