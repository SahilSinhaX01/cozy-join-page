// Server-only: fetch LeetCode public data via their GraphQL endpoint.

export type PlatformFetchResult = {
  ok: boolean;
  error?: string;
  stats?: {
    total_solved: number;
    easy_solved: number;
    medium_solved: number;
    hard_solved: number;
    rating: number | null;
    max_rating: number | null;
    rank: string | null;
    contests_count: number;
    extra: Record<string, unknown>;
  };
  submissions?: Array<{
    external_id: string;
    title: string;
    url: string | null;
    difficulty: string | null;
    language: string | null;
    verdict: string;
    tags: string[];
    solved_at: string; // ISO
  }>;
  contests?: Array<{
    external_id: string;
    name: string;
    rank: number | null;
    old_rating: number | null;
    new_rating: number | null;
    rating_change: number | null;
    participated_at: string;
  }>;
  daily?: Array<{ day: string; count: number }>;
};

const LC_ENDPOINT = "https://leetcode.com/graphql";
const UA = "Mozilla/5.0 (GitFit tracker)";

async function lcQuery<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(LC_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": UA,
      Referer: "https://leetcode.com",
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`LeetCode HTTP ${res.status}`);
  const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (json.errors?.length) throw new Error(json.errors[0].message);
  if (!json.data) throw new Error("LeetCode empty response");
  return json.data;
}

export async function fetchLeetCode(handle: string): Promise<PlatformFetchResult> {
  try {
    const profileQ = `
      query userProfile($username: String!) {
        matchedUser(username: $username) {
          username
          profile { ranking realName reputation }
          submitStatsGlobal { acSubmissionNum { difficulty count } }
        }
        userContestRanking(username: $username) {
          attendedContestsCount
          rating
          globalRanking
          topPercentage
        }
        recentAcSubmissionList(username: $username, limit: 20) {
          id title titleSlug timestamp lang
        }
      }`;

    const calendarQ = `
      query userCalendar($username: String!) {
        matchedUser(username: $username) {
          userCalendar { submissionCalendar }
        }
      }`;

    type ProfileResp = {
      matchedUser: {
        username: string;
        profile: { ranking: number | null; realName: string | null; reputation: number | null };
        submitStatsGlobal: { acSubmissionNum: Array<{ difficulty: string; count: number }> };
      } | null;
      userContestRanking: {
        attendedContestsCount: number;
        rating: number;
        globalRanking: number | null;
        topPercentage: number | null;
      } | null;
      recentAcSubmissionList: Array<{ id: string; title: string; titleSlug: string; timestamp: string; lang: string }> | null;
    };
    type CalResp = { matchedUser: { userCalendar: { submissionCalendar: string } } | null };

    const [prof, cal] = await Promise.all([
      lcQuery<ProfileResp>(profileQ, { username: handle }),
      lcQuery<CalResp>(calendarQ, { username: handle }).catch(() => ({ matchedUser: null } as CalResp)),
    ]);

    if (!prof.matchedUser) return { ok: false, error: "LeetCode user not found" };

    const buckets = prof.matchedUser.submitStatsGlobal.acSubmissionNum;
    const byDiff = Object.fromEntries(buckets.map((b) => [b.difficulty, b.count])) as Record<string, number>;
    const easy = byDiff.Easy ?? 0;
    const medium = byDiff.Medium ?? 0;
    const hard = byDiff.Hard ?? 0;
    const total = byDiff.All ?? easy + medium + hard;

    const recentList = prof.recentAcSubmissionList ?? [];
    const uniqueSlugs = Array.from(new Set(recentList.map((s) => s.titleSlug))).slice(0, 20);
    const metaQ = `
      query questionMeta($titleSlug: String!) {
        question(titleSlug: $titleSlug) {
          difficulty
          topicTags { name }
        }
      }`;
    const metaEntries = await Promise.all(
      uniqueSlugs.map(async (slug) => {
        try {
          const res = await lcQuery<{
            question: { difficulty?: string; topicTags?: Array<{ name: string }> } | null;
          }>(metaQ, { titleSlug: slug });
          return [slug, res.question] as const;
        } catch {
          return [slug, null] as const;
        }
      }),
    );
    const metaBySlug = new Map(metaEntries);

    const submissions = recentList.map((s) => {
      const meta = metaBySlug.get(s.titleSlug);
      return {
        external_id: `lc-${s.id}`,
        title: s.title,
        url: `https://leetcode.com/problems/${s.titleSlug}/`,
        difficulty: meta?.difficulty ?? null,
        language: s.lang,
        verdict: "Accepted",
        tags: (meta?.topicTags ?? []).map((t) => t.name).slice(0, 5),
        solved_at: new Date(Number(s.timestamp) * 1000).toISOString(),
      };
    });

    const daily: Array<{ day: string; count: number }> = [];
    if (cal.matchedUser?.userCalendar?.submissionCalendar) {
      try {
        const parsed = JSON.parse(cal.matchedUser.userCalendar.submissionCalendar) as Record<string, number>;
        for (const [ts, count] of Object.entries(parsed)) {
          const d = new Date(Number(ts) * 1000);
          daily.push({ day: d.toISOString().slice(0, 10), count });
        }
      } catch {
        // ignore
      }
    }

    return {
      ok: true,
      stats: {
        total_solved: total,
        easy_solved: easy,
        medium_solved: medium,
        hard_solved: hard,
        rating: prof.userContestRanking ? Math.round(prof.userContestRanking.rating) : null,
        max_rating: prof.userContestRanking ? Math.round(prof.userContestRanking.rating) : null,
        rank: prof.matchedUser.profile.ranking ? `#${prof.matchedUser.profile.ranking}` : null,
        contests_count: prof.userContestRanking?.attendedContestsCount ?? 0,
        extra: {
          topPercentage: prof.userContestRanking?.topPercentage ?? null,
          globalRanking: prof.userContestRanking?.globalRanking ?? null,
        },
      },
      submissions,
      contests: [],
      daily,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "LeetCode fetch failed" };
  }
}
