import { ChatWidget } from "@/components/ChatWidget";
import { EmergencyAmbulanceWidget } from "@/components/EmergencyAmbulanceWidget";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopNav } from "@/components/layout/TopNav";
import { Toaster } from "@/components/ui/sonner";
import { getInterfaceType } from "@/lib/navigation";
import {
  getProviderDashboardRoute,
  interfaceFromRole,
  isFullyRegistered,
  useAuth,
} from "@/stores/auth-store";
import { Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";

/**
 * RedirectAuthenticated — bounces authenticated users away from the public
 * landing page based on their backend profile state:
 *   - Fully registered → their interface home (/member, /provider, /staff)
 *   - Authenticated but NOT registered → /register (role-selection gateway)
 *
 * This keeps a just-authenticated-but-unregistered user from being stranded
 * on the landing page or bounced to a dashboard they can't access yet.
 * Rendered inside the router tree (as a sibling of <Outlet/> in AppLayout)
 * so the router hooks have a valid context. Uses the reactive
 * useRouterState/useNavigate pattern (same as Sidebar.tsx) instead of the
 * imperative useRouter() instance.
 *
 * The isFullyRegistered() helper is now imported from auth-store.ts (the
 * single shared source of truth) instead of being duplicated here.
 */
function RedirectAuthenticated() {
  const { isAuthenticated, user } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  // Guard against re-firing the same redirect on every render. The auth
  // store's hydration effect can update `user` (and thus re-render this
  // component) several times during sign-in; without this guard the effect
  // would call navigate() repeatedly for the same target, which can amplify
  // the #185 re-render loop. We track the last target we navigated to and
  // skip if it matches.
  const lastRedirectRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    // Only redirect away from the public landing/dashboard surfaces; never
    // hijack an in-flight registration or sign-in route.
    if (pathname !== "/" && pathname !== "/dashboard") return;

    if (!isFullyRegistered(user)) {
      // Authenticated but no matching profile on the backend → guide them
      // to the role-selection gateway so they can pick a flow and finish.
      if (lastRedirectRef.current !== "/register") {
        lastRedirectRef.current = "/register";
        navigate({ to: "/register" });
      }
      return;
    }
    // Providers route to their type-specific dashboard, not the shared
    // /provider page. If providerType is somehow undefined (shouldn't happen
    // for a fully-registered provider), send them back to provider
    // registration rather than defaulting to doctor.
    if (user.registrationRole === "serviceProvider") {
      const route = getProviderDashboardRoute(user.providerType);
      const target = route ?? "/register/provider";
      if (lastRedirectRef.current !== target) {
        lastRedirectRef.current = target;
        navigate({ to: target });
      }
      return;
    }
    const target = interfaceFromRole(user.registrationRole);
    const route = `/${target}`;
    if (lastRedirectRef.current !== route) {
      lastRedirectRef.current = route;
      navigate({ to: route });
    }
  }, [isAuthenticated, user, pathname, navigate]);
  return null;
}

/**
 * AppLayout — the shared shell for all three interfaces (member / provider /
 * staff). The interface variant is detected from the authenticated user's
 * registration role and threaded into TopNav + Sidebar so each interface gets
 * its own brand accent.
 *
 * The EmergencyAmbulanceWidget is mounted UNCONDITIONALLY here so it is in the
 * DOM on every route regardless of auth state — including during sign-in
 * loading and before registrationRole has resolved. The provider/staff hiding
 * gate lives INSIDE the widget itself (via a safe zustand selector that cannot
 * throw during render), so this layout never has to call useAuth() before
 * rendering the widget. If useAuth() suspends/throws during initial render,
 * the widget still mounts because it is a sibling that reads the store
 * directly rather than through the useAuth() hook chain.
 */
export function AppLayout() {
  const { user, isHydrating } = useAuth();
  const interfaceType = getInterfaceType(user?.registrationRole);

  // Boot hydration gate: while the auth store is rehydrating the session
  // from the persistent cookie (validateSession against the backend), we
  // show a minimal Clinical Crimson splash instead of the normal
  // TopNav/Sidebar/Outlet tree. This prevents authenticated returning users
  // from seeing the public landing page flash before their session resolves.
  // The EmergencyAmbulanceWidget stays mounted unconditionally below so it
  // remains in the DOM during hydration (it reads the store directly and
  // never throws during render).
  if (isHydrating) {
    return (
      <div
        className="bg-background text-primary flex min-h-svh flex-col items-center justify-center gap-3"
        data-ocid="app_layout.hydration_loading_state"
      >
        <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
        <span className="font-body text-sm">Loading…</span>
      </div>
    );
  }

  return (
    <div className="bg-background flex min-h-svh flex-col">
      <RedirectAuthenticated />
      <TopNav interfaceType={interfaceType} />
      <div className="flex flex-1">
        <Sidebar interfaceType={interfaceType} />
        <main className="bg-background flex-1 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
      <EmergencyAmbulanceWidget />
      <ChatWidget />
      {/*
        Toaster — mounted once in the shared app shell so every
        toast.success / toast.error call across the entire app (65+ files
        import toast from sonner) actually renders on screen. Previously the
        shadcn Toaster wrapper at components/ui/sonner.tsx was never mounted
        anywhere in the React tree, so all toasts fired into the void.

        position="top-right" keeps toasts clear of the bottom-right
        ChatWidget / EmergencyAmbulanceWidget. richColors renders success
        toasts green and error toasts red, consistent with the Clinical
        Crimson red-and-white theme. Mounted inside the provider tree
        (QueryClientProvider > InternetIdentityProvider > App > AppLayout)
        so the sonner wrapper's useTheme() call has a valid context.
      */}
      <Toaster position="top-right" richColors />
    </div>
  );
}
