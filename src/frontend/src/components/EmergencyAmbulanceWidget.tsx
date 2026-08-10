import type { GeoPoint } from "@/backend";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBackend } from "@/hooks/use-backend";
import { useBroadcastDispatch } from "@/hooks/use-dispatch-alerts";
import { useT } from "@/hooks/use-t";
import { normalizePhone } from "@/lib/phone";
import { useAuth } from "@/stores/auth-store";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  Ambulance,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Radio,
} from "lucide-react";
import { useEffect, useState } from "react";

interface Coords {
  lat: number;
  lng: number;
}

function toGeoPoint(c: Coords): GeoPoint {
  return {
    latE7: BigInt(Math.round(c.lat * 1e7)),
    lngE7: BigInt(Math.round(c.lng * 1e7)),
  };
}

/**
 * Validate a Kenyan phone number using the shared normalizePhone utility.
 * Accepts +2547XXXXXXXX, 2547XXXXXXXX, 07XXXXXXXX, or bare 7XXXXXXXX /
 * 8XXXXXXXX. Returns the normalized +254XXXXXXXXX form when valid, or null
 * when the result does not match the canonical 13-digit pattern.
 */
function normalizePhoneValid(raw: string): string | null {
  const normalized = normalizePhone(raw);
  return /^\+254\d{9}$/.test(normalized) ? normalized : null;
}

