import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { useT } from "@/hooks/use-t";
import {
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Package,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";

type DeliveryStatus = "Pending" | "Assigned" | "Picked Up" | "Delivered";

interface Delivery {
  id: string;
  pharmacy: string;
  packageId: string;
  destination: string;
  episodeUuid: string;
  status: DeliveryStatus;
  otp: string;
  otpInput: string;
  completed: boolean;
}

const MOCK_DELIVERIES: Delivery[] = [
  {
    id: "DEL-001",
    pharmacy: "Nairobi CBD Pharmacy",
    packageId: "PKG-2026-0481",
    destination: "Westlands, Nairobi",
    episodeUuid: "EP-2026-7F3A-BC21-9D44",
    status: "Assigned",
    otp: "1234",
    otpInput: "",
    completed: false,
  },
  {
    id: "DEL-002",
    pharmacy: "Karen Crossroads Chemist",
    packageId: "PKG-2026-0482",
    destination: "Karen, Nairobi",
    episodeUuid: "EP-2026-5C2E-AD18-3B77",
    status: "Pending",
    otp: "1234",
    otpInput: "",
    completed: false,
  },
  {
    id: "DEL-003",
    pharmacy: "Eastleigh MedCentre",
    packageId: "PKG-2026-0483",
    destination: "Eastleigh, Nairobi",
    episodeUuid: "EP-2026-8B91-EF44-1A22",
    status: "Assigned",
    otp: "1234",
    otpInput: "",
    completed: false,
  },
];

const STATUS_STYLES: Record<DeliveryStatus, string> = {
  Pending: "bg-amber-100 text-amber-800 border-amber-300",
  Assigned: "bg-blue-100 text-blue-800 border-blue-300",
  "Picked Up": "bg-purple-100 text-purple-800 border-purple-300",
  Delivered: "bg-emerald-100 text-emerald-800 border-emerald-300",
};

export default function RiderPortalPage() {
  const t = useT();
  const [available, setAvailable] = useState(true);
  const [deliveries, setDeliveries] = useState<Delivery[]>(MOCK_DELIVERIES);

  const handlePickUp = (id: string) => {
    setDeliveries((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: "Picked Up" } : d)),
    );
  };

  const handleOtpChange = (id: string, value: string) => {
    setDeliveries((prev) =>
      prev.map((d) => (d.id === id ? { ...d, otpInput: value } : d)),
    );
  };

  const handleVerify = (id: string) => {
    setDeliveries((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        if (d.otpInput === d.otp) {
          return { ...d, status: "Delivered", completed: true };
        }
        return d;
      }),
    );
  };

  const activeCount = deliveries.filter(
    (d) => d.status === "Assigned" || d.status === "Picked Up",
  ).length;
  const completedCount = deliveries.filter(
    (d) => d.status === "Delivered",
  ).length;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card shadow-subtle"
              style={{ color: "var(--rider)" }}
            >
              <Bike className="h-6 w-6" />
            </div>
            <div>
              <h1
                className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
                style={{ color: "var(--rider)" }}
              >
                {t("rider.portal.title")}
              </h1>
              <p className="text-sm text-muted-foreground">
                Dispatch & OTP handover
              </p>
            </div>
          </div>

          {/* Availability toggle */}
          <div
            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 shadow-subtle"
            data-ocid="rider.availability.toggle"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">
                Available for deliveries
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={available}
              aria-label="Available for deliveries"
              onClick={() => setAvailable((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                available ? "" : "bg-muted"
              }`}
              style={
                available ? { backgroundColor: "var(--rider)" } : undefined
              }
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition-transform ${
                  available ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </header>

        {/* Stats */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-3 shadow-subtle">
            <p className="text-xs text-muted-foreground">Active</p>
            <p
              className="font-display text-xl font-bold"
              style={{ color: "var(--rider)" }}
            >
              {activeCount}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-3 shadow-subtle">
            <p className="text-xs text-muted-foreground">Completed</p>
            <p className="font-display text-xl font-bold text-emerald-600">
              {completedCount}
            </p>
          </div>
          <div className="col-span-2 rounded-lg border border-border bg-card p-3 shadow-subtle sm:col-span-1">
            <p className="text-xs text-muted-foreground">Payout / delivery</p>
            <p className="font-display text-xl font-bold text-foreground">
              KES 350
            </p>
          </div>
        </div>

        {/* Pickup Queue */}
        <section data-ocid="rider.queue.section">
          <div className="mb-3 flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            <h2 className="font-display text-lg font-semibold text-foreground">
              {t("rider.queue.title")}
            </h2>
          </div>

          {!available && (
            <div
              className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800"
              data-ocid="rider.unavailable.notice"
            >
              You are marked unavailable. Toggle availability to accept new
              dispatches.
            </div>
          )}

          <div className="space-y-4">
            {deliveries.map((delivery, idx) => (
              <DeliveryCard
                key={delivery.id}
                delivery={delivery}
                index={idx}
                onPickUp={handlePickUp}
                onOtpChange={handleOtpChange}
                onVerify={handleVerify}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

interface DeliveryCardProps {
  delivery: Delivery;
  index: number;
  onPickUp: (id: string) => void;
  onOtpChange: (id: string, value: string) => void;
  onVerify: (id: string) => void;
}

function DeliveryCard({
  delivery,
  index,
  onPickUp,
  onOtpChange,
  onVerify,
}: DeliveryCardProps) {
  const isPickedUp = delivery.status === "Picked Up";
  const isDelivered = delivery.status === "Delivered";
  const otpError =
    delivery.otpInput.length === 4 && delivery.otpInput !== delivery.otp;

  return (
    <article
      className="rounded-xl border border-border bg-card p-4 shadow-subtle sm:p-5"
      data-ocid={`rider.delivery.card.${index + 1}`}
    >
      {/* Top row: pharmacy + status */}
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-primary" />
            <h3 className="truncate font-display text-base font-semibold text-foreground">
              {delivery.pharmacy}
            </h3>
          </div>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {delivery.packageId}
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[delivery.status]}`}
          data-ocid={`rider.delivery.status.${index + 1}`}
        >
          {delivery.status}
        </span>
      </div>

      {/* Destination + Episode */}
      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-2">
          <Navigation className="h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Destination
            </p>
            <p className="truncate text-sm font-medium text-foreground">
              {delivery.destination}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Episode UUID
            </p>
            <p className="truncate font-mono text-xs font-medium text-foreground">
              {delivery.episodeUuid}
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      {isDelivered ? (
        <div
          className="flex items-center gap-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3"
          data-ocid={`rider.delivery.success.${index + 1}`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="text-sm font-semibold text-emerald-800">
              Delivery completed! Payout: KES 350
            </p>
            <p className="text-xs text-emerald-700">
              OTP verified and handover confirmed.
            </p>
          </div>
        </div>
      ) : isPickedUp ? (
        <div className="space-y-3">
          <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
            <div className="mb-2 flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4"
                style={{ color: "var(--rider)" }}
              />
              <p className="text-sm font-medium text-foreground">
                Enter 4-digit handover OTP from recipient
              </p>
            </div>
            <InputOTP
              value={delivery.otpInput}
              maxLength={4}
              onChange={(value: string) => onOtpChange(delivery.id, value)}
              data-ocid={`rider.delivery.otp.${index + 1}`}
            >
              <InputOTPGroup>
                <InputOTPSlot
                  index={0}
                  className="h-12 w-12 text-lg font-semibold"
                />
                <InputOTPSlot
                  index={1}
                  className="h-12 w-12 text-lg font-semibold"
                />
                <InputOTPSlot
                  index={2}
                  className="h-12 w-12 text-lg font-semibold"
                />
                <InputOTPSlot
                  index={3}
                  className="h-12 w-12 text-lg font-semibold"
                />
              </InputOTPGroup>
            </InputOTP>
            {otpError && (
              <p
                className="mt-2 text-xs font-medium text-red-600"
                data-ocid={`rider.delivery.otp.error.${index + 1}`}
              >
                Incorrect OTP. Ask recipient to confirm the code.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onVerify(delivery.id)}
            disabled={delivery.otpInput.length !== 4}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ backgroundColor: "var(--rider)" }}
            data-ocid={`rider.delivery.verify_button.${index + 1}`}
          >
            <CheckCircle2 className="h-4 w-4" />
            Verify & Complete Delivery
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onPickUp(delivery.id)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-subtle transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          data-ocid={`rider.delivery.pickup_button.${index + 1}`}
        >
          <Package className="h-4 w-4" />
          Pick Up
        </button>
      )}

      <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="h-3 w-3" />
        <span>Tamper-evident seal must remain intact until OTP handover.</span>
      </div>
    </article>
  );
}
