import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  type BeforeInstallPromptEvent,
  consumeInstallPrompt,
  subscribeInstallPrompt,
} from "@/lib/install-prompt";
import { Download } from "lucide-react";
import { useEffect, useState } from "react";

const DISMISS_KEY = "phelp-install-dismissed-at";
/** Re-show the install button 7 days after the user dismissed it. */
const REAPPEAR_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

export interface InstallPromptProps {
  /** Optional marker id prefix for deterministic testing. */
  marker?: string;
  /** Optional trigger label override. */
  triggerLabel?: string;
  /** Optional className on the trigger button. */
  className?: string;
}

/**
 * Returns true if the dismissal cooldown has expired (or was never set), so the
 * install button may be shown again.
 */
function isCooldownExpired(): boolean {
  const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
  if (!dismissedAt) return true;
  return Date.now() - dismissedAt >= REAPPEAR_INTERVAL_MS;
}

/**
 * InstallPrompt — a compact "Install App" button for the header/nav area.
 *
 * Mirrors the MobileDownload pattern: `DialogTrigger asChild` -> `Button
 * variant=outline`, reading the deferred install event from the shared
 * `lib/install-prompt` store (no competing `beforeinstallprompt` listener).
 *
 * - On browsers that fired `beforeinstallprompt` (Android Chrome, desktop
 *   Chrome/Edge), tapping the button triggers the native install prompt via
 *   `consumeInstallPrompt()`.
 * - On iOS Safari (no `beforeinstallprompt`), it falls back to a step-by-step
 *   install-instructions dialog.
 * - If the user dismisses the native prompt, the dismissal timestamp is
 *   recorded in localStorage (`phelp-install-dismissed-at`) and the button
 *   stays hidden for 7 days.
 *
 * The button renders inline wherever it is mounted — it is NOT a fixed
 * overlay. Mount it in the shared header/nav so it is always visible without
 * scrolling.
 */
export function InstallPrompt({
  marker = "install",
  triggerLabel = "Install App",
  className,
}: InstallPromptProps) {
  const [open, setOpen] = useState(false);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [visible, setVisible] = useState<boolean>(() => isCooldownExpired());

  // Read the captured event from the shared store and keep it in sync.
  useEffect(() => {
    return subscribeInstallPrompt((evt) => {
      setDeferred(evt);
      // Only surface the button when there is a real install event AND the
      // dismissal cooldown has expired. On iOS (no event) we still want the
      // button visible so the instructions fallback is reachable.
      setVisible(isCooldownExpired());
    });
  }, []);

  // Hide once the PWA is actually installed.
  useEffect(() => {
    const handler = () => {
      setDeferred(null);
      setVisible(false);
    };
    window.addEventListener("appinstalled", handler);
    return () => window.removeEventListener("appinstalled", handler);
  }, []);

  const isIOS =
    typeof navigator !== "undefined" &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as unknown as { MSStream?: unknown }).MSStream;

  const handleTriggerClick = async () => {
    // Real install flow: browser fired beforeinstallprompt and we captured it.
    if (deferred && !isIOS) {
      const choice = await consumeInstallPrompt();
      if (choice?.outcome === "dismissed") {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
        setVisible(false);
      }
      return;
    }
    // Fallback: no deferred event (iOS Safari, or already installed) — show
    // the step-by-step instructions dialog.
    setOpen(true);
  };

  // On non-iOS browsers without a captured event, the native install flow is
  // unavailable; keep the button hidden so we don't tease an action we can't
  // perform. iOS still shows it so the instructions fallback is reachable.
  if (!visible || (!deferred && !isIOS)) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleTriggerClick}
          data-ocid={`${marker}.open_modal_button`}
          className={className}
        >
          <Download className="size-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent data-ocid={`${marker}.dialog`} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Install Phelp Health</DialogTitle>
          <DialogDescription>
            Add Phelp Health to your device for faster access to AI triage,
            telemedicine, and emergency dispatch.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          {isIOS ? (
            <div className="border-border bg-muted/40 rounded-lg border p-3">
              <p className="text-foreground text-sm font-semibold">
                iPhone &amp; iPad
              </p>
              <ol className="text-muted-foreground mt-2 list-decimal space-y-1 pl-4 text-sm">
                <li>Open this page in Safari.</li>
                <li>Tap the Share icon at the bottom of the screen.</li>
                <li>Choose “Add to Home Screen”.</li>
                <li>Tap “Add” — Phelp Health appears on your home screen.</li>
              </ol>
            </div>
          ) : (
            <div className="border-border bg-muted/40 rounded-lg border p-3">
              <p className="text-foreground text-sm font-semibold">Android</p>
              <ol className="text-muted-foreground mt-2 list-decimal space-y-1 pl-4 text-sm">
                <li>Tap the menu (⋮) in the top right of Chrome.</li>
                <li>Choose “Add to Home screen” or “Install app”.</li>
                <li>Confirm — Phelp Health installs like a native app.</li>
              </ol>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            data-ocid={`${marker}.close_button`}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
