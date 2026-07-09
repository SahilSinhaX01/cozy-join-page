import type { LucideIcon } from "lucide-react";
import { Inbox, Lock } from "lucide-react";

export type BadgeTone = "indigo" | "orange" | "emerald" | "slate" | "locked";

export type BadgeMetric = {
  source: string;
  label: string;
  detail: string;
  current: number;
  required: number;
  unit: string;
};

export type BadgePlatform = "leetcode" | "codeforces" | "github" | "cross";

export type BadgeTierBreakdown = {
  label: string;
  target: number;
  done: boolean;
  current: number;
};

export type BadgeItem = {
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
  /** Numeric current value against tiers, for trophy breakdown. */
  value?: number;
  /** Tier progression (bronze/silver/gold-style) with done state. */
  tiers?: BadgeTierBreakdown[];
};

const TONE: Record<BadgeTone, { tile: string; bar: string; accent: string }> = {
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

const SURFACE =
  "rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]";

export function BadgeSkeleton() {
  return (
    <div
      className={`${SURFACE} p-4`}
      role="status"
      aria-label="Loading badge"
      data-testid="badge-skeleton"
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

export function BadgeEmpty() {
  return (
    <div
      className={`${SURFACE} mt-3 flex flex-col items-center px-6 py-10 text-center`}
      data-testid="badge-empty"
    >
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

export function BadgeCard({
  badge,
  onOpen,
}: {
  badge: BadgeItem;
  onOpen: () => void;
}) {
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
      data-testid="badge-card"
      className={`group ${SURFACE} p-4 text-left transition duration-200 ease-out
        hover:-translate-y-0.5
        active:translate-y-0 active:scale-[0.98] active:duration-75
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60`}
    >
      <div className="flex items-center justify-center">
        <div
          className={`relative flex h-20 w-20 items-center justify-center rounded-3xl ${t.tile}`}
        >
          {badge.locked ? <Lock className="h-8 w-8" /> : <Icon className="h-9 w-9" strokeWidth={2.2} />}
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
            className={`h-full rounded-full ${t.bar}`}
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

export function BadgesCollection({
  badges,
  loading = false,
  skeletonCount = 6,
  onOpen,
}: {
  badges: BadgeItem[];
  loading?: boolean;
  skeletonCount?: number;
  onOpen?: (badge: BadgeItem) => void;
}) {
  return (
    <>
      <div
        className="grid grid-cols-2 gap-3"
        aria-busy={loading}
        aria-live="polite"
        data-testid="badges-grid"
      >
        {loading
          ? Array.from({ length: skeletonCount }).map((_, i) => (
              <BadgeSkeleton key={i} />
            ))
          : badges.map((b) => (
              <BadgeCard key={b.name} badge={b} onOpen={() => onOpen?.(b)} />
            ))}
      </div>
      {!loading && badges.length === 0 && <BadgeEmpty />}
    </>
  );
}
