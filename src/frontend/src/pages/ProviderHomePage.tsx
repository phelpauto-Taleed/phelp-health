import { getProviderDashboardRoute, useAuth } from "@/stores/auth-store";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

/**
 * Redirect-only fallback for the legacy /provider route.
 *
 * Provider workspaces now live at type-specific routes
 * (/provider/doctor, /provider/pharmacy, /provider/hospital,
 * /provider/ambulance). This component reads the persisted
 * providerType from the auth store and redirects there. If no
 * providerType is recorded, the user is sent back to provider
 * registration so they never land on a default doctor workspace.
 */
export function ProviderHomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const providerType = user?.providerType;
  // Idempotency guard: the effect's deps (providerType) can change reference
  // across renders without the value actually changing, which would re-fire
  // navigate() on every render and amplify into a redirect loop. Track the
  // last target string and skip when it matches.
  const lastRedirectRef = useRef<string | null>(null);

  useEffect(() => {
    const target =
      getProviderDashboardRoute(providerType) ?? "/register/provider";
    if (lastRedirectRef.current === target) return;
    lastRedirectRef.current = target;
    navigate({ to: target, replace: true });
  }, [navigate, providerType]);

  return (
    <div
      className="text-muted-foreground p-8 text-center"
      data-ocid="provider.redirect.loading_state"
    >
      Redirecting…
    </div>
  );
}
