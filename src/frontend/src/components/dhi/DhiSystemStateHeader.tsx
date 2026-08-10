import type { DhiSystemState } from "@/backend";
import type { DhiRole } from "@/backend";
import { useDhiSystemState } from "@/hooks/use-dhi-dashboard";
import { useT } from "@/hooks/use-t";
import { Activity, Wifi, WifiOff } from "lucide-react";

/**
 * DhiSystemStateHeader — the top bar of the SHA & Pharmacy DHI Dashboard.
 *
 * Three sections, scoped to the slate-grey clinical theme (--dhi-* tokens,
 * NOT the global Clinical Crimson):
 *   1. Patient Context Card — name, CR-ID/Afya Yangu ID, national ID, age,
 *      gender, SHA registration status, capitated facility.
 *   2. Fund Coverage pill badges — PHCF Active, SHIF Covered, ECCIF
 *      Pre-Authorized (emerald / emerald / purple via dhi-status-* classes).
 *   3. System Connectivity Indicator — DHA ISL + SHA eClaims Gateway with
 *      connected/latency and the dhi-pulse animation on live endpoints.
 *
 * Collapses to a stacked layout on tablet/mobile.
 */
export function DhiSystemStateHeader({
  role,
  patientId,
}: {
  role: DhiRole;
  patientId?: bigint | null;
}) {
  const t = useT();
  const { data, isLoading, isError } = useDhiSystemState(role, patientId);

  return (
    <header
      data-ocid="dhi.header"
      className="bg-dhi-card border-dhi shadow-dhi rounded-2xl border p-4 sm:p-5"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Section 1 — Patient Context Card */}
        <PatientContextCard
          state={data}
          isLoading={isLoading}
          isError={isError}
          t={t}
        />

        {/* Section 2 — Fund Coverage pill badges */}
        <FundCoverageBadges state={data} t={t} />

        {/* Section 3 — System Connectivity Indicator */}
        <ConnectivityIndicator state={data} t={t} />
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */

function PatientContextCard({
  state,
  isLoading,
  isError,
  t,
}: {
  state: DhiSystemState | null | undefined;
  isLoading: boolean;
  isError: boolean;
  t: (key: never) => string;
}) {
  const ctx = state?.patientContext;
  return (
    <section
      data-ocid="dhi.header.patient_context"
      aria-label={t("dhi.header.patientContext" as never)}
      className="bg-dhi-surface border-dhi rounded-xl border p-4 lg:col-span-6"
    >
      <p className="text-dhi-secondary text-[11px] font-semibold tracking-wider uppercase">
        {t("dhi.header.patientContext" as never)}
      </p>
      {isLoading ? (
        <div className="mt-3 space-y-2" aria-hidden="true">
          <div className="bg-dhi-surface h-4 w-2/3 animate-pulse rounded" />
          <div className="bg-dhi-surface h-3 w-1/2 animate-pulse rounded" />
        </div>
      ) : isError || !ctx ? (
        <p className="text-dhi-secondary mt-3 text-sm">
          {t("dhi.header.patientName" as never)} —
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-2">
          <h2
            data-ocid="dhi.header.patient_name"
            className="text-dhi-primary text-lg font-semibold leading-tight"
          >
            {ctx.name}
          </h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-3">
            <DetailRow
              label={t("dhi.header.crId" as never)}
              value={ctx.crId ?? ctx.afyaYanguId ?? "—"}
              marker="dhi.header.cr_id"
            />
            <DetailRow
              label={t("dhi.header.nationalId" as never)}
              value={ctx.nationalId ?? "—"}
              marker="dhi.header.national_id"
            />
            <DetailRow
              label={t("dhi.header.age" as never)}
              value={ctx.age != null ? String(ctx.age) : "—"}
              marker="dhi.header.age"
            />
            <DetailRow
              label={t("dhi.header.gender" as never)}
              value={ctx.gender ?? "—"}
              marker="dhi.header.gender"
            />
            <DetailRow
              label={t("dhi.header.shaStatus" as never)}
              value={ctx.shaRegistrationStatus}
              marker="dhi.header.sha_status"
            />
            <DetailRow
              label={t("dhi.header.patientContext" as never)}
              value={ctx.capitatedFacilityName ?? "—"}
              marker="dhi.header.facility"
            />
          </dl>
        </div>
      )}
    </section>
  );
}

function DetailRow({
  label,
  value,
  marker,
}: {
  label: string;
  value: string;
  marker: string;
}) {
  return (
    <div className="flex flex-col gap-0.5 min-w-0">
      <dt className="text-dhi-secondary truncate text-[11px] font-medium tracking-wide uppercase">
        {label}
      </dt>
      <dd
        data-ocid={marker}
        className="text-dhi-primary truncate text-sm font-medium"
        title={value}
      >
        {value}
      </dd>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function FundCoverageBadges({
  state,
  t,
}: {
  state: DhiSystemState | null | undefined;
  t: (key: never) => string;
}) {
  const cov = state?.fundCoverage;
  const badges: Array<{
    label: string;
    on: boolean | undefined;
    cls: string;
    marker: string;
  }> = [
    {
      label: t("dhi.header.phcfActive" as never),
      on: cov?.phcfActive,
      cls: "bg-dhi-status-covered",
      marker: "dhi.header.fund.phcf",
    },
    {
      label: t("dhi.header.shifCovered" as never),
      on: cov?.shifCovered,
      cls: "bg-dhi-status-covered",
      marker: "dhi.header.fund.shif",
    },
    {
      label: t("dhi.header.eccifPreAuthorized" as never),
      on: cov?.eccifPreAuthorized,
      cls: "bg-dhi-status-preauth",
      marker: "dhi.header.fund.eccif",
    },
  ];
  return (
    <section
      data-ocid="dhi.header.fund_coverage"
      aria-label={t("dhi.header.fundCoverage" as never)}
      className="bg-dhi-surface border-dhi flex flex-col justify-center gap-2 rounded-xl border p-4 lg:col-span-3"
    >
      <p className="text-dhi-secondary text-[11px] font-semibold tracking-wider uppercase">
        {t("dhi.header.fundCoverage" as never)}
      </p>
      <div className="flex flex-wrap gap-2">
        {badges.map((b) => {
          const active = b.on === true;
          return (
            <span
              key={b.marker}
              data-ocid={b.marker}
              className={
                active
                  ? `${b.cls} inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold`
                  : "border-dhi text-dhi-secondary inline-flex items-center rounded-full border border-dashed px-3 py-1 text-xs font-medium"
              }
              aria-label={`${b.label}: ${active ? "on" : "off"}`}
            >
              {b.label}
            </span>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function ConnectivityIndicator({
  state,
  t,
}: {
  state: DhiSystemState | null | undefined;
  t: (key: never) => string;
}) {
  const conn = state?.connectivity;
  const endpoints: Array<{
    label: string;
    status: { connected: boolean; latencyMs: bigint } | undefined;
    marker: string;
  }> = [
    {
      label: t("dhi.header.dhaIsl" as never),
      status: conn?.dhaIsl,
      marker: "dhi.header.connectivity.dha_isl",
    },
    {
      label: t("dhi.header.shaGateway" as never),
      status: conn?.shaGateway,
      marker: "dhi.header.connectivity.sha_gateway",
    },
  ];
  return (
    <section
      data-ocid="dhi.header.connectivity"
      aria-label={t("dhi.header.connectivity" as never)}
      className="bg-dhi-surface border-dhi flex flex-col justify-center gap-2 rounded-xl border p-4 lg:col-span-3"
    >
      <p className="text-dhi-secondary text-[11px] font-semibold tracking-wider uppercase">
        {t("dhi.header.connectivity" as never)}
      </p>
      <ul className="flex flex-col gap-1.5">
        {endpoints.map((e) => {
          const connected = e.status?.connected === true;
          const latency =
            e.status?.latencyMs != null
              ? `${e.status.latencyMs.toString()} ms`
              : "—";
          return (
            <li
              key={e.marker}
              data-ocid={e.marker}
              className="flex items-center gap-2 text-sm"
            >
              {connected ? (
                <Wifi
                  className="dhi-pulse text-dhi-status-covered size-4 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <WifiOff
                  className="text-dhi-status-rejected size-4 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="text-dhi-primary font-medium">{e.label}</span>
              <span
                className={
                  connected
                    ? "text-dhi-status-covered ml-auto text-xs font-semibold"
                    : "text-dhi-secondary ml-auto text-xs font-medium"
                }
              >
                {connected
                  ? `${t("dhi.header.connected" as never)} · ${latency}`
                  : t("dhi.header.disconnected" as never)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Re-export the Activity icon usage so tree-shaking keeps it if a consumer
// later references the header's pulse visual. (Currently decorative only.)
void Activity;
