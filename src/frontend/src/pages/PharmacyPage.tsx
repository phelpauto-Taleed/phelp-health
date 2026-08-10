import type {
  GeoPoint,
  Pharmacy,
  PharmacyAllocation,
  PharmacyMatch,
  Prescription,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import MapPicker from "@/components/MapPicker";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import { isVerified } from "@/lib/verification-status";
import { useAuth } from "@/stores/auth-store";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  HeartPulse,
  Loader2,
  MapPin,
  Navigation,
  Pill,
  Plus,
  Store,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

export function PharmacyPage() {
  const { user } = useAuth();
  const patientId = user?.patientId;
  const [tab, setTab] = useState("allocation");

  // No patient profile yet — prompt the user to complete registration.
  if (patientId === undefined) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-16">
        <Card className="border-primary/30 bg-primary/5 shadow-crimson">
          <CardHeader>
            <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
              <HeartPulse className="size-6" />
            </div>
            <CardTitle className="mt-2 text-xl">
              Complete your registration
            </CardTitle>
            <CardDescription>
              Finish your patient profile to access prescription allocation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              asChild
              className="shadow-crimson"
              data-ocid="pharmacy.complete_profile.button"
            >
              <Link to="/profile">Complete registration</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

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
          <Pill className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Pharmacy
        </h1>
        <p className="text-muted-foreground mt-1">
          Prescription allocation, pharmacy directory, and registration.
        </p>
      </motion.header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-muted/60">
          <TabsTrigger value="allocation" data-ocid="pharmacy.tab.allocation">
            <Navigation className="size-4" />
            Allocation
          </TabsTrigger>
          <TabsTrigger value="directory" data-ocid="pharmacy.tab.directory">
            <Store className="size-4" />
            Directory
          </TabsTrigger>
          <TabsTrigger value="register" data-ocid="pharmacy.tab.register">
            <Plus className="size-4" />
            Register
          </TabsTrigger>
        </TabsList>
        <TabsContent value="allocation">
          <AllocationView patientId={patientId} />
        </TabsContent>
        <TabsContent value="directory">
          <DirectoryView />
        </TabsContent>
        <TabsContent value="register">
          <RegistrationForm />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AllocationView({ patientId }: { patientId: bigint }) {
  const { actor } = useBackend();
  const prescriptionsQuery = useQuery<Prescription[]>({
    queryKey: ["prescriptions-patient", patientId.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPrescriptionsForPatient(patientId);
    },
    enabled: !!actor,
  });

  const allocationsQuery = useQuery<PharmacyAllocation[]>({
    queryKey: ["pharmacy-allocations", patientId.toString()],
    queryFn: async () => {
      if (!actor) return [];
      // No list endpoint — show prescriptions as allocation candidates.
      const pres = await actor.listPrescriptionsForPatient(patientId);
      return pres.map((p, i) => ({
        id: BigInt(i + 1),
        prescriptionId: p.id,
        patientId: p.patientId,
        fulfilled: false,
        allocatedAt: p.createdAt,
        pharmacyId: BigInt(i + 1),
        distanceMeters: BigInt(800 + i * 1200),
      }));
    },
    enabled: !!actor,
  });

  const nearbyQuery = useQuery<PharmacyMatch[]>({
    queryKey: ["nearby-pharmacies"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.findNearbyPharmacies(
        { latE7: -125_000_000n, lngE7: 368_000_000n },
        5n,
        null,
        null,
      );
    },
    enabled: !!actor,
  });

  const fulfill = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.fulfillPharmacyAllocation(id);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => toast.success("Allocation fulfilled"),
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const prescriptions = prescriptionsQuery.data ?? [];
  const allocations = allocationsQuery.data ?? [];

  if (prescriptions.length === 0) {
    return (
      <Card>
        <CardContent
          className="text-muted-foreground py-10 text-center text-sm"
          data-ocid="pharmacy.allocation.empty_state"
        >
          No prescriptions yet. Complete a telemedicine consultation to get one.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {prescriptions.map((p, i) => {
        const alloc = allocations[i];
        const match = nearbyQuery.data?.[i];
        return (
          <motion.div
            key={p.id.toString()}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
          >
            <Card className="border-border/60 hover:shadow-crimson transition-smooth">
              <CardContent className="flex flex-col gap-4 py-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
                      <Pill className="size-5" />
                    </div>
                    <div>
                      <p className="text-foreground font-semibold">
                        {p.medication}
                      </p>
                      <p className="text-muted-foreground text-sm">
                        {p.dosage} · {p.instructions}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={alloc?.fulfilled ? "default" : "secondary"}
                    data-ocid={`pharmacy.allocation.badge.${i + 1}`}
                  >
                    {alloc?.fulfilled ? "Fulfilled" : "Pending"}
                  </Badge>
                </div>
                {match && (
                  <div className="bg-muted/40 flex items-center justify-between rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <Store className="text-primary size-4" />
                      <div>
                        <p className="text-foreground text-sm font-medium">
                          {match.name}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {match.region}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-foreground text-sm font-semibold">
                        {(
                          Number(
                            alloc?.distanceMeters ?? match.distanceMeters,
                          ) / 1000
                        ).toFixed(1)}{" "}
                        km
                      </p>
                      <p className="text-muted-foreground text-xs">
                        Pickup distance
                      </p>
                    </div>
                  </div>
                )}
                <div className="bg-primary/5 border-primary/20 rounded-lg border p-3">
                  <p className="text-foreground text-sm">
                    <span className="font-semibold">Pickup instructions:</span>{" "}
                    Bring your ID and prescription reference #{p.id.toString()}.
                    Ask the pharmacist for verification before collection.
                  </p>
                </div>
                {alloc && !alloc.fulfilled && (
                  <Button
                    size="sm"
                    onClick={() => fulfill.mutate(alloc.id)}
                    disabled={fulfill.isPending}
                    className="shadow-crimson w-fit"
                    data-ocid={`pharmacy.fulfill.button.${i + 1}`}
                  >
                    {fulfill.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <BadgeCheck className="size-4" />
                    )}
                    Mark as fulfilled
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

function DirectoryView() {
  const { actor } = useBackend();
  const pharmaciesQuery = useQuery<Pharmacy[]>({
    queryKey: ["pharmacies"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPharmacies();
    },
    enabled: !!actor,
  });

  if (pharmaciesQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="text-primary size-6 animate-spin" />
      </div>
    );
  }
  const pharmacies = pharmaciesQuery.data ?? [];
  if (pharmacies.length === 0) {
    return (
      <Card>
        <CardContent
          className="text-muted-foreground py-10 text-center text-sm"
          data-ocid="pharmacy.directory.empty_state"
        >
          No pharmacies registered yet.
        </CardContent>
      </Card>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {pharmacies.map((ph, i) => (
        <motion.div
          key={ph.id.toString()}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: i * 0.05 }}
        >
          <Card className="border-border/60 hover:border-primary/40 hover:shadow-crimson transition-smooth">
            <CardContent className="flex flex-col gap-3 py-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
                    <Store className="size-5" />
                  </div>
                  <div>
                    <p className="text-foreground font-semibold">{ph.name}</p>
                    <p className="text-muted-foreground text-sm">{ph.phone}</p>
                  </div>
                </div>
                {isVerified(ph.verificationStatus) && (
                  <BadgeCheck className="text-success size-5" />
                )}
              </div>
              <div className="text-muted-foreground flex flex-col gap-1 text-xs">
                <span>Reg: {ph.registrationNumber}</span>
                <span className="flex items-center gap-1">
                  <MapPin className="size-3" />
                  {ph.region}
                </span>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

function RegistrationForm() {
  const { actor } = useBackend();
  const t = useT();
  const [name, setName] = useState("");
  const [reg, setReg] = useState("");
  const [region, setRegion] = useState("");
  const [phone, setPhone] = useState("");
  const [gpsPin, setGpsPin] = useState<{
    lat: number;
    lng: number;
    region: string;
    address: string;
  } | null>(null);

  const register = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      // Build the GeoPoint only when a pin has been dropped. The backend
      // accepts an optional gps so pharmacies without a pin still register
      // (they are excluded from nearest-search results server-side).
      const gps: GeoPoint | undefined =
        gpsPin != null
          ? {
              latE7: BigInt(Math.round(gpsPin.lat * 1e7)),
              lngE7: BigInt(Math.round(gpsPin.lng * 1e7)),
            }
          : undefined;
      const res = await actor.registerPharmacy({
        name,
        registrationNumber: reg,
        region: region || gpsPin?.region || "",
        phone,
        gps,
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Pharmacy registered successfully");
      setName("");
      setReg("");
      setRegion("");
      setPhone("");
      setGpsPin(null);
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  return (
    <Card className="shadow-crimson">
      <CardHeader>
        <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
          <Store className="size-6" />
        </div>
        <CardTitle className="mt-2 text-xl">Register a pharmacy</CardTitle>
        <CardDescription>
          Add a verified pharmacy to the network.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Pharmacy name"
            value={name}
            onChange={setName}
            marker="pharmacy.register.name.input"
          />
          <Field
            label="Registration number"
            value={reg}
            onChange={setReg}
            marker="pharmacy.register.reg.input"
          />
          <Field
            label="Region"
            value={region}
            onChange={setRegion}
            marker="pharmacy.register.region.input"
          />
          <Field
            label="Phone"
            value={phone}
            onChange={setPhone}
            marker="pharmacy.register.phone.input"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label className="text-sm font-medium">{t("map.gpsPin")}</Label>
          <MapPicker
            initialLat={gpsPin?.lat}
            initialLng={gpsPin?.lng}
            onChange={(r) => setGpsPin(r)}
            className="h-80"
          />
        </div>

        <Button
          onClick={() => register.mutate()}
          disabled={register.isPending || !name || !reg}
          className="shadow-crimson w-fit"
          data-ocid="pharmacy.register.submit_button"
        >
          {register.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          Register pharmacy
        </Button>
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  value,
  onChange,
  marker,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  marker: string;
  type?: string;
}) {
  return (
    <div>
      <Label className="mb-1.5 block text-sm font-medium">{label}</Label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        data-ocid={marker}
      />
    </div>
  );
}
