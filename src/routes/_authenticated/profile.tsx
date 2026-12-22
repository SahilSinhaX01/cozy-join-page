import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  ChevronRight,
  Link2,
  LogOut,
  Moon,
  Palette,
  Pencil,
  RefreshCw,
  Settings2,
  Share2,
  Sparkles,
  Sun,
  Trophy,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { PlatformLogo, type PlatformId } from "@/components/PlatformLogo";
import { SyncHistory } from "@/components/SyncHistory";
import { EditProfileModal, type ProfileValues } from "@/components/EditProfileModal";
import { LinkAccountsModal } from "@/components/LinkAccountsModal";
import { PreferencesModal } from "@/components/PreferencesModal";
import { accents } from "@/lib/make/preferences";
import { useMakeAppearance } from "@/lib/make/theme-context";
import {
  getCoderAccounts,
  getPlatformStats,
  syncAllPlatforms,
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
  platform: PlatformId;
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

function Profile() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { appearance, updateAppearance } = useMakeAppearance();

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

  const totalSolved = stats.reduce((a, s) => a + (s.platform === "github" ? 0 : s.total_solved), 0);
  const totalContests = stats.reduce((a, s) => a + s.contests_count, 0);
  const bestRank = stats.find((s) => s.rank)?.rank ?? "—";

  const syncMutation = useMutation({
    mutationFn: async () => {
      const res = await syncFn({});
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

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/signin", replace: true });
  }

  async function handleShare() {
    const summary = `${displayName} on GitFit — ${totalSolved} problems solved · ${totalContests} contests`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "GitFit Profile", text: summary, url: window.location.href });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard?.writeText(summary);
    toast.success("Profile summary copied to clipboard");
  }

  const displayName = profile.full_name || fallbackName;
  const avatarUrl = profile.avatar_display_url ?? authAvatar ?? null;

  const portfolioRows: { id: PlatformId; name: string; handle: string | null | undefined; stat: PlatformStat | undefined }[] = [
    { id: "leetcode", name: "LeetCode", handle: accounts?.leetcode_handle, stat: stats.find((s) => s.platform === "leetcode") },
    { id: "codeforces", name: "Codeforces", handle: accounts?.codeforces_handle, stat: stats.find((s) => s.platform === "codeforces") },
    { id: "github", name: "GitHub", handle: accounts?.github_handle, stat: stats.find((s) => s.platform === "github") },
  ];

  return (
    <>
      <AppHeader
        avatarUrl={avatarUrl ?? undefined}
        displayName={displayName}
        onOpenNotifications={() => navigate({ to: "/events" })}
      />

      <main className="wrap">
        <div className="account">
          <div className="between account-heading">
            <h1>My profile</h1>
            <button type="button" className="settings-button" onClick={() => setPrefsOpen(true)}>
              <Settings2 size={17} />
              Preferences
            </button>
          </div>

          {/* Profile Hero */}
          <section className="panel profile-hero">
            <div className="sky-cover" />
            <button
              type="button"
              aria-label="Edit avatar"
              className="profile-avatar"
              onClick={() => setEditOpen(true)}
            >
              <img src={avatarUrl || "/avatar.webp"} alt={displayName} />
              <i>
                <Pencil size={13} />
              </i>
            </button>
            <h2>{displayName}</h2>
            <p>{profile.bio || "Multi-platform coder"}</p>

            <button
              type="button"
              className="rank-pill"
              onClick={() => navigate({ to: "/insights" })}
            >
              <Trophy size={16} />
              Best rank <b>{bestRank}</b>
              <ChevronRight size={14} />
            </button>

            <div className="account-actions">
              <button type="button" className="primary" onClick={() => setEditOpen(true)}>
                <Pencil size={15} />
                Edit profile
              </button>
              <button type="button" className="secondary" onClick={handleShare}>
                <Share2 size={15} />
                Share
              </button>
            </div>

            <div className="account-stats">
              <button type="button" onClick={() => navigate({ to: "/insights" })}>
                <strong>{totalSolved}</strong>
                <small>Solved</small>
              </button>
              <button type="button" onClick={() => navigate({ to: "/goals" })}>
                <strong>{totalContests}</strong>
                <small>Contests</small>
              </button>
              <button type="button" onClick={() => navigate({ to: "/badges" })}>
                <strong>{stats.length}</strong>
                <small>Platforms</small>
              </button>
            </div>
          </section>

          {/* Developer Portfolio */}
          <div className="between account-title">
            <h2>Developer portfolio</h2>
            <div className="flex items-center gap-3">
              {anyLinked && (
                <button
                  type="button"
                  className="link"
                  disabled={syncMutation.isPending}
                  onClick={() => syncMutation.mutate()}
                >
                  <RefreshCw size={14} className={syncMutation.isPending ? "animate-spin" : ""} />
                  {syncMutation.isPending ? "Syncing..." : "Sync"}
                </button>
              )}
              <button type="button" className="link" onClick={() => setLinkOpen(true)}>
                Manage
              </button>
            </div>
          </div>

          <section className="panel portfolio-rows">
            {portfolioRows.map((p) => (
              <button
                key={p.id}
                type="button"
                className="platform-row w-full"
                onClick={() => setLinkOpen(true)}
              >
                <span className="platform-mark">
                  <PlatformLogo platform={p.id} size={23} />
                </span>
                <div className="platform-info">
                  <b>{p.name}</b>
                  <p>{p.handle ? `@${p.handle}` : "Not connected"}</p>
                </div>
                <span className="profile-total">
                  <b>{(p.stat?.total_solved ?? 0).toLocaleString("en-US")}</b>
                  <small>{p.id === "github" ? "Contributions" : "Solved"}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </section>

          {/* Appearance & Mode Picker */}
          <div className="between account-title">
            <h2>Personalization</h2>
          </div>

          <div className="mode-picker" role="group" aria-label="Appearance">
            <button
              type="button"
              aria-pressed={!appearance.dark}
              onClick={() => updateAppearance({ dark: false })}
            >
              <Sun size={16} />
              Light
            </button>
            <button
              type="button"
              aria-pressed={appearance.dark}
              onClick={() => updateAppearance({ dark: true })}
            >
              <Moon size={16} />
              Dark
            </button>
          </div>

          <section className="panel account-menu mt-4">
            <div className="between p-3">
              <div className="flex items-center gap-3">
                <Palette size={18} className="green" />
                <div>
                  <b>Accent color</b>
                  <p className="text-xs">Customize your GitFit highlight tone</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {(Object.keys(accents) as (keyof typeof accents)[]).map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-label={`${name} accent`}
                    onClick={() => updateAppearance({ accent: name })}
                    className="h-6 w-6 rounded-full transition-transform"
                    style={{
                      background: accents[name],
                      outline: appearance.accent === name ? "2px solid currentColor" : "none",
                      outlineOffset: "2px",
                    }}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              className="account-link"
              onClick={() => updateAppearance({ glass: !appearance.glass })}
            >
              <span>
                <Sparkles size={18} />
              </span>
              <div>
                <b>Glassmorphism</b>
                <p>{appearance.glass ? "Frosted translucent cards enabled" : "Solid crisp surfaces"}</p>
              </div>
              <span className="text-xs font-semibold">{appearance.glass ? "On" : "Off"}</span>
            </button>
          </section>

          {/* Account Menu */}
          <div className="between account-title">
            <h2>Account</h2>
          </div>

          <section className="panel account-menu">
            <button type="button" className="account-link" onClick={() => setEditOpen(true)}>
              <span>
                <UserRound size={18} />
              </span>
              <div>
                <b>Edit profile</b>
                <p>Photo, display name &amp; bio</p>
              </div>
              <ChevronRight size={17} />
            </button>
            <button type="button" className="account-link" onClick={() => setLinkOpen(true)}>
              <span>
                <Link2 size={18} />
              </span>
              <div>
                <b>Platform handles</b>
                <p>LeetCode, Codeforces &amp; GitHub</p>
              </div>
              <ChevronRight size={17} />
            </button>
            <button type="button" className="account-link" onClick={() => setPrefsOpen(true)}>
              <span>
                <Settings2 size={18} />
              </span>
              <div>
                <b>Preferences &amp; alerts</b>
                <p>Notifications, SMS test &amp; privacy</p>
              </div>
              <ChevronRight size={17} />
            </button>
          </section>

          {/* Sync History */}
          <div className="mt-6">
            <SyncHistory userId={user.id} />
          </div>

          <button type="button" className="exit-button mt-6" onClick={handleSignOut}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </main>

      <EditProfileModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        userId={user.id}
        initial={profile}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ["profile", user.id] })}
      />
      <LinkAccountsModal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        initial={{
          leetcode: accounts?.leetcode_handle ?? "",
          codeforces: accounts?.codeforces_handle ?? "",
          github: accounts?.github_handle ?? "",
        }}
        onSynced={() => queryClient.invalidateQueries({ queryKey: ["coder"] })}
      />
      <PreferencesModal open={prefsOpen} onClose={() => setPrefsOpen(false)} />

      <BottomNav active="profile" />
    </>
  );
}
