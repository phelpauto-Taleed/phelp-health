/**
 * DoctorWorkspacePage — the clinical & auxiliary suite's SOAP authoring +
 * FHIR claim workspace for attending doctors.
 *
 * Layout: three columns —
 *   LEFT   patient queue (4 workspace tabs: inpatients / telemedicine /
 *          emergency / labRadiologyReview)
 *   CENTER SOAP editor (subjective / objective / assessment + ICD-11 tagging /
 *          plan + SHA intervention codes + e-prescription + aux requisitions)
 *   RIGHT  FHIR R4 bundle preview + submission (FhirSubmitPanel) and a
 *          consultation timeline.
 *
 * Backend contract (DoctorWorkspaceActor in types/new-features.ts):
 *   listDoctorWorkspaceQueue(doctorId) -> DoctorWorkspaceQueue
 *   getSoapNote(soapNoteId:number) -> SoapNote | null
 *   createSoapNote(SoapNoteInput) -> Result<SoapNote>
 *   updateSoapNote(soapNoteId:number, SoapNoteUpdateInput) -> Result<SoapNote>
 *   signSoapNote(soapNoteId:number, name, role) -> Result<SoapNote>
 *
 * Type shapes (per new-features.ts):
 *   SoapSections = { subjective, objective, assessment:Icd11DiagnosisTag[],
 *     plan:{ interventionCodes:ShaInterventionCodeSelection[],
 *            ePrescriptions:EPrescription[] } }
 *   Icd11DiagnosisTag = { code, display }
 *   ShaInterventionCodeSelection = { code, display }
 *   EPrescription = { drug, dose, route, frequency, duration,
 *     shaInterventionCode: string|null }
 *   DoctorWorkspaceQueueItem = { kind, status, referenceId, patientId,
 *     patientName, hospitalId, hospitalName, priority, summary, timestamp }
 *   Result<T> = { ok:true; value:T } | { ok:false; error:string }
 *   getSoapNote returns SoapNote | null (NOT wrapped in Result)
 *   soapNoteId is number, NOT string
 *
 * Bilingual EN/SW: keys present in the i18n TranslationKey union are resolved
 * via useT(); keys not yet in the dictionary fall back to the bilingual STR
 * map below (same pattern as FhirSubmitPanel). Clinical Crimson theme
 * preserved via the existing design tokens.
 */
import { FhirSubmitPanel } from "@/components/FhirSubmitPanel";
import { useBackend } from "@/hooks/use-backend";
import { useIcd11Search, useInterventionCodes } from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import { useAuthStore } from "@/stores/auth-store";
import { useI18nStore } from "@/stores/i18n-store";
import {
  type DoctorWorkspaceActor,
  type DoctorWorkspaceQueue,
  type DoctorWorkspaceQueueItem,
  type EPrescription,
  type Icd11DiagnosisTag,
  type Result,
  type ShaInterventionCodeSelection,
  type SignatureRole,
  type SoapNote,
  type SoapNoteInput,
  type SoapNoteStatus,
  type SoapNoteUpdateInput,
  type SoapSections,
  type WorkspaceItemStatus,
  type WorkspaceQueueKind,
  asDoctorWorkspace,
} from "@/types/new-features";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Brain,
  ClipboardList,
  FileText,
  FlaskConical,
  Loader2,
  PenLine,
  Pill,
  Plus,
  Save,
  ScanLine,
  Send,
  Signature,
  Stethoscope,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type QueueTab = WorkspaceQueueKind;

interface AuxRequisition {
  id: string;
  kind: "ct" | "mri" | "xray" | "pathology";
  label: string;
  icon: typeof ScanLine;
}

const AUX_REQUISITIONS: AuxRequisition[] = [
  { id: "ct", kind: "ct", label: "CT Scan", icon: ScanLine },
  { id: "mri", kind: "mri", label: "MRI", icon: Brain },
  { id: "xray", kind: "xray", label: "X-Ray", icon: FileText },
  {
    id: "pathology",
    kind: "pathology",
    label: "Pathology",
    icon: FlaskConical,
  },
];

const EMPTY_SECTIONS: SoapSections = {
  subjective: "",
  objective: "",
  assessment: [],
  plan: {
    interventionCodes: [],
    ePrescriptions: [],
  },
};

const EMPTY_RX: EPrescription = {
  drug: "",
  dose: "",
  route: "",
  frequency: "",
  duration: "",
  shaInterventionCode: null,
};

/* ------------------------------------------------------------------ */
/* Bilingual fallback strings (keys not in TranslationKey union)       */
/* ------------------------------------------------------------------ */

type L = "english" | "swahili";

