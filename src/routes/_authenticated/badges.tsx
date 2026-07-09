import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  Bell,
  Bolt,
  Filter,
  Flame,
  Grid3x3,
  LogOut,
  Lock,
  Moon,
  RotateCw,
  Sparkles,
  Star,
  Trophy,
  User,
  Bug,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/BottomNav";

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

type BadgeItem = {
  name: string;
  icon: LucideIcon;
  tone: BadgeTone;
  progress: number; // 0-100
  status: string;
  locked?: boolean;
};

const TONE: Record<
  BadgeTone,
  {
    tile: string;
    bar: string;
    accent: string;
    ribbon: string;
  }
> = {
  indigo: {
    tile: "bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_16px_32px_-16px_rgba(79,70,229,0.65)]",
    bar: "bg-indigo-600",
    accent: "text-indigo-700",
    ribbon: "bg-indigo-600",
  },
  orange: {
    tile: "bg-gradient-to-br from-orange-500 to-orange-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_16px_32px_-16px_rgba(234,88,12,0.65)]",
    bar: "bg-orange-500",
    accent: "text-orange-700",
    ribbon: "bg-orange-500",
  },
  emerald: {
    tile: "bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_16px_32px_-16px_rgba(16,185,129,0.65)]",
    bar: "bg-emerald-500",
    accent: "text-emerald-700",
    ribbon: "bg-emerald-500",
  },
  slate: {
    tile: "bg-gradient-to-br from-slate-800 to-[#0b1220] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_16px_32px_-16px_rgba(15,23,42,0.7)]",
    bar: "bg-slate-800",
    accent: "text-slate-700",
    ribbon: "bg-slate-800",
  },
  locked: {
    tile: "bg-slate-200 text-slate-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]",
    bar: "bg-slate-300",
    accent: "text-slate-400",
    ribbon: "bg-slate-400",
  },
};

function BadgesPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/signin", replace: true });
  }

  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  const unlocked = 12;
  const totalAch = 48;
  const pct = Math.round((unlocked / totalAch) * 100);

  const badges: BadgeItem[] = useMemo(
    () => [
      {
        name: "Array Master",
        icon: Grid3x3,
        tone: "indigo",
        progress: 100,
        status: "Completed",
      },
      {
        name: "Recursion Pro",
        icon: RotateCw,
        tone: "locked",
        progress: 15,
        status: "Progress: 15%",
      },
      {
        name: "7-Day Warrior",
        icon: Flame,
        tone: "orange",
        progress: 66,
        status: "2/3 Battles",
      },
      {
        name: "Contest Winner",
        icon: Trophy,
        tone: "locked",
        progress: 0,
        status: "Locked",
        locked: true,
      },
      {
        name: "Bug Squasher",
        icon: Bug,
        tone: "emerald",
        progress: 33,
        status: "1/3 Fixed",
      },
      {
        name: "Night Owl",
        icon: Moon,
        tone: "slate",
        progress: 80,
        status: "4/5 Nights",
      },
    ],
    [],
  );

  const [filter] = useState<"all">("all");
  void filter;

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
                <User className="h-6 w-6" />
              )}
            </div>
            <div className="flex flex-col leading-tight">
              <h1 className="font-display text-xl font-black tracking-tight text-[#0b1220]">
                GitFit
              </h1>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                Trophy Room
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex h-11 items-center gap-1.5 rounded-2xl border border-slate-200/70 bg-white px-3 text-slate-700 shadow-xs">
              <Bolt className="h-4 w-4 text-indigo-600" />
              <span className="font-display text-sm font-black tabular-nums">14</span>
            </div>
            <button
              aria-label="Notifications"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-slate-600 shadow-xs transition hover:text-[#0b1220]"
            >
              <Bell className="h-5 w-5" />
            </button>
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
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1220] via-[#111b3a] to-[#1e2a5c] p-6 text-white shadow-[0_24px_60px_-30px_rgba(15,23,42,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/5 blur-3xl" />

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-white/60">
                Achievement Hub
              </span>
              <h2 className="mt-1 font-display text-[44px] font-black leading-[0.95] tracking-tight">
                Trophy
                <br />
                Room
              </h2>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/60">
                Global Rank
              </span>
              <p className="mt-1 font-display text-lg font-black">Top 5%</p>
            </div>
          </div>

          {/* Progress mini card */}
          <div className="relative z-10 mt-6 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-2xl font-black leading-none tabular-nums">
                  {unlocked}/{totalAch}
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-white/60">
                  Achievements
                  <br />
                  Unlocked
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/10 px-3 py-1.5">
                <span className="text-[10px] font-bold uppercase tracking-widest">
                  {pct}% Complete
                </span>
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Quick stats */}
        <section className="grid grid-cols-2 gap-4">
          <StatTile
            accent="orange"
            label="Current Streak"
            value="14"
            suffix="days"
            icon={<Flame className="h-4 w-4" />}
          />
          <StatTile
            accent="indigo"
            label="Experience Points"
            value="2.4k"
            suffix="xp"
            icon={<Star className="h-4 w-4 fill-current" />}
          />
        </section>

        {/* Collection header */}
        <header className="flex items-end justify-between pt-2">
          <h3 className="font-display text-[22px] font-black tracking-tight text-[#0b1220]">
            Your Collection
          </h3>
          <button className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 transition hover:text-indigo-900">
            Filters <Filter className="h-4 w-4" />
          </button>
        </header>

        {/* Badge grid */}
        <section className="grid grid-cols-2 gap-4">
          {badges.map((b) => (
            <BadgeCard key={b.name} badge={b} />
          ))}
        </section>

        {/* Active Quest */}
        <header className="flex items-center justify-between pt-4">
          <h3 className="font-display text-[22px] font-black tracking-tight text-[#0b1220]">
            Active Quest
          </h3>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Sparkles className="h-4 w-4" />
          </div>
        </header>

        <section className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-6 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_16px_32px_-20px_rgba(15,23,42,0.25)]">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-indigo-500/[0.08] blur-3xl" />
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-200 to-indigo-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_16px_32px_-16px_rgba(79,70,229,0.5)]">
              <Sparkles className="h-10 w-10 text-white" />
            </div>
            <h4 className="mt-5 font-display text-xl font-black tracking-tight text-[#0b1220]">
              Algorithm Architect
            </h4>
            <p className="mt-2 max-w-[280px] text-sm leading-relaxed text-slate-600">
              Complete 10 hard-level dynamic programming challenges to unlock this
              elite trophy.
            </p>

            <div className="mt-5 w-full">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700">
                  Progress
                </span>
                <span className="font-display text-sm font-black tabular-nums text-indigo-700">
                  80%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-700 shadow-[0_0_12px_rgba(79,70,229,0.4)]"
                  style={{ width: "80%" }}
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <BottomNav active="badges" />
    </div>
  );
}

