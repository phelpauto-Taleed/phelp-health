import {
  type BranchEntry,
  HealthcareRole,
  HieEnvironment,
  type Hospital,
  type ProviderRegistrationInput,
  ProviderType,
} from "@/backend";
import MapPicker from "@/components/MapPicker";
import { EmpanelmentBadge } from "@/components/sha/EmpanelmentBadge";
import { FacilityLevelBadge } from "@/components/sha/FacilityLevelBadge";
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
import { useLookupFacilityByMfl } from "@/hooks/use-facility-onboarding";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import { getProviderDashboardRoute, useAuthStore } from "@/stores/auth-store";
import { asNewFeatures } from "@/types/new-features";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  Ambulance as AmbulanceIcon,
  ArrowLeft,
  Building2,
  ChevronDown,
  Loader2,
  MapPin,
  MessageSquare,
  Pill,
  Plus,
  Stethoscope,
  Trash2,
  WandSparkles,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

type FacilityLevel = "Level 2" | "Level 3" | "Level 4" | "Level 5" | "Level 6";

const FACILITY_LEVELS: FacilityLevel[] = [
  "Level 2",
  "Level 3",
  "Level 4",
  "Level 5",
  "Level 6",
];

type ProviderFormValues = {
  name: string;
  regNumber: string;
  region: string;
  address: string;
  phone: string;
  specialization: string;
  bedInventory: string;
  vehicleCount: string;
  vehicleType: string;
  kmhflCode: string;
  facilityLevel: FacilityLevel | "";
  // GPS pin is captured by the MapPicker, not by react-hook-form fields. The
  // pin is optional — providers without a pin still register successfully but
  // are excluded from nearest-search results until they add one.
  gpsLat: number | null;
  gpsLng: number | null;
};

interface ProviderTypeOption {
  type: ProviderType;
  icon: typeof Stethoscope;
  labelKey:
    | "register.provider.type.doctor"
    | "register.provider.type.pharmacy"
    | "register.provider.type.hospital"
    | "register.provider.type.ambulance";
  marker: string;
}

const providerTypeOptions: ProviderTypeOption[] = [
  {
    type: ProviderType.doctor,
    icon: Stethoscope,
    labelKey: "register.provider.type.doctor",
    marker: "register.provider.type.card.1",
  },
  {
    type: ProviderType.pharmacy,
    icon: Pill,
    labelKey: "register.provider.type.pharmacy",
    marker: "register.provider.type.card.2",
  },
  {
    type: ProviderType.hospital,
    icon: Building2,
    labelKey: "register.provider.type.hospital",
    marker: "register.provider.type.card.3",
  },
  {
    type: ProviderType.ambulance,
    icon: AmbulanceIcon,
    labelKey: "register.provider.type.ambulance",
    marker: "register.provider.type.card.4",
  },
];

/**
 * Provider types that require a static GPS pin.
 * Doctors are located via their hospital; ambulances use live device location
 * captured after registration, so neither requires a pin at registration time.
 */
const GPS_REQUIRED_TYPES: ProviderType[] = [
  ProviderType.hospital,
  ProviderType.pharmacy,
];

/**
 * Private Diani-area facility metadata used ONLY for context-aware
 * auto-suggestion inside the registration form. This data is never exposed as
 * a reusable public action — there is no button, no global hook, and no
 * backend seed. The admin's own keystrokes in the name / region / KMHFL
 * fields trigger an inline suggestion the admin can accept or override;
 * nothing is committed without the admin's explicit confirmation.
 *
 * Cues are matched case-insensitively against substrings the admin types:
 *   - facility name containing "diani"
 *   - sub-county / county / town cues: "kwale", "ukunda", "msambweni"
 *   - KMHFL code prefix: "2535" (covers 25357 main + 25356 clinic)
 */
interface DianiFacilityCue {
  name: string;
  kmhflCode: string;
  facilityLevel: FacilityLevel;
  region: string;
  regNumber: string;
  gpsLat: number;
  gpsLng: number;
  /** Short label shown in the inline suggestion card. */
  summary: string;
}

const DIANI_FACILITY_CUES: DianiFacilityCue[] = [
  {
    name: "Diani Beach Hospital",
    kmhflCode: "25357",
    facilityLevel: "Level 4",
    region: "Ukunda, Kwale County, Msambweni Sub-county",
    regNumber: "KMPDC/PR/24082",
    gpsLat: -4.2864,
    gpsLng: 39.5665,
    summary: "KMHFL 25357, Level 4, Ukunda/Kwale",
  },
  {
    name: "Diani Beach Hospital (Ukunda Clinic)",
    kmhflCode: "25356",
    facilityLevel: "Level 2",
    region: "Ukunda ward, Kwale County, Msambweni Sub-county",
    regNumber: "",
    gpsLat: -4.2864,
    gpsLng: 39.5665,
    summary: "KMHFL 25356, Level 2, Ukunda ward",
  },
];

/**
 * Private Diani-area doctor metadata used ONLY for context-aware auto-suggestion
 * inside the doctor registration form. Surfaced as an inline suggestion when the
 * admin types a Diani-affiliated hospital name or selects a Diani hospital from
 * the directory. Never exposed as a public action; the admin must explicitly
 * accept the suggestion to pre-fill the form.
 */
interface DianiDoctorCue {
  name: string;
  registrationNumber: string;
  specialization: string;
  region: string;
  hospitalName: string;
  branchName: string;
  shaPuid: string;
  /** Short label shown in the inline suggestion card. */
  summary: string;
  /** Optional second hospital attachment (matched by name from the directory). */
  additionalHospitalName?: string;
  additionalBranchName?: string;
}

const DIANI_DOCTOR_CUES: DianiDoctorCue[] = [
  {
    name: "Dr. Amani Wanjiru",
    registrationNumber: "KMPDC/PR/38192",
    specialization: "General Practitioner",
    region: "Ukunda, Kwale County",
    hospitalName: "Diani Beach Hospital",
    branchName: "Main",
    shaPuid: "SHA-PUID-DR-AMANI-001",
    summary: "GP, Diani Main — KMPDC/PR/38192",
  },
  {
    name: "Dr. Mwende Karimi",
    registrationNumber: "KMPDC/PR/44571",
    specialization: "Pediatrician",
    region: "Ukunda ward, Kwale County",
    hospitalName: "Diani Beach Hospital (Ukunda Clinic)",
    branchName: "Ukunda Clinic",
    shaPuid: "SHA-PUID-DR-MWENDE-002",
    summary: "Pediatrician, Ukunda Clinic — KMPDC/PR/44571",
  },
  {
    name: "Dr. Otieno Ochieng",
    registrationNumber: "KMPDC/PR/29384",
    specialization: "Cardiologist",
    region: "Ukunda, Kwale County",
    hospitalName: "Diani Beach Hospital",
    branchName: "Main",
    shaPuid: "SHA-PUID-DR-OTIENO-003",
    summary: "Cardiologist, Multi-hospital — KMPDC/PR/29384",
    additionalHospitalName: "Diani Beach Hospital (Ukunda Clinic)",
    additionalBranchName: "Ukunda Clinic",
  },
];