const STR = {
  queueTitle: { english: "Patient Queue", swahili: "Foleni ya Wagonjwa" },
  queueError: {
    english: "Failed to load the queue.",
    swahili: "Imeshindwa kupakia foleni.",
  },
  queueEmpty: {
    english: "No patients in this queue.",
    swahili: "Hakuna wagonjwa kwenye foleni hii.",
  },
  soapSelectPrompt: {
    english: "Select a patient from the queue to begin a SOAP note.",
    swahili: "Chagua mgonjwa kwenye foleni kuanza SOAP.",
  },
  subjectivePlaceholder: {
    english: "Patient-reported symptoms, history, complaint…",
    swahili: "Dalili zilizoripotiwa na mgonjwa, historia, malalamiko…",
  },
  objectivePlaceholder: {
    english: "Examination findings, vitals, observations…",
    swahili: "Matokeo ya uchunguzi, viashiria vya muhimu, uchunguzi…",
  },
  planPlaceholder: {
    english: "Treatment plan, follow-up, referrals…",
    swahili: "Mpango wa matibabu, ufuatiliaji, rufaa…",
  },
  icd11SearchPlaceholder: {
    english: "Search ICD-11 code or term…",
    swahili: "Tafuta msimbo wa ICD-11 au neno…",
  },
  icd11Searching: { english: "Searching…", swahili: "Inatafuta…" },
  icd11Remove: { english: "Remove tag", swahili: "Ondoa lebo" },
  rxDrug: { english: "Drug name", swahili: "Jina la dawa" },
  rxDose: { english: "Dose", swahili: "Kipimo" },
  rxRoute: { english: "Route", swahili: "Njia" },
  rxFrequency: { english: "Frequency", swahili: "Marudio" },
  rxDuration: { english: "Duration", swahili: "Muda" },
  rxShaIntervention: {
    english: "SHA intervention code",
    swahili: "Msimbo wa uingiliaji wa SHA",
  },
  rxAdd: { english: "Add Prescription", swahili: "Ongeza Dawa" },
  rxRemove: { english: "Remove prescription", swahili: "Ondoa dawa" },
  auxRequisitions: {
    english: "Auxiliary Requisitions",
    swahili: "Maombi ya Ziada",
  },
  actionSave: { english: "Save", swahili: "Hifadhi" },
  actionSign: { english: "Sign", swahili: "Saini" },
  actionSaved: { english: "Saved", swahili: "Imehifadhiwa" },
  actionPreview: { english: "FHIR Preview", swahili: "Muhtasari wa FHIR" },
  fhirSelectPrompt: {
    english: "Save a SOAP note to generate the FHIR bundle.",
    swahili: "Hifadhi SOAP kutengeneza furushi la FHIR.",
  },
  timelineTitle: {
    english: "Consultation Timeline",
    swahili: "Mstari wa Muda wa Mashauriano",
  },
  timelineSelectPrompt: {
    english: "Select a patient to view their timeline.",
    swahili: "Chagua mgonjwa kuona mstari wa muda.",
  },
  timelineEmpty: {
    english: "No prior consultations recorded.",
    swahili: "Hakuna mashauriano ya awali yaliyo rekodiwa.",
  },
  statusPending: { english: "Pending", swahili: "Inasubiri" },
  statusActive: { english: "Active", swahili: "Inaendelea" },
  statusReview: { english: "In Review", swahili: "Inakaguliwa" },
  statusCompleted: { english: "Completed", swahili: "Imekamilika" },
  statusEscalated: { english: "Escalated", swahili: "Imepandishwa" },
} as const;

function str(key: keyof typeof STR, locale: L): string {
  return STR[key][locale];
}

const STATUS_LABEL: Record<WorkspaceItemStatus, keyof typeof STR> = {
  pending: "statusPending",
  active: "statusActive",
  review: "statusReview",
  completed: "statusCompleted",
  escalated: "statusEscalated",
};

/* ------------------------------------------------------------------ */
/* Result unwrap helper                                                */
/* ------------------------------------------------------------------ */

