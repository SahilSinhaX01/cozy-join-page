import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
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
    <div className="min-h-dvh bg-[#fafaf9] pb-32 font-body text-[#0b1220]">
      {/* Top App Bar */}
      <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 text-white">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Your avatar" className="h-full w-full object-cover" />
              ) : (
                <CircleUser className="h-6 w-6" />
              )}
            </div>
            <div className="flex flex-col leading-tight">
              <h1 className="font-display text-xl font-black tracking-tight text-[#0b1220]">GitFit</h1>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">Lvl 12 · Dev</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-slate-700 shadow-xs">
              <Bolt className="h-5 w-5" />
            </div>
            <button
              onClick={handleSignOut}
              aria-label="Sign out"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-slate-600 shadow-xs transition hover:text-[#0b1220]"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-[1200px] space-y-4 px-5 pt-5">
        {/* Hero Active Status — refined dark surface */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-800/60 bg-gradient-to-br from-slate-900 via-slate-900 to-[#0b1220] p-6 text-white shadow-xl shadow-slate-900/20">
          <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:14px_14px]" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-slate-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Active Status
            </span>
            <h2 className="mt-3 font-display text-[26px] font-black leading-tight">
              Hey {displayName}, ready to level up?
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Your streak is heating up. Push 1 more commit to keep it alive.
            </p>

            {/* Milestone tile */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-center text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">
                Next Milestone
              </p>
              <div className="mt-2 flex items-center justify-center gap-4">
                <TimeChunk value="08" label="HRS" />
                <div className="flex flex-col gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                </div>
                <TimeChunk value="42" label="MIN" />
              </div>
            </div>
          </div>
        </section>

        {/* Today's Goal */}
        <section className="rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-extrabold leading-none text-[#0b1220]">Today&rsquo;s Goal</h3>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Keep the momentum going
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-black leading-none text-[#0b1220] tabular-nums">2/3</p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600">Problems</p>
            </div>
          </div>

          <div className="mt-4 h-2 rounded-full bg-slate-100">
            <div className="h-full w-[66%] rounded-full bg-indigo-600" />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">66% Completed</span>
            <button className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 transition hover:text-[#0b1220]">
              View details
            </button>
          </div>

          {/* 7-day sparkline */}
          <div className="mt-5 rounded-2xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(15,23,42,0.04),0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-end justify-between gap-1.5 h-16">
              {activity.map((v, i) => (
                <div key={i} className="flex flex-1 items-end justify-center h-full">
                  <div
                    className={`w-full rounded-t-md ${
                      i === activity.length - 1 ? "bg-indigo-600" : "bg-slate-200"
                    }`}
                    style={{ height: `${(v / activityMax) * 100}%` }}
                  />
                </div>
              ))}
            </div>
            <p className="mt-2 text-right text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              7D Activity
            </p>
          </div>
        </section>

        {/* Next Reward */}
        <section className="rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-600">Next Reward</p>
          <div className="mt-1 flex items-end justify-between">
            <h3 className="font-display text-3xl font-black text-[#0b1220]">Level 12</h3>
            <span className="text-sm font-semibold text-slate-600 tabular-nums">85%</span>
          </div>
          <p className="mt-1 text-xs font-medium text-slate-600 tabular-nums">850 / 1000 XP</p>

          <div className="mt-3 h-2 rounded-full bg-slate-100">
            <div className="h-full w-[85%] rounded-full bg-indigo-600" />
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(15,23,42,0.04)]">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-700 border border-slate-200">
              <Trophy className="h-5 w-5" />
            </div>
            <p className="text-sm text-slate-700">
              Unlock <span className="font-semibold text-[#0b1220]">Gold Badge</span> at Level 15
            </p>
          </div>
        </section>

        {/* Stat Grid */}
        <section className="grid grid-cols-2 gap-3">
          <StatCard
            label="Total Solved"
            value="128"
            icon={<Sparkles className="h-5 w-5" />}
            footer={
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
                <TrendingUp className="h-3 w-3" /> +3 today
              </span>
            }
          />
          <StatCard
            label="Current Streak"
            value="14"
            unit="Days"
            icon={<Flame className="h-5 w-5" />}
            footer={
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
                Top 5% of devs
              </span>
            }
          />
          <StatCard
            label="Longest Streak"
            value="22"
            icon={<Medal className="h-5 w-5" />}
            footer={
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                Personal best · June
              </span>
            }
          />
          <StatCard
            label="Daily Target"
            value="5"
            icon={<Crosshair className="h-5 w-5" />}
            footer={
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                Set via profile
              </span>
            }
          />
        </section>

        {/* Recent Activity */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Recent Activity</h3>
            <button className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 transition hover:text-[#0b1220]">
              See all
            </button>
          </div>
          <ul className="divide-y divide-slate-100 rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
            <ActivityItem
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="Valid Anagram"
              tag="EASY"
              subtitle="2 hours ago · LeetCode"
              xp="+15 XP"
            />
            <ActivityItem
              icon={<Star className="h-5 w-5" />}
              title="7-Day Streak Achieved"
              tag="MILESTONE"
              subtitle="1 day ago · Platform Reward"
              xp="+100 XP"
            />
            <ActivityItem
              icon={<Terminal className="h-5 w-5" />}
              title="Two Sum · Refactored"
              tag="MEDIUM"
              subtitle="Yesterday · LeetCode"
              xp="+25 XP"
            />
          </ul>
        </section>
      </main>

      {/* Floating Action Button */}
      <button
        aria-label="Log a new commit"
        className="fixed bottom-24 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-b from-slate-800 to-[#0b1220] text-white shadow-lg shadow-slate-900/30 transition active:translate-y-0.5"
      >
        <Plus className="h-7 w-7" strokeWidth={2.25} />
      </button>

      {/* Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-around px-2 py-2">
          <BottomTab to="/dashboard" icon={<HomeIcon className="h-5 w-5" />} label="Home" active />
          <BottomTab to="/insights" icon={<BarChart3 className="h-5 w-5" />} label="Insights" />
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
      <span className="font-display text-[44px] font-black leading-none text-white tabular-nums">{value}</span>
      <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">{label}</span>
    </div>
  );
}

function StatCard({
  label,
  value,
  unit,
  icon,
  footer,
}: {
  label: string;
  value: string;
  unit?: string;
  icon: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-4 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_10px_22px_-16px_rgba(15,23,42,0.22)] transition hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_4px_rgba(15,23,42,0.06),0_18px_32px_-18px_rgba(15,23,42,0.3)]">
      <div className="flex items-start justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">{label}</p>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
          {icon}
        </div>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-display text-3xl font-black text-[#0b1220] tabular-nums">{value}</span>
        {unit && <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">{unit}</span>}
      </div>
      <div className="mt-2">{footer}</div>
    </div>
  );
}

function ActivityItem({
  icon,
  title,
  tag,
  subtitle,
  xp,
}: {
  icon: React.ReactNode;
  title: string;
  tag: string;
  subtitle: string;
  xp: string;
}) {
  return (
    <li className="flex items-center gap-3 p-4">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold text-[#0b1220]">{title}</p>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-slate-600">
            {tag}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[11px] text-slate-600">{subtitle}</p>
      </div>
      <span className="font-display text-sm font-black text-[#0b1220] tabular-nums">{xp}</span>
    </li>
  );
}

function BottomTab({
  to,
  icon,
  label,
  active,
}: {
  to?: "/dashboard" | "/insights";
  icon: React.ReactNode;
  label: string;
  active?: boolean;
}) {
  const inner = (
    <>
      {active && (
        <span
          aria-hidden
          className="absolute -top-0.5 left-1/2 h-1 w-8 -translate-x-1/2 rounded-full bg-indigo-600"
        />
      )}
      <div
        className={
          active
            ? "flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-[0_6px_16px_-6px_rgba(15,23,42,0.5)] ring-4 ring-indigo-600/10"
            : "flex h-9 w-9 items-center justify-center"
        }
      >
        {icon}
      </div>
      <span
        className={`text-[10px] font-semibold uppercase tracking-wider ${
          active ? "text-[#0b1220]" : ""
        }`}
      >
        {label}
      </span>
    </>
  );
  const cls = `relative flex flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 transition ${
    active ? "text-[#0b1220]" : "text-slate-500 hover:text-slate-600"
  }`;
  if (to) {
    return (
      <Link to={to} className={cls}>
        {inner}
      </Link>
    );
  }
  return <button className={cls}>{inner}</button>;
}