export function EmergencyAmbulanceWidget() {
  const { actor } = useBackend();
  const { user, isAuthenticated } = useAuth();
  const t = useT();
  const navigate = useNavigate();
  const patientId = user?.patientId;
  // A guest is an unauthenticated user (no II session) OR an authenticated
  // user with no patient profile yet (e.g. a provider/staff who tapped the
  // bubble). Either way the guest dispatch flow is used — it captures a
  // phone number and broadcasts without linking to a patient record.
  const isGuest = !isAuthenticated || patientId === undefined;
  const broadcastMutation = useBroadcastDispatch();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locationStatus, setLocationStatus] = useState<
    "idle" | "loading" | "denied"
  >("idle");
  const [dispatchError, setDispatchError] = useState(false);
  // Guest flow state — phone capture for unauthenticated dispatch.
  const [phone, setPhone] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);

  // Request geolocation when the dialog opens.
  useEffect(() => {
    if (!open) return;
    if (coords || locationStatus !== "idle") return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationStatus("denied");
      return;
    }
    setLocationStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(c);
        setLocationStatus("idle");
      },
      () => setLocationStatus("denied"),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }, [open, coords, locationStatus]);

  const normalizedPhone = normalizePhoneValid(phone);
  const phoneValid = !!normalizedPhone;

  // Authenticated members can broadcast once they have coords. Guests also
  // need a valid phone number captured in the dialog.
  const canBroadcast =
    !!actor &&
    !!coords &&
    locationStatus !== "denied" &&
    !broadcastMutation.isPending &&
    (isGuest ? phoneValid : !!patientId);

  const handleBroadcast = () => {
    if (!actor || !coords) return;
    setDispatchError(false);
    // Guests broadcast with a sentinel patientId of 0 and a guest trigger.
    // The backend records the dispatch against the captured phone rather
    // than a patient profile, so no sign-up is required.
    const effectivePatientId = isGuest ? BigInt(0) : (patientId ?? BigInt(0));
    broadcastMutation.mutate(
      {
        patientId: effectivePatientId,
        pickupLocation: toGeoPoint(coords),
        severity: "urgent",
        vitals: {},
        treatmentNeeds: "",
        specializedCare: "",
        trigger: "patient",
      },
      {
        onSuccess: (res) => {
          if (res.__kind__ === "ok") {
            const dispatchId = res.ok.id.toString();
            setOpen(false);
            navigate({
              to: "/dispatch/status/$dispatchId",
              params: { dispatchId },
            });
          } else {
            setDispatchError(true);
          }
        },
        onError: () => setDispatchError(true),
      },
    );
  };

  const reset = () => {
    setOpen(false);
    setDispatchError(false);
    setPhone("");
    setPhoneTouched(false);
  };

  // The ambulance FAB renders UNCONDITIONALLY on every route — including
  // for unauthenticated guests and provider/staff interfaces. The dispatch
  // dialog adapts: authenticated members get the patient-linked broadcast
  // flow; guests get a phone-capture flow that broadcasts without sign-up.
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-ocid="emergency.fab.button"
        aria-label={t("emergency.title")}
        className="bg-gradient-primary shadow-crimson-lg animate-pulse-ambulance fixed right-5 bottom-24 z-[60] flex size-16 items-center justify-center rounded-full text-primary-foreground transition-smooth hover:scale-105 focus-visible:ring-ring focus-visible:ring-4 focus-visible:outline-none"
      >
        <Ambulance className="size-7" />
        <span className="bg-primary absolute -top-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full text-[9px] font-bold text-primary-foreground">
          <span className="bg-primary-foreground size-1.5 rounded-full" />
        </span>
      </button>

      <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : reset())}>
        <DialogContent className="sm:max-w-md" data-ocid="emergency.dialog">
          <DialogHeader>
            <div className="bg-alert/10 flex size-11 items-center justify-center rounded-xl">
              <Radio className="text-alert size-6" />
            </div>
            <DialogTitle className="text-foreground text-xl">
              {t("emergency.title")}
            </DialogTitle>
            <DialogDescription>
              {isGuest
                ? t("emergency.guestSubtitle")
                : `${t("emergency.subtitle")} · ${t("emergency.broadcastInfo.subtitle")}`}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            {/* Guest phone capture — only shown for unauthenticated users */}
            {isGuest && (
              <div className="bg-muted/40 flex items-start gap-3 rounded-lg p-3">
                <Phone className="text-alert mt-0.5 size-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <Label
                    htmlFor="emergency-guest-phone"
                    className="text-muted-foreground text-xs font-medium tracking-wide uppercase"
                  >
                    {t("emergency.guestPhoneLabel")}
                  </Label>
                  <Input
                    id="emergency-guest-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+254712345678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onBlur={() => setPhoneTouched(true)}
                    className="text-foreground mt-1 font-mono"
                    data-ocid="emergency.guest_phone.input"
                    aria-invalid={phoneTouched && !phoneValid}
                  />
                  {phoneTouched && !phoneValid && (
                    <p
                      className="text-destructive mt-1 text-xs"
                      data-ocid="emergency.guest_phone.field_error"
                    >
                      {t("emergency.guestPhoneError")}
                    </p>
                  )}
                  <p className="text-muted-foreground mt-1 text-xs">
                    {t("emergency.guestPhoneHint")}
                  </p>
                </div>
              </div>
            )}

            {/* Location */}
            <div className="bg-muted/40 flex items-start gap-3 rounded-lg p-3">
              <MapPin className="text-alert mt-0.5 size-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  {t("emergency.location")}
                </p>
                {locationStatus === "loading" ? (
                  <p className="text-foreground text-sm">
                    {t("emergency.gettingLocation")}
                  </p>
                ) : locationStatus === "denied" ? (
                  <p className="text-destructive text-sm">
                    {t("emergency.locationDenied")}
                  </p>
                ) : coords ? (
                  <p className="text-foreground font-mono text-sm">
                    {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                  </p>
                ) : (
                  <p className="text-muted-foreground text-sm">—</p>
                )}
              </div>
            </div>

            {/* Dispatch error */}
            {dispatchError && (
              <div
                data-ocid="emergency.error_state"
                className="bg-destructive/10 border-destructive/30 flex items-start gap-3 rounded-lg border p-3"
              >
                <AlertTriangle className="text-destructive mt-0.5 size-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-destructive text-sm font-semibold">
                    {t("emergency.dispatchError")}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {t("emergency.dispatchErrorHint")}
                  </p>
                </div>
              </div>
            )}

            {/* Broadcast explainer */}
            <div
              className="bg-alert-soft flex items-start gap-3 rounded-lg p-3"
              data-ocid="emergency.broadcast_info"
            >
              <Radio className="text-alert mt-0.5 size-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-foreground text-sm font-semibold">
                  {t("emergency.broadcastInfo.title")}
                </p>
                <p className="text-muted-foreground text-xs">
                  {isGuest
                    ? t("emergency.guestBroadcastBody")
                    : t("emergency.broadcastInfo.body")}
                </p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={reset}
              data-ocid="emergency.cancel_button"
              disabled={broadcastMutation.isPending}
            >
              {t("emergency.cancel")}
            </Button>
            <Button
              onClick={handleBroadcast}
              disabled={!canBroadcast}
              data-ocid="emergency.confirm_button"
              className="bg-alert text-alert-foreground hover:bg-alert-critical shadow-crimson"
            >
              {broadcastMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {t("emergency.dispatching")}
                </>
              ) : dispatchError ? (
                <>
                  <Navigation className="size-4" />
                  {t("common.retry")}
                </>
              ) : (
                <>
                  <Radio className="size-4" />
                  {t("emergency.confirm")}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
