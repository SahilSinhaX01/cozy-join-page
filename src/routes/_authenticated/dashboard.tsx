import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Award,
  BarChart3,
  Bolt,
  CalendarClock,
  CheckCircle2,
  CircleUser,
  Crosshair,
  Home as HomeIcon,
  LogOut,
  Medal,
  Plus,
  Sparkles,
  Star,
  Target,
  Terminal,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "GitFit — Dashboard" },
      { name: "description", content: "Track your streak, XP, and daily goals on your GitFit dashboard." },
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

  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ??
    user?.email?.split("@")[0] ??
    "Dev";

  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  return (
    <div className="min-h-dvh bg-background pb-28 font-body text-on-background">
      {/* Top App Bar */}
      <nav className="sticky top-0 z-40 bg-surface shadow-sm">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-4 py-2">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-primary bg-primary-fixed text-primary">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="Your avatar" className="h-full w-full object-cover" />
              ) : (
                <CircleUser className="h-6 w-6" />
              )}
            </div>
            <h1 className="font-display text-2xl font-black tracking-tight text-primary">
              GitFit
            </h1>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Boosts"
              className="rounded-full p-2 text-primary transition-colors hover:bg-surface-container-low active:scale-95"
            >
              <Zap className="h-6 w-6 fill-primary" />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-low active:scale-95"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-[1200px] px-4 py-6">
        {/* Hero */}
        <section className="relative mb-8 overflow-hidden rounded-3xl border border-primary/20 bg-primary-container p-5 text-on-primary-container shadow-lg">
          <div className="pointer-events-none absolute inset-0 opacity-[0.15]"
            style={{
              backgroundImage:
                "radial-gradient(at 0% 0%, rgba(255,255,255,0.4) 0%, transparent 50%), radial-gradient(at 100% 100%, rgba(255,255,255,0.25) 0%, transparent 50%)",
            }}
          />
          <Terminal
            className="pointer-events-none absolute -bottom-6 -right-6 h-40 w-40 text-white/10"
            strokeWidth={1.5}
          />

          <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex-1">
              <span className="inline-block rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white">
                Active Status
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold leading-tight text-white">
                Hey {displayName}, ready to level up?
              </h2>
              <p className="mt-1 max-w-[280px] text-sm text-white/90">
                Your streak is heating up. Push 1 more commit to keep it alive!
              </p>
            </div>

            <div className="flex min-w-[160px] flex-col items-center rounded-2xl border border-white/20 bg-black/10 p-5 backdrop-blur-xl">
              <span className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70">
                Next Milestone
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-display text-4xl font-black text-white">08</span>
                <span className="text-[10px] font-bold text-white/60">HRS</span>
                <span className="mx-1 font-display text-4xl font-black text-white/50">:</span>
                <span className="font-display text-4xl font-black text-white">42</span>
                <span className="text-[10px] font-bold text-white/60">MIN</span>
              </div>
            </div>
          </div>
        </section>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Today's Goal */}
          <div className="rounded-2xl border border-surface-container/50 bg-surface-container-lowest p-6 shadow-tonal md:col-span-8">
            <div className="mb-6 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-container/10 text-primary-container">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold leading-tight text-on-surface">
                    Today's Goal
                  </h3>
                  <p className="text-xs font-semibold uppercase tracking-wider text-outline">
                    Keep the momentum going
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-lg font-bold text-primary">2/3</span>
                <span className="block text-xs font-semibold uppercase tracking-wider text-outline">
                  Problems
                </span>
              </div>
            </div>

            <div className="flex flex-col items-end gap-6 sm:flex-row">
              <div className="w-full flex-1">
                <div className="mb-2 h-3 w-full overflow-hidden rounded-full bg-surface-container">
                  <div className="h-full rounded-full bg-primary-container transition-all duration-700" style={{ width: "66.6%" }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-outline">66% Completed</span>
                  <button type="button" className="text-xs font-bold uppercase tracking-wider text-primary hover:underline">
                    View Details
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1">
                <div className="flex h-10 items-end gap-[3px] px-1">
                  {[40, 60, 30, 80, 50, 90, 65].map((h, i) => (
                    <div
                      key={i}
                      className={`w-1 rounded-sm ${i === 6 ? "bg-primary" : "bg-primary/20"}`}
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-outline">
                  7D Activity
                </span>
              </div>
            </div>
          </div>

          {/* Next Reward */}
          <div className="flex flex-col justify-between rounded-2xl border border-surface-container/50 bg-surface-container-lowest p-6 shadow-tonal md:col-span-4">
            <div>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-outline">
                Next Reward
              </h3>
              <span className="font-display text-3xl font-black text-tertiary">Level 12</span>
            </div>
            <div className="mt-6">
              <div className="mb-2 flex justify-between text-xs font-semibold">
                <span className="text-outline">850 / 1000 XP</span>
                <span className="font-bold text-tertiary">85%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container">
                <div className="h-full bg-tertiary-container transition-all duration-700" style={{ width: "85%" }} />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3 border-t border-surface-container pt-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-tertiary/10 text-tertiary">
                <Trophy className="h-4 w-4" />
              </div>
              <p className="text-xs text-on-surface-variant">
                Unlock <span className="font-bold text-tertiary">Gold Badge</span> at Level 15
              </p>
            </div>
          </div>

          {/* Stat Grid */}
          <div className="grid grid-cols-2 gap-4 md:col-span-12 lg:grid-cols-4">
            <StatCard
              label="Total Solved"
              value="128"
              valueTone="text-primary"
              cardTone="bg-primary/5 border-primary/20"
              blobTone="bg-primary/10"
              icon={<Sparkles className="h-6 w-6 text-primary" />}
              trailing={
                <span className="inline-flex items-center gap-1 rounded-full border border-tertiary/20 bg-tertiary/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-tertiary">
                  <TrendingUp className="h-3 w-3" />
                  +3 today
                </span>
              }
            />
            <StatCard
              label="Current Streak"
              value="14 Days"
              valueTone="text-secondary-container"
              cardTone="bg-secondary-container/5 border-secondary-container/20"
              blobTone="bg-secondary-container/10"
              icon={<Bolt className="h-6 w-6 fill-secondary-container text-secondary-container" />}
              trailing={
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary-container px-2 py-0.5 text-[10px] font-black uppercase tracking-tight text-white shadow-sm">
                  <Bolt className="h-3 w-3" />
                  Top 5% of devs
                </span>
              }
            />
            <StatCard
              label="Longest Streak"
              value="22"
              valueTone="text-tertiary-container"
              cardTone="bg-surface-container-lowest border-surface-container/50"
              blobTone=""
              icon={
                <div className="rounded-xl bg-tertiary-container/10 p-1.5 text-tertiary-container">
                  <Medal className="h-5 w-5" />
                </div>
              }
              trailing={
                <p className="text-[11px] font-medium uppercase tracking-wider text-outline">
                  Personal Best • June
                </p>
              }
            />
            <StatCard
              label="Daily Target"
              value="5"
              valueTone="text-primary-container"
              cardTone="bg-surface-container-lowest border-surface-container/50"
              blobTone=""
              icon={
                <div className="rounded-xl bg-primary-container/10 p-1.5 text-primary-container">
                  <Crosshair className="h-5 w-5" />
                </div>
              }
              trailing={
                <p className="text-[11px] font-medium uppercase tracking-wider text-outline">
                  Target set via Profile
                </p>
              }
            />
          </div>

          {/* Recent Activity */}
          <div className="md:col-span-12">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-on-surface">Recent Activity</h3>
              <button type="button" className="text-xs font-bold uppercase tracking-wider text-primary hover:underline">
                See All
              </button>
            </div>
            <ul className="space-y-3">
              <ActivityItem
                icon={<CheckCircle2 className="h-6 w-6" />}
                iconBg="bg-tertiary-fixed text-on-tertiary-fixed-variant"
                title="Valid Anagram"
                tag={{ label: "Easy", classes: "border-tertiary/20 bg-tertiary/10 text-tertiary" }}
                meta={["2 hours ago", "LeetCode"]}
                xp="+15 XP"
                xpTone="text-tertiary"
              />
              <ActivityItem
                icon={<Star className="h-6 w-6" />}
                iconBg="bg-primary-fixed text-on-primary-fixed-variant"
                title="7-Day Streak Achieved"
                tag={{ label: "Milestone", classes: "border-primary/20 bg-primary/10 text-primary" }}
                meta={["1 day ago", "Platform Reward"]}
                xp="+100 XP"
                xpTone="text-primary"
              />
            </ul>
          </div>
        </div>
      </main>

      {/* Floating add button */}
      <button
        type="button"
        aria-label="Log activity"
        className="fixed bottom-24 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-lg transition-transform hover:-translate-y-0.5 active:scale-95"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 z-40 flex w-full items-center justify-around rounded-t-2xl bg-inverse-surface px-2 pb-3 pt-2 shadow-lg">
        <BottomTab active icon={<HomeIcon className="h-5 w-5" />} label="Home" />
        <BottomTab icon={<BarChart3 className="h-5 w-5" />} label="Insights" />
        <BottomTab icon={<CalendarClock className="h-5 w-5" />} label="Goals" />
        <BottomTab icon={<Award className="h-5 w-5" />} label="Badges" />
        <BottomTab icon={<CircleUser className="h-5 w-5" />} label="Profile" />
      </nav>
    </div>
  );
}

function StatCard({
  label,
  value,
  valueTone,
  cardTone,
  blobTone,
  icon,
  trailing,
}: {
  label: string;
  value: string;
  valueTone: string;
  cardTone: string;
  blobTone: string;
  icon: React.ReactNode;
  trailing: React.ReactNode;
}) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border p-5 shadow-tonal transition-transform hover:-translate-y-1 ${cardTone}`}>
      {blobTone ? (
        <div className={`pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full blur-3xl ${blobTone}`} />
      ) : null}
      <div className="relative z-10 mb-2 flex items-start justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-outline">{label}</span>
        <div className="flex h-10 w-10 items-center justify-center">{icon}</div>
      </div>
      <p className={`relative z-10 font-display text-3xl font-black leading-none ${valueTone}`}>
        {value}
      </p>
      <div className="relative z-10 mt-2">{trailing}</div>
    </div>
  );
}

function ActivityItem({
  icon,
  iconBg,
  title,
  tag,
  meta,
  xp,
  xpTone,
}: {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  tag: { label: string; classes: string };
  meta: string[];
  xp: string;
  xpTone: string;
}) {
  return (
    <li className="flex items-center justify-between rounded-2xl border border-surface-container/30 bg-surface-container-lowest p-4 shadow-tonal transition-colors hover:bg-surface-container-low/30">
      <div className="flex items-center gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl shadow-sm ${iconBg}`}>
          {icon}
        </div>
        <div>
          <div className="mb-1 flex items-center gap-2">
            <h4 className="font-bold text-on-surface">{title}</h4>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-black uppercase tracking-widest ${tag.classes}`}>
              {tag.label}
            </span>
          </div>
          <p className="flex items-center gap-2 text-xs text-outline">
            {meta.map((m, i) => (
              <span key={i} className="flex items-center gap-2">
                {i > 0 ? <span className="h-1 w-1 rounded-full bg-outline/30" /> : null}
                <span>{m}</span>
              </span>
            ))}
          </p>
        </div>
      </div>
      <p className={`font-display text-lg font-black ${xpTone}`}>{xp}</p>
    </li>
  );
}

function BottomTab({
  icon,
  label,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      className={`flex flex-col items-center justify-center rounded-xl px-3 py-1.5 transition-all active:scale-90 ${
        active
          ? "bg-primary-container text-on-primary-container"
          : "text-outline-variant hover:text-primary-fixed-dim"
      }`}
    >
      {icon}
      <span className="mt-0.5 text-[11px] font-semibold">{label}</span>
    </button>
  );
}

// Keep Activity import used by tree-shaking sanity in dev builds.
void Activity;
