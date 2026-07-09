import gitfitLogo from "@/assets/gitfit-logo.png";
import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bolt,
  CheckCircle2,
  Filter,
  Flame,
  Grid3x3,
  Github,
  Inbox,
  Link2,
  LogOut,
  Lock,
  Moon,
  RotateCw,
  Sparkles,
  Star,
  Target,
  Trophy,
  User,
  X,
  Bug,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/BottomNav";
import { BadgesCollection } from "@/components/BadgesCollection";
import { BadgeTimeline } from "@/components/BadgeTimeline";
import { SyncStatusPanel } from "@/components/SyncStatusPanel";
import { getCoderAccounts, getHeatmap, getPlatformStats, type AccountsRow } from "@/lib/coding-sync.functions";
import {
  computeXP,
  contestsTotal,
  currentStreak,
  formatXP,
  githubContributions,
  longestStreak,
  platformSolved,
  sumRange,
  totalProblemsSolved,
  type HeatmapDay,
  type PlatformStat,
} from "@/lib/coder-metrics";

export const Route = createFileRoute("/_authenticated/badges")({
  head: () => ({
    meta: [
      { title: "GitFit — Trophy Room" },
      {
        name: "description",
        content:
          "Track unlocked achievements, XP, and elite quests in your GitFit trophy room.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BadgesPage,
});

type BadgeTone = "indigo" | "orange" | "emerald" | "slate" | "locked";

type BadgeMetric = {
  /** Where the number comes from, e.g. "LeetCode + Codeforces" */
  source: string;
  /** What we count, e.g. "Total accepted problems" */
  label: string;
  /** Short explanation of how progress ticks up */
  detail: string;
  /** Current value pulled from synced stats */
  current: number;
  /** Value needed for full unlock */
  required: number;
  /** Unit suffix, e.g. "problems", "days", "contributions" */
  unit: string;
};

export type BadgePlatform = "leetcode" | "codeforces" | "github" | "cross";

type BadgeTierBreakdown = {
  label: string;
  target: number;
  done: boolean;
  current: number;
};

type BadgeItem = {
  name: string;
  icon: LucideIcon;
  tone: BadgeTone;
  progress: number;
  status: string;
  locked?: boolean;
  description: string;
  requirements: { label: string; done: boolean }[];
  reward: string;
  category: string;
  metric?: BadgeMetric;
  platforms?: BadgePlatform[];
  value?: number;
  tiers?: BadgeTierBreakdown[];
};

const TONE: Record<
  BadgeTone,
  { tile: string; bar: string; accent: string }
> = {
  indigo: {
    tile: "bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_16px_32px_-16px_rgba(79,70,229,0.6)]",
    bar: "bg-indigo-600",
    accent: "text-indigo-700",
  },
  orange: {
    tile: "bg-gradient-to-br from-orange-500 to-orange-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_16px_32px_-16px_rgba(234,88,12,0.6)]",
    bar: "bg-orange-500",
    accent: "text-orange-700",
  },
  emerald: {
    tile: "bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_16px_32px_-16px_rgba(16,185,129,0.6)]",
    bar: "bg-emerald-500",
    accent: "text-emerald-700",
  },
  slate: {
    tile: "bg-gradient-to-br from-slate-800 to-[#0b1220] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_16px_32px_-16px_rgba(15,23,42,0.6)]",
    bar: "bg-slate-800",
    accent: "text-slate-700",
  },
  locked: {
    tile: "bg-slate-100 text-slate-400 border border-slate-200",
    bar: "bg-slate-300",
    accent: "text-slate-400",
  },
};

// Shared surface class — matches dashboard cards exactly
const SURFACE =
  "rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]";

type TierSpec = {
  name: string;
  icon: LucideIcon;
  tone: BadgeTone;
  category: string;
  description: string;
  reward: string;
  metric: BadgeMetric;
  /** Ordered tier thresholds; badge unlocks fully at the last one. */
  tiers: { label: string; target: number }[];
  /** Current progress value against those tiers. */
  value: number;
  /** Optional gate — when false the badge is rendered as locked. */
  requires?: boolean;
};

function platformsFromSource(source: string): BadgePlatform[] {
  const s = source.toLowerCase();
  const out: BadgePlatform[] = [];
  if (s.includes("leetcode")) out.push("leetcode");
  if (s.includes("codeforces")) out.push("codeforces");
  if (s.includes("github")) out.push("github");
  if (out.length === 0) out.push("cross"); // e.g. "Daily activity"
  return out;
}

function buildBadge(spec: TierSpec): BadgeItem {
  const gated = spec.requires === false;
  const last = spec.tiers[spec.tiers.length - 1];
  const progress = gated
    ? 0
    : Math.min(100, Math.round((spec.value / last.target) * 100));
  const done = !gated && spec.value >= last.target;
  const currentTier = spec.tiers.findIndex((t) => spec.value < t.target);
  const status = gated
    ? "Locked"
    : done
      ? "Completed"
      : currentTier === -1
        ? `${spec.value.toLocaleString()} / ${last.target.toLocaleString()}`
        : `Tier ${currentTier + 1} · ${spec.value.toLocaleString()} / ${spec.tiers[currentTier].target.toLocaleString()}`;
  const tone: BadgeTone = gated ? "locked" : done ? spec.tone : spec.tone;
  return {
    name: spec.name,
    icon: spec.icon,
    tone,
    progress,
    status,
    locked: gated,
    category: spec.category,
    description: spec.description,
    reward: spec.reward,
    metric: spec.metric,
    platforms: platformsFromSource(spec.metric.source),
    requirements: spec.tiers.map((t) => ({
      label: t.label,
      done: !gated && spec.value >= t.target,
    })),
    value: spec.value,
    tiers: spec.tiers.map((t) => ({
      label: t.label,
      target: t.target,
      done: !gated && spec.value >= t.target,
      current: Math.min(spec.value, t.target),
    })),
  };
}

function BadgesPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const statsFn = useServerFn(getPlatformStats);
  const heatmapFn = useServerFn(getHeatmap);
  const accountsFn = useServerFn(getCoderAccounts);

  const retryPolicy = (failureCount: number, err: unknown) => {
    const msg = (err as Error | null)?.message?.toLowerCase() ?? "";
    // Don't waste retries on auth / permission failures
    if (msg.includes("unauthorized") || msg.includes("forbidden") || msg.includes("401") || msg.includes("403")) {
      return false;
    }
    return failureCount < 3;
  };
  const retryDelay = (attempt: number) => Math.min(1000 * 2 ** attempt, 8000);

  const statsQuery = useQuery({
    queryKey: ["coder", "stats", user.id],
    queryFn: () => statsFn() as Promise<PlatformStat[]>,
    retry: retryPolicy,
    retryDelay,
  });
  const heatmapQuery = useQuery({
    queryKey: ["coder", "heatmap", user.id],
    queryFn: () => heatmapFn() as Promise<HeatmapDay[]>,
    retry: retryPolicy,
    retryDelay,
  });
  const accountsQuery = useQuery({
    queryKey: ["coder", "accounts", user.id],
    queryFn: () => accountsFn() as Promise<AccountsRow>,
    retry: retryPolicy,
    retryDelay,
  });

  const stats = statsQuery.data ?? [];
  const heatmap = heatmapQuery.data ?? [];
  const accounts = accountsQuery.data ?? null;
  const linkedCount =
    (accounts?.leetcode_handle ? 1 : 0) +
    (accounts?.codeforces_handle ? 1 : 0) +
    (accounts?.github_handle ? 1 : 0);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/signin", replace: true });
  }

  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  // Demo state hook: /badges?state=loading or /badges?state=empty or /badges?state=error
  const rawSearch = useSearch({ strict: false }) as { state?: string };
  const demoState = rawSearch?.state;
  const loading =
    demoState === "loading" ||
    statsQuery.isLoading ||
    heatmapQuery.isLoading ||
    accountsQuery.isLoading;
  const forceEmpty = demoState === "empty";
  const hasError =
    demoState === "error" ||
    statsQuery.isError ||
    heatmapQuery.isError ||
    accountsQuery.isError;
  const errorMessage =
    (statsQuery.error as Error | null)?.message ??
    (heatmapQuery.error as Error | null)?.message ??
    (accountsQuery.error as Error | null)?.message ??
    "We couldn't load your stats right now.";
  const noAccountsLinked = !loading && !hasError && linkedCount === 0;
  const accountsLoadedNoStats =
    !loading && !hasError && linkedCount > 0 && stats.length === 0;

  async function handleRetry() {
    await Promise.all([
      statsQuery.refetch(),
      heatmapQuery.refetch(),
      accountsQuery.refetch(),
    ]);
  }

  // Real aggregates
  const streak = currentStreak(heatmap);
  const best = longestStreak(heatmap);
  const xp = computeXP(stats);
  const xpWeek = sumRange(heatmap, 7) * 20;
  const totalSolved = totalProblemsSolved(stats);
  const lcHard = stats.find((s) => s.platform === "leetcode")?.hard_solved ?? 0;
  const cfSolved = platformSolved(stats, "codeforces");
  const ghContribs = githubContributions(stats);
  const ghRepos = Number(
    stats.find((s) => s.platform === "github")?.extra?.public_repos ?? 0,
  );
  const contests = contestsTotal(stats);

  const hasLC = stats.some((s) => s.platform === "leetcode");
  const hasCF = stats.some((s) => s.platform === "codeforces");
  const hasGH = stats.some((s) => s.platform === "github");

  const badges: BadgeItem[] = useMemo(() => {
    if (forceEmpty) return [];
    return [
      buildBadge({
        name: "Problem Solver",
        icon: Grid3x3,
        tone: "indigo",
        category: "Volume",
        description:
          "Awarded for grinding through problems across LeetCode and Codeforces. Every rep counts.",
        reward: "+250 XP · Indigo profile ring",
        value: totalSolved,
        metric: {
          source: "LeetCode + Codeforces",
          label: "Total accepted problems",
          detail:
            "Every accepted submission across your linked LeetCode and Codeforces accounts counts once. Duplicates on the same problem don't stack.",
          current: totalSolved,
          required: 500,
          unit: "problems",
        },
        tiers: [
          { label: "Solve 50 problems", target: 50 },
          { label: "Solve 200 problems", target: 200 },
          { label: "Solve 500 problems", target: 500 },
        ],
      }),
      buildBadge({
        name: "Bug Squasher",
        icon: Bug,
        tone: "emerald",
        category: "Debugging",
        description: "Clean up hard-tier problems on LeetCode — the ones that bite back.",
        reward: "+180 XP · Emerald tag",
        requires: hasLC,
        value: lcHard,
        metric: {
          source: "LeetCode",
          label: "Hard problems solved",
          detail:
            "Pulled from your LeetCode profile's hard-difficulty counter after each sync.",
          current: lcHard,
          required: 25,
          unit: "hard problems",
        },
        tiers: [
          { label: "Solve 3 hard problems", target: 3 },
          { label: "Solve 10 hard problems", target: 10 },
          { label: "Solve 25 hard problems", target: 25 },
        ],
      }),
      buildBadge({
        name: "7-Day Warrior",
        icon: Flame,
        tone: "orange",
        category: "Consistency",
        description:
          "Log activity every day for a full week. Momentum is the compound interest of learning.",
        reward: "+150 XP · Streak protection",
        value: streak,
        metric: {
          source: "Daily activity",
          label: "Current daily streak",
          detail:
            "Any accepted submission or GitHub contribution on a day keeps the streak alive. Miss a day and it resets.",
          current: streak,
          required: 7,
          unit: "days",
        },
        tiers: [
          { label: "Reach a 3-day streak", target: 3 },
          { label: "Reach a 5-day streak", target: 5 },
          { label: "Reach a 7-day streak", target: 7 },
        ],
      }),
      buildBadge({
        name: "Night Owl",
        icon: Moon,
        tone: "slate",
        category: "Consistency",
        description: "Sustain a long streak — for the builders who keep showing up.",
        reward: "+300 XP · Night Owl avatar frame",
        value: best,
        metric: {
          source: "Daily activity",
          label: "Longest streak on record",
          detail:
            "Highest consecutive-day count seen across your synced history. Only goes up.",
          current: best,
          required: 30,
          unit: "days",
        },
        tiers: [
          { label: "10-day best streak", target: 10 },
          { label: "20-day best streak", target: 20 },
          { label: "30-day best streak", target: 30 },
        ],
      }),
      buildBadge({
        name: "Contest Winner",
        icon: Trophy,
        tone: "indigo",
        category: "Competitive",
        description: "Show up on contest day. Ratings move only when you participate.",
        reward: "+500 XP · Golden trophy frame",
        requires: hasLC || hasCF,
        value: contests,
        metric: {
          source: "LeetCode + Codeforces contests",
          label: "Rated contests entered",
          detail:
            "Counts rated contest appearances synced from LeetCode and Codeforces. Practice rounds don't count.",
          current: contests,
          required: 15,
          unit: "contests",
        },
        tiers: [
          { label: "Enter 1 contest", target: 1 },
          { label: "Enter 5 contests", target: 5 },
          { label: "Enter 15 contests", target: 15 },
        ],
      }),
      buildBadge({
        name: "Codeforces Grinder",
        icon: RotateCw,
        tone: "orange",
        category: "Competitive",
        description: "Solve Codeforces problems across all rating buckets.",
        reward: "+220 XP · Codeforces badge",
        requires: hasCF,
        value: cfSolved,
        metric: {
          source: "Codeforces",
          label: "Codeforces problems solved",
          detail:
            "Unique problems with an accepted verdict on your Codeforces handle.",
          current: cfSolved,
          required: 150,
          unit: "problems",
        },
        tiers: [
          { label: "Solve 10 CF problems", target: 10 },
          { label: "Solve 50 CF problems", target: 50 },
          { label: "Solve 150 CF problems", target: 150 },
        ],
      }),
      buildBadge({
        name: "Open Source",
        icon: Github,
        tone: "slate",
        category: "Craftsmanship",
        description: "Ship contributions on GitHub — commits, PRs, and repos.",
        reward: "+200 XP · Green square badge",
        requires: hasGH,
        value: ghContribs,
        metric: {
          source: "GitHub",
          label: "Public contributions (last year)",
          detail:
            "Uses the contribution total from your GitHub profile — commits, PRs, issues, and reviews on public repos.",
          current: ghContribs,
          required: 1000,
          unit: "contributions",
        },
        tiers: [
          { label: "50 contributions", target: 50 },
          { label: "250 contributions", target: 250 },
          { label: "1000 contributions", target: 1000 },
        ],
      }),
      buildBadge({
        name: "Repo Builder",
        icon: Sparkles,
        tone: "emerald",
        category: "Craftsmanship",
        description: "Public repositories on your GitHub profile.",
        reward: "+120 XP · Builder tag",
        requires: hasGH,
        value: ghRepos,
        metric: {
          source: "GitHub",
          label: "Public repositories owned",
          detail: "The public_repos count returned by the GitHub user API.",
          current: ghRepos,
          required: 25,
          unit: "repos",
        },
        tiers: [
          { label: "3 public repos", target: 3 },
          { label: "10 public repos", target: 10 },
          { label: "25 public repos", target: 25 },
        ],
      }),
    ];
  }, [forceEmpty, totalSolved, lcHard, streak, best, contests, cfSolved, ghContribs, ghRepos, hasLC, hasCF, hasGH]);

  const unlocked = badges.filter((b) => b.progress >= 100).length;
  const totalAch = badges.length || 1;
  const pct = Math.round((unlocked / totalAch) * 100);

  // Active quest = highest-progress in-progress, non-locked badge.
  const activeQuest = useMemo(
    () =>
      [...badges]
        .filter((b) => !b.locked && b.progress < 100)
        .sort((a, b) => b.progress - a.progress)[0] ?? null,
    [badges],
  );

  const [platformFilter, setPlatformFilter] = useState<BadgePlatform | "all">("all");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  const displayedBadges = useMemo(() => {
    const filtered =
      platformFilter === "all"
        ? badges
        : badges.filter((b) => b.platforms?.includes(platformFilter));
    return [...filtered].sort((a, b) =>
      sortOrder === "desc" ? b.progress - a.progress : a.progress - b.progress,
    );
  }, [badges, platformFilter, sortOrder]);

  const [selected, setSelected] = useState<BadgeItem | null>(null);
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [selected]);

  return (
    <div className="min-h-dvh bg-[#fafaf9] pb-32 font-body text-[#0b1220]">
      {/* Top App Bar — mirrors dashboard */}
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
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                Trophy Room
              </span>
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
        {hasError && (
          <ErrorBanner
            sources={[
              {
                key: "stats",
                label: "Platform stats",
                error: (statsQuery.error as Error | null)?.message ?? null,
                retrying: statsQuery.isFetching,
                failureCount: statsQuery.failureCount,
                onRetry: () => statsQuery.refetch(),
              },
              {
                key: "heatmap",
                label: "Activity heatmap",
                error: (heatmapQuery.error as Error | null)?.message ?? null,
                retrying: heatmapQuery.isFetching,
                failureCount: heatmapQuery.failureCount,
                onRetry: () => heatmapQuery.refetch(),
              },
              {
                key: "accounts",
                label: "Linked accounts",
                error: (accountsQuery.error as Error | null)?.message ?? null,
                retrying: accountsQuery.isFetching,
                failureCount: accountsQuery.failureCount,
                onRetry: () => accountsQuery.refetch(),
              },
            ]}
            fallbackMessage={errorMessage}
            onRetryAll={handleRetry}
            retryingAll={statsQuery.isFetching || heatmapQuery.isFetching || accountsQuery.isFetching}
          />
        )}
        {noAccountsLinked && (
          <NoAccountsBanner onLink={() => navigate({ to: "/profile" })} />
        )}
        {accountsLoadedNoStats && (
          <NoStatsBanner onRetry={handleRetry} retrying={statsQuery.isFetching} />
        )}

        {/* Hero — matches dashboard hero exactly */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-800/60 bg-gradient-to-br from-slate-900 via-slate-900 to-[#0b1220] p-6 text-white shadow-xl shadow-slate-900/20">
          <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:14px_14px]" />
          <div className="relative">
            <div className="flex items-start justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-slate-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Achievement Hub
              </span>
              <div className="text-right">
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">
                  Global Rank
                </p>
                <p className="mt-1 font-display text-sm font-black">Top 5%</p>
              </div>
            </div>

            <h2 className="mt-3 font-display text-[26px] font-black leading-tight">
              Trophy Room
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              {unlocked} of {totalAch} achievements unlocked — keep pushing.
            </p>

            {/* Progress tile */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">
                    Achievements Unlocked
                  </p>
                  <p className="mt-1 font-display text-3xl font-black leading-none tabular-nums">
                    {unlocked}
                    <span className="ml-1 text-base font-black text-slate-500">/ {totalAch}</span>
                  </p>
                </div>
                <span className="rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest">
                  {pct}% Complete
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-emerald-400"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Quick stats — dashboard StatCard styling */}
        <section className="grid grid-cols-2 gap-3">
          <MiniStat
            label="Current Streak"
            value={String(streak)}
            unit={streak === 1 ? "Day" : "Days"}
            icon={<Flame className="h-5 w-5" />}
            loading={loading}
            footer={
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                {streak > 0 ? `Best · ${best} days` : "Start today to ignite it"}
              </span>
            }
          />
          <MiniStat
            label="Experience Points"
            value={formatXP(xp)}
            unit="XP"
            icon={<Star className="h-5 w-5" />}
            loading={loading}
            footer={
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                +{formatXP(xpWeek)} this week
              </span>
            }
          />

        </section>

        {/* Sync Status */}
        <section>
          <SyncStatusPanel userId={user.id} />
        </section>

        {/* Collection */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Your Collection</h3>
            <button
              type="button"
              onClick={() =>
                setSortOrder((v) => (v === "desc" ? "asc" : "desc"))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-700 shadow-sm transition hover:bg-slate-50"
              aria-label={`Sort by unlock ${sortOrder === "desc" ? "descending" : "ascending"}`}
            >
              {sortOrder === "desc" ? "Most unlocked" : "Least unlocked"}
              <Filter className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Filter badges by platform">
            {([
              { id: "all", label: "All" },
              { id: "leetcode", label: "LeetCode" },
              { id: "codeforces", label: "Codeforces" },
              { id: "github", label: "GitHub" },
            ] as { id: BadgePlatform | "all"; label: string }[]).map((chip) => {
              const active = platformFilter === chip.id;
              const count =
                chip.id === "all"
                  ? badges.length
                  : badges.filter((b) => b.platforms?.includes(chip.id as BadgePlatform)).length;
              return (
                <button
                  key={chip.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPlatformFilter(chip.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? "bg-[#0b1220] text-white shadow-[0_10px_24px_-14px_rgba(11,18,32,0.7)]"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {chip.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      active ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <BadgesCollection
            badges={displayedBadges}
            loading={loading}
            skeletonCount={6}
            onOpen={(b) => setSelected(b as BadgeItem)}
          />

        </section>

        {/* Active Quest */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Active Quest</h3>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>

          {activeQuest ? (
            <button
              type="button"
              onClick={() => setSelected(activeQuest)}
              className={`${SURFACE} w-full p-5 text-left transition hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]`}
            >
              <div className="flex items-start gap-4">
                <div className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl ${TONE[activeQuest.tone].tile}`}>
                  <activeQuest.icon className="h-6 w-6" strokeWidth={2.2} />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-display text-lg font-extrabold leading-tight text-[#0b1220]">
                    {activeQuest.name}
                  </h4>
                  <p className="mt-1 text-sm text-slate-600">{activeQuest.description}</p>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-600">
                    Progress
                  </span>
                  <span className="font-display text-sm font-black tabular-nums text-[#0b1220]">
                    {activeQuest.progress}%
                  </span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${TONE[activeQuest.tone].bar}`}
                    style={{ width: `${activeQuest.progress}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] font-medium text-slate-600 tabular-nums">
                  {activeQuest.status}
                </p>
              </div>
            </button>
          ) : (
            <div className={`${SURFACE} p-5 text-sm text-slate-600`}>
              {badges.length === 0
                ? "Link a coding account to start earning trophies."
                : "Every unlocked trophy — nice work. New quests coming soon."}
            </div>
          )}

        </section>

        {/* Timeline */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Progress Timeline</h3>
              <p className="text-xs text-slate-500">Recent stat changes and badge unlocks, newest first.</p>
            </div>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Trophy className="h-4 w-4" />
            </span>
          </div>
          <BadgeTimeline
            userId={user.id}
            refreshKey={`${statsQuery.dataUpdatedAt}-${heatmapQuery.dataUpdatedAt}`}
          />
        </section>
      </main>

      <BottomNav active="badges" />

      <BadgeDrawer
        badge={selected}
        onClose={() => setSelected(null)}
        context={{ streak, best, xp }}
      />

    </div>
  );
}

function MiniStat({
  label,
  value,
  unit,
  icon,
  footer,
  loading,
}: {
  label: string;
  value: string;
  unit?: string;
  icon: React.ReactNode;
  footer: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <div className={`${SURFACE} p-4`} aria-busy={loading || undefined}>
      <div className="flex items-start justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">{label}</p>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
          {icon}
        </div>
      </div>
      {loading ? (
        <>
          <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-slate-200" />
          <div className="mt-3 h-3 w-28 animate-pulse rounded-full bg-slate-100" />
        </>
      ) : (
        <>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-black tabular-nums text-[#0b1220]">{value}</span>
            {unit && (
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">{unit}</span>
            )}
          </div>
          <div className="mt-2">{footer}</div>
        </>
      )}
    </div>
  );
}

type ErrorSource = {
  key: string;
  label: string;
  error: string | null;
  retrying: boolean;
  failureCount: number;
  onRetry: () => void | Promise<unknown>;
};

function ErrorBanner({
  sources,
  fallbackMessage,
  onRetryAll,
  retryingAll,
}: {
  sources: ErrorSource[];
  fallbackMessage: string;
  onRetryAll: () => void | Promise<unknown>;
  retryingAll: boolean;
}) {
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  const failed = sources.filter((s) => s.error);
  const headline = offline
    ? "You're offline"
    : failed.length > 1
      ? `${failed.length} data sources failed to load`
      : "We couldn't load your trophy stats";
  const subline = offline
    ? "Reconnect to the internet and retry — your synced data is safe."
    : failed.length === 1
      ? (failed[0]?.error ?? fallbackMessage)
      : "Retry each source below, or retry them all.";

  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-extrabold">{headline}</p>
          <p className="mt-0.5 text-xs text-rose-800/80 break-words">{subline}</p>

          {failed.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {failed.map((s) => (
                <li
                  key={s.key}
                  className="flex items-center justify-between gap-2 rounded-lg border border-rose-200/70 bg-white/70 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold uppercase tracking-widest text-rose-900">
                      {s.label}
                    </p>
                    <p className="truncate text-[11px] text-rose-800/70">
                      {s.error}
                      {s.failureCount > 1 ? ` · attempt ${s.failureCount}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => s.onRetry()}
                    disabled={s.retrying}
                    className="inline-flex flex-shrink-0 items-center gap-1 rounded-md border border-rose-300 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-rose-800 hover:bg-rose-50 disabled:opacity-60"
                  >
                    <RotateCw className={`h-3 w-3 ${s.retrying ? "animate-spin" : ""}`} />
                    {s.retrying ? "Retrying" : "Retry"}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onRetryAll()}
              disabled={retryingAll}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-900 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-white shadow-sm transition hover:bg-rose-950 disabled:opacity-60"
            >
              <RotateCw className={`h-3.5 w-3.5 ${retryingAll ? "animate-spin" : ""}`} />
              {retryingAll ? "Retrying all" : "Retry all"}
            </button>
            <a
              href="mailto:support@gitfit.app"
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-rose-800 hover:bg-rose-50"
            >
              Contact support
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function NoAccountsBanner({ onLink }: { onLink: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-indigo-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
        <Link2 className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm font-extrabold">Link a coding account to unlock trophies</p>
        <p className="mt-0.5 text-xs text-indigo-900/70">
          Connect LeetCode, Codeforces, or GitHub so your solved problems, streaks, and contributions start counting toward badges.
        </p>
        <button
          type="button"
          onClick={onLink}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#0b1220] px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-white shadow-sm transition hover:-translate-y-0.5"
        >
          <Link2 className="h-3.5 w-3.5" />
          Link an account
        </button>
      </div>
    </div>
  );
}

function NoStatsBanner({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
        <Inbox className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm font-extrabold">Waiting on your first sync</p>
        <p className="mt-0.5 text-xs text-amber-900/70">
          Your accounts are linked but we haven't pulled any stats yet. Run a sync from the Sync Status panel below, or try again.
        </p>
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-white shadow-sm transition hover:bg-amber-950 disabled:opacity-60"
        >
          <RotateCw className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
          {retrying ? "Checking" : "Check again"}
        </button>
      </div>
    </div>
  );
}

function BadgeCard({ badge, onOpen }: { badge: BadgeItem; onOpen: () => void }) {
  const t = TONE[badge.tone];
  const Icon = badge.icon;
  const done = badge.progress >= 100;
  const label = badge.locked
    ? `${badge.name} — locked`
    : `${badge.name} — ${done ? "completed" : badge.status}`;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      className={`group ${SURFACE} p-4 text-left transition duration-200 ease-out
        hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.05),0_18px_36px_-18px_rgba(15,23,42,0.35)]
        active:translate-y-0 active:scale-[0.98] active:duration-75
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#fafaf9]
        motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100`}
    >
      <div className="flex items-center justify-center">
        <div
          className={`relative flex h-20 w-20 items-center justify-center rounded-3xl transition duration-200 ease-out
            group-hover:scale-[1.04] group-active:scale-100 motion-reduce:group-hover:scale-100 ${t.tile}`}
        >
          {badge.locked ? (
            <Lock className="h-8 w-8" />
          ) : (
            <Icon className="h-9 w-9" strokeWidth={2.2} />
          )}
          {!badge.locked && (
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-md bg-[#0b1220] px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-white shadow-[0_6px_14px_-6px_rgba(15,23,42,0.7)]">
              LVL
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 text-center">
        <h4
          className={`font-display text-sm font-extrabold tracking-tight ${
            badge.locked ? "text-slate-400" : "text-[#0b1220]"
          }`}
        >
          {badge.name}
        </h4>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${t.bar} transition-[width] duration-500 ease-out`}
            style={{ width: `${badge.progress}%` }}
          />
        </div>
        <p
          className={`mt-2 text-[10px] font-semibold uppercase tracking-widest ${
            done ? "text-emerald-600" : t.accent
          }`}
        >
          {done ? "Completed" : badge.status}
        </p>
      </div>
    </button>
  );
}

function BadgeSkeleton() {
  return (
    <div
      className={`${SURFACE} p-4`}
      role="status"
      aria-label="Loading badge"
    >
      <div className="flex items-center justify-center">
        <div className="h-20 w-20 animate-pulse rounded-3xl bg-gradient-to-br from-slate-200 to-slate-100" />
      </div>
      <div className="mt-5 space-y-3">
        <div className="mx-auto h-3 w-2/3 animate-pulse rounded-full bg-slate-200" />
        <div className="h-1.5 w-full animate-pulse rounded-full bg-slate-100" />
        <div className="mx-auto h-2 w-1/3 animate-pulse rounded-full bg-slate-100" />
      </div>
    </div>
  );
}

function BadgeEmpty() {
  return (
    <div className={`${SURFACE} mt-3 flex flex-col items-center px-6 py-10 text-center`}>
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
        <Inbox className="h-6 w-6" />
      </div>
      <h4 className="mt-4 font-display text-base font-extrabold tracking-tight text-[#0b1220]">
        No badges yet
      </h4>
      <p className="mt-1 max-w-[260px] text-xs text-slate-600">
        Complete your first quest to start unlocking trophies for your collection.
      </p>
      <button
        type="button"
        className="mt-5 rounded-xl bg-[#0b1220] px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-white shadow-[0_10px_24px_-14px_rgba(11,18,32,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
      >
        Browse Quests
      </button>
    </div>
  );
}


type BadgeDrawerContext = { streak: number; best: number; xp: number };

function BadgeDrawer({
  badge,
  onClose,
  context,
}: {
  badge: BadgeItem | null;
  onClose: () => void;
  context: BadgeDrawerContext;
}) {
  const open = !!badge;
  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      {/* Scrim */}
      <button
        type="button"
        aria-label="Close badge details"
        onClick={onClose}
        className={`absolute inset-0 bg-slate-950/50 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="badge-drawer-title"
        className={`absolute inset-x-0 bottom-0 mx-auto max-w-[1200px] transform transition-transform duration-300 ease-out ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-2 mb-2 overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-b from-white to-slate-50/60 shadow-[0_-20px_50px_-20px_rgba(15,23,42,0.4)]">
          {/* Grabber */}
          <div className="flex justify-center pt-3">
            <div className="h-1.5 w-10 rounded-full bg-slate-200" />
          </div>

          {badge && (
            <BadgeDrawerContent badge={badge} onClose={onClose} context={context} />
          )}
        </div>
      </div>
    </div>
  );
}


function BadgeDrawerContent({
  badge,
  onClose,
  context,
}: {
  badge: BadgeItem;
  onClose: () => void;
  context: BadgeDrawerContext;
}) {
  const t = TONE[badge.tone];
  const Icon = badge.icon;
  const done = badge.progress >= 100;
  const doneCount = badge.requirements.filter((r) => r.done).length;
  const tiers = badge.tiers ?? [];
  const earnedTiers = tiers.filter((tt) => tt.done).length;
  const nextTier = tiers.find((tt) => !tt.done);

  return (
    <div className="max-h-[80dvh] overflow-y-auto px-5 pb-6 pt-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-600">
          {badge.category}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:text-[#0b1220]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Hero tile */}
      <div className="mt-4 flex flex-col items-center text-center">
        <div
          className={`relative flex h-24 w-24 items-center justify-center rounded-3xl ${t.tile}`}
        >
          {badge.locked ? (
            <Lock className="h-10 w-10" />
          ) : (
            <Icon className="h-11 w-11" strokeWidth={2.2} />
          )}
        </div>
        <h3
          id="badge-drawer-title"
          className="mt-4 font-display text-2xl font-black tracking-tight text-[#0b1220]"
        >
          {badge.name}
        </h3>
        <p
          className={`mt-1 text-[10px] font-bold uppercase tracking-[0.25em] ${
            done ? "text-emerald-600" : t.accent
          }`}
        >
          {done ? "Completed" : badge.locked ? "Locked" : badge.status}
        </p>
        <p className="mt-3 max-w-[440px] text-sm leading-relaxed text-slate-600">
          {badge.description}
        </p>
      </div>

      {/* Progress */}
      <div className="mt-5 rounded-2xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-600">
            Progress
          </span>
          <span className="font-display text-sm font-black tabular-nums text-[#0b1220]">
            {badge.progress}%
          </span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${t.bar} transition-[width] duration-500 ease-out`}
            style={{ width: `${badge.progress}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] font-medium text-slate-600 tabular-nums">
          {doneCount} / {badge.requirements.length} requirements met
        </p>
      </div>

      {/* How progress is earned — synced metric breakdown */}
      {badge.metric && (
        <div className="mt-5">
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <Bolt className="h-4 w-4" />
            </div>
            <h4 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#0b1220]">
              How Progress Is Earned
            </h4>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  Source
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#0b1220]">
                  {badge.metric.source}
                </p>
              </div>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-600">
                Live sync
              </span>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-slate-600">
              <span className="font-semibold text-[#0b1220]">{badge.metric.label}.</span>{" "}
              {badge.metric.detail}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <MetricCell
                label="Current"
                value={badge.metric.current.toLocaleString()}
                unit={badge.metric.unit}
                accent="text-[#0b1220]"
              />
              <MetricCell
                label="Required"
                value={badge.metric.required.toLocaleString()}
                unit={badge.metric.unit}
                accent="text-slate-700"
              />
              <MetricCell
                label="Remaining"
                value={Math.max(
                  0,
                  badge.metric.required - badge.metric.current,
                ).toLocaleString()}
                unit={badge.metric.unit}
                accent={
                  badge.metric.current >= badge.metric.required
                    ? "text-emerald-600"
                    : "text-indigo-700"
                }
              />
            </div>
          </div>
        </div>
      )}


      {/* Trophy Breakdown — tiered progression */}
      {tiers.length > 0 && (
        <div className="mt-5">
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Trophy className="h-4 w-4" />
            </div>
            <h4 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#0b1220]">
              Trophy Breakdown
            </h4>
            <span className="ml-auto text-[10px] font-bold uppercase tracking-widest text-slate-500 tabular-nums">
              {earnedTiers} / {tiers.length} tiers
            </span>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-white p-3">
            {/* Tier pips */}
            <div className="mb-3 flex items-center gap-1.5">
              {tiers.map((tt, i) => (
                <span
                  key={i}
                  aria-label={`Tier ${i + 1} ${tt.done ? "earned" : "locked"}`}
                  className={`h-1.5 flex-1 rounded-full ${
                    tt.done ? t.bar : "bg-slate-200"
                  }`}
                />
              ))}
            </div>
            <ul className="divide-y divide-slate-100">
              {tiers.map((tt, i) => {
                const pct = Math.min(
                  100,
                  Math.round((tt.current / tt.target) * 100),
                );
                const isNext = !tt.done && nextTier === tt;
                return (
                  <li key={i} className="flex items-center gap-3 py-2.5">
                    <div
                      className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-[11px] font-black ${
                        tt.done
                          ? `${t.tile}`
                          : "border border-slate-200 bg-slate-50 text-slate-400"
                      }`}
                    >
                      {tt.done ? (
                        <Trophy className="h-4 w-4" />
                      ) : (
                        <span>{i + 1}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-sm ${
                            tt.done
                              ? "font-semibold text-[#0b1220]"
                              : "font-medium text-slate-700"
                          }`}
                        >
                          {tt.label}
                        </p>
                        <span className="text-[10px] font-bold uppercase tracking-widest tabular-nums text-slate-500">
                          {tt.current.toLocaleString()} /{" "}
                          {tt.target.toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            tt.done ? t.bar : isNext ? t.bar : "bg-slate-300"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    {isNext && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-indigo-700">
                        Next
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {/* Related Context — streak + XP snapshot */}
      <div className="mt-5">
        <div className="mb-2 flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Sparkles className="h-4 w-4" />
          </div>
          <h4 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#0b1220]">
            Related Context
          </h4>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <MetricCell
            label="Current Streak"
            value={context.streak.toLocaleString()}
            unit={context.streak === 1 ? "day" : "days"}
            accent="text-orange-600"
          />
          <MetricCell
            label="Longest"
            value={context.best.toLocaleString()}
            unit={context.best === 1 ? "day" : "days"}
            accent="text-[#0b1220]"
          />
          <MetricCell
            label="Total XP"
            value={formatXP(context.xp)}
            unit="XP"
            accent="text-indigo-700"
          />
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          Streak & XP update automatically after each sync — every completed
          tier of this badge also feeds into these totals.
        </p>
      </div>

      {/* Requirements */}
      <div className="mt-5">

        <div className="mb-2 flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
            <Target className="h-4 w-4" />
          </div>
          <h4 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#0b1220]">
            Unlock Requirements
          </h4>
        </div>
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/70 bg-white">
          {badge.requirements.map((r, i) => (
            <li key={i} className="flex items-center gap-3 px-4 py-3">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                  r.done
                    ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                    : "border-slate-200 bg-slate-50 text-slate-400"
                }`}
              >
                {r.done ? <CheckCircle2 className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              </div>
              <span
                className={`flex-1 text-sm ${
                  r.done ? "font-medium text-[#0b1220] line-through decoration-slate-300" : "text-slate-700"
                }`}
              >
                {r.label}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Reward */}
      <div className="mt-5 flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(15,23,42,0.04)]">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
          <Star className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">
            Reward
          </p>
          <p className="truncate text-sm font-semibold text-[#0b1220]">{badge.reward}</p>
        </div>
      </div>

      {/* CTA */}
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full rounded-2xl bg-[#0b1220] px-4 py-3 text-[12px] font-bold uppercase tracking-widest text-white shadow-[0_10px_24px_-14px_rgba(11,18,32,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
      >
        {done ? "View in Trophy Case" : badge.locked ? "Explore Quests" : "Continue Progress"}
      </button>
    </div>
  );
}

function MetricCell({
  label,
  value,
  unit,
  accent,
}: {
  label: string;
  value: string;
  unit: string;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white p-2.5">
      <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500">
        {label}
      </p>
      <p className={`mt-1 font-display text-lg font-black leading-none tabular-nums ${accent}`}>
        {value}
      </p>
      <p className="mt-1 text-[10px] font-medium text-slate-500">{unit}</p>
    </div>
  );
}
