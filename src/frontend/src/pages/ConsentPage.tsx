import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  useConsents,
  useCreateDsar,
  useGrantConsent,
  useMyConsentHistory,
  useMyDsars,
  useRevokeConsent,
} from "@/hooks/use-sha-hie";
import { useAuth } from "@/stores/auth-store";
import type {
  ConsentHistoryEntry,
  ConsentPurpose,
  ConsentRecord,
  ConsentStatus,
  DataSubjectAccessRequest,
} from "@/types/new-features";
import { Loader2, ShieldCheck, XCircle } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Purpose catalog — the three data-sharing purposes a member controls */
/* ------------------------------------------------------------------ */

interface PurposeMeta {
  purpose: ConsentPurpose;
  title: string;
  description: string;
}

const PURPOSES: PurposeMeta[] = [
  {
    purpose: "claimsSubmission",
    title: "Claims Submission",
    description:
      "Allow phelp.ai to share your health records with the Social Health Authority (SHA) for insurance claim processing and reimbursement.",
  },
  {
    purpose: "sharedHealthRecord",
    title: "Shared Health Record",
    description:
      "Allow your health information to be included in the national Health Information Exchange so authorized providers can access your history during care.",
  },
  {
    purpose: "research",
    title: "Research & Analytics",
    description:
      "Allow de-identified health data to be used for public-health research and quality improvement, in line with Kenya DHA 2023 §24.",
  },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatDate(ts: bigint | undefined): string {
  if (ts === undefined) return "—";
  return new Date(Number(ts / 1_000_000n)).toLocaleDateString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(ts: bigint | undefined): string {
  if (ts === undefined) return "—";
  return new Date(Number(ts / 1_000_000n)).toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Find the most recent consent record for a given purpose. */
function latestForPurpose(
  records: ConsentRecord[] | undefined,
  purpose: ConsentPurpose,
): ConsentRecord | undefined {
  if (!records || records.length === 0) return undefined;
  const matching = records.filter((r) => r.purpose === purpose);
  if (matching.length === 0) return undefined;
  return matching.reduce((latest, r) =>
    Number(r.grantedAt) > Number(latest.grantedAt) ? r : latest,
  );
}

/** Status badge for a consent record. */
function StatusBadge({ status }: { status: ConsentStatus }) {
  if (status === "active") {
    return (
      <Badge
        className="bg-compliance-ok text-compliance-ok-foreground gap-1"
        data-ocid="consent.status.active.badge"
      >
        <span className="consent-pulse size-1.5 rounded-full bg-compliance-ok-foreground" />
        Granted
      </Badge>
    );
  }
  if (status === "revoked") {
    return (
      <Badge
        variant="secondary"
        className="bg-consent-revoked-soft text-consent-revoked gap-1"
        data-ocid="consent.status.revoked.badge"
      >
        <XCircle className="size-3" />
        Revoked
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="bg-compliance-warn-soft text-compliance-warn gap-1"
      data-ocid="consent.status.expired.badge"
    >
      Expired
    </Badge>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function ConsentPage() {
  const { user } = useAuth();
  const patientId = user?.patientId;

  const consentsQuery = useConsents(
    patientId !== undefined ? { patientId } : undefined,
  );
  const historyQuery = useMyConsentHistory();
  const dsarsQuery = useMyDsars();

  const grant = useGrantConsent();
  const revoke = useRevokeConsent();
  const createDsar = useCreateDsar();

  const [dsarType, setDsarType] = useState<
    "consentHistory" | "auditTrail" | "fullRecord"
  >("fullRecord");
  const [dsarDetail, setDsarDetail] = useState("");

  // No patient profile yet — prompt the user to complete registration.
  if (patientId === undefined) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-16">
        <BackButton className="mb-6" />
        <Card className="border-primary/30 bg-primary/5 shadow-crimson">
          <CardHeader>
            <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
              <ShieldCheck className="size-6" />
            </div>
            <CardTitle className="mt-2 text-xl">
              Complete your registration
            </CardTitle>
            <CardDescription>
              Finish your patient profile to manage your data-sharing consent
              and exercise your data-subject rights under the Kenya Digital
              Health Act 2023.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              asChild
              className="shadow-crimson"
              data-ocid="consent.complete_profile.button"
            >
              <a href="/profile">Complete registration</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const consents = consentsQuery.data ?? [];
  const history = historyQuery.data ?? [];
  const dsars = dsarsQuery.data ?? [];

  const handleGrant = (purpose: ConsentPurpose) => {
    grant.mutate(
      { patientId, purpose },
      {
        onSuccess: () => toast.success("Consent granted."),
        onError: (e) => toast.error(`Failed to grant consent: ${e.message}`),
      },
    );
  };

  const handleRevoke = (consentId: bigint) => {
    revoke.mutate(
      { consentId },
      {
        onSuccess: () => toast.success("Consent revoked."),
        onError: (e) => toast.error(`Failed to revoke consent: ${e.message}`),
      },
    );
  };

  const handleDownload = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      patientId: patientId.toString(),
      patientName: user?.name ?? "",
      regulation: "Kenya Digital Health Act 2023 — §24 Consent",
      consents: consents.map((c) => ({
        id: c.id.toString(),
        purpose: c.purpose,
        status: c.status,
        grantedAt: new Date(Number(c.grantedAt / 1_000_000n)).toISOString(),
        grantedBy: c.grantedBy.toText(),
        revokedAt:
          c.revokedAt !== undefined
            ? new Date(Number(c.revokedAt / 1_000_000n)).toISOString()
            : null,
        expiresAt:
          c.expiresAt !== undefined
            ? new Date(Number(c.expiresAt / 1_000_000n)).toISOString()
            : null,
        note: c.note ?? null,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `phelp-consent-record-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Consent record downloaded.");
  };

  const handleCreateDsar = () => {
    if (!dsarDetail.trim()) {
      toast.error("Please describe what you are requesting.");
      return;
    }
    createDsar.mutate(
      { requestType: dsarType, detail: dsarDetail.trim() },
      {
        onSuccess: () => {
          toast.success("Data access request submitted.");
          setDsarDetail("");
        },
        onError: (e) => toast.error(`Failed to submit request: ${e.message}`),
      },
    );
  };

  const isLoading =
    consentsQuery.isLoading || historyQuery.isLoading || dsarsQuery.isLoading;

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton className="mb-6" />
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl">
          <ShieldCheck className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          My Consent & Data Rights
        </h1>
        <p className="text-muted-foreground mt-1">
          Control how your health data is shared. Kenya Digital Health Act 2023
          §24 grants you the right to grant, revoke, and review consent per
          data-sharing purpose.
        </p>
      </motion.header>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="text-primary size-6 animate-spin" />
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {/* ---------------- Consent purpose cards ---------------- */}
          <section data-ocid="consent.purposes.section">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-foreground">
                Data-sharing consent
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                disabled={consents.length === 0}
                data-ocid="consent.download.button"
              >
                Download Consent Record
              </Button>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              {PURPOSES.map((meta, idx) => {
                const record = latestForPurpose(consents, meta.purpose);
                const isActive = record?.status === "active";
                return (
                  <ConsentPurposeCard
                    key={meta.purpose}
                    meta={meta}
                    record={record}
                    index={idx}
                    isActive={isActive}
                    isPending={grant.isPending || revoke.isPending}
                    onGrant={() => handleGrant(meta.purpose)}
                    onRevoke={() => record && handleRevoke(record.id)}
                  />
                );
              })}
            </div>
          </section>

          {/* ---------------- Consent history timeline ---------------- */}
          <section data-ocid="consent.history.section">
            <h2 className="font-display text-xl font-semibold text-foreground mb-4">
              Consent history
            </h2>
            <Card>
              <CardContent className="py-6">
                {history.length === 0 ? (
                  <div
                    data-ocid="consent.history.empty_state"
                    className="text-muted-foreground py-8 text-center text-sm"
                  >
                    No consent changes recorded yet. Grant consent above to
                    start your history.
                  </div>
                ) : (
                  <ol className="flex flex-col gap-4">
                    {history.map((entry, idx) => (
                      <ConsentHistoryRow
                        key={entry.consent.id.toString()}
                        entry={entry}
                        index={idx}
                      />
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </section>

          {/* ---------------- DSAR ---------------- */}
          <section data-ocid="consent.dsar.section">
            <h2 className="font-display text-xl font-semibold text-foreground mb-1">
              Data-subject access request (DSAR)
            </h2>
            <p className="text-muted-foreground mb-4 text-sm">
              Under Kenya DHA 2023 §30, you can request a copy of your consent
              history, audit trail, or full data record. Dr. Love will fulfill
              your request and notify you.
            </p>
            <div className="grid gap-6 lg:grid-cols-2">
              {/* DSAR form */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    Submit a new request
                  </CardTitle>
                  <CardDescription>
                    Choose what you need and describe your request.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div>
                    <Label className="mb-2 block text-sm font-medium">
                      Request type
                    </Label>
                    <div className="flex flex-col gap-2">
                      {(
                        [
                          {
                            value: "consentHistory",
                            label: "Consent history",
                          },
                          { value: "auditTrail", label: "Audit trail" },
                          { value: "fullRecord", label: "Full data record" },
                        ] as const
                      ).map((opt) => (
                        <label
                          key={opt.value}
                          className="bg-muted/40 flex cursor-pointer items-center gap-3 rounded-lg p-3 transition-smooth hover:bg-muted"
                        >
                          <input
                            type="radio"
                            name="dsarType"
                            value={opt.value}
                            checked={dsarType === opt.value}
                            onChange={() => setDsarType(opt.value)}
                            data-ocid={`consent.dsar.type.${opt.value}.radio`}
                            className="text-primary size-4"
                          />
                          <span className="text-foreground text-sm font-medium">
                            {opt.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label
                      htmlFor="dsarDetail"
                      className="mb-1.5 block text-sm font-medium"
                    >
                      Details
                    </Label>
                    <Textarea
                      id="dsarDetail"
                      placeholder="Describe what you are requesting access to…"
                      value={dsarDetail}
                      onChange={(e) => setDsarDetail(e.target.value)}
                      data-ocid="consent.dsar.detail.textarea"
                      rows={4}
                    />
                  </div>
                  <Button
                    onClick={handleCreateDsar}
                    disabled={createDsar.isPending || !dsarDetail.trim()}
                    className="shadow-crimson w-fit"
                    data-ocid="consent.dsar.submit_button"
                  >
                    {createDsar.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="size-4" />
                    )}
                    Request Data Access
                  </Button>
                </CardContent>
              </Card>

              {/* DSAR list */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Your requests</CardTitle>
                  <CardDescription>
                    Track the status of your data access requests.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {dsars.length === 0 ? (
                    <div
                      data-ocid="consent.dsar.empty_state"
                      className="text-muted-foreground py-8 text-center text-sm"
                    >
                      No requests submitted yet.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {dsars.map((dsar, idx) => (
                        <DsarRow
                          key={dsar.id.toString()}
                          dsar={dsar}
                          index={idx}
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Consent purpose card                                               */
/* ------------------------------------------------------------------ */

interface ConsentPurposeCardProps {
  meta: PurposeMeta;
  record: ConsentRecord | undefined;
  index: number;
  isActive: boolean;
  isPending: boolean;
  onGrant: () => void;
  onRevoke: () => void;
}

function ConsentPurposeCard({
  meta,
  record,
  index,
  isActive,
  isPending,
  onGrant,
  onRevoke,
}: ConsentPurposeCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
    >
      <Card
        data-ocid={`consent.purpose.${meta.purpose}.card`}
        className={
          isActive
            ? "border-consent-active bg-consent-active-soft h-full"
            : "h-full"
        }
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base font-semibold">
              {meta.title}
            </CardTitle>
            {record ? (
              <StatusBadge status={record.status} />
            ) : (
              <Badge
                variant="outline"
                className="text-muted-foreground"
                data-ocid={`consent.purpose.${meta.purpose}.not_granted.badge`}
              >
                Not granted
              </Badge>
            )}
          </div>
          <CardDescription className="text-xs leading-relaxed">
            {meta.description}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {record && (
            <div className="flex flex-col gap-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Granted</span>
                <span className="text-foreground font-medium">
                  {formatDate(record.grantedAt)}
                </span>
              </div>
              {record.revokedAt !== undefined && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Revoked</span>
                  <span className="text-consent-revoked font-medium">
                    {formatDate(record.revokedAt)}
                  </span>
                </div>
              )}
              {record.expiresAt !== undefined && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Expires</span>
                  <span className="text-foreground font-medium">
                    {formatDate(record.expiresAt)}
                  </span>
                </div>
              )}
            </div>
          )}

          <Separator />

          {isActive ? (
            <Button
              variant="outline"
              size="sm"
              onClick={onRevoke}
              disabled={isPending}
              className="border-consent-revoked text-consent-revoked hover:bg-consent-revoked-soft w-full"
              data-ocid={`consent.purpose.${meta.purpose}.revoke_button`}
            >
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <XCircle className="size-4" />
              )}
              Revoke consent
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={onGrant}
              disabled={isPending}
              className="bg-compliance-ok text-compliance-ok-foreground hover:bg-compliance-ok/90 w-full"
              data-ocid={`consent.purpose.${meta.purpose}.grant_button`}
            >
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ShieldCheck className="size-4" />
              )}
              Grant consent
            </Button>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Consent history row                                                */
/* ------------------------------------------------------------------ */

function ConsentHistoryRow({
  entry,
  index,
}: {
  entry: ConsentHistoryEntry;
  index: number;
}) {
  const { consent, auditEvents } = entry;
  const purposeMeta = PURPOSES.find((p) => p.purpose === consent.purpose);
  const title = purposeMeta?.title ?? consent.purpose;

  return (
    <li
      data-ocid={`consent.history.item.${index + 1}`}
      className="bg-audit-tint/60 flex flex-col gap-2 rounded-lg p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-foreground font-medium">{title}</span>
          <StatusBadge status={consent.status} />
        </div>
        <span className="text-muted-foreground text-xs">
          Granted {formatDateTime(consent.grantedAt)}
        </span>
      </div>
      {consent.revokedAt !== undefined && (
        <p className="text-consent-revoked text-xs">
          Revoked on {formatDateTime(consent.revokedAt)}
        </p>
      )}
      {consent.note && (
        <p className="text-muted-foreground text-xs italic">“{consent.note}”</p>
      )}
      {auditEvents.length > 0 && (
        <div className="mt-1 flex flex-col gap-1">
          {auditEvents.map((ev) => (
            <div
              key={ev.id.toString()}
              className="text-muted-foreground flex items-center gap-2 text-xs"
            >
              <span
                className={
                  ev.outcome === "success"
                    ? "text-compliance-ok"
                    : ev.outcome === "failure"
                      ? "text-consent-revoked"
                      : "text-compliance-warn"
                }
              >
                ●
              </span>
              <span>{ev.detail}</span>
              <span className="ml-auto">{formatDateTime(ev.timestamp)}</span>
            </div>
          ))}
        </div>
      )}
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* DSAR row                                                           */
/* ------------------------------------------------------------------ */

function DsarRow({
  dsar,
  index,
}: {
  dsar: DataSubjectAccessRequest;
  index: number;
}) {
  const typeLabel =
    dsar.requestType === "consentHistory"
      ? "Consent history"
      : dsar.requestType === "auditTrail"
        ? "Audit trail"
        : "Full data record";

  const statusClass =
    dsar.status === "fulfilled"
      ? "bg-compliance-ok text-compliance-ok-foreground"
      : dsar.status === "rejected"
        ? "bg-consent-revoked text-consent-revoked-foreground"
        : "bg-compliance-warn text-compliance-warn-foreground";

  return (
    <div
      data-ocid={`consent.dsar.item.${index + 1}`}
      className="bg-muted/40 rounded-lg p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-foreground text-sm font-medium">{typeLabel}</span>
        <Badge
          className={`${statusClass} text-xs`}
          data-ocid={`consent.dsar.item.${index + 1}.status.badge`}
        >
          {dsar.status}
        </Badge>
      </div>
      <p className="text-muted-foreground mt-1 text-xs">
        Requested {formatDateTime(dsar.requestedAt)}
      </p>
      {dsar.detail && (
        <p className="text-muted-foreground mt-1 text-xs italic">
          “{dsar.detail}”
        </p>
      )}
      {dsar.fulfilledAt !== undefined && (
        <p className="text-compliance-ok mt-1 text-xs">
          Fulfilled {formatDateTime(dsar.fulfilledAt)}
        </p>
      )}
    </div>
  );
}
