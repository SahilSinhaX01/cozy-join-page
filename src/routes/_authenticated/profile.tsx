import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Bolt,
  Calendar,
  ChevronRight,
  CircleUser,
  Code2,
  Database,
  Flame,
  HelpCircle,
  Inbox,
  Link2,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Ruler,
  Settings,
  Share2,
  Terminal,
  Trophy,
  Users,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/BottomNav";
import { EditProfileModal, type ProfileValues } from "@/components/EditProfileModal";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "GitFit — Profile" },
      { name: "description", content: "Manage your GitFit profile, portfolio integrations, skill mastery, and preferences." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Profile,
});

const SURFACE =
  "rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]";

const INSET_TILE =
  "rounded-2xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(15,23,42,0.04),0_1px_2px_rgba(15,23,42,0.03)]";

type ProfileRow = {
  id: string;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
};

async function loadProfile(userId: string): Promise<ProfileValues> {
  const { data } = await supabase
    .from("profiles" as never)
    .select("id, full_name, bio, avatar_url")
    .eq("id", userId)
    .maybeSingle<ProfileRow>();

  let displayUrl: string | null = null;
  const stored = data?.avatar_url ?? null;
  if (stored) {
    if (/^https?:\/\//.test(stored)) {
      displayUrl = stored;
    } else {
      const { data: signed } = await supabase.storage
        .from("avatars")
        .createSignedUrl(stored, 60 * 60 * 24 * 365);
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

function Profile() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);

  // Demo state hook: /profile?state=loading or /profile?state=empty
  const rawSearch = useSearch({ strict: false }) as { state?: string };
  const demoState: "loading" | "empty" | "default" =
    rawSearch.state === "loading" ? "loading" : rawSearch.state === "empty" ? "empty" : "default";



  const fallbackName =
    (user?.user_metadata?.full_name as string | undefined) ??
    user?.email?.split("@")[0] ??
    "CodeMaster_99";
  const authAvatar = user?.user_metadata?.avatar_url as string | undefined;

  const profileQuery = useQuery({
    queryKey: ["profile", user.id],
    queryFn: () => loadProfile(user.id),
  });

  const profile: ProfileValues = profileQuery.data ?? {
    full_name: "",
    bio: "",
    avatar_url: null,
    avatar_display_url: null,
  };

  const displayName = profile.full_name || fallbackName;
  const avatarUrl = profile.avatar_display_url ?? authAvatar ?? null;

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/signin", replace: true });
  }


  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#fafaf9] font-body text-[#0b1220]">
      {/* Top App Bar */}
      <nav className="shrink-0 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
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
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">Profile</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              aria-label="Share profile"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-slate-700 shadow-xs transition hover:-translate-y-0.5 hover:text-[#0b1220] active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            >
              <Share2 className="h-5 w-5" />
            </button>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-slate-700 shadow-xs">
              <Bolt className="h-5 w-5" />
            </div>
          </div>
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
              LVL 15
            </span>

            <h2 className="mt-3 font-display text-[22px] font-black leading-tight">{displayName}</h2>
            {profile.bio ? (
              <p className="mt-2 max-w-sm text-[13px] leading-snug text-slate-300">{profile.bio}</p>
            ) : (
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-300">
                Senior Dev Ops Specialist
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-slate-200">
                <Calendar className="h-3.5 w-3.5" /> Joined Oct 2023
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-slate-200">
                <MapPin className="h-3.5 w-3.5" /> San Francisco, CA
              </span>
            </div>

            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/15 active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit Profile
            </button>

          </div>
        </section>

        {/* Quick Stats */}
        <section className="grid grid-cols-3 gap-3">
          <MiniStat label="Global Rank" value="#1,240" tone="indigo" />
          <MiniStat label="Solved" value="582" tone="emerald" />
          <MiniStat label="Streak" value="12" tone="orange" icon={<Flame className="h-3.5 w-3.5" />} />
        </section>

        {/* Developer Portfolio */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <Share2 className="h-4 w-4" />
              </div>
              <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Developer Portfolio</h3>
            </div>
            <button className="rounded-md px-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 transition hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white">
              Manage
            </button>
          </div>

          {demoState === "loading" ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading portfolio">
              <PortfolioSkeleton />
              <PortfolioSkeleton />
            </div>
          ) : demoState === "empty" ? (
            <PortfolioEmpty />
          ) : (
          <div className="space-y-3">
            <div className={`${SURFACE} p-5`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-100">
                    <Terminal className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-base font-extrabold leading-none text-[#0b1220]">LeetCode</p>
                    <p className="mt-1 text-[11px] font-medium text-slate-600">@codemaster_99</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Synced
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">Solved</p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-3xl font-black text-[#0b1220] tabular-nums">342</span>
                    <span className="text-[11px] font-semibold text-emerald-600">Top 10%</span>
                  </div>
                </div>
                <div className="flex items-end gap-1 h-10">
                  {[30, 55, 40, 80, 70, 95].map((h, i) => (
                    <div
                      key={i}
                      className={`w-1.5 rounded-t ${i > 2 ? "bg-indigo-600" : "bg-slate-200"}`}
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className={`${SURFACE} p-5`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 border border-sky-100">
                    <Code2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-base font-extrabold leading-none text-[#0b1220]">Codeforces</p>
                    <p className="mt-1 text-[11px] font-medium text-slate-600">@master_of_git</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Pending
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <p className="text-[11px] font-medium text-slate-600">Last sync: 5 hours ago</p>
                <button className="rounded-xl bg-indigo-600 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-700 active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white">
                  Sync Now
                </button>
              </div>
            </div>
          </div>
          )}
        </section>

        {/* Skill Mastery */}
        <section>
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <Ruler className="h-4 w-4" />
            </div>
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Skill Mastery</h3>
          </div>

          {demoState === "loading" ? (
            <div className={`${SURFACE} space-y-4 p-5`} aria-busy="true" aria-label="Loading skills">
              <SkillRowSkeleton />
              <SkillRowSkeleton />
              <SkillRowSkeleton />
            </div>
          ) : demoState === "empty" ? (
            <SkillMasteryEmpty />
          ) : (
          <div className={`${SURFACE} space-y-4 p-5`}>
            <SkillRow
              icon={<Code2 className="h-4 w-4" />}
              iconTone="bg-indigo-50 text-indigo-700 border-indigo-100"
              label="Algorithms"
              value={85}
              barTone="bg-indigo-600"
            />
            <SkillRow
              icon={<Database className="h-4 w-4" />}
              iconTone="bg-emerald-50 text-emerald-700 border-emerald-100"
              label="Data Structures"
              value={72}
              barTone="bg-emerald-600"
            />
            <SkillRow
              icon={<Ruler className="h-4 w-4" />}
              iconTone="bg-orange-50 text-orange-700 border-orange-100"
              label="System Design"
              value={45}
              barTone="bg-orange-500"
            />
          </div>
          )}
        </section>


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

        {/* Quick Actions */}
        <section>
          <div className="mb-3 flex items-center gap-2">
            <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Quick Actions</h3>
          </div>

          <div className={`${SURFACE} divide-y divide-slate-100 overflow-hidden`}>
            <ActionRow
              icon={<Settings className="h-5 w-5" />}
              iconTone="bg-slate-100 text-slate-700"
              title="Preferences"
              subtitle="Notifications, Theme, Privacy"
            />
            <ActionRow
              icon={<HelpCircle className="h-5 w-5" />}
              iconTone="bg-slate-100 text-slate-700"
              title="Support"
              subtitle="Guides, FAQs, Contact"
            />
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
        onSaved={(next) => {
          queryClient.setQueryData(["profile", user.id], next);
        }}
      />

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
  const toneMap = {
    indigo: "text-indigo-700",
    emerald: "text-emerald-700",
    orange: "text-orange-600",
  } as const;
  return (
    <div className={`${INSET_TILE} p-4 text-center`}>
      <div className={`font-display text-2xl font-black tabular-nums ${toneMap[tone]}`}>
        {value}
      </div>
      <div className="mt-1 inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-widest text-slate-600">
        {icon}
        {label}
      </div>
    </div>
  );
}

function SkillRow({
  icon,
  iconTone,
  label,
  value,
  barTone,
}: {
  icon: React.ReactNode;
  iconTone: string;
  label: string;
  value: number;
  barTone: string;
}) {
  const segments = 5;
  const filled = Math.round((value / 100) * segments);
  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`flex h-7 w-7 items-center justify-center rounded-lg border ${iconTone}`}>
            {icon}
          </div>
          <span className="text-sm font-semibold text-[#0b1220]">{label}</span>
        </div>
        <span className={`font-display text-sm font-black tabular-nums ${barTone.replace("bg-", "text-")}`}>
          {value}%
        </span>
      </div>
      <div className="mt-2 flex gap-1.5">
        {Array.from({ length: segments }).map((_, i) => (
          <div
            key={i}
            className={`h-2 flex-1 rounded-full ${i < filled ? barTone : "bg-slate-100"}`}
          />
        ))}
      </div>
    </div>
  );
}

function TrophyTile({
  icon,
  label,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  tone: string;
}) {
  return (
    <button
      type="button"
      className={`${INSET_TILE} flex flex-col items-center gap-2 p-4 transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white`}
    >
      <div className={`flex h-14 w-14 items-center justify-center rounded-2xl border transition group-active:scale-95 ${tone}`}>
        {icon}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700">{label}</span>
    </button>
  );
}

function ActionRow({
  icon,
  iconTone,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  iconTone: string;
  title: string;
  subtitle: string;
}) {
  return (
    <button className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500">
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconTone}`}>
        {icon}
      </div>
      <div className="flex-1">
        <p className="font-display text-sm font-extrabold text-[#0b1220]">{title}</p>
        <p className="mt-0.5 text-[11px] text-slate-600">{subtitle}</p>
      </div>
      <ChevronRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5" />
    </button>
  );
}

function Shimmer({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-md bg-slate-200/70 ${className}`}
    >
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
      <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-4">
        <div className="space-y-2">
          <Shimmer className="h-2.5 w-14" />
          <Shimmer className="h-6 w-20" />
        </div>
        <div className="flex items-end gap-1 h-10">
          {[40, 60, 45, 80, 55, 90].map((h, i) => (
            <Shimmer key={i} className="w-1.5 rounded-t" />
          ))}
        </div>
      </div>
    </div>
  );
}

function PortfolioEmpty() {
  return (
    <div className={`${SURFACE} flex flex-col items-center gap-3 p-8 text-center`}>
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-700">
        <Link2 className="h-6 w-6" />
      </div>
      <div>
        <p className="font-display text-base font-extrabold text-[#0b1220]">No accounts linked</p>
        <p className="mt-1 text-[12px] text-slate-600">
          Connect LeetCode, Codeforces, or GitHub to sync your progress.
        </p>
      </div>
      <button className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-700 active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white">
        <Plus className="h-3.5 w-3.5" /> Link account
      </button>
    </div>
  );
}

function SkillRowSkeleton() {
  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Shimmer className="h-7 w-7 rounded-lg" />
          <Shimmer className="h-3.5 w-28" />
        </div>
        <Shimmer className="h-3.5 w-10" />
      </div>
      <div className="mt-2 flex gap-1.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Shimmer key={i} className="h-2 flex-1 rounded-full" />
        ))}
      </div>
    </div>
  );
}

function SkillMasteryEmpty() {
  return (
    <div className={`${SURFACE} flex flex-col items-center gap-3 p-8 text-center`}>
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600">
        <Inbox className="h-6 w-6" />
      </div>
      <div>
        <p className="font-display text-base font-extrabold text-[#0b1220]">No skills tracked yet</p>
        <p className="mt-1 text-[12px] text-slate-600">
          Solve problems to start building your skill mastery profile.
        </p>
      </div>
      <button className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-700 active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white">
        <Plus className="h-3.5 w-3.5" /> Start a quest
      </button>
    </div>
  );
}

