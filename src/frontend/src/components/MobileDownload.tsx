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
import { Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

export interface MobileDownloadProps {
  /** Optional marker id prefix for deterministic testing. */
  marker?: string;
  /** Optional trigger label override. */
  triggerLabel?: string;
  /** Optional className on the trigger button. */
  className?: string;
}

/**
 * MobileDownload — offers a "Download Mobile App" entry point that triggers the
 * real PWA install flow when the browser supports `beforeinstallprompt`
 * (Android Chrome, desktop Chrome/Edge). On browsers that never fire the event
 * (iOS Safari), it falls back to a step-by-step instructions dialog so the user
 * still knows how to install.
 *
 * The deferred install event is read from the shared `lib/install-prompt`
 * store so this component does not compete with `InstallPrompt.tsx`'s
 * auto-banner for the same event.
 */
export function MobileDownload({
  marker = "mobile.download",
  triggerLabel = "Download Mobile App",
  className,
}: MobileDownloadProps) {
  const [open, setOpen] = useState(false);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );

  // Read the captured event from the shared store and keep it in sync.
  useEffect(() => {
    return subscribeInstallPrompt(setDeferred);
  }, []);

  const isIOS =
    typeof navigator !== "undefined" &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as unknown as { MSStream?: unknown }).MSStream;

  // Hide the appinstalled event so we don't show stale prompts after install.
  useEffect(() => {
    const handler = () => setDeferred(null);
    window.addEventListener("appinstalled", handler);
    return () => window.removeEventListener("appinstalled", handler);
  }, []);

  const handleTriggerClick = async () => {
    // Real install flow: browser fired beforeinstallprompt and we captured it.
    if (deferred && !isIOS) {
      await consumeInstallPrompt();
      return;
    }
    // Fallback: no deferred event (iOS Safari, or already installed) — show the
    // step-by-step instructions dialog.
    setOpen(true);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          onClick={handleTriggerClick}
          data-ocid={`${marker}.open_modal_button`}
          className={className}
        >
          <Smartphone className="size-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent data-ocid={`${marker}.dialog`} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Get the Phelp Health app</DialogTitle>
          <DialogDescription>
            Install Phelp Health on your phone for faster access to AI triage,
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

          <div className="border-border bg-muted/40 rounded-lg border p-3">
            <p className="text-foreground text-sm font-semibold">
              Prefer an app store?
            </p>
            <p className="text-muted-foreground mt-1 text-sm">
              The native Phelp Health app is coming soon to Google Play and the
              App Store. For now, the installable web app above gives you the
              full experience.
            </p>
          </div>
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
