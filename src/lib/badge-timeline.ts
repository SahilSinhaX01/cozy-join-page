import {
  currentStreak,
  githubContributions,
  longestStreak,
  platformSolved,
  totalProblemsSolved,
  type HeatmapDay,
  type PlatformStat,
} from "@/lib/coder-metrics";

export type TimelineEventType =
  | "badge_earned"
  | "stat_change"
  | "streak_change";

export type TimelineEvent = {
  id: string;
  type: TimelineEventType;
  ts: string; // ISO timestamp
  title: string;
  detail?: string;
  delta?: number;
  metric?: string;
  badge?: string;
};

type Snapshot = {
  totalSolved: number;
  leetcode: number;
  codeforces: number;
  github: number;
  streak: number;
  best: number;
};

const EVENTS_KEY = "gitfit:timeline:events:";
const SNAPSHOT_KEY = "gitfit:timeline:snapshot:";
const MAX_EVENTS = 200;

export function snapshotOf(
  stats: PlatformStat[],
  heatmap: HeatmapDay[],
): Snapshot {
  return {
    totalSolved: totalProblemsSolved(stats),
    leetcode: platformSolved(stats, "leetcode"),
    codeforces: platformSolved(stats, "codeforces"),
    github: githubContributions(stats),
    streak: currentStreak(heatmap),
    best: longestStreak(heatmap),
  };
}

function safeRead<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota
  }
}

export function readEvents(userId: string): TimelineEvent[] {
  return safeRead<TimelineEvent[]>(`${EVENTS_KEY}${userId}`) ?? [];
}

function writeEvents(userId: string, events: TimelineEvent[]): void {
  const trimmed = events.slice(-MAX_EVENTS);
  safeWrite(`${EVENTS_KEY}${userId}`, trimmed);
}

export function appendEvents(
  userId: string,
  newEvents: TimelineEvent[],
): TimelineEvent[] {
  if (newEvents.length === 0) return readEvents(userId);
  const existing = readEvents(userId);
  const merged = [...existing, ...newEvents];
  writeEvents(userId, merged);
  return merged;
}

export function clearTimeline(userId: string): void {
  try {
    localStorage.removeItem(`${EVENTS_KEY}${userId}`);
    localStorage.removeItem(`${SNAPSHOT_KEY}${userId}`);
  } catch {
    // ignore
  }
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Compare current stats against the last snapshot and append events for
 * every meaningful change. On first call for a user (no snapshot yet) we
 * just seed the baseline silently so history doesn't back-fill.
 */
export function recordSnapshotDiff(
  userId: string,
  stats: PlatformStat[],
  heatmap: HeatmapDay[],
): TimelineEvent[] {
  const snapKey = `${SNAPSHOT_KEY}${userId}`;
  const current = snapshotOf(stats, heatmap);
  const previous = safeRead<Snapshot>(snapKey);

  if (!previous) {
    safeWrite(snapKey, current);
    return [];
  }

  const now = new Date().toISOString();
  const events: TimelineEvent[] = [];

  const push = (
    key: keyof Snapshot,
    label: string,
    metric: string,
  ) => {
    const delta = current[key] - previous[key];
    if (delta === 0) return;
    events.push({
      id: makeId(),
      type: key === "streak" || key === "best" ? "streak_change" : "stat_change",
      ts: now,
      title:
        delta > 0
          ? `${label} +${delta}`
          : `${label} ${delta}`,
      detail:
        delta > 0
          ? `Grew from ${previous[key]} to ${current[key]}`
          : `Dropped from ${previous[key]} to ${current[key]}`,
      delta,
      metric,
    });
  };

  push("totalSolved", "Problems solved", "Total solved");
  push("leetcode", "LeetCode", "LeetCode solved");
  push("codeforces", "Codeforces", "Codeforces solved");
  push("github", "GitHub contributions", "GitHub contributions");
  push("streak", "Current streak", "Consecutive active days");
  push("best", "Longest streak", "Best consecutive-day streak");

  if (events.length > 0) {
    appendEvents(userId, events);
    safeWrite(snapKey, current);
  }
  return events;
}

export function recordBadgeEarned(
  userId: string,
  badgeNames: string[],
): TimelineEvent[] {
  if (badgeNames.length === 0) return [];
  const now = new Date().toISOString();
  const events: TimelineEvent[] = badgeNames.map((name) => ({
    id: makeId(),
    type: "badge_earned",
    ts: now,
    title: `Badge earned: ${name}`,
    detail: "Unlocked a new trophy",
    badge: name,
  }));
  appendEvents(userId, events);
  return events;
}

/** Returns events newest-first. */
export function sortedEvents(events: TimelineEvent[]): TimelineEvent[] {
  return [...events].sort((a, b) => b.ts.localeCompare(a.ts));
}
