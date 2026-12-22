import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { Bolt, Flame, Target, Trophy } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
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
      { title: "GitFit — Goals & Quests" },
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

  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ??
    user?.email?.split("@")[0] ??
    "Dev";
  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  const streak = currentStreak(heatmap);
  const streakMax = longestStreak(heatmap);
  const streakGoal = streakGoalFor(streak);
  const streakPct = Math.min(100, Math.round((streak / streakGoal) * 100));
  const today = todayCount(heatmap);
  const totalSolved = totalProblemsSolved(stats);
  const xp = computeXP(stats, streakMax);
  const weekSeries = lastNValues(heatmap, 7);

  const derivedQuests = useMemo<Quest[]>(() => {
    const list: Quest[] = [
      {
        id: "daily-3",
        title: `Solve ${DAILY_TARGET} problems today`,
        status: today >= DAILY_TARGET ? "done" : "todo",
        difficulty: "EASY",
        xp: 100,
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

  const derivedCompleted = derivedQuests.filter((q) => q.status === "done").length;
  const [questCounts, setQuestCounts] = useState({
    completed: derivedCompleted,
    total: derivedQuests.length,
  });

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
            <h1>Goals &amp; Quests</h1>
            <p>
              {questCounts.completed} of {questCounts.total} daily quests completed — keep the streak alive.
            </p>
          </div>
          <div className="secondary inline-flex items-center gap-1.5">
            <Bolt size={15} className="green" />
            <span>{formatXP(xp)} XP</span>
          </div>
        </div>

        {/* Streak Hero Card */}
        <section className="focus-card mb-6">
          <div className="orbit">
            <span className="stardust" aria-hidden="true" />
            <div className="edit-target">
              <Flame size={14} color="#ff9c44" fill="#ff9c44" /> Active Mastery Streak
            </div>
            <div className="score">
              {streak}
              <span> / {streakGoal} days</span>
            </div>
            <p>Next milestone: {streakGoal}-day streak ({streakPct}%)</p>
          </div>

          <div className="streak-strip">
            <div className="between mb-3">
              <b>
                <Target size={18} className="green" />
                Today: {today} / {DAILY_TARGET} solved
              </b>
              <span>
                <Trophy size={14} /> Best: {streakMax} days · {totalSolved} total
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, Math.round((today / DAILY_TARGET) * 100))}%`,
                  background: "var(--green)",
                }}
              />
            </div>
            <div className="mt-4 flex items-center justify-between gap-2 text-xs">
              {weekSeries.map((val, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-md"
                    style={{
                      height: `${Math.max(6, Math.min(28, val * 7))}px`,
                      background: val > 0 ? "var(--green)" : "var(--line)",
                    }}
                  />
                  <small>{val}</small>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Daily Quests */}
        <DailyQuests
          onCountChange={(completed, total) => setQuestCounts({ completed, total })}
        />
      </main>

      <BottomNav active="goals" />
    </>
  );
}
