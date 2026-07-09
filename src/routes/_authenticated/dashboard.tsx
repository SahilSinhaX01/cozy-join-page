import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Flame, LogOut, Star, Zap } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "GitFit — Dashboard" },
      { name: "description", content: "Your GitFit dashboard." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/signin", replace: true });
  }

  return (
    <main className="min-h-dvh bg-background font-body text-on-surface">
      <header className="border-b border-surface-container-high bg-surface-container-lowest">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <Zap className="h-6 w-6 fill-primary text-primary" />
            <span className="font-display text-xl font-black tracking-tight text-primary">
              GitFit
            </span>
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 rounded-lg border-2 border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-container"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-on-background sm:text-4xl">
          Welcome back
          {user?.email ? (
            <>
              , <span className="text-primary">{user.email}</span>
            </>
          ) : null}
          !
        </h1>
        <p className="mt-2 max-w-xl font-body text-on-surface-variant">
          Your streak starts today. Commit code, earn XP, level up.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard icon={<Flame className="h-6 w-6" />} label="DAY STREAK" value="1" tone="secondary" />
          <StatCard icon={<Star className="h-6 w-6" />} label="TOTAL XP" value="0" tone="tertiary" />
        </div>
      </section>
    </main>
  );
}

function StatCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "secondary" | "tertiary";
}) {
  const toneClass =
    tone === "secondary"
      ? "text-secondary-container"
      : "text-tertiary";
  return (
    <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-5 shadow-tonal">
      <div className={`mb-2 ${toneClass}`}>{icon}</div>
      <div className="font-display text-4xl font-black leading-none text-on-surface">{value}</div>
      <div className="mt-2 font-body text-xs font-semibold tracking-widest text-on-surface-variant">
        {label}
      </div>
    </div>
  );
}
