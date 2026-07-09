import { useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Bell, BellRing, Heart } from "lucide-react";
import {
  listFavorites,
  requestNotificationPermission,
  setReminder,
  subscribeFavorites,
  toggleFavorite,
  type EventFavorite,
} from "@/lib/event-favorites";

const EMPTY_FAVORITES: EventFavorite[] = [];

function useFavoriteState(eventId: string) {
  // Subscribe to the whole (cached, stable) favorites list, then derive
  // this event's state via useMemo — returning a fresh object from the
  // snapshot function would cause an infinite re-render loop.
  const favorites = useSyncExternalStore(
    subscribeFavorites,
    listFavorites,
    () => EMPTY_FAVORITES,
  );
  return useMemo(() => {
    const fav = favorites.find((f) => f.eventId === eventId);
    return { saved: Boolean(fav), remindAt: fav?.remindAt };
  }, [favorites, eventId]);
}


export function FavoriteToggleButton({
  eventId,
  variant = "light",
}: {
  eventId: string;
  variant?: "light" | "dark";
}) {
  const { saved } = useFavoriteState(eventId);
  const base =
    "inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-xs transition";
  const cls =
    variant === "dark"
      ? saved
        ? "border-rose-400/40 bg-rose-500/20 text-rose-200"
        : "border-white/15 bg-white/5 text-slate-200 hover:text-white"
      : saved
        ? "border-rose-200 bg-rose-50 text-rose-600"
        : "border-slate-200/70 bg-white text-slate-500 hover:text-rose-600";
  return (
    <button
      type="button"
      aria-label={saved ? "Remove from saved" : "Save event"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const nowSaved = toggleFavorite(eventId);
        toast(nowSaved ? "Saved to your events" : "Removed from saved", {
          duration: 2200,
        });
      }}
      className={base + " " + cls}
    >
      <Heart className={"h-4 w-4 " + (saved ? "fill-current" : "")} />
    </button>
  );
}

const REMINDER_OPTIONS: { label: string; ms: number }[] = [
  { label: "In 10 minutes", ms: 10 * 60_000 },
  { label: "In 1 hour", ms: 60 * 60_000 },
  { label: "In 24 hours", ms: 24 * 60 * 60_000 },
  { label: "In 3 days", ms: 3 * 24 * 60 * 60_000 },
  { label: "In 1 week", ms: 7 * 24 * 60 * 60_000 },
];

export function ReminderPicker({ eventId }: { eventId: string }) {
  const { remindAt } = useFavoriteState(eventId);
  const [open, setOpen] = useState(false);

  const handlePick = async (ms: number | null) => {
    setOpen(false);
    if (ms === null) {
      setReminder(eventId, null);
      toast("Reminder cleared");
      return;
    }
    const perm = await requestNotificationPermission();
    setReminder(eventId, Date.now() + ms);
    toast("Reminder set", {
      description:
        perm === "granted"
          ? "We'll notify you when it's time."
          : "Enable browser notifications to get a system alert too.",
      duration: 3500,
    });
  };

  const hasReminder = typeof remindAt === "number" && remindAt > Date.now();

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={
          "inline-flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-semibold shadow-xs transition " +
          (hasReminder
            ? "border-indigo-300 bg-indigo-50 text-indigo-700"
            : "border-slate-200/70 bg-white text-slate-700 hover:text-[#0b1220]")
        }
      >
        {hasReminder ? (
          <>
            <BellRing className="h-3.5 w-3.5" />
            {formatCountdown(remindAt!)}
          </>
        ) : (
          <>
            <Bell className="h-3.5 w-3.5" /> Remind me
          </>
        )}
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-hidden
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 cursor-default bg-transparent"
          />
          <div className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="border-b border-slate-100 px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              Pick a reminder
            </div>
            <ul className="py-1">
              {REMINDER_OPTIONS.map((o) => (
                <li key={o.label}>
                  <button
                    type="button"
                    onClick={() => handlePick(o.ms)}
                    className="flex w-full items-center justify-between px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    {o.label}
                    <Bell className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                </li>
              ))}
              {hasReminder && (
                <li className="border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handlePick(null)}
                    className="flex w-full items-center justify-between px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                  >
                    Clear reminder
                  </button>
                </li>
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

function formatCountdown(ts: number): string {
  const diff = ts - Date.now();
  if (diff <= 0) return "Due";
  const mins = Math.round(diff / 60_000);
  if (mins < 60) return `In ${mins}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `In ${hrs}h`;
  const days = Math.round(hrs / 24);
  return `In ${days}d`;
}
