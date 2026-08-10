import type { Doctor, Hospital } from "@/backend";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBackend } from "@/hooks/use-backend";
import { errorToString } from "@/lib/error";
import {
  VerificationStatus,
  type VerificationStatusValue,
  isVerified,
} from "@/lib/verification-status";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  Building2,
  Loader2,
  MapPin,
  Plus,
  Stethoscope,
  UserPlus,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export function DoctorDirectoryPage() {
  const { actor } = useBackend();
  const doctorsQuery = useQuery<Doctor[]>({
    queryKey: ["doctors"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listDoctors();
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

  if (doctorsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="text-primary size-6 animate-spin" />
      </div>
    );
  }

  const doctors = doctorsQuery.data ?? [];
  const hospitals = hospitalsQuery.data ?? [];
  const hospitalMap = new Map<string, Hospital>();
  for (const h of hospitals) {
    hospitalMap.set(h.id.toString(), h);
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
          <Stethoscope className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Doctor Directory
        </h1>
        <p className="text-muted-foreground mt-1">
          Verified clinicians and registration for new practitioners.
        </p>
      </motion.header>

      <div className="flex flex-col gap-8">
        <section>
          <h2 className="font-display text-xl font-semibold text-foreground mb-4">
            Registered doctors
          </h2>
          {doctors.length === 0 ? (
            <Card>
              <CardContent
                className="text-muted-foreground py-12 text-center"
                data-ocid="doctors.empty_state"
              >
                <Stethoscope className="mx-auto mb-3 size-10 opacity-40" />
                No doctors registered yet.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {doctors.map((d, i) => (
                <DoctorCard
                  key={d.id.toString()}
                  doctor={d}
                  index={i}
                  hospitalMap={hospitalMap}
                />
              ))}
            </div>
          )}
        </section>

        <RegistrationForm hospitals={hospitals} />
      </div>
    </div>
  );
}

function DoctorCard({
  doctor: d,
  index,
  hospitalMap,
}: {
  doctor: Doctor;
  index: number;
  hospitalMap: Map<string, Hospital>;
}) {
  const { actor } = useBackend();
  const verify = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.verifyDoctor(d.id);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => toast.success("Doctor verified"),
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const statusVariant = (s: VerificationStatusValue) =>
    isVerified(s)
      ? "default"
      : s === VerificationStatus.pending
        ? "secondary"
        : "outline";

  const hospital = hospitalMap.get(d.hospitalId.toString());
  const hospitalName = hospital?.name ?? "Unaffiliated";
  const branchLabel = d.branchName ?? "Main branch";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Card className="border-border/60 hover:shadow-crimson transition-smooth">
        <CardContent className="flex flex-col gap-3 py-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
                <Stethoscope className="size-5" />
              </div>
              <div>
                <p className="text-foreground font-semibold">{d.name}</p>
                <p className="text-muted-foreground text-sm">
                  {d.specialization}
                </p>
              </div>
            </div>
            {isVerified(d.verificationStatus) ? (
              <BadgeCheck className="text-success size-5" />
            ) : (
              <Badge
                variant={statusVariant(d.verificationStatus)}
                data-ocid={`doctors.status.badge.${index + 1}`}
              >
                {d.verificationStatus}
              </Badge>
            )}
          </div>
          <div className="text-muted-foreground flex flex-col gap-1.5 text-xs">
            <span className="flex items-center gap-1.5">
              <BadgeCheck className="size-3" /> Reg: {d.registrationNumber}
            </span>
            <span className="flex items-center gap-1.5">
              <Building2 className="size-3" /> {hospitalName}
            </span>
            <span className="flex items-center gap-1.5">
              <Building2 className="size-3" /> Branch: {branchLabel}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3" /> {d.region}
            </span>
          </div>
          {!isVerified(d.verificationStatus) && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => verify.mutate()}
              disabled={verify.isPending}
              className="w-fit"
              data-ocid={`doctors.verify_button.${index + 1}`}
            >
              {verify.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <BadgeCheck className="size-4" />
              )}
              Verify
            </Button>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function RegistrationForm({ hospitals }: { hospitals: Hospital[] }) {
  const { actor } = useBackend();
  const [name, setName] = useState("");
  const [reg, setReg] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [hospitalId, setHospitalId] = useState<string>("");
  const [branchName, setBranchName] = useState<string>("");
  const [region, setRegion] = useState("");

  const selectedHospital = useMemo(
    () => hospitals.find((h) => h.id.toString() === hospitalId),
    [hospitals, hospitalId],
  );
  const branches = selectedHospital?.branches ?? [];

  const register = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.registerDoctor({
        name,
        registrationNumber: reg,
        specialization,
        hospitalId: BigInt(hospitalId),
        branchName: branchName ? branchName : undefined,
        region,
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Doctor registered — pending verification");
      setName("");
      setReg("");
      setSpecialization("");
      setHospitalId("");
      setBranchName("");
      setRegion("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  return (
    <section>
      <h2 className="font-display text-xl font-semibold text-foreground mb-4">
        Register a doctor
      </h2>
      <Card className="shadow-crimson">
        <CardHeader>
          <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
            <UserPlus className="size-6" />
          </div>
          <CardTitle className="mt-2 text-xl">
            New practitioner registration
          </CardTitle>
          <CardDescription>
            Certificate number, affiliated hospital and branch, and region.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Full name"
              value={name}
              onChange={setName}
              marker="doctors.register.name.input"
            />
            <Field
              label="Certificate of Registration No."
              value={reg}
              onChange={setReg}
              marker="doctors.register.reg.input"
            />
            <Field
              label="Specialization"
              value={specialization}
              onChange={setSpecialization}
              marker="doctors.register.specialization.input"
            />
            <Field
              label="Region"
              value={region}
              onChange={setRegion}
              marker="doctors.register.region.input"
            />
            <div>
              <Label className="mb-1.5 block text-sm font-medium">
                Affiliated hospital
              </Label>
              <Select
                value={hospitalId}
                onValueChange={(v) => {
                  setHospitalId(v);
                  setBranchName("");
                }}
              >
                <SelectTrigger
                  className="w-full"
                  data-ocid="doctors.register.hospital.select"
                >
                  <SelectValue placeholder="Select a hospital" />
                </SelectTrigger>
                <SelectContent>
                  {hospitals.map((h) => (
                    <SelectItem
                      key={h.id.toString()}
                      value={h.id.toString()}
                      data-ocid={`doctors.register.hospital.item.${h.id}`}
                    >
                      {h.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block text-sm font-medium">Branch</Label>
              <Select
                value={branchName}
                onValueChange={setBranchName}
                disabled={branches.length === 0}
              >
                <SelectTrigger
                  className="w-full"
                  data-ocid="doctors.register.branch.select"
                >
                  <SelectValue
                    placeholder={
                      branches.length === 0
                        ? selectedHospital
                          ? "No branches — main only"
                          : "Select a hospital first"
                        : "Select a branch"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((b, i) => (
                    <SelectItem
                      key={`${b.name}-${i}`}
                      value={b.name}
                      data-ocid={`doctors.register.branch.item.${i + 1}`}
                    >
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            onClick={() => register.mutate()}
            disabled={register.isPending || !name || !reg || !hospitalId}
            className="shadow-crimson w-fit"
            data-ocid="doctors.register.submit_button"
          >
            {register.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            Register doctor
          </Button>
        </CardContent>
      </Card>
    </section>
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
