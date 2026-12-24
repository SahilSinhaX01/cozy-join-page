import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchGitHub, parseGitHubContributionsHtml } from "./github.server";
import { fetchLeetCode } from "./leetcode.server";
import { fetchCodeforces } from "./codeforces.server";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("GitHub sync", () => {
  it("parses public contributions HTML and PushEvents without commits array", async () => {
    const html = `
      <h2>31 contributions in the last year</h2>
      <td id="day-1" data-date="2026-12-19" data-level="2"></td>
      <td id="day-2" data-date="2026-12-20" data-level="1"></td>
      <tool-tip for="day-1">20 contributions on December 19th.</tool-tip>
      <tool-tip for="day-2">11 contributions on December 20th.</tool-tip>
    `;
    const parsed = parseGitHubContributionsHtml(html);
    expect(parsed.headingTotal).toBe(31);
    expect(parsed.daily).toEqual([
      { day: "2026-12-19", count: 20 },
      { day: "2026-12-20", count: 11 },
    ]);

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/users/SahilSinhaX01/contributions")) {
        return new Response(html, { status: 200 });
      }
      if (url.endsWith("/users/SahilSinhaX01")) {
        return Response.json({
          login: "SahilSinhaX01",
          public_repos: 16,
          followers: 3,
          following: 6,
          created_at: "2025-06-05T14:51:36Z",
          bio: null,
        });
      }
      if (url.includes("/events/public")) {
        return Response.json([
          {
            id: "ev-1",
            type: "PushEvent",
            repo: { name: "SahilSinhaX01/cozy" },
            payload: { head: "abc1234def", ref: "refs/heads/main" },
            created_at: "2026-12-19T12:00:00Z",
          },
        ]);
      }
      if (url.includes("/repos?")) {
        return Response.json([
          {
            name: "cozy",
            html_url: "https://github.com/SahilSinhaX01/cozy",
            description: "Tracker",
            language: "TypeScript",
            stargazers_count: 1,
            forks_count: 0,
            pushed_at: "2026-12-19T12:00:00Z",
            fork: false,
          },
        ]);
      }
      if (url.includes("/repos/SahilSinhaX01/cozy/commits")) {
        return Response.json([
          {
            sha: "abc1234def",
            html_url: "https://github.com/SahilSinhaX01/cozy/commit/abc1234def",
            commit: { message: "Fix sync logic", author: { date: "2026-12-19T12:00:00Z" } },
          },
        ]);
      }
      return new Response("Not found", { status: 404 });
    }) as typeof fetch;

    const res = await fetchGitHub("SahilSinhaX01");
    expect(res.ok).toBe(true);
    expect(res.stats?.total_solved).toBe(31);
    expect(res.stats?.extra.includes_private).toBe(false);
    expect(res.submissions?.some((s) => s.title.includes("Pushed commit to main"))).toBe(true);
  });

  it("uses GraphQL public + private contributions when a viewer token is provided", async () => {
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "https://api.github.com/graphql") {
        return Response.json({
          data: {
            viewer: { login: "SahilSinhaX01" },
            user: {
              repositories: { totalCount: 19 },
              contributionsCollection: {
                totalCommitContributions: 28,
                totalPullRequestContributions: 3,
                restrictedContributionsCount: 54,
                contributionCalendar: {
                  totalContributions: 85,
                  weeks: [
                    {
                      contributionDays: [
                        { date: "2026-12-19", contributionCount: 12 },
                        { date: "2026-12-20", contributionCount: 73 },
                      ],
                    },
                  ],
                },
              },
            },
          },
        });
      }
      if (url.includes("/contributions")) {
        return new Response("<h2>31 contributions in the last year</h2>", { status: 200 });
      }
      if (url.endsWith("/users/SahilSinhaX01")) {
        return Response.json({
          login: "SahilSinhaX01",
          public_repos: 16,
          followers: 3,
          following: 6,
          created_at: "2025-06-05T14:51:36Z",
          bio: null,
        });
      }
      return Response.json([]);
    }) as typeof fetch;

    const res = await fetchGitHub("SahilSinhaX01", { token: "gho_test_token" });
    expect(res.ok).toBe(true);
    expect(res.stats?.total_solved).toBe(85);
    expect(res.stats?.hard_solved).toBe(19);
    expect(res.stats?.extra.includes_private).toBe(true);
    expect(res.stats?.extra.restricted_contributions).toBe(54);
  });
});

describe("LeetCode sync", () => {
  it("fetches stats, batched question metadata, contest history, and max rating", async () => {
    globalThis.fetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as { query?: string };
      if (body.query?.includes("userProfile")) {
        return Response.json({
          data: {
            matchedUser: {
              username: "coder1",
              profile: { ranking: 12000, realName: "Coder", reputation: 5 },
              submitStatsGlobal: {
                acSubmissionNum: [
                  { difficulty: "All", count: 4 },
                  { difficulty: "Easy", count: 2 },
                  { difficulty: "Medium", count: 2 },
                  { difficulty: "Hard", count: 0 },
                ],
              },
            },
            userContestRanking: {
              attendedContestsCount: 2,
              rating: 1620.4,
              globalRanking: 5000,
              topPercentage: 15.2,
            },
            userContestRankingHistory: [
              {
                attended: true,
                rating: 1550,
                ranking: 3200,
                contest: { title: "Weekly Contest 400", startTime: 1700000000 },
              },
              {
                attended: true,
                rating: 1690,
                ranking: 1400,
                contest: { title: "Weekly Contest 401", startTime: 1700604800 },
              },
            ],
            recentAcSubmissionList: [
              {
                id: "101",
                title: "Two Sum",
                titleSlug: "two-sum",
                timestamp: "1700605000",
                lang: "python3",
              },
            ],
          },
        });
      }
      if (body.query?.includes("userCalendar")) {
        return Response.json({
          data: {
            matchedUser: {
              userCalendar: { submissionCalendar: '{"1700611200": 2}' },
            },
          },
        });
      }
      if (body.query?.includes("batchMeta")) {
        return Response.json({
          data: {
            q0: { difficulty: "Easy", topicTags: [{ name: "Array" }, { name: "Hash Table" }] },
          },
        });
      }
      return Response.json({ data: null });
    }) as typeof fetch;

    const res = await fetchLeetCode("coder1");
    expect(res.ok).toBe(true);
    expect(res.stats?.total_solved).toBe(4);
    expect(res.stats?.max_rating).toBe(1690);
    expect(res.contests).toHaveLength(2);
    expect(res.contests?.[1]).toMatchObject({
      name: "Weekly Contest 401",
      rating_change: 140,
      rank: 1400,
    });
    expect(res.submissions?.[0]).toMatchObject({
      title: "Two Sum",
      difficulty: "Easy",
      tags: ["Array", "Hash Table"],
    });
  });
});

describe("Codeforces sync", () => {
  it("fails cleanly instead of zeroing stats when user.status fails", async () => {
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("user.info")) {
        return Response.json({
          status: "OK",
          result: [{ handle: "cf_user", rating: 1400, maxRating: 1450, rank: "specialist" }],
        });
      }
      return new Response("Forbidden", { status: 403 });
    }) as typeof fetch;

    const res = await fetchCodeforces("cf_user");
    expect(res.ok).toBe(false);
    expect(res.error).toContain("403");
  }, 15_000);
});
