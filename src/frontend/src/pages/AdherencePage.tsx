import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Clock,
  Heart,
  Pill,
  RefreshCw,
  Send,
  XCircle,
} from "lucide-react";
import { useState } from "react";

type DoseStatus = "scheduled" | "taken" | "missed";

interface Dose {
  id: number;
  doseNumber: number;
  totalDoses: number;
  medication: string;
  dosage: string;
  scheduledTime: string;
  status: DoseStatus;
}

const EPISODE_UUID = "EP-2026-08-07-A1B2-C3D4";

const INITIAL_DOSES: Dose[] = [
  {
    id: 1,
    doseNumber: 1,
    totalDoses: 14,
    medication: "Amoxicillin",
    dosage: "500mg",
    scheduledTime: "08:00 AM",
    status: "taken",
  },
  {
    id: 2,
    doseNumber: 2,
    totalDoses: 14,
    medication: "Amoxicillin",
    dosage: "500mg",
    scheduledTime: "08:00 PM",
    status: "taken",
  },
  {
    id: 3,
    doseNumber: 3,
    totalDoses: 14,
    medication: "Amoxicillin",
    dosage: "500mg",
    scheduledTime: "08:00 AM",
    status: "scheduled",
  },
  {
    id: 4,
    doseNumber: 4,
    totalDoses: 14,
    medication: "Paracetamol",
    dosage: "1000mg",
    scheduledTime: "12:00 PM",
    status: "scheduled",
  },
  {
    id: 5,
    doseNumber: 5,
    totalDoses: 14,
    medication: "Amoxicillin",
    dosage: "500mg",
    scheduledTime: "08:00 PM",
    status: "scheduled",
  },
  {
    id: 6,
    doseNumber: 6,
    totalDoses: 14,
    medication: "Ibuprofen",
    dosage: "400mg",
    scheduledTime: "02:00 PM",
    status: "missed",
  },
  {
    id: 7,
    doseNumber: 7,
    totalDoses: 14,
    medication: "Amoxicillin",
    dosage: "500mg",
    scheduledTime: "08:00 AM",
    status: "scheduled",
  },
];

const STATUS_STYLES: Record<DoseStatus, { badge: string; label: string }> = {
  scheduled: {
    badge:
      "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900",
    label: "Scheduled",
  },
  taken: {
    badge:
      "bg-green-100 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-900",
    label: "Taken",
  },
  missed: {
    badge:
      "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900",
    label: "Missed",
  },
};

