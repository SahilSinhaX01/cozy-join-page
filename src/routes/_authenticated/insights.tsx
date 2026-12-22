import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link2, TrendingUp, Trophy } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { PlatformLogo, type PlatformId } from "@/components/PlatformLogo";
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
  platform: PlatformId;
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

function heatLevel(count: number): string {
  if (count <= 0) return "lv0";
  if (count === 1) return "lv1";
  if (count <= 3) return "lv2";
  if (count <= 5) return "lv3";
  return "lv4";
}

function Insights() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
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
  const rangeTotal = sumRange(heatmap, days);
  const activity = lastNValues(heatmap, 7);
  const activityMax = Math.max(...activity, 1);
  const weekTotal = activity.reduce((a, b) => a + b, 0);
  const prevWeek = sumRange(heatmap, 14) - weekTotal;
  const weekDelta = prevWeek > 0 ? Math.round(((weekTotal - prevWeek) / prevWeek) * 100) : 0;

  const diff = difficultyTotals(stats);
  const diffTotal = diff.easy + diff.medium + diff.hard;
  const easyPct = diffTotal ? diff.easy / diffTotal : 0;
  const medPct = diffTotal ? diff.medium / diffTotal : 0;
  const hardPct = diffTotal ? diff.hard / diffTotal : 0;
  const C = 2 * Math.PI * 42;

  const todayDow = new Date().getDay();
  const dayLabels = activity.map((_, idx) => DAY_LABELS[(todayDow - (6 - idx) + 7) % 7]);

  const heatmap90 = lastNValues(heatmap, 84);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ??
    user?.email?.split("@")[0] ??
    "Dev";
  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  const statFor = (p: PlatformId) => stats.find((s) => s.platform === p);

  return (
    <>
      <AppHeader
        avatarUrl={avatarUrl}
        displayName={displayName}
        onOpenNotifications={() => navigate({ to: "/events" })}
      />

      <main className="wrap">
        <div className="between heading flex-wrap gap-4">
          <div>
            <h1>Performance Insights</h1>
            <p>
              Viewing {range} · {rangeTotal.toLocaleString("en-US")} solves
            </p>
          </div>
          <RangeTabs value={range} />
        </div>

        {!anyLinked && (
          <section className="panel mb-6 text-center">
            <p>Link an account to unlock insights across LeetCode, Codeforces &amp; GitHub.</p>
            <Link to="/profile" className="primary mt-4 inline-flex">
              <Link2 size={16} /> Link accounts
            </Link>
          </section>
        )}

        <div className="split">
          {/* Weekly Activity Chart */}
          <section className="panel">
            <div className="between mb-4">
              <div>
                <small className="green font-semibold uppercase tracking-wider">Velocity</small>
                <h2>Weekly Activity</h2>
              </div>
              <div className="text-right">
                <div className="flex items-baseline justify-end gap-2">
                  <strong>{weekTotal}</strong>
                  <span
                    className={`inline-flex items-center gap-0.5 text-xs font-bold ${
                      weekDelta >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    <TrendingUp size={13} className={weekDelta < 0 ? "rotate-180" : ""} />
                    {weekDelta >= 0 ? "+" : ""}
                    {weekDelta}%
                  </span>
                </div>
                <small>Solved this week</small>
              </div>
            </div>

            <div className="mt-4 flex h-44 items-end justify-between gap-2 pt-4">
              {activity.map((v, i) => {
                const isToday = i === activity.length - 1;
                return (
                  <div key={i} className="flex flex-1 flex-col items-center gap-2 h-full">
                    <div className="flex h-full w-full items-end justify-center">
                      <div
                        className="w-full max-w-[30px] rounded-t-lg transition-all"
                        style={{
                          height: `${Math.max((v / activityMax) * 100, 6)}%`,
                          background: isToday ? "var(--green)" : "color-mix(in srgb, var(--green) 24%, transparent)",
                        }}
                        title={`${v} solves`}
                      />
                    </div>
                    <small style={isToday ? { color: "var(--green)", fontWeight: 700 } : undefined}>
                      {dayLabels[i]}
                    </small>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Difficulty Distribution */}
          <section className="panel">
            <h2 className="mb-4">Challenge Difficulty</h2>
            <div className="flex items-center gap-5">
              <div className="relative h-28 w-28 flex-shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="var(--line)" strokeWidth="12" />
                  {diffTotal > 0 && (
                    <>
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#22c55e"
                        strokeWidth="12"
                        strokeDasharray={`${C * easyPct} ${C}`}
                        strokeDashoffset="0"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="12"
                        strokeDasharray={`${C * medPct} ${C}`}
                        strokeDashoffset={`${-C * easyPct}`}
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="12"
                        strokeDasharray={`${C * hardPct} ${C}`}
                        strokeDashoffset={`${-C * (easyPct + medPct)}`}
                      />
                    </>
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <b className="text-lg font-bold tabular-nums">{totalSolved}</b>
                  <small>Solved</small>
                </div>
              </div>
              <div className="flex-1 space-y-2.5 text-sm">
                <div className="between">
                  <span className="flex items-center gap-2">
                    <i className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" /> Easy
                  </span>
                  <b>{diff.easy}</b>
                </div>
                <div className="between">
                  <span className="flex items-center gap-2">
                    <i className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500" /> Medium
                  </span>
                  <b>{diff.medium}</b>
                </div>
                <div className="between">
                  <span className="flex items-center gap-2">
                    <i className="inline-block h-2.5 w-2.5 rounded-full bg-rose-500" /> Hard
                  </span>
                  <b>{diff.hard}</b>
                </div>
              </div>
            </div>
          </section>
        </div>

        <h2 className="sectionTitle">All-time stats</h2>
        <div className="platforms">
          {(["leetcode", "codeforces", "github"] as const).map((id) => {
            const st = statFor(id);
            const label = id === "leetcode" ? "LeetCode" : id === "codeforces" ? "Codeforces" : "GitHub";
            return (
              <Link key={id} to="/profile" className="panel platform">
                <div className="between mb-3">
                  <PlatformLogo platform={id} size={24} />
                  <small>{st?.rating ? `Rating ${st.rating}` : "Connected"}</small>
                </div>
                <strong>{(st?.total_solved ?? 0).toLocaleString("en-US")}</strong>
                <p>{label} · {id === "github" ? "Contributions" : "Problems solved"}</p>
              </Link>
            );
          })}
        </div>

        <div className="split mt-6">
          {/* 12-week Consistency Heatmap */}
          <section className="panel">
            <div className="between mb-2">
              <h2>Consistency Heatmap</h2>
              <div className="heat flex items-center gap-1">
                <small>Less</small>
                <i className="lv0" />
                <i className="lv1" />
                <i className="lv2" />
                <i className="lv3" />
                <i className="lv4" />
                <small>More</small>
              </div>
            </div>
            <div
              className="map"
              style={{ gridTemplateColumns: "repeat(12, minmax(0, 1fr))" }}
            >
              {heatmap90.map((count, i) => (
                <i key={i} className={heatLevel(count)} title={`${count} solves`} />
              ))}
            </div>
          </section>

          {/* Contest History */}
          <section className="panel">
            <h2 className="mb-2">Contest history</h2>
            {contests.length === 0 ? (
              <p className="py-4 text-sm">No contests synced yet.</p>
            ) : (
              <div>
                {contests.slice(0, 5).map((c) => (
                  <div className="row" key={c.id}>
                    <Trophy size={18} className="green" />
                    <div className="grow min-w-0">
                      <b className="block truncate">{c.name}</b>
                      <p>{new Date(c.participated_at).toLocaleDateString()}</p>
                    </div>
                    {c.rank && <b>#{c.rank}</b>}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <BottomNav active="insights" />
    </>
  );
}
