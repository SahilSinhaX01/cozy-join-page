import { useEffect, useRef, useState } from "react";
import { createFileRoute, Outlet, redirect, retainSearchParams, useLocation, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { clearLocalAuthSession, getGitHubOAuthToken, verifySafeAuthenticatedUser } from "@/lib/auth-session";
import { BadgeUnlockNotifier } from "@/components/BadgeUnlockNotifier";
import MobileMakeApp, { type LiveContest, type LivePlatformDetail } from "@/mobile-make/App";
import {
  getCoderAccounts,
  getContestHistory,
  getHeatmap,
  getPlatformStats,
  getRecentSubmissions,
  saveCoderAccounts,
  syncAllPlatforms,
  syncPlatform,
} from "@/lib/coding-sync.functions";
import {
  currentStreak,
  longestStreak,
  todayCount,
  type HeatmapDay,
  type PlatformStat,
} from "@/lib/coder-metrics";

const layoutSearchSchema = z.object({
  range: fallback(z.string(), "7D").default("7D"),
  focus: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  validateSearch: zodValidator(layoutSearchSchema),
  search: {
    middlewares: [retainSearchParams(["range", "focus"])],
  },
  beforeLoad: async () => {
    const user = await verifySafeAuthenticatedUser();
    if (!user) {
      throw redirect({ to: "/signin" });
    }
    return { user };
  },
  component: AuthenticatedLayout,
});

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 767px)").matches : false,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isMobile;
}

type SubmissionRow = {
  id: string;
  platform: "leetcode" | "codeforces" | "github";
  title: string;
  url: string | null;
  difficulty: string | null;
  language: string | null;
  verdict: string;
  tags: string[] | null;
  solved_at: string;
};

function formatRel(iso: string): string {
  const mins = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? "Yesterday" : `${days}d ago`;
}

function routeToPageIndex(pathname: string): number {
  if (pathname.startsWith("/insights")) return 1;
  if (pathname.startsWith("/goals")) return 2;
  if (pathname.startsWith("/badges")) return 3;
  if (pathname.startsWith("/events")) return 4;
  if (pathname.startsWith("/profile")) return 5;
  return 0;
}

