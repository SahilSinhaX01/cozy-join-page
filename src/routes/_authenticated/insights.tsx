import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Bolt,
  Code2,
  Grid3x3,
  Home as HomeIcon,
  LogOut,
  Lock,
  Medal,
  Bug,
  Swords,
  Target,
  Terminal,
  Timer,
  TrendingUp,
  User,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/insights")({
  head: () => ({
    meta: [
      { title: "GitFit — Performance Insights" },
      {
        name: "description",
        content: "Analyze your coding velocity, challenge distribution, and platform progress on GitFit.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Insights,
});

const WEEK = [
  { day: "MON", value: 6 },
  { day: "TUE", value: 3 },
  { day: "WED", value: 8 },
  { day: "THU", value: 5 },
  { day: "FRI", value: 12, active: true },
  { day: "SAT", value: 4 },
  { day: "SUN", value: 4 },
];

function Insights() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/signin", replace: true });
  }

  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;
  const max = Math.max(...WEEK.map((d) => d.value));

  // Donut math (r=42, C≈263.9)
  const C = 2 * Math.PI * 42;
  const easyPct = 0.5;
  const medPct = 0.33;
  const hardPct = 0.17;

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
                <User className="h-6 w-6" />
              )}
            </div>
            <div className="flex flex-col leading-tight">
              <h1 className="font-display text-xl font-black tracking-tight text-[#0b1220]">GitFit</h1>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">Insights</span>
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
        {/* Header */}
        <header>
          <h2 className="font-display text-[26px] font-black leading-tight tracking-tight text-[#0b1220]">
            Performance Insights
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Analyzing your coding velocity and challenge distribution.
          </p>
        </header>

        {/* Weekly Activity */}
        <section className="rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-indigo-700">
                Velocity
              </span>
              <h3 className="mt-1 font-display text-lg font-extrabold text-[#0b1220]">Weekly Activity</h3>
            </div>
            <div className="flex flex-col items-end">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-black tabular-nums text-[#0b1220]">42</span>
                <span className="inline-flex items-center gap-0.5 text-xs font-bold text-emerald-700">
                  <TrendingUp className="h-3 w-3" /> +12%
                </span>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Solved this week
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(15,23,42,0.04)]">
            <div className="flex h-40 items-end justify-between gap-2">
              {WEEK.map((d) => (
                <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-full w-full items-end justify-center">
                    <div
                      className={`w-full max-w-[28px] rounded-t-lg transition-all ${
                        d.active
                          ? "bg-indigo-600 ring-4 ring-indigo-600/10"
                          : "bg-slate-200"
                      }`}
                      style={{ height: `${(d.value / max) * 100}%` }}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider ${
                      d.active ? "text-indigo-700" : "text-slate-500"
                    }`}
                  >
                    {d.day}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Difficulty + Time */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Challenge Difficulty */}
          <div className="rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Challenge Difficulty</h3>
            <div className="mt-5 flex items-center gap-6">
              <div className="relative h-32 w-32 flex-shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="#eef2f7" strokeWidth="12" />
                  {/* Easy */}
                  <circle
                    cx="50" cy="50" r="42" fill="none"
                    stroke="#0b1220" strokeWidth="12" strokeLinecap="butt"
                    strokeDasharray={`${C * easyPct} ${C}`}
                    strokeDashoffset="0"
                  />
                  {/* Medium */}
                  <circle
                    cx="50" cy="50" r="42" fill="none"
                    stroke="#4f46e5" strokeWidth="12" strokeLinecap="butt"
                    strokeDasharray={`${C * medPct} ${C}`}
                    strokeDashoffset={`${-C * easyPct}`}
                  />
                  {/* Hard */}
                  <circle
                    cx="50" cy="50" r="42" fill="none"
                    stroke="#cbd5e1" strokeWidth="12" strokeLinecap="butt"
                    strokeDasharray={`${C * hardPct} ${C}`}
                    strokeDashoffset={`${-C * (easyPct + medPct)}`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-2xl font-black leading-none tabular-nums text-[#0b1220]">
                    128
                  </span>
                  <span className="mt-1 text-[9px] font-black uppercase tracking-widest text-slate-500">
                    Solved
                  </span>
                </div>
              </div>
              <ul className="flex-1 space-y-3">
                <LegendRow color="#0b1220" label="Easy" value="50%" />
                <LegendRow color="#4f46e5" label="Medium" value="33%" />
                <LegendRow color="#cbd5e1" label="Hard" value="17%" />
              </ul>
            </div>
          </div>

          {/* Time Spent */}
          <div className="relative overflow-hidden rounded-3xl border border-slate-800/60 bg-gradient-to-br from-slate-900 via-slate-900 to-[#0b1220] p-5 text-white shadow-xl shadow-slate-900/20">
            <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:14px_14px]" />
            <div className="relative">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white backdrop-blur">
                <Timer className="h-5 w-5" />
              </div>
              <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-400">
                Time Spent Coding
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <h3 className="font-display text-3xl font-black tabular-nums">24.5h</h3>
                <span className="text-xs font-bold text-emerald-400">+2.1h</span>
              </div>
              <p className="mt-4 text-xs text-slate-400">
                Peak performance at <span className="font-semibold text-white">10:00 PM</span>
              </p>
            </div>
          </div>
        </section>

        {/* Platform Progress */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Platform Progress</h3>
            <button className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 transition hover:text-[#0b1220]">
              Sync platforms
            </button>
          </div>
          <div className="space-y-3">
            <PlatformRow
              icon={<Terminal className="h-5 w-5" />}
              name="LeetCode"
              rank="Top 12% Global"
              solved="84 / 128 Solved"
              level="Lvl 14 Expert"
              percent={65}
            />
            <PlatformRow
              icon={<Code2 className="h-5 w-5" />}
              name="Codeforces"
              rank="Specialist"
              solved="44 / 128 Solved"
              level="1420 Rating"
              percent={35}
            />
          </div>
        </section>

        {/* Milestones */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Earned Milestones</h3>
            <button className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 transition hover:text-[#0b1220]">
              History
            </button>
          </div>
          <div className="-mx-5 flex gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Milestone icon={<Grid3x3 className="h-8 w-8" />} name="Array Master" meta="Lvl 3 Earned" rarity="EPIC" />
            <Milestone icon={<Bug className="h-8 w-8" />} name="Bug Squasher" meta="Lvl 1 Earned" rarity="RARE" />
            <Milestone icon={<Swords className="h-8 w-8" />} name="7-Day Warrior" meta="Lvl 2 Earned" rarity="LEGEND" />
            <Milestone icon={<Lock className="h-7 w-7" />} name="World Class" meta="Locked" locked />
          </div>
        </section>
      </main>

      {/* Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-around px-2 py-2">
          <BottomTab to="/dashboard" icon={<HomeIcon className="h-5 w-5" />} label="Home" />
          <BottomTab to="/insights" icon={<BarChart3 className="h-5 w-5" />} label="Insights" active />
          <BottomTab icon={<Target className="h-5 w-5" />} label="Goals" />
          <BottomTab icon={<Medal className="h-5 w-5" />} label="Badges" />
          <BottomTab icon={<User className="h-5 w-5" />} label="Profile" />
        </div>
      </nav>
    </div>
  );
}

function LegendRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <li className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
        <span className="text-sm font-medium text-slate-700">{label}</span>
      </div>
      <span className="text-sm font-bold tabular-nums text-[#0b1220]">{value}</span>
    </li>
  );
}

function PlatformRow({
  icon,
  name,
  rank,
  solved,
  level,
  percent,
}: {
  icon: React.ReactNode;
  name: string;
  rank: string;
  solved: string;
  level: string;
  percent: number;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-4 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_10px_22px_-16px_rgba(15,23,42,0.22)]">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-sm font-bold text-[#0b1220]">{name}</h4>
          <span className="text-[11px] font-semibold text-slate-600">{rank}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-indigo-600" style={{ width: `${percent}%` }} />
        </div>
        <div className="mt-2 flex justify-between">
          <span className="text-[10px] font-medium text-slate-600">{solved}</span>
          <span className="text-[10px] font-bold text-indigo-700">{level}</span>
        </div>
      </div>
    </div>
  );
}

function Milestone({
  icon,
  name,
  meta,
  rarity,
  locked,
}: {
  icon: React.ReactNode;
  name: string;
  meta: string;
  rarity?: "EPIC" | "RARE" | "LEGEND";
  locked?: boolean;
}) {
  const rarityBg =
    rarity === "LEGEND"
      ? "bg-amber-500"
      : rarity === "EPIC"
      ? "bg-indigo-600"
      : rarity === "RARE"
      ? "bg-sky-500"
      : "";
  return (
    <div className={`flex min-w-[120px] flex-col items-center ${locked ? "opacity-50" : ""}`}>
      <div className="relative mb-3">
        <div
          className={`flex h-20 w-20 items-center justify-center rounded-full border ${
            locked
              ? "border-2 border-dashed border-slate-300 bg-slate-100 text-slate-400"
              : "border-slate-200 bg-white text-[#0b1220] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_22px_-16px_rgba(15,23,42,0.3)] ring-4 ring-slate-100"
          }`}
        >
          {icon}
        </div>
        {rarity && (
          <span
            className={`absolute -bottom-1 -right-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-sm ${rarityBg}`}
          >
            {rarity}
          </span>
        )}
      </div>
      <span className="text-center text-[11px] font-bold text-[#0b1220]">{name}</span>
      <span className="mt-1 text-[9px] text-slate-500">{meta}</span>
    </div>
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
