import gitfitLogo from "@/assets/gitfit-logo.png";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Bolt,
  Code2,
  Github,
  Link2,
  LogOut,
  Terminal,
  Trophy,
  TrendingUp,
  User,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/BottomNav";
import { RangeTabs, normalizeRange, type RangeValue } from "@/components/RangeTabs";
import {
  getCoderAccounts,
  getContestHistory,
  getHeatmap,
  getPlatformStats,
} from "@/lib/coding-sync.functions";
import {
  difficultyTotals,
  lastNValues,
  sumRange,
  totalProblemsSolved,
  type HeatmapDay,
  type PlatformStat,
} from "@/lib/coder-metrics";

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

type ContestRow = {
  id: string;
  platform: "leetcode" | "codeforces" | "github";
  name: string;
  rank: number | null;
  old_rating: number | null;
  new_rating: number | null;
  rating_change: number | null;
  participated_at: string;
};

const DAY_LABELS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function rangeDays(r: RangeValue): number {
  return r === "7D" ? 7 : r === "30D" ? 30 : 90;
}

function Insights() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const search = Route.useSearch();
  const range = normalizeRange(search.range);

  const accountsFn = useServerFn(getCoderAccounts);
  const statsFn = useServerFn(getPlatformStats);
  const heatmapFn = useServerFn(getHeatmap);
  const contestsFn = useServerFn(getContestHistory);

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
  const contestsQuery = useQuery({
    queryKey: ["coder", "contests", user.id],
    queryFn: () => contestsFn() as Promise<ContestRow[]>,
  });

  const accounts = accountsQuery.data;
  const anyLinked = Boolean(
    accounts?.leetcode_handle || accounts?.codeforces_handle || accounts?.github_handle,
  );
  const stats = statsQuery.data ?? [];
  const heatmap = heatmapQuery.data ?? [];
  const contests = contestsQuery.data ?? [];

  const totalSolved = totalProblemsSolved(stats);
  const days = rangeDays(range);
  const activity = lastNValues(heatmap, 7);
  const activityMax = Math.max(...activity, 1);
  const weekTotal = activity.reduce((a, b) => a + b, 0);
  const prevWeek = sumRange(heatmap, 14) - weekTotal;
  const weekDelta = prevWeek === 0 ? (weekTotal > 0 ? 100 : 0) : Math.round(((weekTotal - prevWeek) / prevWeek) * 100);
  const rangeTotal = sumRange(heatmap, days);

  const diff = difficultyTotals(stats);
  const diffTotal = diff.easy + diff.medium + diff.hard;
  const easyPct = diffTotal ? diff.easy / diffTotal : 0;
  const medPct = diffTotal ? diff.medium / diffTotal : 0;
  const hardPct = diffTotal ? diff.hard / diffTotal : 0;

  const lcStat = stats.find((s) => s.platform === "leetcode");
  const cfStat = stats.find((s) => s.platform === "codeforces");
  const ghStat = stats.find((s) => s.platform === "github");

  const lastContest = contests[0];

  const todayIdx = new Date().getDay();
  const dayLabels = Array.from({ length: 7 }, (_, i) => DAY_LABELS[(todayIdx - 6 + i + 7) % 7]);

  // Donut math (r=42, C≈263.9)
  const C = 2 * Math.PI * 42;

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/signin", replace: true });
  }

  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  return (
    <div className="min-h-dvh bg-[#fafaf9] pb-32 font-body text-[#0b1220]">
      {/* Top App Bar */}
      <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-[#0b1220] shadow-sm">
              <img
                src={gitfitLogo}
                alt="GitFit logo"
                width={512}
                height={512}
                loading="lazy"
                className="h-full w-full object-cover"
              />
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
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[26px] font-black leading-tight tracking-tight text-[#0b1220]">
              Performance Insights
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Viewing <span className="font-semibold text-[#0b1220]">{range}</span> ·{" "}
              <span className="font-semibold text-[#0b1220] tabular-nums">{rangeTotal}</span> solves
            </p>
          </div>
          <RangeTabs value={range} />
        </header>

        {!anyLinked && (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-6 text-center">
            <p className="text-sm text-slate-700">
              Link an account to unlock insights across LeetCode, Codeforces &amp; GitHub.
            </p>
            <Link
              to="/profile"
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white transition hover:-translate-y-0.5"
            >
              <Link2 className="h-3.5 w-3.5" /> Link accounts
            </Link>
          </div>
        )}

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
                <span className="font-display text-3xl font-black tabular-nums text-[#0b1220]">
                  {weekTotal}
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 text-xs font-bold ${
                    weekDelta >= 0 ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  <TrendingUp className={`h-3 w-3 ${weekDelta < 0 ? "rotate-180" : ""}`} />{" "}
                  {weekDelta >= 0 ? "+" : ""}
                  {weekDelta}%
                </span>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Solved this week
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(15,23,42,0.04)]">
            <div className="flex h-40 items-end justify-between gap-2">
              {activity.map((v, i) => {
                const isToday = i === activity.length - 1;
                return (
                  <div key={i} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex h-full w-full items-end justify-center">
                      <div
                        className={`w-full max-w-[28px] rounded-t-lg transition-all ${
                          isToday ? "bg-indigo-600 ring-4 ring-indigo-600/10" : "bg-slate-200"
                        }`}
                        style={{ height: `${Math.max((v / activityMax) * 100, 3)}%` }}
                        title={`${v} solves`}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider ${
                        isToday ? "text-indigo-700" : "text-slate-500"
                      }`}
                    >
                      {dayLabels[i]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Difficulty + Contest */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Challenge Difficulty */}
          <div className="rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Challenge Difficulty</h3>
            <div className="mt-5 flex items-center gap-6">
              <div className="relative h-32 w-32 flex-shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="#eef2f7" strokeWidth="12" />
                  {diffTotal > 0 && (
                    <>
                      <circle
                        cx="50" cy="50" r="42" fill="none"
                        stroke="#0b1220" strokeWidth="12"
                        strokeDasharray={`${C * easyPct} ${C}`}
                        strokeDashoffset="0"
                      />
                      <circle
                        cx="50" cy="50" r="42" fill="none"
                        stroke="#4f46e5" strokeWidth="12"
                        strokeDasharray={`${C * medPct} ${C}`}
                        strokeDashoffset={`${-C * easyPct}`}
                      />
                      <circle
                        cx="50" cy="50" r="42" fill="none"
                        stroke="#cbd5e1" strokeWidth="12"
                        strokeDasharray={`${C * hardPct} ${C}`}
                        strokeDashoffset={`${-C * (easyPct + medPct)}`}
                      />
                    </>
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-2xl font-black leading-none tabular-nums text-[#0b1220]">
                    {totalSolved}
                  </span>
                  <span className="mt-1 text-[9px] font-black uppercase tracking-widest text-slate-500">
                    Solved
                  </span>
                </div>
              </div>
              <ul className="flex-1 space-y-3">
                <LegendRow color="#0b1220" label="Easy" value={fmtPct(easyPct, diff.easy)} />
                <LegendRow color="#4f46e5" label="Medium" value={fmtPct(medPct, diff.medium)} />
                <LegendRow color="#cbd5e1" label="Hard" value={fmtPct(hardPct, diff.hard)} />
              </ul>
            </div>
          </div>

          {/* Last Contest */}
          <div className="relative overflow-hidden rounded-3xl border border-slate-800/60 bg-gradient-to-br from-slate-900 via-slate-900 to-[#0b1220] p-5 text-white shadow-xl shadow-slate-900/20">
            <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:14px_14px]" />
            <div className="relative">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white backdrop-blur">
                <Trophy className="h-5 w-5" />
              </div>
              <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-400">
                Latest Contest
              </p>
              {lastContest ? (
                <>
                  <div className="mt-1 flex items-baseline gap-2">
                    <h3 className="font-display text-2xl font-black leading-tight">
                      {lastContest.new_rating ?? "—"}
                    </h3>
                    {lastContest.rating_change != null && (
                      <span
                        className={`text-xs font-bold ${
                          lastContest.rating_change >= 0 ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {lastContest.rating_change >= 0 ? "+" : ""}
                        {lastContest.rating_change}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 truncate text-xs text-slate-300">{lastContest.name}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Rank <span className="font-semibold text-white tabular-nums">{lastContest.rank ?? "—"}</span>{" "}
                    · {lastContest.platform.toUpperCase()}
                  </p>
                </>
              ) : (
                <>
                  <h3 className="mt-1 font-display text-2xl font-black leading-tight">No contests yet</h3>
                  <p className="mt-2 text-xs text-slate-400">
                    {anyLinked ? "Compete on LeetCode or Codeforces to see rating." : "Link an account to track contests."}
                  </p>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Platform Progress */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Platform Progress</h3>
            <Link
              to="/profile"
              className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 transition hover:text-[#0b1220]"
            >
              Manage
            </Link>
          </div>
          {stats.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-white/60 p-8 text-center">
              <p className="text-sm text-slate-600">
                {anyLinked ? "Sync to populate platform stats." : "Link a platform to see progress here."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {lcStat && (
                <PlatformRow
                  icon={<Terminal className="h-5 w-5" />}
                  name="LeetCode"
                  handle={lcStat.handle}
                  rank={lcStat.rank ?? "—"}
                  solved={`${lcStat.total_solved} solved`}
                  level={lcStat.rating ? `${Math.round(lcStat.rating)} rating` : `${lcStat.contests_count} contests`}
                  percent={totalSolved ? Math.round((lcStat.total_solved / totalSolved) * 100) : 0}
                />
              )}
              {cfStat && (
                <PlatformRow
                  icon={<Code2 className="h-5 w-5" />}
                  name="Codeforces"
                  handle={cfStat.handle}
                  rank={cfStat.rank ?? "Unrated"}
                  solved={`${cfStat.total_solved} solved`}
                  level={cfStat.rating ? `${cfStat.rating} rating` : `${cfStat.contests_count} contests`}
                  percent={totalSolved ? Math.round((cfStat.total_solved / totalSolved) * 100) : 0}
                />
              )}
              {ghStat && (
                <PlatformRow
                  icon={<Github className="h-5 w-5" />}
                  name="GitHub"
                  handle={ghStat.handle}
                  rank={`${(ghStat.extra?.public_repos as number | undefined) ?? 0} repos`}
                  solved={`${ghStat.total_solved} contributions`}
                  level={`${(ghStat.extra?.followers as number | undefined) ?? 0} followers`}
                  percent={Math.min(100, Math.round((ghStat.total_solved / 365) * 100))}
                />
              )}
            </div>
          )}
        </section>
      </main>

      <BottomNav active="insights" />
    </div>
  );
}

function fmtPct(p: number, n: number): string {
  if (n === 0) return "0";
  return `${Math.round(p * 100)}%`;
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
  handle,
  rank,
  solved,
  level,
  percent,
}: {
  icon: React.ReactNode;
  name: string;
  handle: string;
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
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h4 className="truncate text-sm font-bold text-[#0b1220]">
              {name} <span className="ml-1 text-[11px] font-medium text-slate-500">@{handle}</span>
            </h4>
          </div>
          <span className="shrink-0 text-[11px] font-semibold text-slate-600">{rank}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.min(percent, 100)}%` }} />
        </div>
        <div className="mt-2 flex justify-between">
          <span className="text-[10px] font-medium text-slate-600">{solved}</span>
          <span className="text-[10px] font-bold text-indigo-700">{level}</span>
        </div>
      </div>
    </div>
  );
}
