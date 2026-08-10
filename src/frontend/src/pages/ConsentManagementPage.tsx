import type { PatientId } from "@/backend";
/**
 * ConsentManagementPage — the staff consent management view at
 * /compliance/consents.
 *
 * Lists all patients with their per-purpose consent status (claimsSubmission,
 * sharedHealthRecord, research) as colored pills and the last consent change
 * date. Clicking a patient row expands to show their full consent history.
 *
 * Red-and-white Clinical Crimson theme. Uses --consent-active for granted
 * consent and --consent-revoked for revoked consent.
 */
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useConsents } from "@/hooks/use-sha-hie";
import type {
  ConsentHistoryEntry,
  ConsentPurpose,
  ConsentRecord,
  ConsentStatus,
} from "@/types/new-features";
import {
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

const PURPOSES: { purpose: ConsentPurpose; label: string }[] = [
  { purpose: "claimsSubmission", label: "Claims" },
  { purpose: "sharedHealthRecord", label: "SHR" },
  { purpose: "research", label: "Research" },
];

const PURPOSE_LABELS: Record<ConsentPurpose, string> = {
  claimsSubmission: "Claims submission",
  sharedHealthRecord: "Shared health record",
  research: "Research & analytics",
  careCoordination: "Care coordination",
};

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatDate(ts: bigint | undefined): string {
  if (ts === undefined) return "—";
  return new Date(Number(ts) / 1e6).toLocaleDateString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(ts: bigint | undefined): string {
  if (ts === undefined) return "—";
  return new Date(Number(ts) / 1e6).toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Latest record for a purpose (by grantedAt). */
function latestForPurpose(
  records: ConsentRecord[],
  purpose: ConsentPurpose,
): ConsentRecord | undefined {
  const matching = records.filter((r) => r.purpose === purpose);
  if (matching.length === 0) return undefined;
  return matching.reduce((latest, r) =>
    Number(r.grantedAt) > Number(latest.grantedAt) ? r : latest,
  );
}

/** Most recent timestamp across all of a patient's consent records. */
function lastConsentChange(records: ConsentRecord[]): bigint | undefined {
  if (records.length === 0) return undefined;
  let latest: bigint | undefined;
  for (const r of records) {
    const candidates = [r.grantedAt, r.revokedAt].filter(
      (v): v is bigint => v !== undefined,
    );
    for (const c of candidates) {
      if (latest === undefined || Number(c) > Number(latest)) latest = c;
    }
  }
  return latest;
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

interface PatientGroup {
  patientId: PatientId;
  patientName: string;
  records: ConsentRecord[];
}

export function ConsentManagementPage() {
  const consentsQuery = useConsents();
  const [expanded, setExpanded] = useState<PatientId | null>(null);

  const allConsents = consentsQuery.data ?? [];

  // Group consent records by patient.
  const patientGroups = useMemo<PatientGroup[]>(() => {
    const map = new Map<string, PatientGroup>();
    for (const c of allConsents) {
      const key = c.patientId.toString();
      let group = map.get(key);
      if (!group) {
        group = {
          patientId: c.patientId,
          patientName: c.patientName,
          records: [],
        };
        map.set(key, group);
      }
      group.records.push(c);
    }
    // Sort patients by name for stable display.
    return Array.from(map.values()).sort((a, b) =>
      a.patientName.localeCompare(b.patientName),
    );
  }, [allConsents]);

  // Summary stats.
  const stats = useMemo(() => {
    let totalPatients = patientGroups.length;
    let fullyConsented = 0;
    let partialConsent = 0;
    let noConsent = 0;
    for (const g of patientGroups) {
      const activePurposes = new Set<ConsentPurpose>();
      for (const r of g.records) {
        if (r.status === "active") activePurposes.add(r.purpose);
      }
      if (activePurposes.size === PURPOSES.length) fullyConsented++;
      else if (activePurposes.size > 0) partialConsent++;
      else noConsent++;
    }
    return { totalPatients, fullyConsented, partialConsent, noConsent };
  }, [patientGroups]);

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BackButton className="mb-6" fallback="/compliance" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <ClipboardCheck className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Consent Management
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Per-patient consent status across all data-sharing purposes (Kenya
              DHA 2023 §24). Click a row to view consent history.
            </p>
          </div>
        </div>
      </motion.header>

      {/* ---------------- Summary strip ---------------- */}
      <div
        className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        data-ocid="compliance.consents.summary.section"
      >
        <ConsentStatCard
          label="Total patients"
          value={stats.totalPatients.toString()}
          tone="text-foreground"
          marker="compliance.consents.summary.total_patients"
        />
        <ConsentStatCard
          label="Full consent"
          value={stats.fullyConsented.toString()}
          tone="text-compliance-ok"
          marker="compliance.consents.summary.full_consent"
        />
        <ConsentStatCard
          label="Partial consent"
          value={stats.partialConsent.toString()}
          tone="text-compliance-warn"
          marker="compliance.consents.summary.partial_consent"
        />
        <ConsentStatCard
          label="No active consent"
          value={stats.noConsent.toString()}
          tone="text-compliance-fail"
          marker="compliance.consents.summary.no_consent"
        />
      </div>

      {/* ---------------- Patient consent table ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        data-ocid="compliance.consents.table.section"
      >
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">
              Patient consent registry{" "}
              <span className="text-muted-foreground text-sm font-normal">
                ({patientGroups.length})
              </span>
            </CardTitle>
            <CardDescription>
              Per-purpose consent status. Click a row to expand the consent
              history.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {consentsQuery.isLoading ? (
              <div
                className="flex items-center justify-center py-16"
                data-ocid="compliance.consents.loading_state"
              >
                <Loader2 className="text-primary size-6 animate-spin" />
              </div>
            ) : patientGroups.length === 0 ? (
              <div
                className="flex flex-col items-center gap-3 py-16 text-center"
                data-ocid="compliance.consents.empty_state"
              >
                <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
                  <ClipboardCheck className="size-6" />
                </div>
                <p className="text-foreground font-medium">
                  No consent records yet
                </p>
                <p className="text-muted-foreground text-sm max-w-sm">
                  Consent records will appear here once patients grant
                  data-sharing consent from their member interface.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-6 w-8" />
                      <TableHead>Patient</TableHead>
                      {PURPOSES.map((p) => (
                        <TableHead key={p.purpose}>{p.label}</TableHead>
                      ))}
                      <TableHead>Last change</TableHead>
                      <TableHead className="pr-6 text-right">
                        Active purposes
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {patientGroups.map((group, i) => (
                      <PatientConsentRow
                        key={group.patientId.toString()}
                        group={group}
                        index={i}
                        isExpanded={expanded === group.patientId}
                        onToggle={() =>
                          setExpanded((prev) =>
                            prev === group.patientId ? null : group.patientId,
                          )
                        }
                      />
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stat card                                                          */
/* ------------------------------------------------------------------ */

function ConsentStatCard({
  label,
  value,
  tone,
  marker,
}: {
  label: string;
  value: string;
  tone: string;
  marker: string;
}) {
  return (
    <Card data-ocid={marker}>
      <CardContent className="py-4">
        <p className={`font-display text-2xl font-bold tabular-nums ${tone}`}>
          {value}
        </p>
        <p className="text-muted-foreground text-xs">{label}</p>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Consent status pill                                                */
/* ------------------------------------------------------------------ */

function ConsentPill({
  status,
  purpose,
  index,
}: {
  status: ConsentStatus | "none";
  purpose: ConsentPurpose;
  index: number;
}) {
  if (status === "none") {
    return (
      <Badge
        variant="outline"
        className="text-muted-foreground text-xs"
        data-ocid={`compliance.consents.pill.${purpose}.${index + 1}.none`}
      >
        Not granted
      </Badge>
    );
  }
  if (status === "active") {
    return (
      <Badge
        className="bg-consent-active text-consent-active-foreground gap-1 text-xs"
        data-ocid={`compliance.consents.pill.${purpose}.${index + 1}.active`}
      >
        <span className="consent-pulse size-1.5 rounded-full bg-consent-active-foreground" />
        Granted
      </Badge>
    );
  }
  if (status === "revoked") {
    return (
      <Badge
        className="bg-consent-revoked text-consent-revoked-foreground gap-1 text-xs"
        data-ocid={`compliance.consents.pill.${purpose}.${index + 1}.revoked`}
      >
        <XCircle className="size-3" />
        Revoked
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="bg-compliance-warn-soft text-compliance-warn text-xs"
      data-ocid={`compliance.consents.pill.${purpose}.${index + 1}.expired`}
    >
      Expired
    </Badge>
  );
}

/* ------------------------------------------------------------------ */
/* Patient consent row (expandable)                                   */
/* ------------------------------------------------------------------ */

function PatientConsentRow({
  group,
  index,
  isExpanded,
  onToggle,
}: {
  group: PatientGroup;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const purposeStatuses = PURPOSES.map((p) => {
    const record = latestForPurpose(group.records, p.purpose);
    return {
      purpose: p.purpose,
      status: (record?.status ?? "none") as ConsentStatus | "none",
    };
  });

  const activeCount = purposeStatuses.filter(
    (s) => s.status === "active",
  ).length;

  const lastChange = lastConsentChange(group.records);

  return (
    <>
      <TableRow
        className="cursor-pointer transition-smooth hover:bg-muted/40"
        onClick={onToggle}
        data-ocid={`compliance.consents.item.${index + 1}`}
      >
        <TableCell className="pl-6">
          {isExpanded ? (
            <ChevronDown className="text-muted-foreground size-4" />
          ) : (
            <ChevronRight className="text-muted-foreground size-4" />
          )}
        </TableCell>
        <TableCell>
          <div className="flex flex-col">
            <span className="text-foreground text-sm font-medium">
              {group.patientName}
            </span>
            <span className="text-muted-foreground font-mono text-xs">
              #{group.patientId.toString()}
            </span>
          </div>
        </TableCell>
        {purposeStatuses.map((s) => (
          <TableCell key={s.purpose}>
            <ConsentPill status={s.status} purpose={s.purpose} index={index} />
          </TableCell>
        ))}
        <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
          {formatDate(lastChange)}
        </TableCell>
        <TableCell className="pr-6 text-right">
          <span className="text-foreground text-sm font-medium tabular-nums">
            {activeCount}
            <span className="text-muted-foreground">/{PURPOSES.length}</span>
          </span>
        </TableCell>
      </TableRow>
      {isExpanded && (
        <TableRow
          className="hover:bg-transparent"
          data-ocid={`compliance.consents.history.${index + 1}`}
        >
          <TableCell colSpan={7} className="bg-muted/20 px-6 py-4">
            <ConsentHistoryPanel records={group.records} index={index} />
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Consent history panel (expanded)                                   */
/* ------------------------------------------------------------------ */

function ConsentHistoryPanel({
  records,
  index,
}: {
  records: ConsentRecord[];
  index: number;
}) {
  // Sort by grantedAt descending.
  const sorted = useMemo(
    () =>
      [...records].sort((a, b) => Number(b.grantedAt) - Number(a.grantedAt)),
    [records],
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <ShieldCheck className="text-primary size-4" />
        <h3 className="text-foreground text-sm font-semibold">
          Consent history ({sorted.length})
        </h3>
      </div>
      {sorted.length === 0 ? (
        <p
          className="text-muted-foreground text-sm"
          data-ocid={`compliance.consents.history.${index + 1}.empty_state`}
        >
          No consent records for this patient.
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {sorted.map((record, i) => (
            <li
              key={record.id.toString()}
              data-ocid={`compliance.consents.history.${index + 1}.item.${i + 1}`}
              className="bg-audit-tint/50 flex flex-col gap-1.5 rounded-lg p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-foreground text-sm font-medium">
                    {PURPOSE_LABELS[record.purpose]}
                  </span>
                  <ConsentPill
                    status={record.status}
                    purpose={record.purpose}
                    index={index}
                  />
                </div>
                <span className="text-muted-foreground text-xs">
                  Granted {formatDateTime(record.grantedAt)}
                </span>
              </div>
              <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
                <span>
                  Granted by:{" "}
                  <span className="font-mono">
                    {record.grantedBy.toText().slice(0, 12)}…
                  </span>
                </span>
                {record.revokedAt !== undefined && (
                  <span className="text-consent-revoked">
                    Revoked {formatDateTime(record.revokedAt)}
                  </span>
                )}
                {record.expiresAt !== undefined && (
                  <span>Expires {formatDate(record.expiresAt)}</span>
                )}
              </div>
              {record.note && (
                <p className="text-muted-foreground text-xs italic">
                  “{record.note}”
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
