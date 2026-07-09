import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import {
  Bolt,
  Flame,
  LogOut,
  Sparkles,
  Target,
  TrendingUp,
  User,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/BottomNav";
import { DailyQuests, type Quest } from "@/components/DailyQuests";
import {
  getCoderAccounts,
  getHeatmap,
  getPlatformStats,
} from "@/lib/coding-sync.functions";
import {
  computeXP,
  currentStreak,
  formatXP,
  githubContributions,
  lastNValues,
  longestStreak,
  platformSolved,
  todayCount,
  totalProblemsSolved,
  type HeatmapDay,
  type PlatformStat,
} from "@/lib/coder-metrics";

export const Route = createFileRoute("/_authenticated/goals")({
  head: () => ({
    meta: [
      { title: "GitFit — Today's Quests" },
      {
        name: "description",
        content:
          "Track daily quests, streak milestones, and 90-day contribution consistency on GitFit.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: GoalsPage,
});


const DAILY_TARGET = 3;

function streakGoalFor(streak: number): number {
  const ladder = [7, 14, 30, 60, 90, 180, 365];
  for (const g of ladder) if (streak < g) return g;
  return Math.ceil(streak / 100) * 100;
}

function GoalsPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const accountsFn = useServerFn(getCoderAccounts);
  const statsFn = useServerFn(getPlatformStats);
  const heatmapFn = useServerFn(getHeatmap);

  const accountsQuery = useQuery({
    queryKey: ["coder", "accounts", user.id],
    queryFn: () => accountsFn(),
  });
  const statsQuery = useQuery({
    queryKey: ["coder", "stats", user.id],
    queryFn: () => statsFn() as Promise<PlatformStat[]>,
  });
  const heatmapQuery = useQuery({
    queryKey: ["coder", "heatmap", user.id],
    queryFn: () => heatmapFn() as Promise<HeatmapDay[]>,
  });

  const stats = statsQuery.data ?? [];
  const heatmap = heatmapQuery.data ?? [];
  const accounts = accountsQuery.data;
  const anyLinked = Boolean(
    accounts?.leetcode_handle || accounts?.codeforces_handle || accounts?.github_handle,
  );

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/signin", replace: true });
  }

  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  const streak = currentStreak(heatmap);
  const streakGoal = streakGoalFor(streak);
  const streakPct = Math.min(100, Math.round((streak / streakGoal) * 100));
  const today = todayCount(heatmap);
  const bestStreak = longestStreak(heatmap);
  const xp = computeXP(stats);
  const xpLabel = formatXP(xp);
  const totalSolved = totalProblemsSolved(stats);
  const ghToday = 0; // per-platform per-day not stored; kept as placeholder
  void ghToday;

  // Real 91-day heatmap intensities bucketed 0-4 based on relative activity.
  const heatmap91 = useMemo(() => {
    const values = lastNValues(heatmap, 91);
    const max = Math.max(...values, 1);
    return values.map((v) => {
      if (v <= 0) return 0;
      const pct = v / max;
      if (pct >= 0.75) return 4;
      if (pct >= 0.5) return 3;
      if (pct >= 0.25) return 2;
      return 1;
    });
  }, [heatmap]);
  const total = heatmap91.reduce((a, b) => a + b, 0);
  const totalHits = lastNValues(heatmap, 91).reduce((a, b) => a + b, 0);

  const heatColor = [
    "bg-slate-100",
    "bg-indigo-200",
    "bg-indigo-400",
    "bg-indigo-600",
    "bg-[#0b1220]",
  ];

  // Derive daily quests from real numbers. Users can still toggle for personal tracking.
  const derivedQuests: Quest[] = useMemo(() => {
    const list: Quest[] = [
      {
        id: "solve-today",
        title: "Solve a problem today",
        status: today >= 1 ? "done" : "todo",
        difficulty: "EASY",
        xp: 80,
        tag: "Warm-up",
      },
      {
        id: "daily-target",
        title: `Hit today's target · ${Math.min(today, DAILY_TARGET)} / ${DAILY_TARGET}`,
        status: today >= DAILY_TARGET ? "done" : "todo",
        difficulty: "MEDIUM",
        xp: 250,
        tag: "Daily Ritual",
      },
      {
        id: "keep-streak",
        title: streak > 0 ? `Extend ${streak}-day streak` : "Start a new streak",
        status: today >= 1 ? "done" : "todo",
        difficulty: "MEDIUM",
        xp: 150,
        tag: "Consistency",
      },
    ];
    if (accounts?.github_handle) {
      list.push({
        id: "github-push",
        title: "Ship a GitHub commit",
        status: githubContributions(stats) > 0 && today >= 1 ? "done" : "todo",
        difficulty: "EASY",
        xp: 100,
        tag: "Craftsmanship",
      });
    }
    if (accounts?.codeforces_handle && platformSolved(stats, "codeforces") > 0) {
      list.push({
        id: "cf-round",
        title: "Solve a Codeforces problem",
        status: today >= 1 && platformSolved(stats, "codeforces") > 0 ? "done" : "todo",
        difficulty: "HARD",
        xp: 300,
        tag: "Competitive",
      });
    }
    return list;
  }, [today, streak, accounts, stats]);

  const initialCompleted = derivedQuests.filter((q) => q.status === "done").length;
  const [questCounts, setQuestCounts] = useState({
    completed: initialCompleted,
    total: derivedQuests.length,
  });

  // Refresh quest counts when derived quests change (e.g. after sync updates data).
  useMemoCounts(derivedQuests, setQuestCounts);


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
              <h1 className="font-display text-xl font-black tracking-tight text-[#0b1220]">
                GitFit
              </h1>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                Goals
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex h-11 items-center gap-1.5 rounded-2xl border border-slate-200/70 bg-white px-3 text-slate-700 shadow-xs">
              <Bolt className="h-4 w-4 text-indigo-600" />
              <span className="font-display text-sm font-black tabular-nums">1,240</span>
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
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[26px] font-black leading-tight tracking-tight text-[#0b1220]">
              Today's Quests
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              <span className="font-semibold text-[#0b1220]">{questCounts.completed}</span> of{" "}
              <span className="font-semibold text-[#0b1220]">{questCounts.total}</span> completed —
              keep the streak alive.
            </p>
          </div>
          <div className="flex h-11 items-center gap-1.5 rounded-2xl border border-slate-200/70 bg-white px-3 text-slate-700 shadow-xs">
            <Target className="h-4 w-4 text-indigo-600" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Daily</span>
          </div>
        </header>

        {/* Streak Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1220] via-[#111b3a] to-[#1e2a5c] p-6 text-white shadow-[0_24px_60px_-30px_rgba(15,23,42,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/5 blur-3xl" />

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-white/60">
                Active Mastery Streak
              </span>
              <h3 className="mt-1 font-display text-5xl font-black leading-none tracking-tight">
                {streak}
                <span className="ml-1 text-2xl font-black text-white/60">days</span>
              </h3>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 py-1 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />
                <span className="text-[11px] font-semibold uppercase tracking-widest">
                  Silver commit unlocked
                </span>
              </div>
            </div>
            <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-500 to-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_20px_40px_-18px_rgba(79,70,229,0.7)]">
              <Flame className="h-9 w-9 text-white" />
            </div>
          </div>

          <div className="relative z-10 mt-6">
            <div className="flex items-end justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-white/60">
                Progress to Gold Streak
              </span>
              <span className="font-display text-sm font-black tabular-nums">
                {streak} / {streakGoal}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15 backdrop-blur">
              <div
                className="h-full rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.5)]"
                style={{ width: `${streakPct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-2 gap-4">
          <StatCard
            label="Daily Target"
            value="3"
            suffix="/ 5"
            caption="Quests completed"
            trend="+20%"
          />
          <StatCard
            label="Total Solved"
            value="842"
            caption="Verified milestones"
            tone="dark"
          />
        </section>

        {/* Daily Quests */}
        <DailyQuests
          onCountChange={(completed, total) => setQuestCounts({ completed, total })}
        />


        {/* Consistency Heatmap */}
        <section className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-gradient-to-br from-white to-[#f6f7fb] shadow-[0_22px_60px_-24px_rgba(11,18,32,0.18),inset_0_1px_0_rgba(255,255,255,0.9)]">
          {/* ambient glows */}
          <div className="pointer-events-none absolute -left-12 -top-12 h-32 w-32 rounded-full bg-indigo-600/[0.06] blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 -right-12 h-32 w-32 rounded-full bg-indigo-600/[0.06] blur-3xl" />
          <div className="pointer-events-none absolute inset-0 rounded-[2rem] ring-1 ring-inset ring-white/70" />

          <div className="relative space-y-5 p-5">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.25em] text-indigo-600/80">
                  Performance
                </span>
                <h3 className="font-display text-[22px] font-black leading-none tracking-tight text-[#0b1220]">
                  Consistency
                </h3>
              </div>
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50 px-3 py-1.5">
                <span className="text-[10px] font-bold uppercase tracking-tight italic text-indigo-700">
                  Top 2%
                </span>
              </div>
            </div>

            {/* Summary tiles */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-3xl border border-white bg-white/70 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),inset_0_1px_0_rgba(255,255,255,0.9)]">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  Total Hits
                </p>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display text-2xl font-black tabular-nums text-[#0b1220]">
                    {total}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600">+12%</span>
                </div>
              </div>
              <div className="rounded-3xl border border-white bg-white/70 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),inset_0_1px_0_rgba(255,255,255,0.9)]">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  Best Streak
                </p>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display text-2xl font-black tabular-nums text-[#0b1220]">
                    24
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">DAYS</span>
                </div>
              </div>
            </div>

            {/* Heatmap */}
            <div className="space-y-3">
              <div className="flex justify-between px-7 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                <span>Nov</span>
                <span>Dec</span>
                <span>Jan</span>
              </div>

              <div className="hide-scrollbar overflow-x-auto pb-1">
                <div className="flex min-w-[320px] gap-2">
                  <div className="flex flex-col justify-between py-1 text-[9px] font-bold uppercase text-slate-300">
                    <span>M</span>
                    <span>W</span>
                    <span>F</span>
                    <span>S</span>
                  </div>
                  <div
                    className="grid flex-1 grid-flow-col grid-rows-7 gap-1.5"
                    role="img"
                    aria-label="Contribution heatmap for last 90 days"
                  >
                    {heatmap.map((v, i) => (
                      <div
                        key={i}
                        className={`aspect-square w-full rounded-[3px] ${heatColor[v]} ${
                          v >= 3 ? "shadow-[0_0_10px_rgba(79,70,229,0.25)]" : ""
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  <span className="text-[10px] font-bold tracking-tight text-slate-500">
                    Live tracking
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
                    Less
                  </span>
                  <div className="flex gap-1">
                    {heatColor.map((c, i) => (
                      <div key={i} className={`h-2 w-2 rounded-[2px] ${c}`} />
                    ))}
                  </div>
                  <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
                    More
                  </span>
                </div>
              </div>
            </div>

            {/* CTA */}
            <button
              onClick={() => navigate({ to: "/insights" })}
              className="w-full rounded-2xl bg-[#0b1220] py-3 text-xs font-bold uppercase tracking-widest text-white shadow-[0_12px_28px_-14px_rgba(11,18,32,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] transition active:scale-[0.98]"
            >
              View Detailed Analytics
            </button>
          </div>
        </section>

      </main>

      <BottomNav active="goals" />
    </div>
  );
}

function StatCard({
  label,
  value,
  suffix,
  caption,
  trend,
  tone = "light",
}: {
  label: string;
  value: string;
  suffix?: string;
  caption: string;
  trend?: string;
  tone?: "light" | "dark";
}) {
  if (tone === "dark") {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-slate-900/10 bg-gradient-to-br from-[#0b1220] to-[#1a234a] p-5 text-white shadow-[0_20px_40px_-24px_rgba(15,23,42,0.6),inset_0_1px_0_rgba(255,255,255,0.08)]">
        <div className="pointer-events-none absolute -right-8 -bottom-8 h-24 w-24 rounded-full bg-indigo-500/25 blur-2xl" />
        <div className="relative z-10">
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/60">
            {label}
          </span>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-display text-4xl font-black leading-none tabular-nums">
              {value}
            </span>
            {suffix && <span className="text-lg font-black text-white/50">{suffix}</span>}
          </div>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-white/60">
            {caption}
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
      <div className="flex items-start justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-indigo-700">
          {label}
        </span>
        {trend && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/60">
            <TrendingUp className="h-3 w-3" /> {trend}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-display text-4xl font-black leading-none tabular-nums text-[#0b1220]">
          {value}
        </span>
        {suffix && <span className="text-lg font-black text-slate-400">{suffix}</span>}
      </div>
      <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
        {caption}
      </p>
    </div>
  );
}
