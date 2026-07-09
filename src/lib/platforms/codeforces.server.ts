// Server-only: fetch Codeforces public data via their REST API.
import type { PlatformFetchResult } from "./leetcode.server";

const CF = "https://codeforces.com/api";

type CFUser = { handle: string; rating?: number; maxRating?: number; rank?: string; maxRank?: string };
type CFSubmission = {
  id: number;
  contestId?: number;
  problem: { name: string; index: string; rating?: number; tags: string[]; contestId?: number };
  programmingLanguage: string;
  verdict: string;
  creationTimeSeconds: number;
};
type CFRatingChange = {
  contestId: number;
  contestName: string;
  rank: number;
  oldRating: number;
  newRating: number;
  ratingUpdateTimeSeconds: number;
};

const UA =
  "Mozilla/5.0 (compatible; GitFitTracker/1.0; +https://gitfit.app)";

async function cfGet<T>(path: string, attempt = 0): Promise<T> {
  const res = await fetch(`${CF}/${path}`, {
    headers: {
      "User-Agent": UA,
      Accept: "application/json",
      "Accept-Language": "en-US,en;q=0.9",
    },
  });
  // Codeforces frequently rate-limits or 403s server IPs. Retry with backoff.
  if ((res.status === 403 || res.status === 429 || res.status >= 500) && attempt < 3) {
    const wait = 500 * Math.pow(2, attempt) + Math.floor(Math.random() * 300);
    await new Promise((r) => setTimeout(r, wait));
    return cfGet<T>(path, attempt + 1);
  }
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(
        "Codeforces temporarily blocked our request (HTTP 403). Please retry in a minute.",
      );
    }
    throw new Error(`Codeforces HTTP ${res.status}`);
  }
  const json = (await res.json()) as { status: string; result?: T; comment?: string };
  if (json.status !== "OK" || json.result === undefined) throw new Error(json.comment || "Codeforces error");
  return json.result;
}

// Small delay between calls so a single sync doesn't hammer the API.
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function fetchCodeforces(handle: string): Promise<PlatformFetchResult> {
  try {
    // Serial calls with small gaps — CF rate-limits parallel requests hard.
    const users = await cfGet<CFUser[]>(
      `user.info?handles=${encodeURIComponent(handle)}`,
    );
    const user = users[0];
    if (!user) return { ok: false, error: "Codeforces user not found" };

    await sleep(400);
    const status = await cfGet<CFSubmission[]>(
      `user.status?handle=${encodeURIComponent(handle)}&from=1&count=200`,
    ).catch(() => [] as CFSubmission[]);

    await sleep(400);
    const rating = await cfGet<CFRatingChange[]>(
      `user.rating?handle=${encodeURIComponent(handle)}`,
    ).catch(() => [] as CFRatingChange[]);

    // Distinct AC problems
    const seen = new Set<string>();
    const acs: CFSubmission[] = [];
    for (const s of status) {
      if (s.verdict !== "OK") continue;
      const key = `${s.problem.contestId ?? ""}-${s.problem.index}`;
      if (seen.has(key)) continue;
      seen.add(key);
      acs.push(s);
    }

    const bucket = (r: number | undefined) => {
      if (!r) return "unrated";
      if (r < 1200) return "easy";
      if (r < 1900) return "medium";
      return "hard";
    };
    let easy = 0,
      medium = 0,
      hard = 0;
    for (const s of acs) {
      const b = bucket(s.problem.rating);
      if (b === "easy") easy++;
      else if (b === "medium") medium++;
      else if (b === "hard") hard++;
    }

    const submissions = acs.slice(0, 20).map((s) => ({
      external_id: `cf-${s.id}`,
      title: `${s.problem.index}. ${s.problem.name}`,
      url: s.problem.contestId
        ? `https://codeforces.com/contest/${s.problem.contestId}/problem/${s.problem.index}`
        : null,
      difficulty: s.problem.rating ? String(s.problem.rating) : null,
      language: s.programmingLanguage,
      verdict: s.verdict,
      tags: s.problem.tags,
      solved_at: new Date(s.creationTimeSeconds * 1000).toISOString(),
    }));

    // Daily activity
    const dailyMap = new Map<string, number>();
    for (const s of acs) {
      const day = new Date(s.creationTimeSeconds * 1000).toISOString().slice(0, 10);
      dailyMap.set(day, (dailyMap.get(day) ?? 0) + 1);
    }
    const daily = Array.from(dailyMap.entries()).map(([day, count]) => ({ day, count }));

    const contests = rating.map((r) => ({
      external_id: `cf-${r.contestId}`,
      name: r.contestName,
      rank: r.rank,
      old_rating: r.oldRating,
      new_rating: r.newRating,
      rating_change: r.newRating - r.oldRating,
      participated_at: new Date(r.ratingUpdateTimeSeconds * 1000).toISOString(),
    }));

    return {
      ok: true,
      stats: {
        total_solved: acs.length,
        easy_solved: easy,
        medium_solved: medium,
        hard_solved: hard,
        rating: user.rating ?? null,
        max_rating: user.maxRating ?? null,
        rank: user.rank ?? null,
        contests_count: rating.length,
        extra: { maxRank: user.maxRank ?? null },
      },
      submissions,
      contests,
      daily,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Codeforces fetch failed" };
  }
}
