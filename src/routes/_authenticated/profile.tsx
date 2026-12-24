import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  BadgeCheck,
  Calendar,
  ChevronRight,
  CircleUser,
  Code2,
  Flame,
  Github,
  HelpCircle,
  Inbox,
  Link2,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Ruler,
  Settings,
  Terminal,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getGitHubOAuthToken } from "@/lib/auth-session";
import { BottomNav } from "@/components/BottomNav";
import { SyncHistory } from "@/components/SyncHistory";

import { EditProfileModal, type ProfileValues } from "@/components/EditProfileModal";
import { LinkAccountsModal } from "@/components/LinkAccountsModal";
import { PreferencesModal } from "@/components/PreferencesModal";
import {
  getCoderAccounts,
  getPlatformStats,
  syncAllPlatforms,
  syncPlatform,
} from "@/lib/coding-sync.functions";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "GitFit — Profile" },
      { name: "description", content: "Track your LeetCode, Codeforces, and GitHub progress in one place." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Profile,
});

const SURFACE =
  "rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]";
const INSET_TILE =
  "rounded-2xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(15,23,42,0.04),0_1px_2px_rgba(15,23,42,0.03)]";

type ProfileRow = { id: string; full_name: string | null; bio: string | null; avatar_url: string | null };

async function loadProfile(userId: string): Promise<ProfileValues> {
  const { data } = await supabase
    .from("profiles" as never)
    .select("id, full_name, bio, avatar_url")
    .eq("id", userId)
    .maybeSingle<ProfileRow>();
  let displayUrl: string | null = null;
  const stored = data?.avatar_url ?? null;
  if (stored) {
    if (/^https?:\/\//.test(stored)) displayUrl = stored;
    else {
      const { data: signed } = await supabase.storage.from("avatars").createSignedUrl(stored, 60 * 60 * 24 * 365);
      displayUrl = signed?.signedUrl ?? null;
    }
  }
  return {
    full_name: data?.full_name ?? "",
    bio: data?.bio ?? "",
    avatar_url: stored,
    avatar_display_url: displayUrl,
  };
}

type PlatformStat = {
  platform: "leetcode" | "codeforces" | "github";
  handle: string;
  total_solved: number;
  easy_solved: number;
  medium_solved: number;
  hard_solved: number;
  rating: number | null;
  max_rating: number | null;
  rank: string | null;
  contests_count: number;
  extra: Record<string, unknown> | null;
  synced_at: string;
};

const PLATFORM_META = {
  leetcode: { label: "LeetCode", icon: Terminal, tone: "bg-amber-50 text-amber-600 border-amber-100" },
  codeforces: { label: "Codeforces", icon: Code2, tone: "bg-sky-50 text-sky-600 border-sky-100" },
  github: { label: "GitHub", icon: Github, tone: "bg-slate-100 text-slate-700 border-slate-200" },
} as const;

function relativeTime(iso: string | null): string {
  if (!iso) return "Never";
  const d = Date.now() - new Date(iso).getTime();
  const s = Math.floor(d / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  return `${days}d ago`;
}

function Profile() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);

  const fallbackName =
    (user?.user_metadata?.full_name as string | undefined) ?? user?.email?.split("@")[0] ?? "Coder";
  const authAvatar = user?.user_metadata?.avatar_url as string | undefined;

  const profileQuery = useQuery({ queryKey: ["profile", user.id], queryFn: () => loadProfile(user.id) });
  const profile: ProfileValues = profileQuery.data ?? {
    full_name: "",
    bio: "",
    avatar_url: null,
    avatar_display_url: null,
  };

  const accountsFn = useServerFn(getCoderAccounts);
  const statsFn = useServerFn(getPlatformStats);
  const syncFn = useServerFn(syncAllPlatforms);

  const accountsQuery = useQuery({ queryKey: ["coder", "accounts", user.id], queryFn: () => accountsFn() });
  const statsQuery = useQuery({
    queryKey: ["coder", "stats", user.id],
    queryFn: () => statsFn() as Promise<PlatformStat[]>,
  });

  const accounts = accountsQuery.data;
  const stats = statsQuery.data ?? [];
  const anyLinked = Boolean(
    accounts?.leetcode_handle || accounts?.codeforces_handle || accounts?.github_handle,
  );
  const loading = accountsQuery.isLoading || statsQuery.isLoading;

  // Aggregates
  const totalSolved = stats.reduce((a, s) => a + (s.platform === "github" ? 0 : s.total_solved), 0);
  const totalContests = stats.reduce((a, s) => a + s.contests_count, 0);
  const bestRank = stats.find((s) => s.rank)?.rank ?? "—";
  const lcStat = stats.find((s) => s.platform === "leetcode");
  const cfStat = stats.find((s) => s.platform === "codeforces");
  const ghStat = stats.find((s) => s.platform === "github");
  const totalEasy = (lcStat?.easy_solved ?? 0) + (cfStat?.easy_solved ?? 0);
  const totalMed = (lcStat?.medium_solved ?? 0) + (cfStat?.medium_solved ?? 0);
  const totalHard = (lcStat?.hard_solved ?? 0) + (cfStat?.hard_solved ?? 0);
  const totalDiff = Math.max(totalEasy + totalMed + totalHard, 1);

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
      if (failures.length === 0) toast.success("Synced all platforms");
      else
        toast.warning("Sync completed with issues", {
          description: failures.map(([p, v]) => `${p}: ${v.error}`).join(" · "),
        });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Sync failed"),
  });

  const syncPlatformFn = useServerFn(syncPlatform);
  const retryMutation = useMutation({
    mutationFn: async (platform: "leetcode" | "codeforces" | "github") => {
      const githubToken = platform === "github" ? await getGitHubOAuthToken() : undefined;
      const res = await syncPlatformFn({ data: { platform, githubToken } });
      return { ...res, platform };
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["coder"] });
      const label = PLATFORM_META[res.platform].label;
      if (res.ok) toast.success(`${label} synced`);
      else toast.error(`${label} retry failed`, { description: res.error });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Retry failed"),
  });

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/signin", replace: true });
  }

  const displayName = profile.full_name || fallbackName;
  const avatarUrl = profile.avatar_display_url ?? authAvatar ?? null;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#fafaf9] font-body text-[#0b1220]">
      {/* Top App Bar */}
      <nav className="shrink-0 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-[#0b1220] shadow-sm">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={`${displayName} profile picture`}
                  width={88}
                  height={88}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-display text-sm font-black text-white">
                  {displayName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex flex-col leading-tight">
              <h1 className="font-display text-xl font-black tracking-tight text-[#0b1220]">GitFit</h1>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                Synced {relativeTime(accounts?.last_synced_at ?? null)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending || !anyLinked}
            aria-label="Sync all platforms"
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200/70 bg-white px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#0b1220] shadow-xs transition hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
          >
            <RefreshCw className={`h-4 w-4 ${syncMutation.isPending ? "animate-spin" : ""}`} />
            {syncMutation.isPending ? "Syncing" : "Sync"}
          </button>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-[1200px] flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pt-5 pb-32 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {/* Hero Identity */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-800/60 bg-gradient-to-br from-slate-900 via-slate-900 to-[#0b1220] p-6 text-white shadow-xl shadow-slate-900/20">
          <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:14px_14px]" />
          <div className="relative flex flex-col items-center text-center">
            <div className="relative">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white/90 bg-slate-800 shadow-lg shadow-slate-950/40">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Your avatar" className="h-full w-full object-cover" />
                ) : (
                  <CircleUser className="h-14 w-14 text-slate-400" />
                )}
              </div>
              <div className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-slate-900 bg-emerald-500 text-white">
                <BadgeCheck className="h-4 w-4" />
              </div>
            </div>

            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-indigo-500/90 px-3 py-1 text-[11px] font-black tracking-wider text-white shadow-sm">
              {totalSolved > 0 ? `${totalSolved} SOLVED` : "GET STARTED"}
            </span>

            <h2 className="mt-3 font-display text-[22px] font-black leading-tight">{displayName}</h2>
            {profile.bio ? (
              <p className="mt-2 max-w-sm text-[13px] leading-snug text-slate-300">{profile.bio}</p>
            ) : (
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-300">
                Multi-platform coder
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {accounts?.leetcode_handle && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-slate-200">
                  <Terminal className="h-3.5 w-3.5" /> {accounts.leetcode_handle}
                </span>
              )}
              {accounts?.codeforces_handle && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-slate-200">
                  <Code2 className="h-3.5 w-3.5" /> {accounts.codeforces_handle}
                </span>
              )}
              {accounts?.github_handle && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-slate-200">
                  <Github className="h-3.5 w-3.5" /> {accounts.github_handle}
                </span>
              )}
              {!anyLinked && !loading && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-slate-200">
                  <MapPin className="h-3.5 w-3.5" /> No accounts linked
                </span>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/15 active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => setLinkOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[#0b1220] shadow-sm transition hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
              >
                <Link2 className="h-3.5 w-3.5" /> {anyLinked ? "Manage" : "Link accounts"}
              </button>
            </div>
          </div>
        </section>

        {/* Quick Stats */}
        <section className="grid grid-cols-3 gap-3">
          <MiniStat label="Best Rank" value={bestRank} tone="indigo" />
          <MiniStat label="Solved" value={String(totalSolved)} tone="emerald" />
          <MiniStat
            label="Contests"
            value={String(totalContests)}
            tone="orange"
            icon={<Flame className="h-3.5 w-3.5" />}
          />
        </section>

        {/* Developer Portfolio */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <Link2 className="h-4 w-4" />
              </div>
              <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Developer Portfolio</h3>
            </div>
            <button
              type="button"
              onClick={() => setLinkOpen(true)}
              className="rounded-md px-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 transition hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            >
              Manage
            </button>
          </div>

          {loading ? (
            <div className="space-y-3" aria-busy="true">
              <PortfolioSkeleton />
              <PortfolioSkeleton />
            </div>
          ) : !anyLinked ? (
            <PortfolioEmpty onLink={() => setLinkOpen(true)} />
          ) : (
            <div className="space-y-3">
              {(["leetcode", "codeforces", "github"] as const).map((p) => {
                const handle =
                  p === "leetcode"
                    ? accounts?.leetcode_handle
                    : p === "codeforces"
                      ? accounts?.codeforces_handle
                      : accounts?.github_handle;
                if (!handle) return null;
                const stat = stats.find((s) => s.platform === p);
                const status = accounts?.last_sync_status?.[p];
                return (
                  <PortfolioCard
                    key={p}
                    platform={p}
                    handle={handle}
                    stat={stat}
                    status={status}
                    onRetry={() => retryMutation.mutate(p)}
                    retrying={retryMutation.isPending && retryMutation.variables === p}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Difficulty breakdown (from LC + CF) */}
        {(lcStat || cfStat) && (
          <section>
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <Ruler className="h-4 w-4" />
              </div>
              <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Skill Mastery</h3>
            </div>
            <div className={`${SURFACE} space-y-4 p-5`}>
              <SkillRow
                label="Easy"
                value={Math.round((totalEasy / totalDiff) * 100)}
                count={totalEasy}
                barTone="bg-emerald-500"
              />
              <SkillRow
                label="Medium"
                value={Math.round((totalMed / totalDiff) * 100)}
                count={totalMed}
                barTone="bg-amber-500"
              />
              <SkillRow
                label="Hard"
                value={Math.round((totalHard / totalDiff) * 100)}
                count={totalHard}
                barTone="bg-rose-500"
              />
              {ghStat && (
                <div className="border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-600">
                  GitHub: {ghStat.total_solved} contributions ·{" "}
                  {(ghStat.extra as { public_repos?: number } | undefined)?.public_repos ?? 0} repos
                </div>
              )}
            </div>
          </section>
        )}

        {/* Trophy Case */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <Trophy className="h-4 w-4" />
              </div>
              <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Trophy Case</h3>
            </div>
            <button
              onClick={() => navigate({ to: "/badges" })}
              className="rounded-md px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 transition hover:text-[#0b1220] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            >
              See all
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <TrophyTile icon={<Flame className="h-6 w-6" />} label="Heat Streak" tone="bg-orange-50 text-orange-600 border-orange-100" />
            <TrophyTile icon={<Terminal className="h-6 w-6" />} label="Code Ninja" tone="bg-emerald-50 text-emerald-700 border-emerald-100" />
            <TrophyTile icon={<Users className="h-6 w-6" />} label="Architect" tone="bg-indigo-50 text-indigo-700 border-indigo-100" />
          </div>
        </section>

        {/* Sync History */}
        <SyncHistory userId={user.id} />

        {/* Quick Actions */}
        <section>
          <div className="mb-3 flex items-center gap-2">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Quick Actions</h3>
          </div>
          <div className={`${SURFACE} divide-y divide-slate-100 overflow-hidden`}>
            <ActionRow icon={<Link2 className="h-5 w-5" />} iconTone="bg-indigo-50 text-indigo-700" title="Linked Accounts" subtitle="Manage LeetCode, Codeforces, GitHub" onClick={() => setLinkOpen(true)} />
            <ActionRow icon={<Settings className="h-5 w-5" />} iconTone="bg-slate-100 text-slate-700" title="Preferences" subtitle="Notifications, Theme, Privacy" onClick={() => setPrefsOpen(true)} />
            <ActionRow icon={<HelpCircle className="h-5 w-5" />} iconTone="bg-slate-100 text-slate-700" title="Support" subtitle="Guides, FAQs, Contact" />
            <button
              onClick={handleSignOut}
              className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-red-50/50 active:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-500"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <LogOut className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="font-display text-sm font-extrabold text-red-600">Sign Out</p>
              </div>
            </button>
          </div>
        </section>
      </main>

      <BottomNav active="profile" />

      <EditProfileModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        userId={user.id}
        initial={profile}
        onSaved={(next) => queryClient.setQueryData(["profile", user.id], next)}
      />

      <LinkAccountsModal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        initial={{
          leetcode: accounts?.leetcode_handle ?? "",
          codeforces: accounts?.codeforces_handle ?? "",
          github: accounts?.github_handle ?? "",
        }}
      />

      <PreferencesModal open={prefsOpen} onClose={() => setPrefsOpen(false)} />
    </div>
  );
}

function PortfolioCard({
  platform,
  handle,
  stat,
  status,
  onRetry,
  retrying,
}: {
  platform: "leetcode" | "codeforces" | "github";
  handle: string;
  stat: PlatformStat | undefined;
  status: { ok: boolean; error?: string } | undefined;
  onRetry?: () => void;
  retrying?: boolean;
}) {
  const meta = PLATFORM_META[platform];
  const Icon = meta.icon;
  const ok = status ? status.ok : stat != null;
  return (
    <div className={`${SURFACE} p-5`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${meta.tone}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-base font-extrabold leading-none text-[#0b1220]">{meta.label}</p>
            <p className="mt-1 text-[11px] font-medium text-slate-600">@{handle}</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
            ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-emerald-500" : "bg-rose-500"}`} />
          {ok ? "Synced" : "Error"}
        </span>
      </div>

      {stat ? (
        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
          <StatCell label={platform === "github" ? "Commits" : "Solved"} value={stat.total_solved} />
          <StatCell
            label={platform === "github" ? "Repos" : "Rating"}
            value={
              platform === "github"
                ? (stat.extra as { public_repos?: number } | undefined)?.public_repos ?? 0
                : stat.rating ?? "—"
            }
          />
          <StatCell
            label={platform === "github" ? "Followers" : "Contests"}
            value={
              platform === "github"
                ? (stat.extra as { followers?: number } | undefined)?.followers ?? 0
                : stat.contests_count
            }
          />
        </div>
      ) : (
        <p className="mt-4 border-t border-slate-100 pt-4 text-[11px] font-medium text-slate-600">
          {status?.error ?? "Tap Sync to fetch data."}
        </p>
      )}

      {!ok && onRetry && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-rose-200/70 bg-rose-50/70 px-3 py-2">
          <p className="min-w-0 flex-1 truncate text-[11px] font-medium text-rose-700">
            {status?.error ? `Last error: ${status.error}` : "Sync failed for this platform."}
          </p>
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
            {retrying ? "Retrying…" : "Retry"}
          </button>
        </div>
      )}
    </div>
  );
}

function StatCell({ label, value }: { label: string; value: number | string }) {
  return (
    <div className={`${INSET_TILE} px-2 py-2 text-center`}>
      <div className="font-display text-lg font-black tabular-nums text-[#0b1220]">{value}</div>
      <div className="text-[9px] font-semibold uppercase tracking-widest text-slate-600">{label}</div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: string;
  tone: "indigo" | "emerald" | "orange";
  icon?: React.ReactNode;
}) {
  const toneMap = { indigo: "text-indigo-700", emerald: "text-emerald-700", orange: "text-orange-600" } as const;
  return (
    <div className={`${INSET_TILE} flex min-w-0 flex-col items-center p-3 text-center`}>
      <div
        className={`w-full truncate font-display text-xl font-black leading-tight tabular-nums ${toneMap[tone]}`}
        title={value}
      >
        {value}
      </div>
      <div className="mt-1 inline-flex w-full items-center justify-center gap-1 truncate text-[9px] font-semibold uppercase tracking-wider text-slate-600">
        {icon}
        <span className="truncate">{label}</span>
      </div>
    </div>
  );
}

function SkillRow({ label, value, count, barTone }: { label: string; value: number; count: number; barTone: string }) {
  const segments = 5;
  const filled = Math.round((value / 100) * segments);
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-[#0b1220]">{label}</span>
        <span className="font-display text-sm font-black tabular-nums text-slate-700">
          {count} <span className="text-[11px] font-medium text-slate-500">· {value}%</span>
        </span>
      </div>
      <div className="mt-2 flex gap-1.5">
        {Array.from({ length: segments }).map((_, i) => (
          <div key={i} className={`h-2 flex-1 rounded-full ${i < filled ? barTone : "bg-slate-100"}`} />
        ))}
      </div>
    </div>
  );
}

function TrophyTile({ icon, label, tone }: { icon: React.ReactNode; label: string; tone: string }) {
  return (
    <button
      type="button"
      className={`${INSET_TILE} flex flex-col items-center gap-2 p-4 transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white`}
    >
      <div className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${tone}`}>{icon}</div>
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700">{label}</span>
    </button>
  );
}

function ActionRow({
  icon,
  iconTone,
  title,
  subtitle,
  onClick,
}: {
  icon: React.ReactNode;
  iconTone: string;
  title: string;
  subtitle: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
    >
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconTone}`}>{icon}</div>
      <div className="flex-1">
        <p className="font-display text-sm font-extrabold text-[#0b1220]">{title}</p>
        <p className="mt-0.5 text-[11px] text-slate-600">{subtitle}</p>
      </div>
      <ChevronRight className="h-5 w-5 text-slate-400" />
    </button>
  );
}

function Shimmer({ className = "" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-md bg-slate-200/70 ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_infinite] bg-gradient-to-r from-transparent via-white/70 to-transparent" />
    </div>
  );
}

function PortfolioSkeleton() {
  return (
    <div className={`${SURFACE} p-5`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Shimmer className="h-11 w-11 rounded-2xl" />
          <div className="space-y-2">
            <Shimmer className="h-3.5 w-24" />
            <Shimmer className="h-2.5 w-16" />
          </div>
        </div>
        <Shimmer className="h-5 w-16 rounded-full" />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
        <Shimmer className="h-12" />
        <Shimmer className="h-12" />
        <Shimmer className="h-12" />
      </div>
    </div>
  );
}

function PortfolioEmpty({ onLink }: { onLink: () => void }) {
  return (
    <div className={`${SURFACE} flex flex-col items-center gap-3 p-8 text-center`}>
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-700">
        <Inbox className="h-6 w-6" />
      </div>
      <div>
        <p className="font-display text-base font-extrabold text-[#0b1220]">No accounts linked</p>
        <p className="mt-1 text-[12px] text-slate-600">
          Connect LeetCode, Codeforces, or GitHub to sync your progress in one place.
        </p>
      </div>
      <button
        type="button"
        onClick={onLink}
        className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-700 active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
      >
        <Plus className="h-3.5 w-3.5" /> Link accounts
      </button>
    </div>
  );
}
