import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Bolt,
  CheckCircle2,
  CircleUser,
  Crosshair,
  Flame,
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
  User,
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

  const activity = [12, 20, 8, 32, 18, 40, 28];
  const activityMax = Math.max(...activity);

  return (
    <div className="min-h-dvh bg-[#0B1120] pb-32 font-body text-white">
      {/* Top App Bar */}
      <nav className="sticky top-0 z-40 border-b border-white/5 bg-[#0B1120]/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border-2 border-white/20 bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-[0_6px_0_rgb(30_58_138),0_10px_20px_-6px_rgba(59,130,246,0.6)]">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Your avatar" className="h-full w-full object-cover" />
              ) : (
                <CircleUser className="h-6 w-6" />
              )}
            </div>
            <div className="flex flex-col leading-tight">
              <h1 className="font-display text-xl font-black tracking-tight text-white">GitFit</h1>
              <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-300">Lvl 12 · Dev</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-blue-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]">
              <Bolt className="h-5 w-5 fill-current" />
            </div>
            <button
              onClick={handleSignOut}
              aria-label="Sign out"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/70 transition hover:text-white active:translate-y-0.5"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-[1200px] space-y-5 px-5 pt-5">
        {/* Hero Active Status — 3D gradient card */}
        <section className="relative overflow-hidden rounded-[2rem] border-b-4 border-indigo-900/80 bg-gradient-to-br from-indigo-500 via-blue-600 to-blue-700 p-6 shadow-[0_20px_50px_-15px_rgba(37,99,235,0.55),inset_0_2px_4px_rgba(255,255,255,0.25)]">
          {/* Glow orbs */}
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan-300/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-52 w-52 rounded-full bg-indigo-400/30 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:14px_14px]" />

          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              Active Status
            </span>
            <h2 className="mt-3 font-display text-[26px] font-black leading-tight text-white">
              Hey {displayName}, ready to level up?
            </h2>
            <p className="mt-1 text-sm text-indigo-100/90">
              Your streak is heating up. Push 1 more commit to keep it alive!
            </p>

            {/* Milestone tile */}
            <div className="mt-5 rounded-2xl border border-white/20 bg-white/10 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_10px_25px_-15px_rgba(0,0,0,0.6)] backdrop-blur">
              <p className="text-center text-[10px] font-bold uppercase tracking-[0.25em] text-indigo-100/90">
                Next Milestone
              </p>
              <div className="mt-2 flex items-center justify-center gap-4">
                <TimeChunk value="08" label="HRS" />
                <div className="flex flex-col gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
                  <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
                </div>
                <TimeChunk value="42" label="MIN" />
              </div>
            </div>
          </div>
        </section>

        {/* Today's Goal — chunky card */}
        <section className="rounded-3xl border border-white/10 border-b-4 border-b-slate-900 bg-[#131C33] p-5 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.06)]">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-[0_5px_0_rgb(30_58_138),inset_0_1px_1px_rgba(255,255,255,0.35)]">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-extrabold leading-none text-white">Today&rsquo;s Goal</h3>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Keep the momentum going
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-black leading-none text-white">2/3</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Problems</p>
            </div>
          </div>

          <div className="mt-4 h-3 rounded-full bg-black/40 p-0.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
            <div className="h-full w-[66%] rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 shadow-[0_0_12px_rgba(52,211,153,0.55)]" />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-300">66% Completed</span>
            <button className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 transition hover:text-indigo-200">
              View details
            </button>
          </div>

          {/* 7-day sparkline */}
          <div className="mt-5 rounded-2xl bg-black/25 p-3 shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)]">
            <div className="flex items-end justify-between gap-1.5 h-16">
              {activity.map((v, i) => (
                <div key={i} className="flex flex-1 items-end justify-center h-full">
                  <div
                    className={`w-full rounded-t-md ${
                      i === activity.length - 1
                        ? "bg-gradient-to-t from-indigo-500 to-cyan-400 shadow-[0_0_10px_rgba(99,102,241,0.6)]"
                        : "bg-white/15"
                    }`}
                    style={{ height: `${(v / activityMax) * 100}%` }}
                  />
                </div>
              ))}
            </div>
            <p className="mt-2 text-right text-[10px] font-bold uppercase tracking-widest text-slate-500">
              7D Activity
            </p>
          </div>
        </section>

        {/* Next Reward — level card */}
        <section className="relative overflow-hidden rounded-3xl border border-emerald-500/20 border-b-4 border-b-emerald-900 bg-gradient-to-br from-[#0f2a1f] to-[#0b1120] p-5 shadow-[0_12px_30px_-10px_rgba(16,185,129,0.35),inset_0_1px_1px_rgba(255,255,255,0.06)]">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="relative">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-300/80">Next Reward</p>
            <div className="mt-1 flex items-end justify-between">
              <h3 className="font-display text-3xl font-black text-emerald-300 drop-shadow-[0_2px_8px_rgba(16,185,129,0.45)]">
                Level 12
              </h3>
              <span className="text-sm font-bold text-emerald-200">85%</span>
            </div>
            <p className="mt-1 text-xs font-semibold text-emerald-100/70">850 / 1000 XP</p>

            <div className="mt-3 h-3 rounded-full bg-black/40 p-0.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
              <div className="h-full w-[85%] rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 shadow-[0_0_10px_rgba(52,211,153,0.6)]" />
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)]">
                <Trophy className="h-5 w-5" />
              </div>
              <p className="text-sm text-slate-200">
                Unlock <span className="font-bold text-amber-300">Gold Badge</span> at Level 15
              </p>
            </div>
          </div>
        </section>

        {/* Stat Grid — 3D tiles */}
        <section className="grid grid-cols-2 gap-4">
          <StatCard
            label="Total Solved"
            value="128"
            accent="from-indigo-500 to-blue-600"
            border="border-b-indigo-900"
            icon={<Sparkles className="h-5 w-5" />}
            footer={
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                <TrendingUp className="h-3 w-3" /> +3 TODAY
              </span>
            }
          />
          <StatCard
            label="Current Streak"
            value="14"
            unit="Days"
            accent="from-orange-500 to-rose-500"
            border="border-b-orange-900"
            icon={<Flame className="h-5 w-5" />}
            footer={
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-300">
                <Bolt className="h-3 w-3 fill-current" /> TOP 5% OF DEVS
              </span>
            }
          />
          <StatCard
            label="Longest Streak"
            value="22"
            accent="from-emerald-500 to-teal-500"
            border="border-b-emerald-900"
            icon={<Medal className="h-5 w-5" />}
            footer={
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Personal Best · June
              </span>
            }
          />
          <StatCard
            label="Daily Target"
            value="5"
            accent="from-cyan-500 to-blue-500"
            border="border-b-cyan-900"
            icon={<Crosshair className="h-5 w-5" />}
            footer={
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Target set via profile
              </span>
            }
          />
        </section>

        {/* Recent Activity */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-white">Recent Activity</h3>
            <button className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 transition hover:text-indigo-200">
              See all
            </button>
          </div>
          <ul className="space-y-3">
            <ActivityItem
              icon={<CheckCircle2 className="h-5 w-5" />}
              iconClass="bg-emerald-500/15 text-emerald-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)]"
              barClass="bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.6)]"
              title="Valid Anagram"
              tag="EASY"
              tagClass="border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
              subtitle="2 hours ago · LeetCode"
              xp="+15 XP"
              xpClass="text-emerald-300"
            />
            <ActivityItem
              icon={<Star className="h-5 w-5" />}
              iconClass="bg-indigo-500/15 text-indigo-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)]"
              barClass="bg-indigo-400 shadow-[0_0_10px_rgba(99,102,241,0.6)]"
              title="7-Day Streak Achieved"
              tag="MILESTONE"
              tagClass="border-indigo-400/30 bg-indigo-500/10 text-indigo-300"
              subtitle="1 day ago · Platform Reward"
              xp="+100 XP"
              xpClass="text-indigo-300"
            />
            <ActivityItem
              icon={<Terminal className="h-5 w-5" />}
              iconClass="bg-cyan-500/15 text-cyan-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)]"
              barClass="bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.6)]"
              title="Two Sum · Refactored"
              tag="MEDIUM"
              tagClass="border-cyan-400/30 bg-cyan-500/10 text-cyan-300"
              subtitle="Yesterday · LeetCode"
              xp="+25 XP"
              xpClass="text-cyan-300"
            />
          </ul>
        </section>
      </main>

      {/* Floating Action Button */}
      <button
        aria-label="Log a new commit"
        className="fixed bottom-24 right-5 z-40 flex h-16 w-16 items-center justify-center rounded-2xl border-b-4 border-indigo-900 bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-[0_15px_30px_-6px_rgba(59,130,246,0.55),inset_0_2px_4px_rgba(255,255,255,0.35)] transition active:translate-y-1 active:border-b-0 active:shadow-[0_6px_20px_-6px_rgba(59,130,246,0.55)]"
      >
        <Plus className="h-8 w-8" strokeWidth={2.5} />
      </button>

      {/* Bottom Nav — floating glass */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/5 bg-[#0B1120]/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-around px-2 py-2">
          <BottomTab icon={<HomeIcon className="h-5 w-5" />} label="Home" active />
          <BottomTab icon={<BarChart3 className="h-5 w-5" />} label="Insights" />
          <BottomTab icon={<Target className="h-5 w-5" />} label="Goals" />
          <BottomTab icon={<Medal className="h-5 w-5" />} label="Badges" />
          <BottomTab icon={<User className="h-5 w-5" />} label="Profile" />
        </div>
      </nav>
    </div>
  );
}

function TimeChunk({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="font-display text-[44px] font-black leading-none text-white tabular-nums drop-shadow-[0_2px_10px_rgba(255,255,255,0.35)]">
        {value}
      </span>
      <span className="text-[11px] font-bold uppercase tracking-widest text-indigo-100/90">{label}</span>
    </div>
  );
}

function StatCard({
  label,
  value,
  unit,
  icon,
  footer,
  accent,
  border,
}: {
  label: string;
  value: string;
  unit?: string;
  icon: React.ReactNode;
  footer: React.ReactNode;
  accent: string;
  border: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-white/10 border-b-4 ${border} bg-[#131C33] p-4 shadow-[0_10px_25px_-10px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.06)] transition active:translate-y-0.5`}
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/[0.04] blur-2xl" />
      <div className="flex items-start justify-between">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_4px_10px_-4px_rgba(0,0,0,0.6)]`}
        >
          {icon}
        </div>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-display text-3xl font-black text-white tabular-nums">{value}</span>
        {unit && <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{unit}</span>}
      </div>
      <div className="mt-2">{footer}</div>
    </div>
  );
}

function ActivityItem({
  icon,
  iconClass,
  barClass,
  title,
  tag,
  tagClass,
  subtitle,
  xp,
  xpClass,
}: {
  icon: React.ReactNode;
  iconClass: string;
  barClass: string;
  title: string;
  tag: string;
  tagClass: string;
  subtitle: string;
  xp: string;
  xpClass: string;
}) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-white/10 border-b-2 border-b-black/60 bg-[#131C33] p-3 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.05)]">
      <div className={`h-10 w-1 rounded-full ${barClass}`} />
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconClass}`}>{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-bold text-white">{title}</p>
          <span className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${tagClass}`}>
            {tag}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[11px] text-slate-400">{subtitle}</p>
      </div>
      <span className={`font-display text-sm font-black ${xpClass}`}>{xp}</span>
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
      className={`flex flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 transition ${
        active ? "text-indigo-300" : "text-slate-500 hover:text-slate-300"
      }`}
    >
      <div
        className={
          active
            ? "flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-[0_4px_0_rgb(30_58_138),inset_0_1px_1px_rgba(255,255,255,0.35)]"
            : "flex h-9 w-9 items-center justify-center"
        }
      >
        {icon}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </button>
  );
}