function MobileMakeShell({ user }: { user: User }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pathname } = useLocation();

  const accountsFn = useServerFn(getCoderAccounts);
  const statsFn = useServerFn(getPlatformStats);
  const heatmapFn = useServerFn(getHeatmap);
  const subsFn = useServerFn(getRecentSubmissions);
  const contestsFn = useServerFn(getContestHistory);
  const syncFn = useServerFn(syncAllPlatforms);
  const syncPlatformFn = useServerFn(syncPlatform);
  const saveHandlesFn = useServerFn(saveCoderAccounts);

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
  const contestsQuery = useQuery({
    queryKey: ["coder", "contests", user.id],
    queryFn: () => contestsFn() as Promise<LiveContest[]>,
  });

  const syncMutation = useMutation({
    mutationFn: async () => {
      const githubToken = await getGitHubOAuthToken();
      const res = await syncFn({ data: githubToken ? { githubToken } : undefined });
      if (!res.ok) throw new Error(res.error || "Sync failed");
      return res;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["coder"] });
      const failures = Object.entries(res.status ?? {}).filter(([, v]) => !v.ok);
      if (failures.length > 0) {
        toast.warning("Some platforms could not sync", {
          description: failures.map(([p, v]) => `${p}: ${v.error}`).join(" · "),
        });
      } else {
        toast.success("Synced platforms");
      }
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Sync failed"),
  });

  const syncSingleMutation = useMutation({
    mutationFn: async (platform: "leetcode" | "codeforces" | "github") => {
      const githubToken = platform === "github" ? await getGitHubOAuthToken() : undefined;
      const res = await syncPlatformFn({ data: { platform, githubToken } });
      if (!res.ok) throw new Error(res.error || `Failed to sync ${platform}`);
      return res;
    },
    onSuccess: (_res, platform) => {
      queryClient.invalidateQueries({ queryKey: ["coder"] });
      const label = platform === "leetcode" ? "LeetCode" : platform === "codeforces" ? "Codeforces" : "GitHub";
      toast.success(`${label} synced`);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Sync failed"),
  });

  const saveHandlesMutation = useMutation({
    mutationFn: async (handles: { leetcode: string; codeforces: string; github: string }) => {
      const leetcode = handles.leetcode.trim();
      const codeforces = handles.codeforces.trim();
      const github = handles.github.trim();
      const res = await saveHandlesFn({
        data: { leetcode, codeforces, github },
      });
      if (!res.ok) throw new Error("Failed to save handles");
      const hasAny = Boolean(leetcode || codeforces || github);
      if (!hasAny) {
        return { cleared: true, status: {} as Record<string, { ok: boolean; error?: string }> };
      }
      const githubToken = await getGitHubOAuthToken();
      const syncRes = await syncFn({ data: githubToken ? { githubToken } : undefined });
      if (!syncRes.ok) throw new Error(syncRes.error || "Sync failed");
      return { cleared: false, status: syncRes.status ?? {} };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["coder"] });
      if (result.cleared) {
        toast.success("Handles cleared");
        return;
      }
      const failures = Object.entries(result.status).filter(([, v]) => !v.ok);
      if (failures.length > 0) {
        toast.error("Some platforms failed to sync", {
          description: failures.map(([p, v]) => `${p}: ${v.error}`).join(" · "),
        });
      } else {
        toast.success("Handles saved & synced");
      }
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save handles"),
  });

  const accounts = accountsQuery.data;
  const stats = statsQuery.data ?? [];
  const heatmap = heatmapQuery.data ?? [];
  const subs = subsQuery.data ?? [];
  const contests = contestsQuery.data ?? [];

  const toDetail = (p: "leetcode" | "codeforces" | "github"): LivePlatformDetail => {
    const s = stats.find((row) => row.platform === p);
    const extra = s?.extra as
      | {
          public_repos?: number;
          followers?: number;
          following?: number;
          top_repos?: LivePlatformDetail["topRepos"];
          includes_private?: boolean;
        }
      | null
      | undefined;
    return {
      total_solved: s?.total_solved ?? 0,
      easy_solved: s?.easy_solved ?? 0,
      medium_solved: s?.medium_solved ?? 0,
      hard_solved: s?.hard_solved ?? 0,
      rating: s?.rating ?? null,
      rank: s?.rank ?? null,
      contests_count: s?.contests_count ?? 0,
      repos: extra?.public_repos ?? 0,
      followers: extra?.followers ?? 0,
      following: extra?.following ?? 0,
      topRepos: Array.isArray(extra?.top_repos) ? extra.top_repos : undefined,
      includesPrivate: Boolean(extra?.includes_private),
    };
  };

  const lcDetail = toDetail("leetcode");
  const cfDetail = toDetail("codeforces");
  const ghDetail = toDetail("github");

  // Backfill GitHub & LeetCode submission metadata once if synced prior to enrichment
  const autoSyncedRef = useRef(false);
  const needsBackfill =
    Boolean(
      accounts?.github_handle &&
        (ghDetail.topRepos === undefined || !subs.some((s) => s.platform === "github")),
    ) ||
    Boolean(
      accounts?.leetcode_handle &&
        subs.some((s) => s.platform === "leetcode" && (!s.difficulty || !s.tags?.length)),
    );
  useEffect(() => {
    if (autoSyncedRef.current) return;
    if (statsQuery.isLoading || accountsQuery.isLoading || subsQuery.isLoading) return;
    if (needsBackfill) {
      autoSyncedRef.current = true;
      void getGitHubOAuthToken().then((githubToken) =>
        syncFn({ data: githubToken ? { githubToken } : undefined }).then((res) => {
          if (res.ok) {
            void queryClient.invalidateQueries({ queryKey: ["coder"] });
          }
        }),
      );
    }
  }, [needsBackfill, statsQuery.isLoading, accountsQuery.isLoading, subsQuery.isLoading, syncFn, queryClient]);

  const displayName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Coder";
  const avatarUrl = (user.user_metadata?.avatar_url as string | undefined) ?? null;

  const recentLogs = subs.map((s) => ({
    title: s.title,
    platform: s.platform === "leetcode" ? 0 : s.platform === "codeforces" ? 1 : 2,
    detail:
      s.difficulty ??
      (s.platform === "github"
        ? s.verdict === "pr"
          ? "Pull Request"
          : s.verdict === "branch"
            ? "New Branch"
            : s.verdict === "repo"
              ? "New Repo"
              : s.verdict && s.verdict !== "commit"
                ? `Commit · ${s.verdict}`
                : "Commit"
        : s.verdict || "Solved"),
    time: formatRel(s.solved_at),
    dateKey: new Date(s.solved_at).toLocaleDateString("sv-SE"),
    url: s.url ?? undefined,
    language: s.language ?? undefined,
    verdict: s.verdict ?? undefined,
    tags: Array.isArray(s.tags) ? s.tags : undefined,
  }));

  const mappedHeatmap = heatmap.map((h) => ({
    date: h.day,
    count: h.total_count ?? 0,
    leetcode: h.leetcode_count ?? 0,
    codeforces: h.codeforces_count ?? 0,
    github: h.github_count ?? 0,
  }));

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut().catch(() => {});
    await clearLocalAuthSession();
    navigate({ to: "/", search: { view: "intro" }, replace: true });
  }

  return (
    <>
      <BadgeUnlockNotifier userId={user.id} />
      <MobileMakeApp
        initialPage={routeToPageIndex(pathname)}
        displayName={displayName}
        avatarUrl={avatarUrl}
        handles={{
          leetcode: accounts?.leetcode_handle ?? "",
          codeforces: accounts?.codeforces_handle ?? "",
          github: accounts?.github_handle ?? "",
        }}
        stats={{
          leetcode: lcDetail.total_solved,
          codeforces: cfDetail.total_solved,
          github: ghDetail.total_solved,
        }}
        platformDetails={[lcDetail, cfDetail, ghDetail]}
        heatmap={mappedHeatmap}
        contests={contests}
        todayCount={todayCount(heatmap)}
        streakNow={currentStreak(heatmap)}
        streakMax={longestStreak(heatmap)}
        recentLogs={recentLogs}
        onSyncNow={async () => {
          await syncMutation.mutateAsync();
        }}
        onSyncPlatform={async (p) => {
          await syncSingleMutation.mutateAsync(p);
        }}
        onSaveHandles={async (handles) => {
          await saveHandlesMutation.mutateAsync(handles);
        }}
        onSignOut={handleSignOut}
      />
    </>
  );
}

function AuthenticatedLayout() {
  const { user } = Route.useRouteContext();
  const isMobile = useIsMobile();

  if (isMobile) {
    return <MobileMakeShell user={user} />;
  }

  return (
    <>
      <BadgeUnlockNotifier userId={user.id} />
      <Outlet />
    </>
  );
}