/** Location cues that, when present in admin-typed text, mark it as Diani-area. */
const DIANI_LOCATION_CUES = ["diani", "ukunda", "kwale", "msambweni"] as const;

/** KMHFL code prefix shared by the two known Diani facilities. */
const DIANI_KMHFL_PREFIX = "2535";

/**
 * Returns the first Diani facility cue whose metadata matches the admin's
 * current input. A cue matches when ANY of these hold:
 *   - the typed facility name contains a Diani location cue AND the cue's
 *     name shares a significant token with the typed name (e.g. "beach",
 *     "hospital", "clinic"), so generic "Kwale Clinic" does not falsely match
 *     "Diani Beach Hospital";
 *   - the typed KMHFL code starts with the Diani prefix AND exactly equals the
 *     cue's KMHFL code (so 25357 resolves to the main hospital, 25356 to the
 *     clinic, and 25350 resolves to nothing);
 *   - the typed region contains a Diani location cue AND the typed name is
 *     empty or contains "beach"/"hospital"/"clinic".
 *
 * Returns null when no cue matches, so the caller renders no suggestion.
 */
function matchDianiFacilityCue(input: {
  name: string;
  region: string;
  kmhflCode: string;
}): DianiFacilityCue | null {
  const name = input.name.trim().toLowerCase();
  const region = input.region.trim().toLowerCase();
  const kmhfl = input.kmhflCode.trim();

  const nameHasDianiCue = DIANI_LOCATION_CUES.some((c) => name.includes(c));
  const regionHasDianiCue = DIANI_LOCATION_CUES.some((c) => region.includes(c));
  const kmhflHasDianiPrefix =
    kmhfl.length >= DIANI_KMHFL_PREFIX.length &&
    kmhfl.startsWith(DIANI_KMHFL_PREFIX);

  // Need at least one Diani signal to even consider a match.
  if (!nameHasDianiCue && !regionHasDianiCue && !kmhflHasDianiPrefix) {
    return null;
  }

  for (const cue of DIANI_FACILITY_CUES) {
    // Exact KMHFL match always wins — most specific signal.
    if (kmhfl && kmhfl === cue.kmhflCode) return cue;

    // Name contains a Diani cue AND shares a significant token with the cue
    // name (avoid matching "Kwale Clinic" against "Diani Beach Hospital").
    if (nameHasDianiCue) {
      const cueNameTokens = cue.name.toLowerCase().split(/\s+/);
      const significantTokens = cueNameTokens.filter(
        (tok) => tok.length > 3 && !DIANI_LOCATION_CUES.includes(tok as never),
      );
      const sharesToken = significantTokens.some((tok) => name.includes(tok));
      if (sharesToken) return cue;
    }

    // Region contains a Diani cue AND name is empty or generic facility word.
    if (regionHasDianiCue) {
      const genericFacilityWords = ["beach", "hospital", "clinic", "health"];
      const nameIsGenericOrEmpty =
        name === "" || genericFacilityWords.some((w) => name.includes(w));
      if (nameIsGenericOrEmpty) return cue;
    }
  }
  return null;
}

/**
 * Returns Diani doctor cues whose affiliated hospital matches the admin's
 * current doctor-form context. A cue matches when the selected hospital's name
 * (from the directory) equals the cue's hospitalName, OR the typed doctor
 * name / region contains a Diani location cue. Returns up to 3 cues; the
 * caller renders them as inline suggestions the admin can accept.
 */
function matchDianiDoctorCues(input: {
  selectedHospitalName: string;
  doctorName: string;
  region: string;
}): DianiDoctorCue[] {
  const hospitalName = input.selectedHospitalName.trim().toLowerCase();
  const doctorName = input.doctorName.trim().toLowerCase();
  const region = input.region.trim().toLowerCase();

  const doctorHasDianiCue = DIANI_LOCATION_CUES.some((c) =>
    doctorName.includes(c),
  );
  const regionHasDianiCue = DIANI_LOCATION_CUES.some((c) => region.includes(c));

  return DIANI_DOCTOR_CUES.filter((cue) => {
    const cueHospital = cue.hospitalName.toLowerCase();
    if (hospitalName && cueHospital === hospitalName) return true;
    if (doctorHasDianiCue || regionHasDianiCue) {
      // When the admin typed a Diani cue, surface cues whose hospital name
      // contains "diani" so the suggestion is plausibly relevant.
      return cueHospital.includes("diani");
    }
    return false;
  });
}

