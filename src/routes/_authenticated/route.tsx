import { createFileRoute, Outlet, redirect, retainSearchParams, useLocation } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { BadgeUnlockNotifier } from "@/components/BadgeUnlockNotifier";
import { MakeThemeProvider, useMakeAppearance } from "@/lib/make/theme-context";

const layoutSearchSchema = z.object({
  range: fallback(z.string(), "7D").default("7D"),
  focus: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  validateSearch: zodValidator(layoutSearchSchema),
  search: {
    middlewares: [retainSearchParams(["range", "focus"])],
  },
  beforeLoad: async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      throw redirect({ to: "/signin" });
    }
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/signin" });
    }
    return { user: data.user };
  },
  component: AuthenticatedLayout,
});

const LENS_ROUTES = ["/dashboard", "/insights", "/goals", "/badges", "/profile"];

function AuthenticatedShell({ userId }: { userId: string }) {
  const { appearance, accentColor } = useMakeAppearance();
  const { pathname } = useLocation();
  const lensIndex = LENS_ROUTES.findIndex((r) => pathname.startsWith(r));

  return (
    <div
      className="app-theme"
      data-motion={appearance.motion}
      data-glass={appearance.glass}
      data-mode={appearance.dark ? "dark" : "light"}
      style={
        {
          "--green": accentColor,
          "--frost": `${appearance.frost}%`,
          "--lens": lensIndex >= 0 ? lensIndex : 0,
        } as React.CSSProperties
      }
    >
      <BadgeUnlockNotifier userId={userId} />
      <Outlet />
    </div>
  );
}

function AuthenticatedLayout() {
  const { user } = Route.useRouteContext();
  return (
    <MakeThemeProvider>
      <AuthenticatedShell userId={user.id} />
    </MakeThemeProvider>
  );
}