function unwrap<T>(res: Result<T>): T {
  if (res && typeof res === "object" && "ok" in res) {
    if (res.ok) return (res as { ok: true; value: T }).value;
    throw new Error((res as { ok: false; error: string }).error);
  }
  // Defensive: should not happen with the typed actor, but keep the cast
  // so a misbehaving mock never crashes the page.
  return res as T;
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function DoctorWorkspacePage() {
  const t = useT();
  const locale = useI18nStore((s) => s.locale) as L;
  const queryClient = useQueryClient();
  const { actor } = useBackend();
  const doctorName = useAuthStore((s) => s.user?.name ?? "Dr. Provider");
  // doctorId is the principal string the backend keys the workspace queue on.
  // The auth store exposes the principal on the user; fall back to the
  // doctor's display name when the principal is unavailable so the mock
  // backend (which keys on name) still resolves.
  const doctorId = useAuthStore((s) => s.user?.principal ?? doctorName);

  const [activeTab, setActiveTab] = useState<QueueTab>("inpatient");
  const [selectedItem, setSelectedItem] =
    useState<DoctorWorkspaceQueueItem | null>(null);
  const [sections, setSections] = useState<SoapSections>(EMPTY_SECTIONS);
  const [currentSoapId, setCurrentSoapId] = useState<number | null>(null);
  const [icdQuery, setIcdQuery] = useState("");
  const [rxForm, setRxForm] = useState<EPrescription>(EMPTY_RX);
  const [auxRequested, setAuxRequested] = useState<Record<string, boolean>>({});

  const ws = useMemo<DoctorWorkspaceActor | null>(
    () => (actor ? asDoctorWorkspace(actor) : null),
    [actor],
  );

  /* ---------------- Queue query ---------------- */
  const {
    data: queueData,
    isLoading: queueLoading,
    error: queueError,
  } = useQuery<DoctorWorkspaceQueue, Error>({
    queryKey: ["doctor-workspace-queue", doctorId],
    queryFn: async () => {
      if (!ws) throw new Error("Actor not ready");
      return ws.listDoctorWorkspaceQueue(doctorId);
    },
    enabled: !!ws,
  });

  /* ---------------- ICD-11 + intervention codes ---------------- */
  const { data: icdResults, isLoading: icdSearching } =
    useIcd11Search(icdQuery);
  const { data: interventionCodes } = useInterventionCodes();

  /* ---------------- Current SOAP note ---------------- */
  const { data: currentSoap, isLoading: soapLoading } = useQuery<
    SoapNote | null,
    Error
  >({
    queryKey: ["soap-note", currentSoapId],
    queryFn: async () => {
      if (!ws || currentSoapId === null) return null;
      // getSoapNote returns SoapNote | null (NOT wrapped in Result).
      return ws.getSoapNote(currentSoapId);
    },
    enabled: !!ws && currentSoapId !== null,
  });

  // Hydrate the editor when the SOAP note loads. Runs as an effect keyed on
  // the current SOAP note id so React never warns about updating state while
  // rendering. The lastHydratedRef guard prevents re-hydrating on unrelated
  // re-renders (e.g. query refetches that return the same note).
  const hydratedSoapId = currentSoap?.id ?? null;
  const lastHydratedRef = useRef<number | null>(null);
  useEffect(() => {
    if (!currentSoap || hydratedSoapId === null) return;
    if (lastHydratedRef.current === hydratedSoapId) return;
    lastHydratedRef.current = hydratedSoapId;
    setSections(currentSoap.sections);
  }, [currentSoap, hydratedSoapId]);

  /* ---------------- Save mutation ---------------- */
  const saveMutation = useMutation<
    SoapNote,
    Error,
    { id: number | null; payload: SoapNoteInput | SoapNoteUpdateInput }
  >({
    mutationFn: async ({ id, payload }) => {
      if (!ws) throw new Error("Actor not ready");
      if (!selectedItem) throw new Error("No patient selected");
      if (id !== null) {
        return unwrap(
          await ws.updateSoapNote(id, payload as SoapNoteUpdateInput),
        );
      }
      // Build the full SoapNoteInput for create. The structured sections
      // (assessment ICD-11 tags, plan intervention codes, plan
      // e-prescriptions) are nested inside `sections` per the corrected
      // type contract.
      const createInput: SoapNoteInput = {
        callId: null,
        hospitalizationId: null,
        caseId: null,
        patientId: selectedItem.patientId,
        hospitalId: selectedItem.hospitalId,
        sections: (payload as SoapNoteInput).sections,
      };
      return unwrap(await ws.createSoapNote(createInput));
    },
    onSuccess: (data) => {
      setCurrentSoapId(data.id);
      queryClient.invalidateQueries({ queryKey: ["soap-note"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-workspace-queue"] });
    },
  });

  /* ---------------- Sign mutation ---------------- */
  const signMutation = useMutation<
    SoapNote,
    Error,
    { id: number; name: string; role: SignatureRole }
  >({
    mutationFn: async ({ id, name, role }) => {
      if (!ws) throw new Error("Actor not ready");
      return unwrap(await ws.signSoapNote(id, name, role));
    },
    onSuccess: () => {
      if (currentSoapId !== null) {
        queryClient.invalidateQueries({
          queryKey: ["soap-note", currentSoapId],
        });
      }
      queryClient.invalidateQueries({ queryKey: ["doctor-workspace-queue"] });
    },
  });

  /* ---------------- Handlers ---------------- */
  const handleSelectItem = useCallback((item: DoctorWorkspaceQueueItem) => {
    setSelectedItem(item);
    setSections(EMPTY_SECTIONS);
    setCurrentSoapId(item.referenceId);
    setAuxRequested({});
    lastHydratedRef.current = null;
  }, []);

  const handleSave = () => {
    if (!selectedItem) return;
    const payload: SoapNoteUpdateInput = { sections };
    saveMutation.mutate({ id: currentSoapId, payload });
  };

  const handleSign = () => {
    if (currentSoapId === null) return;
    signMutation.mutate({
      id: currentSoapId,
      name: doctorName,
      role: "attendingDoctor",
    });
  };

  const addIcd11Tag = (tag: Icd11DiagnosisTag) => {
    setSections((s) => {
      const exists = s.assessment.some((a) => a.code === tag.code);
      if (exists) return s;
      return {
        ...s,
        assessment: [...s.assessment, tag],
      };
    });
    setIcdQuery("");
  };

  const removeIcd11Tag = (code: string) => {
    setSections((s) => ({
      ...s,
      assessment: s.assessment.filter((a) => a.code !== code),
    }));
  };

  const toggleIntervention = (code: ShaInterventionCodeSelection) => {
    setSections((s) => {
      const exists = s.plan.interventionCodes.some((c) => c.code === code.code);
      return {
        ...s,
        plan: {
          ...s.plan,
          interventionCodes: exists
            ? s.plan.interventionCodes.filter((c) => c.code !== code.code)
            : [...s.plan.interventionCodes, code],
        },
      };
    });
  };

  const addPrescription = () => {
    if (!rxForm.drug.trim()) return;
    setSections((s) => ({
      ...s,
      plan: {
        ...s.plan,
        ePrescriptions: [...s.plan.ePrescriptions, rxForm],
      },
    }));
    setRxForm(EMPTY_RX);
  };

  const removePrescription = (idx: number) => {
    setSections((s) => ({
      ...s,
      plan: {
        ...s.plan,
        ePrescriptions: s.plan.ePrescriptions.filter((_, i) => i !== idx),
      },
    }));
  };

  const requestAux = (id: string) => {
    setAuxRequested((m) => ({ ...m, [id]: true }));
  };

  /* ---------------- Derived queue items for the active tab ---------------- */
  const queueItems = useMemo<DoctorWorkspaceQueueItem[]>(() => {
    if (!queueData) return [];
    return queueData[activeTab] ?? [];
  }, [queueData, activeTab]);

  const isFullySigned = useMemo(() => {
    if (!currentSoap) return false;
    return currentSoap.status === "signed" || currentSoap.status === "amended";
  }, [currentSoap]);

  const tabs: { id: QueueTab; key: string }[] = [
    { id: "inpatient", key: "doctor.workspace.queueTabs.inpatients" },
    { id: "telemedicine", key: "doctor.workspace.queueTabs.telemedicine" },
    { id: "emergency", key: "doctor.workspace.queueTabs.emergency" },
    {
      id: "labRadiologyReview",
      key: "doctor.workspace.queueTabs.labRadiologyReview",
    },
  ];

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  return (
    <div
      className="min-h-screen bg-background"
      data-ocid="doctor.workspace.page"
    >
      <div className="mx-auto max-w-[1600px] px-4 py-6">
        <header className="mb-6 flex items-center gap-3">
          <Stethoscope className="h-7 w-7 text-primary" aria-hidden />
          <h1 className="font-display text-2xl font-semibold text-foreground">
            {t("doctor.workspace.title")}
          </h1>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Patient Queue */}
          <aside
            className="bg-card border border-border rounded-xl shadow-sm lg:col-span-3 xl:col-span-3"
            data-ocid="doctor.workspace.queue.panel"
          >
            <div className="border-b border-border p-4">
              <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-primary" aria-hidden />
                {str("queueTitle", locale)}
              </h2>
            </div>
            <div
              className="flex flex-wrap gap-1 border-b border-border p-2"
              role="tablist"
            >
              {tabs.map((tab) => (
                <button
                  type="button"
                  key={tab.id}
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  data-ocid={`doctor.workspace.queue.tab.${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    activeTab === tab.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {t(tab.key as never)}
                </button>
              ))}
            </div>

            <div className="max-h-[70vh] space-y-2 overflow-y-auto p-2">
              {queueLoading && (
                <div
                  className="flex items-center justify-center py-8"
                  data-ocid="doctor.workspace.queue.loading_state"
                >
                  <Loader2
                    className="h-5 w-5 animate-spin text-muted-foreground"
                    aria-hidden
                  />
                </div>
              )}
              {queueError && (
                <div
                  className="p-4 text-sm text-destructive"
                  data-ocid="doctor.workspace.queue.error_state"
                >
                  {str("queueError", locale)}
                </div>
              )}
              {!queueLoading && !queueError && queueItems.length === 0 && (
                <div
                  className="p-6 text-center"
                  data-ocid="doctor.workspace.queue.empty_state"
                >
                  <User
                    className="mx-auto mb-2 h-8 w-8 text-muted-foreground"
                    aria-hidden
                  />
                  <p className="text-sm text-muted-foreground">
                    {str("queueEmpty", locale)}
                  </p>
                </div>
              )}
              {queueItems.map((item, idx) => (
                <button
                  type="button"
                  key={`${item.kind}-${item.referenceId}`}
                  data-ocid={`doctor.workspace.queue.item.${idx}`}
                  onClick={() => handleSelectItem(item)}
                  className={`w-full p-3 text-left rounded-lg border transition-colors ${
                    selectedItem?.referenceId === item.referenceId
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium text-sm text-foreground truncate">
                      {item.patientName}
                    </span>
                    {item.priority >= 4 && (
                      <AlertTriangle
                        className="h-4 w-4 shrink-0 text-warning"
                        aria-hidden
                      />
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span
                      className="bg-primary/10 text-primary rounded px-1.5 py-0.5 text-[10px] uppercase"
                      data-ocid={`doctor.workspace.queue.item.${idx}.status`}
                    >
                      {str(STATUS_LABEL[item.status], locale)}
                    </span>
                    <span className="text-xs text-muted-foreground truncate">
                      {item.summary}
                    </span>
                  </div>
                  {item.hospitalName && (
                    <div className="mt-1 text-[10px] text-muted-foreground">
                      {item.hospitalName}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </aside>

          {/* CENTER: SOAP Editor */}
          <section
            className="bg-card border border-border rounded-xl shadow-sm lg:col-span-6 xl:col-span-6"
            data-ocid="doctor.workspace.soap.panel"
          >
            {!selectedItem ? (
              <div
                className="flex h-96 flex-col items-center justify-center p-8"
                data-ocid="doctor.workspace.soap.empty_state"
              >
                <Stethoscope
                  className="mb-3 h-10 w-10 text-muted-foreground"
                  aria-hidden
                />
                <p className="text-sm text-muted-foreground">
                  {str("soapSelectPrompt", locale)}
                </p>
              </div>
            ) : (
              <div className="flex flex-col">
                <div className="border-b border-border p-4 flex items-center justify-between">
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-semibold text-foreground truncate">
                      {selectedItem.patientName}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {selectedItem.summary}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <SignatureStatusBadge status={currentSoap?.status} />
                    {soapLoading && (
                      <Loader2
                        className="h-4 w-4 animate-spin text-muted-foreground"
                        aria-hidden
                      />
                    )}
                  </div>
                </div>

                <div className="max-h-[70vh] space-y-5 overflow-y-auto p-4">
                  {/* Subjective */}
                  <SoapSection
                    label={t("doctor.workspace.soapSections.subjective")}
                    ocid="doctor.workspace.soap.subjective"
                  >
                    <textarea
                      data-ocid="doctor.workspace.soap.subjective.input"
                      value={sections.subjective}
                      onChange={(e) =>
                        setSections((s) => ({
                          ...s,
                          subjective: e.target.value,
                        }))
                      }
                      rows={3}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder={str("subjectivePlaceholder", locale)}
                    />
                  </SoapSection>

                  {/* Objective */}
                  <SoapSection
                    label={t("doctor.workspace.soapSections.objective")}
                    ocid="doctor.workspace.soap.objective"
                  >
                    <textarea
                      data-ocid="doctor.workspace.soap.objective.input"
                      value={sections.objective}
                      onChange={(e) =>
                        setSections((s) => ({
                          ...s,
                          objective: e.target.value,
                        }))
                      }
                      rows={3}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder={str("objectivePlaceholder", locale)}
                    />
                  </SoapSection>

                  {/* Assessment + ICD-11 */}
                  <SoapSection
                    label={t("doctor.workspace.soapSections.assessment")}
                    ocid="doctor.workspace.soap.assessment"
                  >
                    <div
                      className="mb-2 flex flex-wrap gap-1.5"
                      data-ocid="doctor.workspace.soap.assessment.chips"
                    >
                      {sections.assessment.map((tag) => (
                        <span
                          key={tag.code}
                          className="bg-primary/10 text-primary inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium"
                          data-ocid={`doctor.workspace.soap.assessment.chip.${tag.code}`}
                        >
                          {tag.code} · {tag.display}
                          <button
                            type="button"
                            onClick={() => removeIcd11Tag(tag.code)}
                            aria-label={str("icd11Remove", locale)}
                            data-ocid={`doctor.workspace.soap.assessment.chip.${tag.code}.remove`}
                            className="hover:text-destructive"
                          >
                            <X className="h-3 w-3" aria-hidden />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        data-ocid="doctor.workspace.soap.assessment.search_input"
                        value={icdQuery}
                        onChange={(e) => setIcdQuery(e.target.value)}
                        placeholder={str("icd11SearchPlaceholder", locale)}
                        className="flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    {icdSearching && (
                      <p
                        className="mt-1 text-xs text-muted-foreground"
                        data-ocid="doctor.workspace.soap.assessment.search_loading"
                      >
                        <Loader2
                          className="mr-1 inline h-3 w-3 animate-spin"
                          aria-hidden
                        />
                        {str("icd11Searching", locale)}
                      </p>
                    )}
                    {icdResults && icdResults.codes.length > 0 && (
                      <ul
                        className="mt-2 max-h-40 overflow-y-auto rounded-md border border-border"
                        data-ocid="doctor.workspace.soap.assessment.results"
                      >
                        {icdResults.codes.slice(0, 8).map((r, i) => (
                          <li key={r.code}>
                            <button
                              type="button"
                              data-ocid={`doctor.workspace.soap.assessment.result.${i}`}
                              onClick={() =>
                                addIcd11Tag({
                                  code: r.code,
                                  display: r.title,
                                })
                              }
                              className="flex w-full justify-between px-3 py-1.5 text-left text-xs hover:bg-muted"
                            >
                              <span className="text-primary font-mono">
                                {r.code}
                              </span>
                              <span className="ml-2 truncate text-foreground">
                                {r.title}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </SoapSection>

                  {/* Plan + SHA + e-Rx */}
                  <SoapSection
                    label={t("doctor.workspace.soapSections.plan")}
                    ocid="doctor.workspace.soap.plan"
                  >
                    <p className="mb-1.5 text-xs font-medium text-foreground">
                      {t("soap.shaInterventionSelection.title")}
                    </p>
                    <div
                      className="mb-3 flex flex-wrap gap-1.5"
                      data-ocid="doctor.workspace.soap.plan.intervention_chips"
                    >
                      {(interventionCodes ?? []).map((c, i) => {
                        const selection: ShaInterventionCodeSelection = {
                          code: c.code,
                          display: c.description,
                        };
                        const active = sections.plan.interventionCodes.some(
                          (x) => x.code === c.code,
                        );
                        return (
                          <button
                            type="button"
                            key={c.code}
                            data-ocid={`doctor.workspace.soap.plan.intervention.${i}`}
                            onClick={() => toggleIntervention(selection)}
                            className={`rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                              active
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border text-foreground hover:bg-muted"
                            }`}
                          >
                            {c.code} · {c.description}
                          </button>
                        );
                      })}
                    </div>

                    <p className="mb-1.5 flex items-center gap-1 text-xs font-medium text-foreground">
                      <Pill className="h-3.5 w-3.5" aria-hidden />
                      {t("doctor.workspace.eprescription.title")}
                    </p>
                    <div
                      className="mb-2 grid grid-cols-2 gap-2 md:grid-cols-3"
                      data-ocid="doctor.workspace.soap.plan.rx_form"
                    >
                      <input
                        data-ocid="doctor.workspace.soap.plan.rx.drug"
                        value={rxForm.drug}
                        onChange={(e) =>
                          setRxForm((f) => ({ ...f, drug: e.target.value }))
                        }
                        placeholder={str("rxDrug", locale)}
                        className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                      />
                      <input
                        data-ocid="doctor.workspace.soap.plan.rx.dose"
                        value={rxForm.dose}
                        onChange={(e) =>
                          setRxForm((f) => ({ ...f, dose: e.target.value }))
                        }
                        placeholder={str("rxDose", locale)}
                        className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                      />
                      <input
                        data-ocid="doctor.workspace.soap.plan.rx.route"
                        value={rxForm.route}
                        onChange={(e) =>
                          setRxForm((f) => ({ ...f, route: e.target.value }))
                        }
                        placeholder={str("rxRoute", locale)}
                        className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                      />
                      <input
                        data-ocid="doctor.workspace.soap.plan.rx.frequency"
                        value={rxForm.frequency}
                        onChange={(e) =>
                          setRxForm((f) => ({
                            ...f,
                            frequency: e.target.value,
                          }))
                        }
                        placeholder={str("rxFrequency", locale)}
                        className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                      />
                      <input
                        data-ocid="doctor.workspace.soap.plan.rx.duration"
                        value={rxForm.duration}
                        onChange={(e) =>
                          setRxForm((f) => ({ ...f, duration: e.target.value }))
                        }
                        placeholder={str("rxDuration", locale)}
                        className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                      />
                      <select
                        data-ocid="doctor.workspace.soap.plan.rx.sha_intervention"
                        value={rxForm.shaInterventionCode ?? ""}
                        onChange={(e) =>
                          setRxForm((f) => ({
                            ...f,
                            shaInterventionCode:
                              e.target.value === "" ? null : e.target.value,
                          }))
                        }
                        className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                      >
                        <option value="">
                          {str("rxShaIntervention", locale)}
                        </option>
                        {(interventionCodes ?? []).map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} · {c.description}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      data-ocid="doctor.workspace.soap.plan.rx.add_button"
                      onClick={addPrescription}
                      className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs text-secondary-foreground hover:bg-secondary/80"
                    >
                      <Plus className="h-3 w-3" aria-hidden />
                      {str("rxAdd", locale)}
                    </button>

                    {sections.plan.ePrescriptions.length > 0 && (
                      <ul
                        className="mt-2 space-y-1"
                        data-ocid="doctor.workspace.soap.plan.rx_list"
                      >
                        {sections.plan.ePrescriptions.map((rx, i) => (
                          <li
                            key={`${rx.drug}-${i}`}
                            className="flex items-center justify-between gap-2 rounded-md bg-muted px-2 py-1.5 text-xs"
                            data-ocid={`doctor.workspace.soap.plan.rx_row.${i}`}
                          >
                            <span className="truncate">
                              <strong>{rx.drug}</strong> {rx.dose} · {rx.route}{" "}
                              · {rx.frequency} · {rx.duration}
                              {rx.shaInterventionCode
                                ? ` · ${rx.shaInterventionCode}`
                                : ""}
                            </span>
                            <button
                              type="button"
                              onClick={() => removePrescription(i)}
                              aria-label={str("rxRemove", locale)}
                              data-ocid={`doctor.workspace.soap.plan.rx_row.${i}.remove`}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </SoapSection>

                  {/* Auxiliary requisitions */}
                  <SoapSection
                    label={str("auxRequisitions", locale)}
                    ocid="doctor.workspace.soap.aux"
                  >
                    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                      {AUX_REQUISITIONS.map((req) => {
                        const Icon = req.icon;
                        const done = !!auxRequested[req.id];
                        return (
                          <button
                            type="button"
                            key={req.id}
                            data-ocid={`doctor.workspace.soap.aux.${req.id}`}
                            onClick={() => requestAux(req.id)}
                            disabled={done}
                            className={`flex flex-col items-center gap-1 rounded-md border p-2 text-xs ${
                              done
                                ? "border-primary bg-primary/5 text-primary"
                                : "border-border text-foreground hover:bg-muted"
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden />
                            {req.label}
                          </button>
                        );
                      })}
                    </div>
                  </SoapSection>
                </div>

                {/* Action bar */}
                <div className="flex flex-wrap items-center gap-2 border-t border-border p-4">
                  <button
                    type="button"
                    data-ocid="doctor.workspace.soap.save_button"
                    onClick={handleSave}
                    disabled={saveMutation.isPending}
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                  >
                    {saveMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <Save className="h-4 w-4" aria-hidden />
                    )}
                    {str("actionSave", locale)}
                  </button>
                  <button
                    type="button"
                    data-ocid="doctor.workspace.soap.sign_button"
                    onClick={handleSign}
                    disabled={signMutation.isPending || currentSoapId === null}
                    className="inline-flex items-center gap-1.5 rounded-md bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
                  >
                    {signMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <PenLine className="h-4 w-4" aria-hidden />
                    )}
                    {str("actionSign", locale)}
                  </button>
                  {saveMutation.isSuccess && (
                    <span
                      className="text-xs text-primary"
                      data-ocid="doctor.workspace.soap.save_success"
                    >
                      {str("actionSaved", locale)}
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* RIGHT: FHIR Submit + Timeline */}
          <aside
            className="space-y-4 lg:col-span-3 xl:col-span-3"
            data-ocid="doctor.workspace.right.panel"
          >
            <div
              className="bg-card border border-border rounded-xl p-4 shadow-sm"
              data-ocid="doctor.workspace.fhir.panel"
            >
              <h3 className="font-display text-base font-semibold text-foreground mb-3 flex items-center gap-2">
                <Send className="h-4 w-4 text-primary" aria-hidden />
                {str("actionPreview", locale)}
              </h3>
              {currentSoapId !== null ? (
                <FhirSubmitPanel
                  soapNoteId={currentSoapId}
                  isFullySigned={isFullySigned}
                  onSubmissionComplete={() => {
                    queryClient.invalidateQueries({
                      queryKey: ["doctor-workspace-queue"],
                    });
                    if (currentSoapId !== null) {
                      queryClient.invalidateQueries({
                        queryKey: ["soap-note", currentSoapId],
                      });
                    }
                  }}
                />
              ) : (
                <p
                  className="text-xs text-muted-foreground"
                  data-ocid="doctor.workspace.fhir.empty_state"
                >
                  {str("fhirSelectPrompt", locale)}
                </p>
              )}
            </div>

            <div
              className="bg-card border border-border rounded-xl p-4 shadow-sm"
              data-ocid="doctor.workspace.timeline.panel"
            >
              <h3 className="font-display text-base font-semibold text-foreground mb-3 flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" aria-hidden />
                {str("timelineTitle", locale)}
              </h3>
              {!selectedItem ? (
                <p
                  className="text-xs text-muted-foreground"
                  data-ocid="doctor.workspace.timeline.empty_state"
                >
                  {str("timelineSelectPrompt", locale)}
                </p>
              ) : (
                <ConsultationTimeline patientId={selectedItem.patientId} />
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                      */
/* ------------------------------------------------------------------ */

function SoapSection({
  label,
  ocid,
  children,
}: {
  label: string;
  ocid: string;
  children: React.ReactNode;
}) {
  return (
    <div
      data-ocid={ocid}
      className="rounded-lg border border-primary/20 bg-primary/5 p-3"
    >
      <h3 className="text-primary mb-2 text-xs font-semibold uppercase tracking-wide">
        {label}
      </h3>
      {children}
    </div>
  );
}

function SignatureStatusBadge({ status }: { status?: SoapNoteStatus }) {
  const t = useT();
  if (!status || status === "draft") {
    return (
      <span
        className="bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs"
        data-ocid="doctor.workspace.signature.draft"
      >
        <FileText className="h-3 w-3" aria-hidden />
        {t("doctor.workspace.statuses.draft")}
      </span>
    );
  }
  // signed | amended
  return (
    <span
      className="bg-primary/10 text-primary inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium"
      data-ocid={`doctor.workspace.signature.${status}`}
    >
      <Signature className="h-3 w-3" aria-hidden />
      {t(`doctor.workspace.statuses.${status}`)}
    </span>
  );
}

function ConsultationTimeline({ patientId }: { patientId: string }) {
  const locale = useI18nStore((s) => s.locale) as L;
  const { actor } = useBackend();
  const ws = useMemo(() => (actor ? asDoctorWorkspace(actor) : null), [actor]);

  const { data, isLoading } = useQuery({
    queryKey: ["consultation-timeline", patientId],
    queryFn: async () => {
      if (!ws) return [];
      try {
        // The DoctorWorkspaceActor does not yet expose a timeline method;
        // attempt the call defensively and fall back to an empty list so the
        // panel renders gracefully until the backend lands the method.
        const res = await (
          ws as unknown as {
            listPatientTimeline?: (id: string) => Promise<Result<unknown[]>>;
          }
        ).listPatientTimeline?.(patientId);
        if (!res) return [];
        const unwrapped = unwrap(res as Result<unknown[]>);
        return Array.isArray(unwrapped) ? unwrapped : [];
      } catch {
        return [];
      }
    },
    enabled: !!ws && !!patientId,
  });

  if (isLoading) {
    return (
      <div
        className="flex items-center justify-center py-4"
        data-ocid="doctor.workspace.timeline.loading_state"
      >
        <Loader2
          className="h-4 w-4 animate-spin text-muted-foreground"
          aria-hidden
        />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <p
        className="text-xs text-muted-foreground"
        data-ocid="doctor.workspace.timeline.empty_state"
      >
        {str("timelineEmpty", locale)}
      </p>
    );
  }

  return (
    <ol className="space-y-3" data-ocid="doctor.workspace.timeline.list">
      {data.map((entry, i) => {
        const e = entry as {
          timestamp?: number;
          summary?: string;
          diagnoses?: Icd11DiagnosisTag[];
        };
        return (
          <li
            key={e.timestamp ?? i}
            className="relative pl-5"
            data-ocid={`doctor.workspace.timeline.item.${i}`}
          >
            <span
              className="absolute left-0 top-1 h-2 w-2 rounded-full bg-primary"
              aria-hidden
            />
            <span
              className="absolute bottom-[-12px] left-[3px] top-3 w-px bg-border"
              aria-hidden
            />
            <p className="text-xs text-muted-foreground">
              {e.timestamp ? new Date(e.timestamp).toLocaleString() : ""}
            </p>
            <p className="text-sm text-foreground">{e.summary ?? ""}</p>
            {e.diagnoses && e.diagnoses.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {e.diagnoses.map((d) => (
                  <span
                    key={d.code}
                    className="bg-primary/10 text-primary rounded px-1.5 py-0.5 text-[10px]"
                  >
                    {d.code}
                  </span>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
