import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Bolt,
  CheckCircle2,
  CircleUser,
  Crosshair,
  Flame,
  Link2,
  Loader2,
  LogOut,
  Medal,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/BottomNav";
import { RangeTabs, normalizeRange } from "@/components/RangeTabs";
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

type SubmissionRow = {
  id: string;
  platform: "leetcode" | "codeforces" | "github";
  title: string;
  url: string | null;
  difficulty: string | null;
  language: string | null;
  verdict: string | null;
  tags: string[] | null;
  solved_at: string;
};

function Dashboard() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const search = Route.useSearch();
  const range = normalizeRange(search.range);
  const focus = search.focus ?? "";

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
  const goalProgress = Math.min(today / DAILY_TARGET, 1);
  const activity = lastNValues(heatmap, 7);
  const activityMax = Math.max(...activity, 1);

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

  const heroSubtitle = anyLinked
    ? today > 0
      ? `You've solved ${today} today. Keep the streak alive.`
      : streakNow > 0
      ? `Your ${streakNow}-day streak is heating up. Push 1 more to keep it alive.`
      : "Log a solve today to start a fresh streak."
    : "Link LeetCode, Codeforces or GitHub to start tracking.";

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
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                {totalSolved > 0 ? `${totalSolved} Solved` : "Ready to track"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => syncMutation.mutate()}
              disabled={!anyLinked || syncMutation.isPending}
              aria-label="Sync platforms"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-slate-700 shadow-xs transition hover:text-[#0b1220] disabled:opacity-50"
            >
              {syncMutation.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <RefreshCw className="h-5 w-5" />
              )}
            </button>
            <Link
              to="/events"
              aria-label="Upcoming hackathons & events"
              title="Upcoming hackathons & events"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-slate-700 shadow-xs transition hover:text-[#0b1220]"
            >
              <Bolt className="h-5 w-5" />
            </Link>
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
        {/* Hero Active Status */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-800/60 bg-gradient-to-br from-slate-900 via-slate-900 to-[#0b1220] p-6 text-white shadow-xl shadow-slate-900/20">
          <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:14px_14px]" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-slate-200">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  anyLinked ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              {anyLinked ? "Active Status" : "Not Linked"}
            </span>
            <h2 className="mt-3 font-display text-[26px] font-black leading-tight">
              Hey {displayName}, ready to level up?
            </h2>
            <p className="mt-1 text-sm text-slate-300">{heroSubtitle}</p>

            {/* Streak tile */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-center text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">
                Current Streak
              </p>
              <div className="mt-2 flex items-center justify-center gap-4">
                <TimeChunk value={String(streakNow).padStart(2, "0")} label="DAYS" />
                <div className="flex flex-col gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                </div>
                <TimeChunk value={String(streakMax).padStart(2, "0")} label="BEST" />
              </div>
            </div>

            {!anyLinked && (
              <Link
                to="/profile"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white/15"
              >
                <Link2 className="h-3.5 w-3.5" /> Link accounts
              </Link>
            )}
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
              <p className="font-display text-2xl font-black leading-none text-[#0b1220] tabular-nums">
                {today}/{DAILY_TARGET}
              </p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600">Problems</p>
            </div>
          </div>

          <div className="mt-4 h-2 rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${Math.round(goalProgress * 100)}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">{Math.round(goalProgress * 100)}% Completed</span>
            <Link
              to="/goals"
              className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 transition hover:text-[#0b1220]"
            >
              View details
            </Link>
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
                    style={{ height: `${Math.max((v / activityMax) * 100, 4)}%` }}
                  />
                </div>
              ))}
            </div>
            <p className="mt-2 text-right text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              7D Activity
            </p>
          </div>
        </section>

        {/* Stat Grid */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Your Stats</h3>
            <RangeTabs value={range} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              id="solved"
              focus={focus}
              label="Total Solved"
              value={String(totalSolved)}
              icon={<Sparkles className="h-5 w-5" />}
              footer={
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  LC + CF combined
                </span>
              }
            />
            <StatCard
              id="streak"
              focus={focus}
              label="Current Streak"
              value={String(streakNow)}
              unit="Days"
              icon={<Flame className="h-5 w-5" />}
              footer={
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  {streakNow > 0 ? "Keep it alive" : "Solve today to start"}
                </span>
              }
            />
            <StatCard
              id="longest"
              focus={focus}
              label="Longest Streak"
              value={String(streakMax)}
              icon={<Medal className="h-5 w-5" />}
              footer={
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  Personal best · last 180d
                </span>
              }
            />
            <StatCard
              id="target"
              focus={focus}
              label="Daily Target"
              value={String(DAILY_TARGET)}
              icon={<Crosshair className="h-5 w-5" />}
              footer={
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  {today >= DAILY_TARGET ? "Hit today ✓" : `${DAILY_TARGET - today} to go`}
                </span>
              }
            />
          </div>
        </section>

        {/* Next Sync / Reward */}
        <section className="rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-600">
            Last Synced
          </p>
          <div className="mt-1 flex items-end justify-between">
            <h3 className="font-display text-lg font-black text-[#0b1220]">
              {accounts?.last_synced_at ? formatRelative(accounts.last_synced_at) : "Never"}
            </h3>
            <button
              onClick={() => syncMutation.mutate()}
              disabled={!anyLinked || syncMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white shadow-xs transition hover:-translate-y-0.5 disabled:opacity-50"
            >
              {syncMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Sync now
            </button>
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(15,23,42,0.04)]">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-700 border border-slate-200">
              <Trophy className="h-5 w-5" />
            </div>
            <p className="text-sm text-slate-700">
              {stats.length > 0 ? (
                <>
                  Tracking <span className="font-semibold text-[#0b1220]">{stats.length}</span>{" "}
                  platform{stats.length === 1 ? "" : "s"}
                </>
              ) : (
                <>Link a platform to start earning rewards.</>
              )}
            </p>
          </div>
        </section>

        {/* Recent Activity */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Recent Activity</h3>
            <Link
              to="/insights"
              className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 transition hover:text-[#0b1220]"
            >
              See all
            </Link>
          </div>
          {subs.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-white/60 p-8 text-center">
              <p className="text-sm text-slate-600">
                {anyLinked
                  ? "No submissions synced yet. Tap Sync to fetch your latest solves."
                  : "Link a platform to see your recent solves here."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
              {subs.slice(0, 5).map((s) => (
                <ActivityItem key={s.id} sub={s} />
              ))}
            </ul>
          )}
        </section>
      </main>

      {/* Floating Action Button */}
      <button
        onClick={() => syncMutation.mutate()}
        disabled={!anyLinked || syncMutation.isPending}
        aria-label="Sync now"
        className="fixed bottom-24 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-b from-slate-800 to-[#0b1220] text-white shadow-lg shadow-slate-900/30 transition active:translate-y-0.5 disabled:opacity-60"
      >
        {syncMutation.isPending ? (
          <Loader2 className="h-6 w-6 animate-spin" />
        ) : (
          <Plus className="h-7 w-7" strokeWidth={2.25} />
        )}
      </button>

      <BottomNav active="home" />
    </div>
  );
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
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
  id,
  focus,
  label,
  value,
  unit,
  icon,
  footer,
}: {
  id: string;
  focus: string;
  label: string;
  value: string;
  unit?: string;
  icon: React.ReactNode;
  footer: React.ReactNode;
}) {
  const navigate = useNavigate();
  const active = focus === id;
  return (
    <button
      type="button"
      onClick={() =>
        navigate({
          to: ".",
          search: (prev: Record<string, unknown>) => ({
            ...prev,
            focus: active ? "" : id,
          }),
          replace: true,
        })
      }
      aria-pressed={active}
      className={`w-full text-left rounded-2xl border p-4 ring-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_10px_22px_-16px_rgba(15,23,42,0.22)] transition hover:-translate-y-0.5 ${
        active
          ? "border-indigo-500/60 ring-indigo-500/20 bg-gradient-to-b from-white to-indigo-50/40"
          : "border-slate-200/70 ring-slate-900/[0.03] bg-gradient-to-b from-white to-slate-50/60"
      }`}
    >
      <div className="flex items-start justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">{label}</p>
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
            active ? "bg-indigo-600 text-white" : "bg-indigo-50 text-indigo-700"
          }`}
        >
          {icon}
        </div>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-display text-3xl font-black text-[#0b1220] tabular-nums">{value}</span>
        {unit && <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">{unit}</span>}
      </div>
      <div className="mt-2">{footer}</div>
    </button>
  );
}

const PLATFORM_LABEL: Record<SubmissionRow["platform"], string> = {
  leetcode: "LeetCode",
  codeforces: "Codeforces",
  github: "GitHub",
};

function ActivityItem({ sub }: { sub: SubmissionRow }) {
  const tag =
    sub.difficulty?.toUpperCase() ??
    (sub.platform === "github" ? "COMMIT" : sub.verdict?.toUpperCase() ?? "AC");
  const subtitle = `${formatRelative(sub.solved_at)} · ${PLATFORM_LABEL[sub.platform]}`;
  const content = (
    <>
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
        <CheckCircle2 className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold text-[#0b1220]">{sub.title}</p>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-slate-600">
            {tag}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[11px] text-slate-600">{subtitle}</p>
      </div>
    </>
  );
  return (
    <li>
      {sub.url ? (
        <a
          href={sub.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 p-4 transition hover:bg-slate-50"
        >
          {content}
        </a>
      ) : (
        <div className="flex items-center gap-3 p-4">{content}</div>
      )}
    </li>
  );
}
