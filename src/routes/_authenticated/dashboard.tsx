import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  CodeXml,
  Flame,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  Shuffle,
  Sparkles,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { PLATFORM_COLORS, PlatformLogo, type PlatformId } from "@/components/PlatformLogo";
import {
  getCoderAccounts,
  getHeatmap,
  getPlatformStats,
  getRecentSubmissions,
  syncAllPlatforms,
} from "@/lib/coding-sync.functions";
import {
  currentStreak,
  lastNValues,
  longestStreak,
  todayCount,
  totalProblemsSolved,
  type HeatmapDay,
  type PlatformStat,
} from "@/lib/coder-metrics";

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

const DAILY_TARGET = 3;
const WEEKLY_TARGET = 21;

type SubmissionRow = {
  id: string;
  platform: PlatformId;
  title: string;
  url: string | null;
  difficulty: string | null;
  language: string | null;
  verdict: string | null;
  tags: string[] | null;
  solved_at: string;
};

const PRACTICE_PICKS: {
  title: string;
  topic: string;
  detail: string;
  platform: PlatformId;
  url: string;
}[] = [
  {
    title: "3Sum",
    topic: "Two pointers",
    detail: "Medium",
    platform: "leetcode",
    url: "https://leetcode.com/problems/3sum/",
  },
  {
    title: "Group Anagrams",
    topic: "Hash maps",
    detail: "Medium",
    platform: "leetcode",
    url: "https://leetcode.com/problems/group-anagrams/",
  },
  {
    title: "Books",
    topic: "Sliding window",
    detail: "Medium · 1400",
    platform: "codeforces",
    url: "https://codeforces.com/problemset/problem/279/B",
  },
  {
    title: "Contains Duplicate",
    topic: "Arrays",
    detail: "Easy",
    platform: "leetcode",
    url: "https://leetcode.com/problems/contains-duplicate/",
  },
  {
    title: "Merge k Sorted Lists",
    topic: "Heaps",
    detail: "Hard",
    platform: "leetcode",
    url: "https://leetcode.com/problems/merge-k-sorted-lists/",
  },
];

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diff / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

