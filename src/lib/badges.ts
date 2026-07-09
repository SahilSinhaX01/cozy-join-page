import {
  computeXP,
  contestsTotal,
  currentStreak,
  githubContributions,
  longestStreak,
  platformSolved,
  totalProblemsSolved,
  type HeatmapDay,
  type PlatformStat,
} from "@/lib/coder-metrics";

/**
 * Definition of a single badge tier ladder.
 * Value + last-tier target decides "unlocked".
 * `requires === false` means the badge is gated (locked) regardless of value.
 */
export type BadgeDef = {
  name: string;
  value: number;
  finalTarget: number;
  requires?: boolean;
};

export function computeBadgeDefs(
  stats: PlatformStat[],
  heatmap: HeatmapDay[],
): BadgeDef[] {
  const totalSolved = totalProblemsSolved(stats);
  const lcHard = stats.find((s) => s.platform === "leetcode")?.hard_solved ?? 0;
  const streak = currentStreak(heatmap);
  const best = longestStreak(heatmap);
  const cfSolved = platformSolved(stats, "codeforces");
  const ghContribs = githubContributions(stats);
  const ghRepos = Number(
    stats.find((s) => s.platform === "github")?.extra?.public_repos ?? 0,
  );
  const contests = contestsTotal(stats);
  const hasLC = stats.some((s) => s.platform === "leetcode");
  const hasCF = stats.some((s) => s.platform === "codeforces");
  const hasGH = stats.some((s) => s.platform === "github");

  // XP is not tied to a badge, but exposed for convenience if callers need it.
  void computeXP;

  return [
    { name: "Problem Solver", value: totalSolved, finalTarget: 500 },
    { name: "Bug Squasher", value: lcHard, finalTarget: 25, requires: hasLC },
    { name: "7-Day Warrior", value: streak, finalTarget: 7 },
    { name: "Night Owl", value: best, finalTarget: 30 },
    {
      name: "Contest Winner",
      value: contests,
      finalTarget: 15,
      requires: hasLC || hasCF,
    },
    {
      name: "Codeforces Grinder",
      value: cfSolved,
      finalTarget: 150,
      requires: hasCF,
    },
    {
      name: "Open Source",
      value: ghContribs,
      finalTarget: 1000,
      requires: hasGH,
    },
    { name: "Repo Builder", value: ghRepos, finalTarget: 25, requires: hasGH },
  ];
}

export function unlockedBadgeNames(defs: BadgeDef[]): string[] {
  return defs
    .filter((d) => d.requires !== false && d.value >= d.finalTarget)
    .map((d) => d.name);
}
