// Lightweight client-side favorites + reminders for coding events.
// Stored in localStorage — no auth/db required.

export type EventFavorite = {
  eventId: string;
  savedAt: number;
  /** epoch ms — when to fire a local browser notification. Optional. */
  remindAt?: number;
  /** set to true once the notification has fired, so we don't repeat. */
  notified?: boolean;
};

const KEY = "gitfit:event-favorites";
const EVENT = "gitfit:event-favorites:changed";

function read(): Record<string, EventFavorite> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

function write(next: Record<string, EventFavorite>) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(next));
  cachedList = null;
  window.dispatchEvent(new CustomEvent(EVENT));
}

// Cache the snapshot so useSyncExternalStore gets a stable reference between
// notifications — otherwise a fresh array each call triggers infinite renders.
let cachedList: EventFavorite[] | null = null;
export function listFavorites(): EventFavorite[] {
  if (cachedList) return cachedList;
  cachedList = Object.values(read()).sort((a, b) => b.savedAt - a.savedAt);
  return cachedList;
}

export function isFavorite(eventId: string): boolean {
  return Boolean(read()[eventId]);
}

export function getFavorite(eventId: string): EventFavorite | undefined {
  return read()[eventId];
}

export function toggleFavorite(eventId: string): boolean {
  const all = read();
  if (all[eventId]) {
    delete all[eventId];
    write(all);
    return false;
  }
  all[eventId] = { eventId, savedAt: Date.now() };
  write(all);
  return true;
}

export function setReminder(eventId: string, remindAt: number | null) {
  const all = read();
  const current = all[eventId] ?? { eventId, savedAt: Date.now() };
  if (remindAt === null) {
    delete current.remindAt;
    delete current.notified;
  } else {
    current.remindAt = remindAt;
    current.notified = false;
  }
  all[eventId] = current;
  write(all);
}

export function markNotified(eventId: string) {
  const all = read();
  if (!all[eventId]) return;
  all[eventId].notified = true;
  write(all);
}

export function subscribeFavorites(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => {
    cachedList = null;
    cb();
  };
  window.addEventListener(EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === "undefined" || !("Notification" in window)) return "denied";
  if (Notification.permission === "granted" || Notification.permission === "denied") {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}