export default function AdherencePage() {
  const [doses, setDoses] = useState<Dose[]>(INITIAL_DOSES);
  const [checkInResponse, setCheckInResponse] = useState("");
  const [checkInSubmitted, setCheckInSubmitted] = useState(false);
  const [refillRequested, setRefillRequested] = useState(false);

  const checkInTimestamp = "Aug 8, 2026 · 09:00 AM";

  const handleMarkTaken = (id: number) => {
    setDoses((prev) =>
      prev.map((dose) =>
        dose.id === id ? { ...dose, status: "taken" as DoseStatus } : dose,
      ),
    );
  };

  const handleSubmitCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInResponse.trim()) return;
    setCheckInSubmitted(true);
  };

  const handleRequestRefill = () => {
    setRefillRequested(true);
  };

  const takenCount = doses.filter((d) => d.status === "taken").length;
  const adherenceRate = Math.round((takenCount / doses.length) * 100);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Pill className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
                Medication Adherence
              </h1>
              <p className="text-sm text-muted-foreground">
                Post-care tracking and AI check-in
              </p>
            </div>
          </div>
          <div
            className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-subtle sm:self-auto"
            data-ocid="adherence.episode_badge"
          >
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span className="font-mono">{EPISODE_UUID}</span>
          </div>
        </header>

        {/* Adherence summary strip */}
        <div className="mb-6 grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-border bg-card p-3 shadow-subtle">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Activity className="h-3.5 w-3.5" />
              <span>Adherence Rate</span>
            </div>
            <p className="mt-1 font-display text-xl font-bold text-primary">
              {adherenceRate}%
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-3 shadow-subtle">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Taken</span>
            </div>
            <p className="mt-1 font-display text-xl font-bold text-foreground">
              {takenCount}/{doses.length}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-3 shadow-subtle">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Remaining</span>
            </div>
            <p className="mt-1 font-display text-xl font-bold text-foreground">
              {doses.length - takenCount}
            </p>
          </div>
        </div>

        {/* Post-Care Check-In */}
        <section
          className="mb-6 rounded-xl border border-border bg-card p-5 shadow-subtle"
          data-ocid="adherence.checkin_section"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Heart className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-foreground">
                  AI Check-In (24h post-delivery)
                </h2>
                <p className="text-xs text-muted-foreground">
                  phelp.ai health agent follow-up
                </p>
              </div>
            </div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300"
              data-ocid="adherence.checkin.scheduled_badge"
            >
              <CalendarClock className="h-3 w-3" />
              Check-in scheduled · {checkInTimestamp}
            </span>
          </div>

          <div className="mb-4 rounded-lg bg-muted/60 p-3.5">
            <div className="flex gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                AI
              </div>
              <p className="text-sm text-foreground">
                How are you feeling after taking your medication? Any side
                effects?
              </p>
            </div>
          </div>

          {checkInSubmitted ? (
            <div
              className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
              data-ocid="adherence.checkin.success_state"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                Thank you. Your response has been recorded. A clinician will
                follow up if needed.
              </span>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitCheckIn}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <label htmlFor="checkin-response" className="sr-only">
                Your response
              </label>
              <input
                id="checkin-response"
                type="text"
                value={checkInResponse}
                onChange={(e) => setCheckInResponse(e.target.value)}
                placeholder="Type your response..."
                className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                data-ocid="adherence.checkin.input"
              />
              <button
                type="submit"
                disabled={!checkInResponse.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                data-ocid="adherence.checkin.submit_button"
              >
                <Send className="h-4 w-4" />
                Submit
              </button>
            </form>
          )}
        </section>

        {/* Adherence Scheduler */}
        <section className="mb-6" data-ocid="adherence.scheduler_section">
          <div className="mb-3 flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-primary" />
            <h2 className="font-display text-lg font-semibold text-foreground">
              Adherence Scheduler
            </h2>
          </div>
          <ul className="space-y-3">
            {doses.map((dose, index) => {
              const style = STATUS_STYLES[dose.status];
              return (
                <li
                  key={dose.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-subtle sm:flex-row sm:items-center sm:justify-between"
                  data-ocid={`adherence.dose.item.${index + 1}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Pill className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">
                        Dose {dose.doseNumber} of {dose.totalDoses}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {dose.medication} · {dose.dosage}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>{dose.scheduledTime}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${style.badge}`}
                      data-ocid={`adherence.dose.status.${index + 1}`}
                    >
                      {dose.status === "taken" && (
                        <CheckCircle2 className="h-3 w-3" />
                      )}
                      {dose.status === "missed" && (
                        <XCircle className="h-3 w-3" />
                      )}
                      {dose.status === "scheduled" && (
                        <CalendarClock className="h-3 w-3" />
                      )}
                      {style.label}
                    </span>
                    {dose.status === "scheduled" && (
                      <button
                        type="button"
                        onClick={() => handleMarkTaken(dose.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        data-ocid={`adherence.dose.mark_taken_button.${index + 1}`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark as Taken
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Smart Refill */}
        <section
          className="rounded-xl border border-border bg-card p-5 shadow-subtle"
          data-ocid="adherence.refill_section"
        >
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-foreground">
                Smart Refill Prompt
              </h2>
              <p className="text-xs text-muted-foreground">
                Predictive refill reminder
              </p>
            </div>
          </div>

          {refillRequested ? (
            <div
              className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
              data-ocid="adherence.refill.success_state"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                Refill request sent. Your pharmacy has been notified and will
                dispatch within 24 hours.
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-foreground">
                Your prescription runs out in 5 days. Request a refill now?
              </p>
              <button
                type="button"
                onClick={handleRequestRefill}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:shrink-0"
                data-ocid="adherence.refill.request_button"
              >
                <RefreshCw className="h-4 w-4" />
                Request Refill
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