export function RegisterProviderPage() {
  const t = useT();
  const { actor, isFetching } = useBackend();
  const navigate = useNavigate();
  const setPendingProviderType = useAuthStore((s) => s.setPendingProviderType);
  const [selectedType, setSelectedType] = useState<ProviderType | null>(null);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);

  // Doctor: selected hospital + branch
  const [doctorHospitalId, setDoctorHospitalId] = useState<string>("");
  const [doctorBranchName, setDoctorBranchName] = useState<string>("");
  // Doctor: SHA-PUID (Social Health Authority Person Unique ID). Not part of
  // ProviderFormValues because it is doctor-specific; kept in a separate state.
  const [shaPuid, setShaPuid] = useState<string>("");

  // Hospital: dynamic branch list. branchIds holds a stable unique id per slot
  // so React keys stay stable across keystrokes (value-derived keys remount
  // the input on every char) and across add/remove (index-derived keys shift
  // when a middle branch is removed, detaching state from the wrong row).
  const branchIdRef = useRef(0);
  const makeBranchId = () => ++branchIdRef.current;
  const [hospitalBranches, setHospitalBranches] = useState<string[]>([""]);
  const [branchIds, setBranchIds] = useState<number[]>([makeBranchId()]);

  // Doctor: additional hospital attachments (multi-hospital registration).
  // Each attachment is {id, hospitalId, branchName}. The id is a stable unique
  // key from a counter ref so React keys stay stable across keystrokes and
  // add/remove (value-derived keys remount inputs on every char; index-derived
  // keys shift when a middle row is removed, detaching state from the wrong
  // row). Mirrors the branchIds pattern above.
  interface AdditionalHospital {
    id: number;
    hospitalId: string;
    branchName: string;
  }
  const additionalHospitalIdRef = useRef(0);
  const makeAdditionalHospitalId = useCallback(
    () => ++additionalHospitalIdRef.current,
    [],
  );
  const [additionalHospitals, setAdditionalHospitals] = useState<
    AdditionalHospital[]
  >([]);
  // Pending inputs for the "add additional hospital" row.
  const [pendingHospitalId, setPendingHospitalId] = useState<string>("");
  const [pendingBranchName, setPendingBranchName] = useState<string>("");

  // KMHFL lookup: resolved facility metadata from the KMHFL registry. The
  // form is blocked from submission until lookup resolves to a valid result.
  const [kmhflResolved, setKmhflResolved] = useState(false);
  const [kmhflError, setKmhflError] = useState<string | null>(null);
  const lookup = useLookupFacilityByMfl();

  // Context-aware Diani auto-suggestion state. The suggestion is derived from
  // the admin's own keystrokes in the registration form fields — never from a
  // standalone button. `dismissedCueKeys` tracks cues the admin has explicitly
  // dismissed so the same suggestion does not re-appear on every keystroke
  // until the underlying input changes meaningfully.
  const [facilityCue, setFacilityCue] = useState<DianiFacilityCue | null>(null);
  const [dismissedFacilityCueKey, setDismissedFacilityCueKey] = useState<
    string | null
  >(null);
  const [doctorCues, setDoctorCues] = useState<DianiDoctorCue[]>([]);
  const [dismissedDoctorCueKeys, setDismissedDoctorCueKeys] = useState<
    string[]
  >([]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
    reset,
  } = useForm<ProviderFormValues>({
    defaultValues: {
      gpsLat: null,
      gpsLng: null,
      kmhflCode: "",
      facilityLevel: "",
    },
  });

  // Fetch hospitals for the doctor's hospital selector + branch selector.
  const hospitalsQuery = useQuery<Hospital[]>({
    queryKey: ["hospitals"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listHospitals();
    },
    enabled: !!actor && !isFetching && selectedType === ProviderType.doctor,
  });

  const hospitals = hospitalsQuery.data ?? [];
  const selectedHospital = hospitals.find(
    (h) => h.id.toString() === doctorHospitalId,
  );
  const selectedHospitalBranches = selectedHospital?.branches ?? [];

  const registerProvider = useMutation<
    bigint,
    Error,
    ProviderRegistrationInput
  >({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.registerProvider(input);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: (_providerId, variables) => {
      useAuthStore.getState().setUser({
        principal: useAuthStore.getState().user?.principal ?? "unknown",
        role: HealthcareRole.doctor,
        name: variables.name,
        registrationRole: "serviceProvider",
        providerType: selectedType ?? undefined,
      });
      toast.success(
        t("register.provider.successToast")
          .replace("{name}", variables.name.trim())
          .replace("{phone}", (variables.phone ?? "").trim()),
      );
      navigate({
        to: getProviderDashboardRoute(selectedType) ?? "/register/provider",
      });
    },
    onError: (e) => toast.error(`Registration failed: ${e.message}`),
  });

  const onSubmit = async (values: ProviderFormValues) => {
    setDuplicateError(null);
    if (!selectedType) {
      toast.error("Please select a provider type");
      return;
    }

    // KMHFL code is required (SHA/DHA compliance), but a failed or unresolved
    // lookup must NOT block submission — the user can type facility name,
    // select level, and enter region manually and proceed. We only surface
    // the inline kmhflError notice; the form stays submittable.
    if (!values.kmhflCode?.trim()) {
      setKmhflError(t("register.provider.kmhflRequired"));
      toast.error(t("register.provider.kmhflRequired"));
      return;
    }
    if (!values.facilityLevel) {
      toast.error(t("register.provider.facilityLevelRequired"));
      return;
    }

    // Duplicate phone/ID check before registration
    if (actor && values.phone) {
      setIsCheckingDuplicate(true);
      try {
        const newActor = asNewFeatures(actor);
        const dupRes = await newActor.checkProviderRegistrationDuplicates(
          values.phone,
          values.regNumber,
        );
        if (dupRes.__kind__ === "duplicate") {
          setDuplicateError(
            "This phone number/ID already exists. Please contact admin via chat for assistance.",
          );
          setIsCheckingDuplicate(false);
          return;
        }
      } catch {
        // If duplicate check fails, proceed with registration — backend will reject if truly duplicate
      }
      setIsCheckingDuplicate(false);
    }

    const input: ProviderRegistrationInput = {
      providerType: selectedType,
      name: values.name,
      regNumber: values.regNumber,
      region: values.region,
      branches: [],
      ...(values.phone ? { phone: values.phone } : {}),
    };

    // GPS pin: optional for hospital and pharmacy. The MapPicker populates
    // gpsLat/gpsLng (null when no pin is dropped). When present, build the
    // GeoPoint; when absent, leave gpsPin unset so the provider still registers
    // but is excluded from nearest-search results until they add a pin.
    // Ambulances omit the pin entirely — their live location is captured from
    // the device after registration.
    if (GPS_REQUIRED_TYPES.includes(selectedType)) {
      const lat = values.gpsLat;
      const lng = values.gpsLng;
      if (lat != null && lng != null) {
        input.gpsPin = {
          latE7: BigInt(Math.round(lat * 1e7)),
          lngE7: BigInt(Math.round(lng * 1e7)),
        };
      }
    }

    if (selectedType === ProviderType.doctor) {
      if (!doctorHospitalId) {
        toast.error("Please select an affiliated hospital");
        return;
      }
      // Multi-hospital doctor registration: when the doctor has attached one
      // or more additional hospitals, call registerDoctor (which returns a
      // Doctor with per-hospital pending verification) instead of the legacy
      // registerProvider path. When additionalHospitals is empty, fall through
      // to the single-hospital registerProvider path below for backward
      // compatibility.
      if (additionalHospitals.length > 0) {
        try {
          if (!actor) throw new Error("Backend not ready");
          const doctorInput = {
            name: values.name,
            registrationNumber: values.regNumber,
            hospitalId: BigInt(doctorHospitalId),
            ...(doctorBranchName && doctorBranchName !== "__none__"
              ? { branchName: doctorBranchName }
              : {}),
            region: values.region,
            specialization: values.specialization,
            ...(shaPuid ? { shaPuid } : {}),
            additionalHospitals: additionalHospitals.map((h) => ({
              hospitalId: BigInt(h.hospitalId),
              ...(h.branchName ? { branchName: h.branchName } : {}),
            })),
          };
          const res = await actor.registerDoctor(doctorInput);
          if (res.__kind__ === "err") {
            throw new Error(errorToString(res.err));
          }
          useAuthStore.getState().setUser({
            principal: useAuthStore.getState().user?.principal ?? "unknown",
            role: HealthcareRole.doctor,
            name: values.name,
            registrationRole: "serviceProvider",
            providerType: selectedType,
          });
          toast.success(
            t("register.provider.successToast")
              .replace("{name}", values.name.trim())
              .replace("{phone}", (values.phone ?? "").trim()),
          );
          navigate({
            to: getProviderDashboardRoute(selectedType) ?? "/register/provider",
          });
          return;
        } catch (e) {
          toast.error(`Registration failed: ${(e as Error).message}`);
          return;
        }
      }
      input.hospitalId = BigInt(doctorHospitalId);
      if (doctorBranchName && doctorBranchName !== "__none__") {
        input.branchName = doctorBranchName;
      }
      input.specialization = values.specialization;
    }

    if (selectedType === ProviderType.hospital) {
      const branches: BranchEntry[] = hospitalBranches
        .map((b) => b.trim())
        .filter((b) => b.length > 0)
        .map((b, i) => ({
          name: b,
          sortOrder: BigInt(i),
          isMainBranch: i === 0,
        }));
      input.branches = branches;
      if (values.bedInventory) {
        input.bedInventory = BigInt(values.bedInventory);
      }
    }

    if (selectedType === ProviderType.ambulance) {
      if (values.vehicleCount) {
        input.vehicleCount = BigInt(values.vehicleCount);
      }
      if (values.vehicleType) {
        input.vehicleType = values.vehicleType;
      }
    }

    registerProvider.mutate(input);
  };

  const handleSelectType = (type: ProviderType) => {
    setSelectedType(type);
    setPendingProviderType(type);
    reset();
    setDoctorHospitalId("");
    setDoctorBranchName("");
    setShaPuid("");
    setHospitalBranches([""]);
    setBranchIds([makeBranchId()]);
    setAdditionalHospitals([]);
    setPendingHospitalId("");
    setPendingBranchName("");
  };

  const handleBack = () => {
    if (selectedType) {
      setSelectedType(null);
      setPendingProviderType(null);
      reset();
      setDoctorHospitalId("");
      setDoctorBranchName("");
      setShaPuid("");
      setHospitalBranches([""]);
      setBranchIds([makeBranchId()]);
      setAdditionalHospitals([]);
      setPendingHospitalId("");
      setPendingBranchName("");
    } else {
      navigate({ to: "/register" });
    }
  };

  const addBranch = () => {
    setHospitalBranches((prev) => [...prev, ""]);
    setBranchIds((prev) => [...prev, makeBranchId()]);
  };
  const removeBranch = (index: number) => {
    setHospitalBranches((prev) =>
      prev.length === 1 ? prev : prev.filter((_, i) => i !== index),
    );
    setBranchIds((prev) =>
      prev.length === 1 ? prev : prev.filter((_, i) => i !== index),
    );
  };
  const updateBranch = (index: number, value: string) =>
    setHospitalBranches((prev) =>
      prev.map((b, i) => (i === index ? value : b)),
    );

  const showGps =
    selectedType !== null && GPS_REQUIRED_TYPES.includes(selectedType);
  const showAmbulanceLiveNote = selectedType === ProviderType.ambulance;

  // Watch gpsLat/gpsLng so the MapPicker pin stays in sync with the form state.
  const watchedLat = watch("gpsLat");
  const watchedLng = watch("gpsLng");

  // MapPicker -> form: store the numeric pin (or null when cleared), and keep
  // region + address auto-filled from the reverse-geocode result.
  const handleMapChange = useCallback(
    (result: { lat: number; lng: number; region: string; address: string }) => {
      setValue("gpsLat", result.lat, { shouldValidate: true });
      setValue("gpsLng", result.lng, { shouldValidate: true });
      if (result.region) setValue("region", result.region);
      if (result.address) setValue("address", result.address);
    },
    [setValue],
  );

  // Derive numeric initial coords for the map (guard 0 as valid).
  const mapInitialLat =
    watchedLat != null && !Number.isNaN(watchedLat) ? watchedLat : undefined;
  const mapInitialLng =
    watchedLng != null && !Number.isNaN(watchedLng) ? watchedLng : undefined;

  // KMHFL lookup: fire the registry mutation on demand. On success, auto-fill
  // facility name, level, and region from the FacilityRegistryLookup result
  // and mark the form as resolved. On error, surface a blocking error.
  const handleKmhflLookup = useCallback(async () => {
    const code = (getValues("kmhflCode") ?? "").trim();
    if (!code) {
      setKmhflResolved(false);
      setKmhflError(null);
      return;
    }
    setKmhflError(null);
    try {
      const result = await lookup.mutateAsync({
        environment: HieEnvironment.production,
        mflCode: code,
      });
      if (result) {
        if (result.facilityName) setValue("name", result.facilityName);
        if (result.facilityLevel) {
          const matched = FACILITY_LEVELS.find(
            (l) =>
              l.toLowerCase() === String(result.facilityLevel).toLowerCase(),
          );
          if (matched) setValue("facilityLevel", matched);
        }
        if (result.region) setValue("region", result.region);
        setKmhflResolved(true);
        setKmhflError(null);
      } else {
        // Lookup returned no match — non-blocking. Surface the manual-fallback
        // notice so the user knows they can still submit by entering fields
        // manually. Submission is NOT gated on kmhflResolved.
        setKmhflResolved(false);
        setKmhflError(t("register.provider.kmhflLookupFailedManual"));
      }
    } catch {
      // Lookup threw — non-blocking. Surface the manual-fallback notice.
      setKmhflResolved(false);
      setKmhflError(t("register.provider.kmhflLookupFailedManual"));
    }
  }, [getValues, lookup, setValue, t]);

  // Apply a recognised Diani facility cue to the form on the admin's explicit
  // acceptance. Pre-fills name, KMHFL code, facility level, region, KMPDC reg
  // number, and GPS coordinates so the MapPicker drops the pin for
  // Diani/Ukunda. Does NOT touch KMHFL lookup state — the applied cue is
  // treated as manually entered data, so submission stays decoupled from
  // lookup resolution. The admin can still edit any field after applying.
  const applyDianiFacilityCue = useCallback(
    (cue: DianiFacilityCue) => {
      setValue("name", cue.name, { shouldValidate: true });
      setValue("kmhflCode", cue.kmhflCode, { shouldValidate: true });
      setValue("facilityLevel", cue.facilityLevel, {
        shouldValidate: true,
      });
      setValue("region", cue.region, { shouldValidate: true });
      setValue("regNumber", cue.regNumber, { shouldValidate: true });
      setValue("gpsLat", cue.gpsLat, { shouldValidate: true });
      setValue("gpsLng", cue.gpsLng, { shouldValidate: true });
      // Clear any prior KMHFL lookup state — the applied cue is manual data,
      // not a registry resolution. Submission is not gated on kmhflResolved.
      setKmhflResolved(false);
      setKmhflError(null);
      // Dismiss the cue so it does not re-appear immediately after applying
      // (the matched fields now equal the cue's values, which would re-match).
      setDismissedFacilityCueKey(cue.kmhflCode);
      setFacilityCue(null);
      toast.success(t("register.provider.suggestion.appliedFacility"));
    },
    [setValue, t],
  );

  const dismissFacilityCue = useCallback((cue: DianiFacilityCue) => {
    setDismissedFacilityCueKey(cue.kmhflCode);
    setFacilityCue(null);
  }, []);

  // Apply a recognised Diani doctor cue to the form on the admin's explicit
  // acceptance. Pre-fills name, KMPDC reg number, specialization, region, and
  // SHA-PUID. Matches the cue's hospitalName against the hospital directory to
  // set doctorHospitalId. For cues with additionalHospitalName (e.g. Dr.
  // Otieno's multi-hospital attachment), also appends a second hospital to
  // additionalHospitals via makeAdditionalHospitalId(). Does NOT auto-submit —
  // only pre-fills. The admin can still edit any field after applying.
  const applyDianiDoctorCue = useCallback(
    (cue: DianiDoctorCue) => {
      setValue("name", cue.name, { shouldValidate: true });
      setValue("regNumber", cue.registrationNumber, {
        shouldValidate: true,
      });
      setValue("specialization", cue.specialization, {
        shouldValidate: true,
      });
      setValue("region", cue.region, { shouldValidate: true });
      setShaPuid(cue.shaPuid);

      // Reset additional hospitals before applying the cue so applying a
      // different cue does not accumulate stale attachments.
      setAdditionalHospitals([]);

      const primary = hospitals.find((h) => h.name === cue.hospitalName);
      if (primary) {
        setDoctorHospitalId(primary.id.toString());
        setDoctorBranchName(cue.branchName || "");
      } else {
        setDoctorHospitalId("");
        setDoctorBranchName("");
      }

      if (cue.additionalHospitalName) {
        const additional = hospitals.find(
          (h) => h.name === cue.additionalHospitalName,
        );
        if (additional) {
          setAdditionalHospitals([
            {
              id: makeAdditionalHospitalId(),
              hospitalId: additional.id.toString(),
              branchName: cue.additionalBranchName || "",
            },
          ]);
        }
      }

      setPendingHospitalId("");
      setPendingBranchName("");
      // Dismiss this cue so it does not re-appear immediately after applying.
      setDismissedDoctorCueKeys((prev) =>
        prev.includes(cue.registrationNumber)
          ? prev
          : [...prev, cue.registrationNumber],
      );
      setDoctorCues((prev) =>
        prev.filter((c) => c.registrationNumber !== cue.registrationNumber),
      );
      toast.success(t("register.provider.suggestion.appliedDoctor"));
    },
    [hospitals, setValue, t, makeAdditionalHospitalId],
  );

  const dismissDoctorCue = useCallback((cue: DianiDoctorCue) => {
    setDismissedDoctorCueKeys((prev) =>
      prev.includes(cue.registrationNumber)
        ? prev
        : [...prev, cue.registrationNumber],
    );
    setDoctorCues((prev) =>
      prev.filter((c) => c.registrationNumber !== cue.registrationNumber),
    );
  }, []);

  const kmhflLookupData = lookup.data;

  // Context-aware Diani facility auto-suggestion. Watches the hospital form's
  // name / region / kmhflCode fields and, when the admin's input matches a
  // known Diani facility cue, surfaces it as an inline suggestion. Cues the
  // admin has explicitly dismissed are not re-surfaced until the underlying
  // input changes meaningfully (the dismissed key no longer matches the
  // currently-matched cue). Only runs on the hospital tab.
  const watchedName = watch("name");
  const watchedRegion = watch("region");
  const watchedKmhfl = watch("kmhflCode");
  useEffect(() => {
    if (selectedType !== ProviderType.hospital) {
      setFacilityCue(null);
      return;
    }
    const matched = matchDianiFacilityCue({
      name: watchedName ?? "",
      region: watchedRegion ?? "",
      kmhflCode: watchedKmhfl ?? "",
    });
    if (!matched) {
      setFacilityCue(null);
      return;
    }
    // Skip if the admin already dismissed this exact cue.
    if (dismissedFacilityCueKey === matched.kmhflCode) {
      return;
    }
    setFacilityCue(matched);
  }, [
    selectedType,
    watchedName,
    watchedRegion,
    watchedKmhfl,
    dismissedFacilityCueKey,
  ]);

  // Context-aware Diani doctor auto-suggestion. Watches the doctor form's
  // selected hospital (id + resolved name from the directory), doctor name,
  // and region. When the admin's input matches one or more Diani doctor cues,
  // surfaces them as inline suggestions. Cues the admin has explicitly
  // dismissed are filtered out. Only runs on the doctor tab. Reuses the same
  // watchedName / watchedRegion values as the facility effect (the two tabs
  // are mutually exclusive, so there is no cross-contamination).
  const selectedHospitalName = selectedHospital?.name ?? "";
  useEffect(() => {
    if (selectedType !== ProviderType.doctor) {
      setDoctorCues([]);
      return;
    }
    const matched = matchDianiDoctorCues({
      selectedHospitalName,
      doctorName: watchedName ?? "",
      region: watchedRegion ?? "",
    });
    const filtered = matched.filter(
      (c) => !dismissedDoctorCueKeys.includes(c.registrationNumber),
    );
    setDoctorCues(filtered);
  }, [
    selectedType,
    selectedHospitalName,
    watchedName,
    watchedRegion,
    dismissedDoctorCueKeys,
  ]);

  return (
    <div className="bg-gradient-subtle flex min-h-svh items-center justify-center px-6 pt-16 pb-40">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-2xl"
      >
        <Card className="bg-gateway-card border-gateway shadow-gateway border">
          <CardHeader>
            <div className="bg-provider-soft text-provider border-provider flex size-12 items-center justify-center rounded-xl border">
              <Stethoscope className="size-6" />
            </div>
            <CardTitle className="mt-3 text-2xl">
              {t("register.provider.formTitle")}
            </CardTitle>
            <CardDescription className="leading-relaxed">
              {t("register.provider.formDesc")}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            {!selectedType ? (
              <div className="flex flex-col gap-4">
                <Label className="text-sm font-medium">
                  {t("register.provider.type")}
                </Label>
                <div className="grid gap-4 sm:grid-cols-2">
                  {providerTypeOptions.map((opt, i) => {
                    const Icon = opt.icon;
                    return (
                      <motion.button
                        key={opt.type}
                        type="button"
                        data-ocid={opt.marker}
                        onClick={() => handleSelectType(opt.type)}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: i * 0.08 }}
                        className="bg-provider-soft border-border hover:border-provider hover:shadow-crimson flex items-center gap-3 rounded-xl border p-4 text-left transition-smooth hover:-translate-y-0.5"
                      >
                        <div className="bg-gateway-card text-provider border-provider flex size-11 shrink-0 items-center justify-center rounded-lg border">
                          <Icon className="size-5" />
                        </div>
                        <span className="text-sm font-semibold text-foreground">
                          {t(opt.labelKey)}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="flex flex-col gap-5"
                noValidate
              >
                <div className="bg-provider-soft text-provider border-provider flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium">
                  {(() => {
                    const opt = providerTypeOptions.find(
                      (o) => o.type === selectedType,
                    );
                    const Icon = opt?.icon ?? Stethoscope;
                    return <Icon className="size-4" />;
                  })()}
                  {t(
                    providerTypeOptions.find((o) => o.type === selectedType)
                      ?.labelKey ?? "register.provider.type.doctor",
                  )}
                </div>

                {selectedType === ProviderType.hospital && facilityCue && (
                  <section
                    className="border-provider/40 bg-provider-soft flex flex-col gap-3 rounded-xl border px-4 py-3.5"
                    data-ocid="register.provider.suggestion.facility.card"
                    aria-label={t("register.provider.suggestion.title")}
                  >
                    <div className="flex items-start gap-2.5">
                      <WandSparkles className="text-provider mt-0.5 size-4 shrink-0" />
                      <div className="flex flex-1 flex-col gap-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {t("register.provider.suggestion.facilityMatch")}
                          </span>
                          <span className="border-provider/40 text-provider rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide">
                            {t("register.provider.suggestion.title")}
                          </span>
                        </div>
                        <p className="text-muted-foreground text-xs leading-relaxed">
                          {t("register.provider.suggestion.facilityMatchDesc")}
                        </p>
                        <p className="text-foreground text-xs font-medium">
                          {facilityCue.name} — {facilityCue.summary}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:bg-provider-soft/60 -m-1 size-7"
                        onClick={() => dismissFacilityCue(facilityCue)}
                        aria-label={t("register.provider.suggestion.dismiss")}
                        data-ocid="register.provider.suggestion.facility.dismiss_button"
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => applyDianiFacilityCue(facilityCue)}
                        className="border-provider/40 hover:bg-provider-soft"
                        data-ocid="register.provider.suggestion.facility.accept_button"
                      >
                        <WandSparkles className="text-provider size-3.5 shrink-0" />
                        {t("register.provider.suggestion.acceptFacility")}
                      </Button>
                    </div>
                  </section>
                )}

                {selectedType === ProviderType.doctor &&
                  doctorCues.length > 0 && (
                    <section
                      className="border-provider/40 bg-provider-soft flex flex-col gap-3 rounded-xl border px-4 py-3.5"
                      data-ocid="register.provider.suggestion.doctor.card"
                      aria-label={t("register.provider.suggestion.doctorMatch")}
                    >
                      <div className="flex items-start gap-2.5">
                        <WandSparkles className="text-provider mt-0.5 size-4 shrink-0" />
                        <div className="flex flex-1 flex-col gap-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-foreground">
                              {t("register.provider.suggestion.doctorMatch")}
                            </span>
                          </div>
                          <p className="text-muted-foreground text-xs leading-relaxed">
                            {t("register.provider.suggestion.doctorMatchDesc")}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        {doctorCues.map((cue) => (
                          <div
                            key={cue.registrationNumber}
                            className="border-provider/30 bg-provider-soft/40 flex flex-col gap-2 rounded-lg border px-3 py-2.5"
                            data-ocid="register.provider.suggestion.doctor.row"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-sm font-medium text-foreground">
                                  {cue.name}
                                </span>
                                <span className="text-muted-foreground text-xs">
                                  {cue.summary}
                                </span>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="text-muted-foreground hover:bg-provider-soft/60 -m-1 size-7"
                                onClick={() => dismissDoctorCue(cue)}
                                aria-label={t(
                                  "register.provider.suggestion.dismiss",
                                )}
                                data-ocid="register.provider.suggestion.doctor.dismiss_button"
                              >
                                <X className="size-4" />
                              </Button>
                            </div>
                            <div className="flex justify-end">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => applyDianiDoctorCue(cue)}
                                className="border-provider/40 hover:bg-provider-soft"
                                data-ocid="register.provider.suggestion.doctor.accept_button"
                              >
                                <WandSparkles className="text-provider size-3.5 shrink-0" />
                                {t("register.provider.suggestion.acceptDoctor")}
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                {duplicateError && (
                  <div
                    className="border-destructive/40 bg-destructive/10 flex flex-col gap-3 rounded-lg border px-4 py-3"
                    data-ocid="register.provider.duplicate.error_state"
                    role="alert"
                  >
                    <p className="text-destructive text-sm leading-relaxed">
                      {duplicateError}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="self-start"
                      onClick={() =>
                        navigate({
                          to: "/signin",
                          search: { returnTo: "/register/provider" },
                        })
                      }
                      data-ocid="register.provider.contact_admin_chat.button"
                    >
                      <MessageSquare className="size-4" />
                      Contact admin via chat
                    </Button>
                  </div>
                )}

                <Field
                  id="provider-name"
                  label={t("register.provider.name")}
                  placeholder="Nairobi Care Clinic"
                  error={errors.name?.message}
                  {...register("name", {
                    required: "Name is required",
                  })}
                />
                <Field
                  id="provider-reg"
                  label={t("register.provider.regNumber")}
                  placeholder="KMPDB/PR/12345"
                  error={errors.regNumber?.message}
                  {...register("regNumber", {
                    required: "Registration number is required",
                  })}
                />
                {selectedType === ProviderType.hospital && (
                  <p
                    className="text-muted-foreground -mt-3 text-xs leading-relaxed"
                    data-ocid="register.provider.reg.helper"
                  >
                    {t("register.provider.regNumberHelper")}
                  </p>
                )}
                <Field
                  id="provider-region"
                  label={t("register.provider.region")}
                  placeholder="Nairobi"
                  error={errors.region?.message}
                  {...register("region", {
                    required: "Region is required",
                  })}
                />

                {/* KMHFL Code lookup — resolves facility name, level, and
                    region from the KMHFL registry. Submission is blocked
                    until this resolves to a valid lookup. */}
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="provider-kmhfl"
                    className="block text-sm font-medium"
                  >
                    {t("register.provider.kmhflCode")}{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="provider-kmhfl"
                      type="text"
                      placeholder={t("register.provider.kmhflPlaceholder")}
                      aria-label={t("register.provider.kmhflCode")}
                      data-ocid="register.provider.kmhfl.input"
                      aria-invalid={kmhflError ? true : undefined}
                      {...register("kmhflCode", {
                        required: t("register.provider.kmhflRequired"),
                      })}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleKmhflLookup}
                      disabled={lookup.isPending}
                      className="shrink-0"
                      data-ocid="register.provider.kmhfl.lookup_button"
                    >
                      {lookup.isPending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Building2 className="size-4" />
                      )}
                      {t("register.provider.kmhflLookupPending")}
                    </Button>
                  </div>
                  {kmhflError && (
                    <output
                      className="border-provider/30 bg-provider-soft/40 flex items-start gap-2 rounded-lg border px-3 py-2.5"
                      data-ocid="register.provider.kmhfl.notice"
                    >
                      <p className="text-foreground text-xs leading-relaxed">
                        {kmhflError}
                      </p>
                    </output>
                  )}
                  {kmhflResolved && kmhflLookupData && (
                    <div
                      className="border-success/30 bg-success/10 flex flex-col gap-1.5 rounded-lg border px-3 py-2.5"
                      data-ocid="register.provider.kmhfl.resolved"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-foreground">
                          {kmhflLookupData.facilityName ?? "—"}
                        </span>
                        {kmhflLookupData.facilityLevel && (
                          <FacilityLevelBadge
                            level={String(kmhflLookupData.facilityLevel)}
                          />
                        )}
                        {kmhflLookupData.region && (
                          <span className="text-xs text-muted-foreground">
                            {kmhflLookupData.region}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Facility Level — required selector (Level 2–6). */}
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="provider-facility-level"
                    className="block text-sm font-medium"
                  >
                    {t("register.provider.facilityLevel")}{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={watch("facilityLevel") || ""}
                    onValueChange={(v) =>
                      setValue("facilityLevel", v as FacilityLevel, {
                        shouldValidate: true,
                      })
                    }
                  >
                    <SelectTrigger
                      id="provider-facility-level"
                      className="w-full"
                      data-ocid="register.provider.facility_level.select"
                      aria-label={t("register.provider.facilityLevel")}
                    >
                      <SelectValue
                        placeholder={t(
                          "register.provider.facilityLevelPlaceholder",
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {FACILITY_LEVELS.map((lvl) => (
                        <SelectItem key={lvl} value={lvl}>
                          {lvl}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!watch("facilityLevel") && (
                    <p
                      className="text-destructive text-xs"
                      data-ocid="register.provider.facility_level.error"
                    >
                      {t("register.provider.facilityLevelRequired")}
                    </p>
                  )}
                </div>

                {selectedType === ProviderType.doctor && (
                  <>
                    <Field
                      id="provider-specialization"
                      label={t("register.provider.specialization")}
                      placeholder="Cardiology"
                      {...register("specialization")}
                    />
                    <div>
                      <Label
                        htmlFor="provider-hospital"
                        className="mb-1.5 block text-sm font-medium"
                      >
                        {t("register.provider.hospital")}
                      </Label>
                      <Select
                        value={doctorHospitalId}
                        onValueChange={(v) => {
                          setDoctorHospitalId(v);
                          setDoctorBranchName("");
                        }}
                      >
                        <SelectTrigger
                          id="provider-hospital"
                          className="w-full"
                          data-ocid="register.provider.hospital.select"
                          aria-label={t("register.provider.hospital")}
                        >
                          <SelectValue
                            placeholder={t(
                              "register.provider.hospitalPlaceholder",
                            )}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {hospitalsQuery.isLoading && (
                            <SelectItem value="__loading__" disabled>
                              <Loader2 className="size-4 animate-spin" />
                              {t("common.loading")}
                            </SelectItem>
                          )}
                          {!hospitalsQuery.isLoading &&
                            hospitals.length === 0 && (
                              <SelectItem value="__empty__" disabled>
                                No hospitals registered
                              </SelectItem>
                            )}
                          {hospitals.map((h) => (
                            <SelectItem
                              key={h.id.toString()}
                              value={h.id.toString()}
                            >
                              {h.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {doctorHospitalId &&
                      selectedHospitalBranches.length > 0 && (
                        <div>
                          <Label
                            htmlFor="provider-branch"
                            className="mb-1.5 block text-sm font-medium"
                          >
                            {t("register.provider.branch")}{" "}
                            <span className="text-muted-foreground text-xs">
                              ({t("register.provider.branchOptional")})
                            </span>
                          </Label>
                          <Select
                            value={doctorBranchName || "__none__"}
                            onValueChange={(v) => setDoctorBranchName(v)}
                          >
                            <SelectTrigger
                              id="provider-branch"
                              className="w-full"
                              data-ocid="register.provider.branch.select"
                              aria-label={t("register.provider.branch")}
                            >
                              <SelectValue
                                placeholder={t(
                                  "register.provider.branchPlaceholder",
                                )}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__">
                                {t("register.provider.noBranch")}
                              </SelectItem>
                              {selectedHospitalBranches.map((b, i) => (
                                <SelectItem
                                  key={`${b.name}-${i}`}
                                  value={b.name}
                                >
                                  {b.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                    {/* Multi-hospital registration: doctors can attach one or
                        more additional hospitals. Each attachment starts in
                        pending verification per attached hospital. The
                        primary hospital above is excluded from the additional
                        hospital dropdown to avoid duplicates. */}
                    <div
                      className="border-border flex flex-col gap-2.5 rounded-xl border border-dashed px-4 py-3.5"
                      data-ocid="register.provider.additional_hospitals.section"
                    >
                      <div>
                        <Label className="block text-sm font-medium">
                          {t("register.provider.additionalHospitals")}
                        </Label>
                        <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">
                          {t("register.provider.additionalHospitalsDesc")}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                        <div className="flex-1">
                          <Label
                            htmlFor="provider-additional-hospital"
                            className="mb-1.5 block text-xs font-medium"
                          >
                            {t("register.provider.hospital")}
                          </Label>
                          <Select
                            value={pendingHospitalId}
                            onValueChange={(v) => setPendingHospitalId(v)}
                          >
                            <SelectTrigger
                              id="provider-additional-hospital"
                              className="w-full"
                              data-ocid="register.provider.additional_hospital.select"
                              aria-label={t("register.provider.hospital")}
                            >
                              <SelectValue
                                placeholder={t(
                                  "register.provider.hospitalPlaceholder",
                                )}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {hospitals
                                .filter(
                                  (h) => h.id.toString() !== doctorHospitalId,
                                )
                                .map((h) => (
                                  <SelectItem
                                    key={h.id.toString()}
                                    value={h.id.toString()}
                                  >
                                    {h.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex-1">
                          <Label
                            htmlFor="provider-additional-branch"
                            className="mb-1.5 block text-xs font-medium"
                          >
                            {t("register.provider.additionalHospitalBranch")}{" "}
                            <span className="text-muted-foreground text-[10px]">
                              ({t("register.provider.branchOptional")})
                            </span>
                          </Label>
                          <Input
                            id="provider-additional-branch"
                            type="text"
                            value={pendingBranchName}
                            onChange={(e) =>
                              setPendingBranchName(e.target.value)
                            }
                            placeholder={t(
                              "register.provider.branchNamePlaceholder",
                            )}
                            aria-label={t(
                              "register.provider.additionalHospitalBranch",
                            )}
                            data-ocid="register.provider.additional_branch.input"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (!pendingHospitalId) return;
                            setAdditionalHospitals((prev) => [
                              ...prev,
                              {
                                id: makeAdditionalHospitalId(),
                                hospitalId: pendingHospitalId,
                                branchName: pendingBranchName.trim(),
                              },
                            ]);
                            setPendingHospitalId("");
                            setPendingBranchName("");
                          }}
                          disabled={!pendingHospitalId}
                          className="shrink-0"
                          data-ocid="register.provider.add_additional_hospital.button"
                        >
                          <Plus className="size-4" />
                          {t("register.provider.addAdditionalHospital")}
                        </Button>
                      </div>
                      {additionalHospitals.length === 0 ? (
                        <output
                          className="text-muted-foreground text-xs leading-relaxed"
                          data-ocid="register.provider.additional_hospitals.empty"
                        >
                          {t("register.provider.additionalHospitalEmpty")}
                        </output>
                      ) : (
                        <div className="flex flex-col gap-2">
                          {additionalHospitals.map((h) => {
                            const hosp = hospitals.find(
                              (x) => x.id.toString() === h.hospitalId,
                            );
                            return (
                              <div
                                key={h.id}
                                className="border-border bg-provider-soft/30 flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                                data-ocid="register.provider.additional_hospital.row"
                              >
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-sm font-medium text-foreground">
                                    {hosp?.name ?? h.hospitalId}
                                  </span>
                                  {h.branchName && (
                                    <span className="text-muted-foreground text-xs">
                                      {h.branchName}
                                    </span>
                                  )}
                                </div>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() =>
                                    setAdditionalHospitals((prev) =>
                                      prev.filter((x) => x.id !== h.id),
                                    )
                                  }
                                  aria-label={t(
                                    "register.provider.removeAdditionalHospital",
                                  )}
                                  data-ocid="register.provider.remove_additional_hospital.button"
                                >
                                  <Trash2 className="size-4" />
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {selectedType === ProviderType.hospital && (
                  <>
                    <Field
                      id="provider-beds"
                      label={t("register.provider.bedInventory")}
                      placeholder="120"
                      type="number"
                      {...register("bedInventory")}
                    />
                    <div className="flex flex-col gap-2">
                      <div>
                        <Label className="block text-sm font-medium">
                          {t("register.provider.branches")}
                        </Label>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                          {t("register.provider.branchesDesc")}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2">
                        {hospitalBranches.map((branch, i) => (
                          <div
                            key={`branch-${branchIds[i]}`}
                            className="flex items-center gap-2"
                          >
                            <Input
                              id={`provider-branch-${i}`}
                              type="text"
                              value={branch}
                              onChange={(e) => updateBranch(i, e.target.value)}
                              placeholder={t(
                                "register.provider.branchNamePlaceholder",
                              )}
                              aria-label={`${t("register.provider.branch")} ${i + 1}`}
                              data-ocid={`register.provider.branch.input.${i + 1}`}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => removeBranch(i)}
                              disabled={hospitalBranches.length === 1}
                              aria-label={t("register.provider.removeBranch")}
                              data-ocid={`register.provider.remove_branch.${i + 1}`}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addBranch}
                        className="self-start"
                        data-ocid="register.provider.add_branch.button"
                      >
                        <Plus className="size-4" />
                        {t("register.provider.addBranch")}
                      </Button>
                    </div>
                  </>
                )}

                {selectedType === ProviderType.ambulance && (
                  <>
                    <Field
                      id="provider-vehicle-count"
                      label={t("register.provider.vehicleCount")}
                      placeholder="5"
                      type="number"
                      {...register("vehicleCount")}
                    />
                    <Field
                      id="provider-vehicle-type"
                      label={t("register.provider.vehicleType")}
                      placeholder="Type B Ambulance"
                      {...register("vehicleType")}
                    />
                  </>
                )}

                <Field
                  id="provider-phone"
                  label={t("register.provider.phone")}
                  placeholder="+254 712 345 678"
                  type="tel"
                  {...register("phone")}
                />

                {showGps && (
                  <div className="flex flex-col gap-3">
                    <Label className="block text-sm font-medium">
                      <MapPin className="text-provider mr-1 inline size-3.5" />
                      {t("map.gpsPin")}
                    </Label>
                    <MapPicker
                      initialLat={mapInitialLat}
                      initialLng={mapInitialLng}
                      onChange={handleMapChange}
                    />
                    <Field
                      id="provider-address"
                      label={t("map.addressAutofilled")}
                      placeholder="Auto-filled from map"
                      data-ocid="register.provider.address.input"
                      {...register("address")}
                    />
                  </div>
                )}

                {showAmbulanceLiveNote && (
                  <div
                    className="bg-provider-soft border-provider flex items-start gap-2.5 rounded-lg border px-3.5 py-3"
                    data-ocid="register.provider.ambulance_live_location_note"
                  >
                    <MapPin className="text-provider mt-0.5 size-4 shrink-0" />
                    <p className="text-sm leading-relaxed text-foreground">
                      {t("register.provider.ambulanceLiveLocationNote")}
                    </p>
                  </div>
                )}

                <div
                  className="flex items-center justify-center gap-1 pt-1 text-xs text-muted-foreground sm:hidden"
                  data-ocid="register.provider.scroll_cue"
                >
                  <ChevronDown className="size-3 animate-bounce" />
                  {t("register.common.scrollForSubmit")}
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleBack}
                    data-ocid="register.provider.back_button"
                  >
                    <ArrowLeft className="size-4" />
                    {t("register.back")}
                  </Button>
                  <Button
                    type="submit"
                    disabled={
                      registerProvider.isPending ||
                      isCheckingDuplicate ||
                      lookup.isPending
                    }
                    className="shadow-crimson"
                    data-ocid="register.provider.submit_button"
                  >
                    {registerProvider.isPending || isCheckingDuplicate ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Stethoscope className="size-4" />
                    )}
                    {t("register.provider.submit")}
                  </Button>
                </div>
              </form>
            )}

            {!selectedType && (
              <div className="flex justify-start">
                <Button
                  variant="outline"
                  onClick={() => navigate({ to: "/register" })}
                  data-ocid="register.provider.back_button"
                >
                  <ArrowLeft className="size-4" />
                  {t("register.back")}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
}

function Field({ id, label, error, ...props }: FieldProps) {
  return (
    <div>
      <Label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </Label>
      <Input
        id={id}
        data-ocid={`register.provider.${id.replace("provider-", "")}.input`}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      {error && (
        <p
          className="text-destructive mt-1.5 text-xs"
          data-ocid={`register.provider.${id.replace("provider-", "")}.field_error`}
        >
          {error}
        </p>
      )}
    </div>
  );
}
