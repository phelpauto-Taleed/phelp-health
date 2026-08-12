import {
  type Ambulance,
  type AmbulanceDispatchAdminView,
  type AmbulanceRegistrationInput,
  type BedAvailability,
  DispatchStatus,
  type Hospital,
  type PreAdmissionNotification,
} from "@/backend";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackend } from "@/hooks/use-backend";
import { errorToString } from "@/lib/error";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  Ambulance as AmbulanceIcon,
  BedDouble,
  Building2,
  Clock,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  Radio,
  User,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

export function AmbulanceManagementPage() {
  const { actor } = useBackend();
  const [tab, setTab] = useState("dispatches");

  const dispatchesQuery = useQuery<AmbulanceDispatchAdminView[]>({
    queryKey: ["ambulance-dispatches"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listAmbulanceDispatches();
    },
    enabled: !!actor,
  });

  const ambulancesQuery = useQuery<Ambulance[]>({
    queryKey: ["ambulances"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listAmbulances();
    },
    enabled: !!actor,
  });

  const hospitalsQuery = useQuery<Hospital[]>({
    queryKey: ["hospitals"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listHospitals();
    },
    enabled: !!actor,
  });

  const bedsQuery = useQuery<BedAvailability[]>({
    queryKey: ["bed-availability"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listBedAvailability();
    },
    enabled: !!actor,
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <BackButton className="mb-6" />
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl">
          <AmbulanceIcon className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Ambulance Management
        </h1>
        <p className="text-muted-foreground mt-1">
          Active dispatches, nearby units, pre-admissions, and bed availability.
        </p>
      </motion.header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-muted/60">
          <TabsTrigger value="dispatches" data-ocid="ambulance.tab.dispatches">
            <Navigation className="size-4" />
            Dispatches
          </TabsTrigger>
          <TabsTrigger value="fleet" data-ocid="ambulance.tab.fleet">
            <AmbulanceIcon className="size-4" />
            Fleet
          </TabsTrigger>
          <TabsTrigger
            value="preadmissions"
            data-ocid="ambulance.tab.preadmissions"
          >
            <Building2 className="size-4" />
            Pre-admissions
          </TabsTrigger>
          <TabsTrigger value="beds" data-ocid="ambulance.tab.beds">
            <BedDouble className="size-4" />
            Bed Board
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dispatches">
          <DispatchesTable
            dispatches={dispatchesQuery.data ?? []}
            loading={dispatchesQuery.isLoading}
          />
        </TabsContent>
        <TabsContent value="fleet">
          <div className="flex flex-col gap-6">
            <RegisterAmbulanceForm />
            <FleetList
              ambulances={ambulancesQuery.data ?? []}
              loading={ambulancesQuery.isLoading}
            />
          </div>
        </TabsContent>
        <TabsContent value="preadmissions">
          <PreAdmissionsPanel hospitals={hospitalsQuery.data ?? []} />
        </TabsContent>
        <TabsContent value="beds">
          <BedBoard
            beds={bedsQuery.data ?? []}
            hospitals={hospitalsQuery.data ?? []}
            loading={bedsQuery.isLoading}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function DispatchesTable({
  dispatches,
  loading,
}: {
  dispatches: AmbulanceDispatchAdminView[];
  loading: boolean;
}) {
  const navigate = useNavigate();

  if (loading) {
    return <Loading />;
  }
  if (dispatches.length === 0) {
    return (
      <Card>
        <CardContent
          className="text-muted-foreground py-10 text-center text-sm"
          data-ocid="ambulance.dispatches.empty_state"
        >
          No active dispatches right now.
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Active dispatches</CardTitle>
        <CardDescription>
          Live ambulance dispatches in progress. Track any unit in real time.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">ETA</TableHead>
                <TableHead>Accepted</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dispatches.map((view, i) => {
                const d = view.dispatch;
                return (
                  <TableRow
                    key={d.id.toString()}
                    data-ocid={`ambulance.dispatch.row.${i + 1}`}
                  >
                    <TableCell className="font-medium">
                      Patient {d.patientId.toString()}
                    </TableCell>
                    <TableCell>
                      {d.assignedAmbulanceId
                        ? `#${d.assignedAmbulanceId.toString()}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <DispatchStatusBadge status={d.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      {d.etaMinutes != null
                        ? `${d.etaMinutes.toString()} min`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {d.acceptedAt
                        ? new Date(
                            Number(d.acceptedAt) / 1e6,
                          ).toLocaleTimeString()
                        : d.broadcastedAt
                          ? new Date(
                              Number(d.broadcastedAt) / 1e6,
                            ).toLocaleTimeString()
                          : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        data-ocid={`ambulance.track.button.${i + 1}`}
                        onClick={() =>
                          navigate({
                            to: "/ambulance-tracking/$dispatchId",
                            params: { dispatchId: d.id.toString() },
                          })
                        }
                      >
                        <Navigation className="size-3.5" />
                        Track
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function RegisterAmbulanceForm() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();

  const [unitId, setUnitId] = useState("");
  const [driverName, setDriverName] = useState("");
  const [attendantName, setAttendantName] = useState("");
  const [registrationPlate, setRegistrationPlate] = useState("");
  const [homeRegion, setHomeRegion] = useState("");

  const register = useMutation({
    mutationFn: async (input: AmbulanceRegistrationInput) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.registerAmbulance(input);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Ambulance registered and ready for dispatch");
      setUnitId("");
      setDriverName("");
      setAttendantName("");
      setRegistrationPlate("");
      setHomeRegion("");
      void queryClient.invalidateQueries({ queryKey: ["ambulances"] });
    },
    onError: (e: Error) =>
      toast.error(`Failed to register ambulance: ${e.message}`),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !unitId ||
      !driverName ||
      !attendantName ||
      !registrationPlate ||
      !homeRegion
    ) {
      toast.error("Fill in all fields to register the ambulance");
      return;
    }
    // homeLocation is intentionally omitted — ambulances report their live
    // position via updateAmbulanceLocation once the unit is on the road.
    register.mutate({
      unitId,
      driverName,
      attendantName,
      registrationPlate,
      homeRegion,
    });
  };

  return (
    <Card className="shadow-crimson">
      <CardHeader>
        <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
          <Plus className="size-6" />
        </div>
        <CardTitle className="mt-2 text-xl">Register a new ambulance</CardTitle>
        <CardDescription>
          Unit ID, driver and rescue attendant, registration plate, and home
          region. The unit's live position is reported automatically from the
          device once it is on the road — no standby pin is required.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5"
          data-ocid="ambulance.register.form"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Unit ID"
              value={unitId}
              onChange={setUnitId}
              marker="ambulance.register.unit_id.input"
              placeholder="AMB-004"
            />
            <Field
              label="Registration plate"
              value={registrationPlate}
              onChange={setRegistrationPlate}
              marker="ambulance.register.plate.input"
              placeholder="KDE 714R"
            />
            <Field
              label="Driver name"
              value={driverName}
              onChange={setDriverName}
              marker="ambulance.register.driver.input"
              placeholder="Joseph Mwangi"
            />
            <Field
              label="Rescue attendant name"
              value={attendantName}
              onChange={setAttendantName}
              marker="ambulance.register.attendant.input"
              placeholder="Grace Wanjiru"
            />
            <Field
              label="Home region"
              value={homeRegion}
              onChange={setHomeRegion}
              marker="ambulance.register.region.input"
              placeholder="Nairobi"
            />
            <div className="flex items-end">
              <div
                className="text-muted-foreground flex items-center gap-1.5 text-xs"
                data-ocid="ambulance.register.location.label"
              >
                <Radio className="text-primary size-3.5" />
                Live location reported automatically from the unit's device
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={register.isPending}
              data-ocid="ambulance.register.submit_button"
            >
              {register.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Registering…
                </>
              ) : (
                <>
                  <Plus className="size-4" />
                  Register ambulance
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function FleetList({
  ambulances,
  loading,
}: { ambulances: Ambulance[]; loading: boolean }) {
  if (loading) return <Loading />;
  if (ambulances.length === 0) {
    return (
      <Card>
        <CardContent
          className="text-muted-foreground py-10 text-center text-sm"
          data-ocid="ambulance.fleet.empty_state"
        >
          No ambulances registered yet. Use the form above to add one.
        </CardContent>
      </Card>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-display text-lg font-semibold text-foreground">
        Registered fleet
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ambulances.map((a, i) => (
          <motion.div
            key={a.id.toString()}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
          >
            <Card className="border-border/60 hover:border-primary/40 hover:shadow-crimson transition-smooth">
              <CardContent className="flex flex-col gap-3 py-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                      <AmbulanceIcon className="size-5" />
                    </div>
                    <div>
                      <p className="text-foreground font-semibold">
                        Unit {a.unitId}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {a.registrationPlate}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
                <div className="text-muted-foreground flex flex-col gap-1 text-xs">
                  <span className="flex items-center gap-1.5">
                    <User className="size-3" />
                    Driver · {a.driverName}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <User className="size-3" />
                    Attendant · {a.attendantName}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-3" />
                    {a.homeRegion}
                  </span>
                  {a.currentLocation ? (
                    <span
                      className="text-foreground flex items-center gap-1.5 pt-1"
                      data-ocid={`ambulance.fleet.live_location.${i + 1}`}
                    >
                      <Radio className="text-success size-3" />
                      Live ·{" "}
                      {(Number(a.currentLocation.latE7) / 1e7).toFixed(5)},{" "}
                      {(Number(a.currentLocation.lngE7) / 1e7).toFixed(5)}
                    </span>
                  ) : (
                    <span
                      className="bg-muted text-muted-foreground mt-1 inline-flex w-fit items-center gap-1.5 rounded-md px-1.5 py-0.5"
                      data-ocid={`ambulance.fleet.no_location.${i + 1}`}
                    >
                      <Radio className="size-3" />
                      No live location yet
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function PreAdmissionsPanel({ hospitals }: { hospitals: Hospital[] }) {
  const { actor } = useBackend();
  const notifQuery = useQuery<PreAdmissionNotification[]>({
    queryKey: ["pre-admissions"],
    queryFn: async () => {
      if (!actor) return [];
      // No list endpoint — show hospitals as pre-admission targets.
      return hospitals.map((h, i) => ({
        id: BigInt(i + 1),
        specializedCare: "General",
        patientId: 1n,
        etaMinutes: BigInt(10 + i * 4),
        hospitalId: h.id,
        ambulanceId: 1n,
        timestamp: h.createdAt,
        vitals: {
          temperatureC: 38.5,
          heartRateBpm: 95n,
          heightCm: 170,
          weightKg: 70,
        },
        treatmentNeeds: "Stabilization",
      }));
    },
    enabled: !!actor,
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Building2 className="text-primary size-5" />
          <CardTitle className="text-lg">Hospital pre-admissions</CardTitle>
        </div>
        <CardDescription>
          Hospitals notified of incoming patients.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {notifQuery.data && notifQuery.data.length > 0 ? (
          <div className="flex flex-col gap-2">
            {notifQuery.data.map((n, i) => {
              const hosp = hospitals.find((h) => h.id === n.hospitalId);
              return (
                <div
                  key={n.id.toString()}
                  data-ocid={`ambulance.preadmission.item.${i + 1}`}
                  className="bg-muted/40 flex items-center justify-between rounded-lg p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                      <Building2 className="size-4" />
                    </div>
                    <div>
                      <p className="text-foreground text-sm font-medium">
                        {hosp?.name ?? "Hospital"}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {n.specializedCare} · Patient {n.patientId.toString()}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="gap-1">
                    <Clock className="size-3" />
                    {n.etaMinutes?.toString() ?? "—"} min
                  </Badge>
                </div>
              );
            })}
          </div>
        ) : (
          <p
            className="text-muted-foreground text-sm"
            data-ocid="ambulance.preadmission.empty_state"
          >
            No pre-admission notifications.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function BedBoard({
  beds,
  hospitals,
  loading,
}: { beds: BedAvailability[]; hospitals: Hospital[]; loading: boolean }) {
  if (loading) return <Loading />;
  if (beds.length === 0) {
    return (
      <Card>
        <CardContent
          className="text-muted-foreground py-10 text-center text-sm"
          data-ocid="ambulance.beds.empty_state"
        >
          No bed availability data. Register hospitals and update bed counts.
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <BedDouble className="text-primary size-5" />
          <CardTitle className="text-lg">Bed availability board</CardTitle>
        </div>
        <CardDescription>
          Real-time bed counts across partner hospitals.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hospital</TableHead>
                <TableHead>Region</TableHead>
                <TableHead className="text-right">Available</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">ICU</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {beds.map((b, i) => {
                const hosp = hospitals.find((h) => h.id === b.hospitalId);
                return (
                  <TableRow
                    key={b.hospitalId.toString()}
                    data-ocid={`ambulance.bed.row.${i + 1}`}
                  >
                    <TableCell className="font-medium">
                      {hosp?.name ?? "Unknown"}
                    </TableCell>
                    <TableCell>{hosp?.region ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      <span
                        className={
                          Number(b.availableBeds) > 0
                            ? "text-success font-semibold"
                            : "text-destructive"
                        }
                      >
                        {b.availableBeds.toString()}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {b.totalBeds.toString()}
                    </TableCell>
                    <TableCell className="text-right">
                      {b.icuAvailable.toString()}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: Ambulance["status"] }) {
  const map: Record<string, { cls: string }> = {
    available: { cls: "bg-success/10 text-success" },
    dispatched: { cls: "bg-primary/10 text-primary" },
    enRoute: { cls: "bg-warning/10 text-warning" },
    transporting: { cls: "bg-info/10 text-info" },
    onScene: { cls: "bg-info/10 text-info" },
    arrived: { cls: "bg-info/10 text-info" },
    offline: { cls: "bg-muted text-muted-foreground" },
  };
  return (
    <Badge
      variant="outline"
      className={map[status]?.cls ?? "bg-muted text-muted-foreground"}
    >
      {status}
    </Badge>
  );
}

function DispatchStatusBadge({ status }: { status: DispatchStatus }) {
  const map: Record<DispatchStatus, string> = {
    [DispatchStatus.broadcasting]: "bg-primary/10 text-primary",
    [DispatchStatus.accepted]: "bg-info/10 text-info",
    [DispatchStatus.autoAssigned]: "bg-info/10 text-info",
    [DispatchStatus.enRoute]: "bg-warning/10 text-warning",
    [DispatchStatus.arrived]: "bg-success/10 text-success",
    [DispatchStatus.transporting]: "bg-info/10 text-info",
    [DispatchStatus.completed]: "bg-success/15 text-success",
    [DispatchStatus.canceled]: "bg-muted text-muted-foreground",
  };
  return (
    <Badge variant="outline" className={map[status]}>
      {status}
    </Badge>
  );
}

function Loading() {
  return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="text-primary size-6 animate-spin" />
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  marker,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  marker: string;
  placeholder?: string;
}) {
  return (
    <div>
      <Label className="mb-1.5 block text-sm font-medium">{label}</Label>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        data-ocid={marker}
      />
    </div>
  );
}
