import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import {
  listFavorites,
  markNotified,
  subscribeFavorites,
} from "@/lib/event-favorites";
import { getEventById } from "@/lib/events-data";

/**
 * Mounted once (in the authenticated layout). Polls saved favorites for any
 * whose remindAt has passed and fires a browser notification + toast.
 */
const EMPTY: readonly never[] = [];
export function EventReminderScheduler() {
  const favorites = useSyncExternalStore(
    subscribeFavorites,
    listFavorites,
    () => EMPTY as unknown as ReturnType<typeof listFavorites>,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const now = Date.now();
      for (const fav of favorites) {
        if (!fav.remindAt || fav.notified) continue;
        if (fav.remindAt > now) continue;
        const event = getEventById(fav.eventId);
        if (!event) {
          markNotified(fav.eventId);
          continue;
        }
        // Toast in-app
        toast(`Reminder · ${event.title}`, {
          description: `${event.host} · ${event.starts}`,
          duration: 8000,
        });
        // Browser notification if permission granted
        try {
          if (
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification(`Reminder: ${event.title}`, {
              body: `${event.host} · ${event.starts}`,
              tag: `gitfit-event-${event.id}`,
            });
          }
        } catch {
          /* noop */
        }
        markNotified(fav.eventId);
      }
    };

    tick();
    const id = window.setInterval(tick, 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [favorites]);

  return null;
}