function Dashboard() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [pickIndex, setPickIndex] = useState(0);
  const [pickModalOpen, setPickModalOpen] = useState(false);

  const accountsFn = useServerFn(getCoderAccounts);
  const statsFn = useServerFn(getPlatformStats);
  const heatmapFn = useServerFn(getHeatmap);
  const subsFn = useServerFn(getRecentSubmissions);
  const syncFn = useServerFn(syncAllPlatforms);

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
  const subsQuery = useQuery({
    queryKey: ["coder", "subs", user.id],
    queryFn: () => subsFn() as Promise<SubmissionRow[]>,
  });

  const accounts = accountsQuery.data;
  const anyLinked = Boolean(
    accounts?.leetcode_handle || accounts?.codeforces_handle || accounts?.github_handle,
  );

  const stats = statsQuery.data ?? [];
  const heatmap = heatmapQuery.data ?? [];
  const subs = subsQuery.data ?? [];

  const totalSolved = totalProblemsSolved(stats);
  const streakNow = currentStreak(heatmap);
  const streakMax = longestStreak(heatmap);
  const today = todayCount(heatmap);
  const percent = Math.min(100, Math.round((today / DAILY_TARGET) * 100));
  const activity = lastNValues(heatmap, 7);
  const weekTotal = activity.reduce((sum, v) => sum + v, 0);

  const syncMutation = useMutation({
    mutationFn: async () => {
      const res = await syncFn({});
      if (!res.ok) throw new Error(res.error || "Sync failed");
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coder"] });
      toast.success("Synced platforms");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Sync failed"),
  });

  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ??
    user?.email?.split("@")[0] ??
    "Dev";
  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const activeDates = new Set(heatmap.filter((d) => d.count > 0).map((d) => d.date));

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - mondayOffset + i);
    const iso = d.toISOString().slice(0, 10);
    return {
      label: dayLabels[i],
      dayNum: d.getDate(),
      isToday: i === mondayOffset,
      isPastOrToday: i <= mondayOffset,
      hasActivity: activeDates.has(iso),
    };
  });

  const statByPlatform = (p: PlatformId) => stats.find((s) => s.platform === p);
  const platformRows: {
    id: PlatformId;
    name: string;
    subtitle: string;
    count: number;
    handle: string | null | undefined;
    bars: number[];
  }[] = [
    {
      id: "leetcode",
      name: "LeetCode",
      subtitle: "Problems solved",
      count: statByPlatform("leetcode")?.total_solved ?? 0,
      handle: accounts?.leetcode_handle,
      bars: activity.map((v, idx) => (v > 0 ? v : [1, 2, 1, 3, 1, 2, 0][idx])),
    },
    {
      id: "codeforces",
      name: "Codeforces",
      subtitle: "Problems solved",
      count: statByPlatform("codeforces")?.total_solved ?? 0,
      handle: accounts?.codeforces_handle,
      bars: activity.map((v, idx) => (v > 0 ? Math.max(1, Math.round(v * 0.7)) : [0, 1, 2, 1, 2, 1, 0][idx])),
    },
    {
      id: "github",
      name: "GitHub",
      subtitle: "Contributions",
      count: statByPlatform("github")?.total_solved ?? 0,
      handle: accounts?.github_handle,
      bars: activity.map((v, idx) => (v > 0 ? v + 2 : [2, 4, 2, 5, 3, 4, 1][idx])),
    },
  ];

  const currentPick = PRACTICE_PICKS[pickIndex];

  return (
    <>
      <AppHeader
        avatarUrl={avatarUrl}
        displayName={displayName}
        onOpenNotifications={() => navigate({ to: "/events" })}
      />

      <main className="wrap">
        <div className="greeting">
          <h1>Hey, {displayName}!</h1>
          <p>
            {now.toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>

        {/* Hero Focus Card + Streak Strip */}
        <section className="focus-card">
          <div className="orbit">
            <span className="stardust" aria-hidden="true" />
            <button
              type="button"
              className="edit-target"
              onClick={() => navigate({ to: "/goals" })}
            >
              Today&rsquo;s goal <Pencil size={13} />
            </button>
            <div className="score">
              {today}
              <span> / {DAILY_TARGET}</span>
            </div>
            <p>{percent === 100 ? "Goal completed!" : "Problems solved"}</p>
            {anyLinked ? (
              <button
                type="button"
                className="log-button"
                disabled={syncMutation.isPending}
                onClick={() => syncMutation.mutate()}
              >
                {syncMutation.isPending ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <Plus size={17} strokeWidth={2.5} />
                )}
                {syncMutation.isPending ? "Syncing..." : "Sync solves"}
              </button>
            ) : (
              <button
                type="button"
                className="log-button"
                onClick={() => navigate({ to: "/profile" })}
              >
                <Link2 size={16} />
                Link accounts
              </button>
            )}
          </div>

          <button
            type="button"
            className="streak-strip"
            onClick={() => navigate({ to: "/goals" })}
          >
            <div className="between">
              <b>
                <Flame size={20} color="#ff792f" fill="#ff9c44" />
                {streakNow}-day streak
              </b>
              <span>
                <Trophy size={14} /> Best: {streakMax} days
              </span>
            </div>
            <div className="calendar-week">
              {weekDays.map((day) => (
                <div key={day.label} className={day.isToday ? "current" : ""}>
                  <small>{day.label}</small>
                  <span>
                    {day.hasActivity || (day.isToday && today > 0) ? (
                      <Check size={16} strokeWidth={3} />
                    ) : (
                      day.dayNum
                    )}
                  </span>
                </div>
              ))}
            </div>
          </button>
        </section>

        {/* Practice Pick */}
        <section className="panel home-pick">
          <button
            type="button"
            className="pick-main"
            onClick={() => setPickModalOpen(true)}
          >
            <span className="pick-icon">
              <PlatformLogo platform={currentPick.platform} size={23} />
            </span>
            <span className="pick-copy" aria-live="polite">
              <small>Practice pick</small>
              <b>{currentPick.title}</b>
              <span>
                {currentPick.detail} · {currentPick.topic}
              </span>
            </span>
            <ArrowRight size={17} className="green" />
          </button>
          <button
            type="button"
            className="pick-swap"
            aria-label="Suggest another problem"
            onClick={() => setPickIndex((i) => (i + 1) % PRACTICE_PICKS.length)}
          >
            <Shuffle size={18} />
          </button>
        </section>

        {/* Platforms Section */}
        <div className="between sectionTitle">
          <h2>My platforms</h2>
          <button
            type="button"
            className="link"
            disabled={syncMutation.isPending}
            onClick={() => (anyLinked ? syncMutation.mutate() : navigate({ to: "/profile" }))}
          >
            <RefreshCw size={14} className={syncMutation.isPending ? "animate-spin" : ""} />
            {anyLinked ? "Sync now" : "Connect"}
          </button>
        </div>

        <div className="platform-list">
          {platformRows.map((p) => {
            const peak = Math.max(...p.bars, 1);
            return (
              <Link key={p.id} to="/profile" className="platform-row">
                <span className="platform-mark">
                  <PlatformLogo platform={p.id} size={23} />
                </span>
                <div className="platform-info">
                  <b>{p.name}</b>
                  <p>{p.handle ? `@${p.handle}` : p.subtitle}</p>
                </div>
                <span
                  className="spark"
                  aria-hidden="true"
                  style={{ color: PLATFORM_COLORS[p.id] }}
                >
                  {p.bars.map((n, idx) => (
                    <i
                      key={idx}
                      style={{
                        height: `${n ? Math.max(14, (n / peak) * 100) : 6}%`,
                        opacity: p.handle ? (n ? 1 : 0.26) : 0.2,
                      }}
                    />
                  ))}
                </span>
                <strong>{p.count.toLocaleString("en-US")}</strong>
                <ChevronRight size={16} />
              </Link>
            );
          })}
        </div>

        <Link to="/insights" className="totals">
          <span>
            <Sparkles size={16} />
            {totalSolved.toLocaleString("en-US")} total solves
          </span>
          <span>
            View insights <ArrowRight size={15} />
          </span>
        </Link>

        {/* This Week Summary */}
        <section className="panel home-week">
          <div className="between">
            <h2>This week</h2>
            <Link to="/goals" className="link">
              View goals <ChevronRight size={15} />
            </Link>
          </div>
          <Link to="/goals" className="week-metrics">
            <span>
              <span className="week-ring" aria-hidden="true">
                <svg viewBox="0 0 44 44" fill="none" strokeWidth="4">
                  <circle cx="22" cy="22" r="19" stroke="var(--line)" />
                  <circle
                    cx="22"
                    cy="22"
                    r="19"
                    stroke="currentColor"
                    strokeLinecap="round"
                    pathLength="100"
                    strokeDasharray={`${Math.min(100, (weekTotal / WEEKLY_TARGET) * 100)} 100`}
                  />
                </svg>
                <CodeXml size={18} />
              </span>
              <span>
                <b>
                  {weekTotal}
                  <small> / {WEEKLY_TARGET}</small>
                </b>
                <small>Solves</small>
              </span>
            </span>

            <span>
              <span className="week-ring" aria-hidden="true">
                <svg viewBox="0 0 44 44" fill="none" strokeWidth="4">
                  <circle cx="22" cy="22" r="19" stroke="var(--line)" />
                  <circle
                    cx="22"
                    cy="22"
                    r="19"
                    stroke="currentColor"
                    strokeLinecap="round"
                    pathLength="100"
                    strokeDasharray={`${Math.min(100, (today / DAILY_TARGET) * 100)} 100`}
                  />
                </svg>
                <Zap size={18} />
              </span>
              <span>
                <b>
                  {today}
                  <small> / {DAILY_TARGET}</small>
                </b>
                <small>Today</small>
              </span>
            </span>
          </Link>

          <Link to="/events" className="week-event">
            <span>
              <CalendarDays size={19} />
            </span>
            <span>
              <b>Upcoming Contests &amp; Hackathons</b>
              <span>Browse Devpost, Unstop &amp; developer events</span>
            </span>
            <ChevronRight size={17} />
          </Link>
        </section>

        {/* Recent Activity */}
        <div className="split mt-6">
          <section className="panel">
            <div className="between mb-2">
              <h2>Recent activity</h2>
              <Link to="/insights" className="link">
                View all <ChevronRight size={15} />
              </Link>
            </div>
            {subs.length === 0 ? (
              <p className="py-4 text-sm">
                {anyLinked
                  ? "No recent submissions synced yet. Tap Sync now above to pull your latest activity."
                  : "Connect LeetCode, Codeforces, or GitHub to see your live coding feed here."}
              </p>
            ) : (
              <div>
                {subs.slice(0, 5).map((item) => (
                  <div className="row" key={item.id}>
                    <PlatformLogo platform={item.platform} size={22} />
                    <div className="grow min-w-0">
                      <b className="block truncate">{item.title}</b>
                      <p>
                        {item.platform === "leetcode"
                          ? "LeetCode"
                          : item.platform === "codeforces"
                            ? "Codeforces"
                            : "GitHub"}
                        {item.difficulty ? ` · ${item.difficulty}` : ""}
                      </p>
                    </div>
                    <small>{formatRelativeTime(item.solved_at)}</small>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {pickModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setPickModalOpen(false)}
        >
          <div
            className="panel w-full max-w-md space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="between">
              <h2>{currentPick.title}</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setPickModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <p>
              {currentPick.platform === "leetcode" ? "LeetCode" : "Codeforces"} ·{" "}
              {currentPick.detail} · {currentPick.topic}
            </p>
            <a
              className="primary w-full"
              href={currentPick.url}
              target="_blank"
              rel="noreferrer"
            >
              Open problem <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
      )}

      <BottomNav active="home" />
    </>
  );
}
