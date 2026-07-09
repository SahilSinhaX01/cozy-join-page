export type HeatmapDay = {
  day: string;
  leetcode_count: number | null;
  codeforces_count: number | null;
  github_count: number | null;
  total_count: number | null;
};

export type PlatformStat = {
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

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function shiftISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Return last N days as ISO date strings in ascending order (oldest first). */
export function lastNDays(n: number): string[] {
  return Array.from({ length: n }, (_, i) => shiftISO(-(n - 1 - i)));
}

/** Build a Map<day, total> from heatmap rows. */
export function heatmapMap(rows: HeatmapDay[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of rows) map.set(r.day, r.total_count ?? 0);
  return map;
}

/** Values for last N days, zero-filled. */
export function lastNValues(rows: HeatmapDay[], n: number): number[] {
  const map = heatmapMap(rows);
  return lastNDays(n).map((d) => map.get(d) ?? 0);
}

/** Consecutive days ending today (or yesterday if today has no activity). */
export function currentStreak(rows: HeatmapDay[]): number {
  const map = heatmapMap(rows);
  const today = todayISO();
  let cursor = new Date(today);
  // Allow streak to continue if today is empty but yesterday is not.
  if (!map.get(today)) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if ((map.get(key) ?? 0) > 0) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

/** Longest consecutive-day streak seen in the returned window. */
export function longestStreak(rows: HeatmapDay[]): number {
  if (!rows.length) return 0;
  const sorted = [...rows]
    .filter((r) => (r.total_count ?? 0) > 0)
    .sort((a, b) => a.day.localeCompare(b.day));
  let best = 0;
  let cur = 0;
  let prev: Date | null = null;
  for (const r of sorted) {
    const d = new Date(r.day);
    if (prev && (d.getTime() - prev.getTime()) / 86400000 === 1) {
      cur++;
    } else {
      cur = 1;
    }
    if (cur > best) best = cur;
    prev = d;
  }
  return best;
}

export function todayCount(rows: HeatmapDay[]): number {
  return heatmapMap(rows).get(todayISO()) ?? 0;
}

export function sumRange(rows: HeatmapDay[], days: number): number {
  return lastNValues(rows, days).reduce((a, b) => a + b, 0);
}

export function difficultyTotals(stats: PlatformStat[]): {
  easy: number;
  medium: number;
  hard: number;
} {
  let easy = 0, medium = 0, hard = 0;
  for (const s of stats) {
    if (s.platform === "github") continue;
    easy += s.easy_solved;
    medium += s.medium_solved;
    hard += s.hard_solved;
  }
  return { easy, medium, hard };
}

export function totalProblemsSolved(stats: PlatformStat[]): number {
  return stats
    .filter((s) => s.platform !== "github")
    .reduce((a, s) => a + s.total_solved, 0);
}

export function platformSolved(
  stats: PlatformStat[],
  platform: "leetcode" | "codeforces" | "github",
): number {
  return stats.find((s) => s.platform === platform)?.total_solved ?? 0;
}

export function githubContributions(stats: PlatformStat[]): number {
  return platformSolved(stats, "github");
}

export function contestsTotal(stats: PlatformStat[]): number {
  return stats.reduce((a, s) => a + (s.contests_count ?? 0), 0);
}

/** Derived XP: easy 10, medium 25, hard 50; CF problems 20; GitHub contribs 2. */
export function computeXP(stats: PlatformStat[]): number {
  let xp = 0;
  for (const s of stats) {
    if (s.platform === "github") {
      xp += s.total_solved * 2;
    } else if (s.platform === "codeforces") {
      xp += s.total_solved * 20;
    } else {
      const breakdown = s.easy_solved + s.medium_solved + s.hard_solved;
      if (breakdown > 0) {
        xp += s.easy_solved * 10 + s.medium_solved * 25 + s.hard_solved * 50;
      } else {
        xp += s.total_solved * 15;
      }
    }
  }
  return xp;
}

/** Compact XP label: 1240 -> "1.2k". */
export function formatXP(xp: number): string {
  if (xp >= 1_000_000) return `${(xp / 1_000_000).toFixed(1)}M`;
  if (xp >= 1_000) return `${(xp / 1_000).toFixed(xp >= 10_000 ? 0 : 1)}k`;
  return String(xp);
}

/** XP earned within the last N days, from the heatmap totals (rough proxy: 20 XP / activity unit). */
export function xpThisWeek(rows: HeatmapDay[]): number {
  return sumRange(rows, 7) * 20;
}

/** Days with any activity within the last N days. */
export function activeDaysInRange(rows: HeatmapDay[], days: number): number {
  return lastNValues(rows, days).filter((v) => v > 0).length;
}

