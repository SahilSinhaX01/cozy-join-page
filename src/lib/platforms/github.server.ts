// Server-only: fetch GitHub public activity via REST API + contribution scrape.
import type { PlatformFetchResult } from "./leetcode.server";

const GH = "https://api.github.com";
const UA = "GitFit tracker";

type GHUser = {
  login: string;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
  bio: string | null;
};

type GHEvent = {
  id: string;
  type: string;
  repo: { name: string };
  payload: {
    commits?: Array<{ sha: string; message: string; url: string }>;
    pull_request?: { title: string; html_url: string; merged?: boolean };
    action?: string;
  };
  created_at: string;
};

async function ghGet<T>(path: string): Promise<T> {
  const res = await fetch(`${GH}${path}`, {
    headers: { "User-Agent": UA, Accept: "application/vnd.github+json" },
  });
  if (res.status === 404) throw new Error("GitHub user not found");
  if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
  return (await res.json()) as T;
}

async function fetchContributionCalendar(handle: string): Promise<Array<{ day: string; count: number }>> {
  // Scrape the public contribution graph. GitHub returns SVG-embedded HTML.
  try {
    const res = await fetch(`https://github.com/users/${encodeURIComponent(handle)}/contributions`, {
      headers: { "User-Agent": UA },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const out: Array<{ day: string; count: number }> = [];
    const re = /data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d+)"[^>]*>(?:[\s\S]*?<tool-tip[^>]*>([^<]+)<\/tool-tip>)?/g;
    // Fallback: try to pull counts from the tooltip elements which are separate
    // Simpler: match all <td data-date data-level> then optionally look up counts from tooltip via id
    // Because tooltips are separate, use approximate mapping from level -> count when count is unknown.
    const levelToCount = [0, 1, 3, 6, 10];
    let m: RegExpExecArray | null;
    // Also extract tooltip counts if present
    const tooltipCounts = new Map<string, number>();
    const tipRe = /<tool-tip[^>]*for="contribution-day-component-([^"]+)"[^>]*>(?:No|(\d+))\s+contribution/g;
    let t: RegExpExecArray | null;
    while ((t = tipRe.exec(html))) {
      tooltipCounts.set(t[1], t[2] ? Number(t[2]) : 0);
    }
    // capture id on the td to correlate
    const tdRe = /<td[^>]*id="([^"]+)"[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d+)"/g;
    while ((m = tdRe.exec(html))) {
      const id = m[1];
      const day = m[2];
      const level = Number(m[3]);
      const count = tooltipCounts.get(id) ?? levelToCount[Math.min(level, 4)];
      out.push({ day, count });
    }
    return out;
  } catch {
    return [];
  }
}

export async function fetchGitHub(handle: string): Promise<PlatformFetchResult> {
  try {
    const [user, events, daily] = await Promise.all([
      ghGet<GHUser>(`/users/${encodeURIComponent(handle)}`),
      ghGet<GHEvent[]>(`/users/${encodeURIComponent(handle)}/events/public?per_page=100`).catch(() => [] as GHEvent[]),
      fetchContributionCalendar(handle),
    ]);

    const submissions: NonNullable<PlatformFetchResult["submissions"]> = [];
    let commits = 0;
    let prs = 0;
    for (const ev of events) {
      if (ev.type === "PushEvent" && ev.payload.commits) {
        for (const c of ev.payload.commits) {
          commits++;
          submissions.push({
            external_id: `gh-${c.sha}`,
            title: c.message.split("\n")[0].slice(0, 120),
            url: `https://github.com/${ev.repo.name}/commit/${c.sha}`,
            difficulty: null,
            language: null,
            verdict: "commit",
            tags: [ev.repo.name],
            solved_at: ev.created_at,
          });
        }
      } else if (ev.type === "PullRequestEvent" && ev.payload.pull_request && ev.payload.action === "opened") {
        prs++;
        submissions.push({
          external_id: `gh-pr-${ev.id}`,
          title: `PR: ${ev.payload.pull_request.title}`,
          url: ev.payload.pull_request.html_url,
          difficulty: null,
          language: null,
          verdict: "pr",
          tags: [ev.repo.name],
          solved_at: ev.created_at,
        });
      }
    }

    // total contributions from calendar
    const total = daily.reduce((a, b) => a + b.count, 0);

    return {
      ok: true,
      stats: {
        total_solved: total,
        easy_solved: commits,
        medium_solved: prs,
        hard_solved: user.public_repos,
        rating: null,
        max_rating: null,
        rank: null,
        contests_count: 0,
        extra: {
          followers: user.followers,
          following: user.following,
          public_repos: user.public_repos,
          bio: user.bio,
          created_at: user.created_at,
        },
      },
      submissions: submissions.slice(0, 30),
      contests: [],
      daily,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "GitHub fetch failed" };
  }
}
