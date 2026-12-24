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

async function lcQuery<T>(
  query: string,
  variables: Record<string, unknown>,
  attempt = 0,
): Promise<T> {
  const res = await fetch(LC_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": UA,
      Referer: "https://leetcode.com",
    },
    body: JSON.stringify({ query, variables }),
  });
  if ((res.status === 429 || res.status >= 500) && attempt < 2) {
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    return lcQuery<T>(query, variables, attempt + 1);
  }
  if (!res.ok) throw new Error(`LeetCode HTTP ${res.status}`);
  const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (json.errors?.length) throw new Error(json.errors[0].message);
  if (!json.data) throw new Error("LeetCode empty response");
  return json.data;
}

type QuestionMeta = { difficulty?: string; topicTags?: Array<{ name: string }> } | null;

async function fetchQuestionMetaBatch(slugs: string[]): Promise<Map<string, QuestionMeta>> {
  const out = new Map<string, QuestionMeta>();
  if (slugs.length === 0) return out;
  try {
    const varDecls = slugs.map((_, i) => `$s${i}: String!`).join(", ");
    const fields = slugs
      .map(
        (_, i) =>
          `q${i}: question(titleSlug: $s${i}) { difficulty topicTags { name } }`,
      )
      .join("\n");
    const variables = Object.fromEntries(slugs.map((s, i) => [`s${i}`, s]));
    const resp = await lcQuery<Record<string, QuestionMeta>>(
      `query batchMeta(${varDecls}) {\n${fields}\n}`,
      variables,
    );
    slugs.forEach((slug, i) => {
      out.set(slug, resp[`q${i}`] ?? null);
    });
  } catch {
    // Non-fatal: submissions still sync cleanly without topic tags if metadata query fails.
  }
  return out;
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
        userContestRankingHistory(username: $username) {
          attended
          rating
          ranking
          contest { title startTime }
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
      userContestRankingHistory: Array<{
        attended: boolean;
        rating: number;
        ranking: number;
        contest: { title: string; startTime: number };
      }> | null;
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
    const metaBySlug = await fetchQuestionMetaBatch(uniqueSlugs);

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

    const attendedContests = (prof.userContestRankingHistory ?? []).filter((c) => c.attended);
    const contests = attendedContests.map((c, idx) => {
      const prevRating = idx > 0 ? Math.round(attendedContests[idx - 1].rating) : null;
      const newRating = Math.round(c.rating);
      return {
        external_id: `lc-${c.contest.startTime}`,
        name: c.contest.title,
        rank: c.ranking > 0 ? c.ranking : null,
        old_rating: prevRating,
        new_rating: newRating,
        rating_change: prevRating !== null ? newRating - prevRating : null,
        participated_at: new Date(c.contest.startTime * 1000).toISOString(),
      };
    });

    const peakRating =
      attendedContests.length > 0
        ? Math.max(...attendedContests.map((c) => Math.round(c.rating)))
        : prof.userContestRanking
          ? Math.round(prof.userContestRanking.rating)
          : null;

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
        max_rating: peakRating,
        rank: prof.matchedUser.profile.ranking ? `#${prof.matchedUser.profile.ranking}` : null,
        contests_count: prof.userContestRanking?.attendedContestsCount ?? attendedContests.length,
        extra: {
          topPercentage: prof.userContestRanking?.topPercentage ?? null,
          globalRanking: prof.userContestRanking?.globalRanking ?? null,
        },
      },
      submissions,
      contests,
      daily,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "LeetCode fetch failed" };
  }
}
