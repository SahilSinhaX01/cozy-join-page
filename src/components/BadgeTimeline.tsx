import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Flame,
  Trash2,
  Trophy,
  Activity,
} from "lucide-react";
import {
  readEvents,
  sortedEvents,
  clearTimeline,
  type TimelineEvent,
} from "@/lib/badge-timeline";

const SURFACE =
  "relative rounded-2xl border border-slate-200 bg-white shadow-[0_1px_0_0_rgba(15,23,42,0.04),0_10px_30px_-15px_rgba(15,23,42,0.15)]";

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diff = Math.max(0, now - then);
  const s = Math.floor(diff / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.floor(d / 30);
  return `${mo}mo ago`;
}

function absoluteTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function iconFor(ev: TimelineEvent) {
  if (ev.type === "badge_earned") return Trophy;
  if (ev.type === "streak_change") return Flame;
  if ((ev.delta ?? 0) < 0) return ArrowDownRight;
  return ArrowUpRight;
}

function toneFor(ev: TimelineEvent) {
  if (ev.type === "badge_earned")
    return { tile: "bg-amber-100 text-amber-700", chip: "text-amber-700" };
  if (ev.type === "streak_change")
    return { tile: "bg-rose-100 text-rose-700", chip: "text-rose-700" };
  if ((ev.delta ?? 0) < 0)
    return { tile: "bg-slate-100 text-slate-600", chip: "text-slate-600" };
  return { tile: "bg-emerald-100 text-emerald-700", chip: "text-emerald-700" };
}

type Props = { userId: string; refreshKey?: unknown };

export function BadgeTimeline({ userId, refreshKey }: Props) {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setEvents(readEvents(userId));
    // Re-read shortly after mount to catch snapshot diffs recorded by the
    // notifier on the same tick.
    const t = window.setTimeout(() => setEvents(readEvents(userId)), 500);
    return () => window.clearTimeout(t);
  }, [userId, refreshKey]);

  const sorted = useMemo(() => sortedEvents(events), [events]);
  const visible = expanded ? sorted : sorted.slice(0, 8);

  if (sorted.length === 0) {
    return (
      <div className={`${SURFACE} p-6 text-center`}>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <Activity className="h-5 w-5" />
        </div>
        <p className="mt-3 font-display text-sm font-bold text-[#0b1220]">
          Timeline is warming up
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Once your next sync pulls fresh data, stat changes and badge unlocks
          will appear here in order.
        </p>
      </div>
    );
  }

  return (
    <div className={`${SURFACE} p-4`}>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-600">
          <Clock className="h-3.5 w-3.5" />
          {sorted.length} event{sorted.length === 1 ? "" : "s"}
        </div>
        <button
          type="button"
          onClick={() => {
            clearTimeline(userId);
            setEvents([]);
          }}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 transition hover:text-rose-600"
        >
          <Trash2 className="h-3.5 w-3.5" /> Clear
        </button>
      </div>

      <ol className="relative space-y-3 border-l border-dashed border-slate-200 pl-4">
        {visible.map((ev) => {
          const Icon = iconFor(ev);
          const tone = toneFor(ev);
          return (
            <li key={ev.id} className="relative">
              <span
                className={`absolute -left-[26px] top-1 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white ${tone.tile}`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
              </span>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-display text-sm font-bold leading-tight text-[#0b1220]">
                    {ev.title}
                  </p>
                  <span
                    className={`whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider ${tone.chip}`}
                    title={absoluteTime(ev.ts)}
                  >
                    {relativeTime(ev.ts)}
                  </span>
                </div>
                {ev.detail ? (
                  <p className="mt-1 text-xs text-slate-600">{ev.detail}</p>
                ) : null}
                {ev.metric ? (
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    {ev.metric}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      {sorted.length > 8 ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-4 w-full rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          {expanded ? "Show less" : `Show all ${sorted.length}`}
        </button>
      ) : null}
    </div>
  );
}