function BadgeCard({ badge }: { badge: BadgeItem }) {
  const t = TONE[badge.tone];
  const Icon = badge.icon;
  const done = badge.progress >= 100;
  return (
    <article className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-4 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
      {/* Ribbon accent (left edge) */}
      <span
        aria-hidden
        className={`absolute left-0 top-6 h-10 w-1 rounded-r-full ${t.ribbon}`}
      />

      {/* Tile */}
      <div className="relative flex items-center justify-center">
        <div
          className={`relative flex h-24 w-24 items-center justify-center rounded-[26px] ${t.tile}`}
        >
          {badge.locked ? (
            <Lock className="h-9 w-9" />
          ) : (
            <Icon className="h-10 w-10" strokeWidth={2.2} />
          )}
          {/* LVL chip */}
          {!badge.locked && (
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-md bg-[#0b1220] px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-white shadow-[0_6px_14px_-6px_rgba(15,23,42,0.7)]">
              LVL
            </span>
          )}
        </div>
      </div>

      {/* Meta */}
      <div className="mt-5 text-center">
        <h4
          className={`font-display text-base font-black tracking-tight ${
            badge.locked ? "text-slate-400" : "text-[#0b1220]"
          }`}
        >
          {badge.name}
        </h4>

        <div className="mx-auto mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${t.bar}`}
            style={{ width: `${badge.progress}%` }}
          />
        </div>
        <p
          className={`mt-2 text-[10px] font-bold uppercase tracking-widest ${
            done ? "text-emerald-600" : t.accent
          }`}
        >
          {done ? "Completed" : badge.status}
        </p>
      </div>
    </article>
  );
}

function StatTile({
  accent,
  label,
  value,
  suffix,
  icon,
}: {
  accent: "orange" | "indigo";
  label: string;
  value: string;
  suffix: string;
  icon: React.ReactNode;
}) {
  const ring =
    accent === "orange"
      ? "before:bg-orange-500"
      : "before:bg-indigo-600";
  const iconWrap =
    accent === "orange"
      ? "bg-orange-50 text-orange-600 ring-orange-100"
      : "bg-indigo-600 text-white ring-indigo-100";
  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-4 pl-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)] before:absolute before:left-0 before:top-4 before:h-10 before:w-1 before:rounded-r-full ${ring}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] font-bold uppercase leading-tight tracking-widest text-slate-500">
          {label}
        </span>
        <div
          className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl ring-4 ${iconWrap}`}
        >
          {icon}
        </div>
      </div>
      <div className="mt-3 flex items-baseline gap-1">
        <span className="font-display text-3xl font-black leading-none tabular-nums text-[#0b1220]">
          {value}
        </span>
        <span className="text-xs font-bold text-slate-500">{suffix}</span>
      </div>
    </div>
  );
}
