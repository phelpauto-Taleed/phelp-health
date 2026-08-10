import { BackButton } from "@/components/BackButton";
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import { isVerified } from "@/lib/verification-status";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  MapPin,
  Search,
  Stethoscope,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo } from "react";

/**
 * TelemedicineDoctorListPage — member-facing directory of doctors available
 * for telemedicine consultations.
 *
 * Reachable from member navigation ("Browse Doctors") and from the existing
 * TelemedicinePage ConnectPanel ("Browse available doctors" link). Each
 * doctor card links back to the existing /telemedicine auto-allocate
 * connect flow.
 *
 * Filter + search state is persisted in the URL via TanStack Router
 * useSearch/useNavigate so the view survives refresh and is shareable.
 */
export function TelemedicineDoctorListPage() {
  const t = useT();
  const { actor } = useBackend();
  const navigate = useNavigate();

  const search = useSearch({ strict: false }) as {
    search?: string;
    specialization?: string;
    hospital?: string;
  };

  const searchQuery = typeof search.search === "string" ? search.search : "";
  const specializationFilter =
    typeof search.specialization === "string" ? search.specialization : "";
  const hospitalFilter =
    typeof search.hospital === "string" ? search.hospital : "";

  /* ------------------------------------------------------------------ */
  /* Data                                                               */
  /* ------------------------------------------------------------------ */

  const doctorsQuery = useQuery({
    queryKey: ["telemedicine-doctors"],
    queryFn: async () => {
      if (!actor) return [];
      const result = (await actor.listDoctors()) as Array<{
        id: bigint;
        name: string;
        specialization: string;
        region: string;
        hospitalIds: Array<bigint>;
        hospitalId: bigint;
        branchName?: string;
        verificationStatus: unknown;
      }>;
      return Array.isArray(result) ? result : [];
    },
    enabled: !!actor,
  });

  const hospitalsQuery = useQuery({
    queryKey: ["telemedicine-doctors-hospitals"],
    queryFn: async () => {
      if (!actor) return [];
      const result = (await actor.listHospitals()) as Array<{
        id: bigint;
        name: string;
        region?: string;
      }>;
      return Array.isArray(result) ? result : [];
    },
    enabled: !!actor,
  });

  /* ------------------------------------------------------------------ */
  /* Derived maps + filtered list                                       */
  /* ------------------------------------------------------------------ */

  const hospitalNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of hospitalsQuery.data ?? []) {
      map.set(h.id.toString(), h.name);
    }
    return map;
  }, [hospitalsQuery.data]);

  const verifiedDoctors = useMemo(
    () =>
      (doctorsQuery.data ?? []).filter((d) => isVerified(d.verificationStatus)),
    [doctorsQuery.data],
  );

  const specializations = useMemo(() => {
    const set = new Set<string>();
    for (const d of verifiedDoctors) {
      if (d.specialization) set.add(d.specialization);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [verifiedDoctors]);

  const hospitalOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const d of verifiedDoctors) {
      const ids = Array.isArray(d.hospitalIds) ? d.hospitalIds : [d.hospitalId];
      for (const id of ids) {
        const key = id.toString();
        const name = hospitalNameById.get(key);
        if (name && !seen.has(key)) seen.set(key, name);
      }
    }
    return Array.from(seen.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [verifiedDoctors, hospitalNameById]);

  const resolveHospitalNames = (doctor: {
    hospitalIds: Array<bigint>;
    hospitalId: bigint;
  }): string => {
    const ids = Array.isArray(doctor.hospitalIds)
      ? doctor.hospitalIds
      : [doctor.hospitalId];
    const names: string[] = [];
    for (const id of ids) {
      const name = hospitalNameById.get(id.toString());
      if (name) names.push(name);
    }
    return names.join(", ");
  };

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return verifiedDoctors.filter((d) => {
      if (q && !d.name.toLowerCase().includes(q)) return false;
      if (specializationFilter && d.specialization !== specializationFilter)
        return false;
      if (hospitalFilter) {
        const ids = Array.isArray(d.hospitalIds)
          ? d.hospitalIds
          : [d.hospitalId];
        if (!ids.some((id) => id.toString() === hospitalFilter)) return false;
      }
      return true;
    });
  }, [verifiedDoctors, searchQuery, specializationFilter, hospitalFilter]);

  /* ------------------------------------------------------------------ */
  /* URL state updaters                                                  */
  /* ------------------------------------------------------------------ */

  const updateSearch = (next: {
    search?: string;
    specialization?: string;
    hospital?: string;
  }) => {
    void navigate({
      to: "/telemedicine/doctors",
      search: {
        search: next.search ?? searchQuery,
        specialization: next.specialization ?? specializationFilter,
        hospital: next.hospital ?? hospitalFilter,
      },
      replace: true,
    });
  };

  const onSearchChange = (value: string) => {
    updateSearch({ search: value });
  };

  const onSpecializationChange = (value: string) => {
    updateSearch({ specialization: value });
  };

  const onHospitalChange = (value: string) => {
    updateSearch({ hospital: value });
  };

  const isLoading = doctorsQuery.isLoading || hospitalsQuery.isLoading;

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <BackButton className="mb-6" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div
          className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl"
          data-ocid="telemedicine.doctors.header.icon"
        >
          <Stethoscope className="size-6" />
        </div>
        <h1
          className="font-display text-3xl font-bold tracking-tight text-foreground"
          data-ocid="telemedicine.doctors.title"
        >
          {t("telemedicine.doctors.title")}
        </h1>
        <p
          className="text-muted-foreground mt-1"
          data-ocid="telemedicine.doctors.subtitle"
        >
          {t("telemedicine.doctors.subtitle")}
        </p>
      </motion.header>

      {/* Filters */}
      <div
        className="bg-card border-border mb-8 grid grid-cols-1 gap-3 rounded-lg border p-4 sm:grid-cols-3"
        data-ocid="telemedicine.doctors.filters"
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-foreground text-sm font-medium">
            {t("telemedicine.doctors.searchPlaceholder")}
          </span>
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t("telemedicine.doctors.searchPlaceholder")}
              className="border-border bg-background text-foreground placeholder:text-muted-foreground w-full rounded-md border py-2 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              data-ocid="telemedicine.doctors.search.input"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-foreground text-sm font-medium">
            {t("telemedicine.doctors.filterSpecialization")}
          </span>
          <select
            value={specializationFilter}
            onChange={(e) => onSpecializationChange(e.target.value)}
            className="border-border bg-background text-foreground w-full rounded-md border py-2 px-3 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            data-ocid="telemedicine.doctors.filter.specialization"
          >
            <option value="">
              {t("telemedicine.doctors.allSpecializations")}
            </option>
            {specializations.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-foreground text-sm font-medium">
            {t("telemedicine.doctors.filterHospital")}
          </span>
          <select
            value={hospitalFilter}
            onChange={(e) => onHospitalChange(e.target.value)}
            className="border-border bg-background text-foreground w-full rounded-md border py-2 px-3 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            data-ocid="telemedicine.doctors.filter.hospital"
          >
            <option value="">{t("telemedicine.doctors.allHospitals")}</option>
            {hospitalOptions.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Loading state */}
      {isLoading && (
        <output
          className="bg-card border-border text-muted-foreground flex items-center justify-center rounded-lg border p-10 text-sm"
          data-ocid="telemedicine.doctors.loading"
        >
          {t("telemedicine.doctors.subtitle")}
        </output>
      )}

      {/* Empty state */}
      {!isLoading && filteredDoctors.length === 0 && (
        <output
          className="bg-card border-border flex flex-col items-center gap-3 rounded-lg border p-10 text-center"
          data-ocid="telemedicine.doctors.empty_state"
        >
          <Stethoscope className="text-muted-foreground/50 size-10" />
          <p className="text-muted-foreground text-sm">
            {t("telemedicine.doctors.noResults")}
          </p>
          <Link
            to="/telemedicine"
            className="bg-primary text-primary-foreground inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium hover:opacity-90"
            data-ocid="telemedicine.doctors.empty_state.connect_link"
          >
            <ArrowLeft className="size-4" />
            {t("telemedicine.doctors.useConnectFlow")}
          </Link>
        </output>
      )}

      {/* Doctor grid */}
      {!isLoading && filteredDoctors.length > 0 && (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          data-ocid="telemedicine.doctors.grid"
        >
          {filteredDoctors.map((doctor) => {
            const hospitalNames = resolveHospitalNames(doctor);
            return (
              <article
                key={doctor.id.toString()}
                className="bg-card border-border flex flex-col gap-3 rounded-lg border p-5 shadow-sm"
                data-ocid="telemedicine.doctors.card"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-full">
                      <Stethoscope className="size-5" />
                    </div>
                    <h2
                      className="text-foreground font-display text-lg font-semibold leading-tight"
                      data-ocid="telemedicine.doctors.card.name"
                    >
                      {doctor.name}
                    </h2>
                  </div>
                  <span
                    className="bg-primary/10 text-primary inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium"
                    data-ocid="telemedicine.doctors.card.verified"
                  >
                    <BadgeCheck className="size-3.5" />
                    {t("telemedicine.doctors.verified")}
                  </span>
                </div>

                <dl className="flex flex-col gap-2 text-sm">
                  <div className="flex items-start gap-2">
                    <Stethoscope className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                    <div className="flex flex-col">
                      <dt className="text-muted-foreground text-xs">
                        {t("telemedicine.doctors.specialization")}
                      </dt>
                      <dd
                        className="text-foreground font-medium"
                        data-ocid="telemedicine.doctors.card.specialization"
                      >
                        {doctor.specialization}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Building2 className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                    <div className="flex flex-col">
                      <dt className="text-muted-foreground text-xs">
                        {t("telemedicine.doctors.hospitals")}
                      </dt>
                      <dd
                        className="text-foreground font-medium"
                        data-ocid="telemedicine.doctors.card.hospitals"
                      >
                        {hospitalNames || "—"}
                      </dd>
                    </div>
                  </div>

                  {doctor.branchName && (
                    <div className="flex items-start gap-2">
                      <Building2 className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                      <div className="flex flex-col">
                        <dt className="text-muted-foreground text-xs">
                          {t("telemedicine.doctors.hospitals")}
                        </dt>
                        <dd
                          className="text-foreground font-medium"
                          data-ocid="telemedicine.doctors.card.branch"
                        >
                          {doctor.branchName}
                        </dd>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-2">
                    <MapPin className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                    <div className="flex flex-col">
                      <dt className="text-muted-foreground text-xs">
                        {t("telemedicine.doctors.region")}
                      </dt>
                      <dd
                        className="text-foreground font-medium"
                        data-ocid="telemedicine.doctors.card.region"
                      >
                        {doctor.region}
                      </dd>
                    </div>
                  </div>
                </dl>

                <Link
                  to="/telemedicine"
                  className="bg-primary text-primary-foreground mt-auto inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium hover:opacity-90"
                  data-ocid="telemedicine.doctors.card.connect"
                >
                  {t("telemedicine.doctors.connect")}
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
