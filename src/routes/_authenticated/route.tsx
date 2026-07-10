import { createFileRoute, Outlet, redirect, retainSearchParams } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { BadgeUnlockNotifier } from "@/components/BadgeUnlockNotifier";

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

function AuthenticatedLayout() {
  const { user } = Route.useRouteContext();
  return (
    <>
      <BadgeUnlockNotifier userId={user.id} />
      <Outlet />
    </>
  );
}
