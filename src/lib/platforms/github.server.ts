// Server-only: fetch GitHub public activity via REST API + contribution scrape (+ GraphQL when token provided).
import type { PlatformFetchResult } from "./leetcode.server";

const GH = "https://api.github.com";
const GH_GQL = "https://api.github.com/graphql";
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
    head?: string;
    ref?: string;
    ref_type?: string;
    size?: number;
    pull_request?: { number?: number; title: string; html_url: string; merged?: boolean };
    release?: { tag_name?: string; name?: string; html_url?: string };
    action?: string;
  };
  created_at: string;
};

type GHRepoCommit = {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author?: { name?: string; date?: string } | null;
  };
};

type GHRepo = {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  pushed_at: string;
  fork: boolean;
};

async function ghGet<T>(path: string, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    "User-Agent": UA,
    Accept: "application/vnd.github+json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${GH}${path}`, { headers });
  if (res.status === 404) throw new Error("GitHub user not found");
  if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
  return (await res.json()) as T;
}

type GraphQLCalendarResult = {
  daily: Array<{ day: string; count: number }>;
  totalContributions: number;
  commitContributions: number;
  prContributions: number;
  restrictedContributions: number;
  totalRepos: number | null;
};

async function fetchGraphQLContributions(
  handle: string,
  token: string,
): Promise<GraphQLCalendarResult | null> {
  const query = `
    query($login: String!) {
      viewer { login }
      user(login: $login) {
        repositories(ownerAffiliations: OWNER) { totalCount }
        contributionsCollection {
          totalCommitContributions
          totalPullRequestContributions
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }`;
  try {
    const res = await fetch(GH_GQL, {
      method: "POST",
      headers: {
        "User-Agent": UA,
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ query, variables: { login: handle } }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: {
        viewer?: { login?: string };
        user?: {
          repositories?: { totalCount?: number };
          contributionsCollection?: {
            totalCommitContributions?: number;
            totalPullRequestContributions?: number;
            restrictedContributionsCount?: number;
            contributionCalendar?: {
              totalContributions?: number;
              weeks?: Array<{
                contributionDays?: Array<{ date: string; contributionCount: number }>;
              }>;
            };
          };
        } | null;
      };
      errors?: unknown[];
    };
    const col = json.data?.user?.contributionsCollection;
    const cal = col?.contributionCalendar;
    if (!col || !cal) return null;

    const viewerMatches =
      json.data?.viewer?.login?.toLowerCase() === handle.trim().toLowerCase();
    const daily: Array<{ day: string; count: number }> = [];
    for (const w of cal.weeks ?? []) {
      for (const d of w.contributionDays ?? []) {
        daily.push({ day: d.date, count: d.contributionCount });
      }
    }
    return {
      daily,
      totalContributions: cal.totalContributions ?? daily.reduce((a, b) => a + b.count, 0),
      commitContributions: col.totalCommitContributions ?? 0,
      prContributions: col.totalPullRequestContributions ?? 0,
      restrictedContributions: col.restrictedContributionsCount ?? 0,
      totalRepos: viewerMatches ? (json.data?.user?.repositories?.totalCount ?? null) : null,
    };
  } catch {
    return null;
  }
}

export function parseGitHubContributionsHtml(html: string): {
  daily: Array<{ day: string; count: number }>;
  headingTotal: number;
} {
  const headingMatch = html.match(/([0-9,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  const headingTotal = headingMatch ? Number(headingMatch[1].replace(/,/g, "")) || 0 : 0;

  const tooltipCounts = new Map<string, number>();
  const tipRe = /<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  let t: RegExpExecArray | null;
  while ((t = tipRe.exec(html))) {
    const text = t[2].trim();
    if (/^no\s+contributions/i.test(text)) {
      tooltipCounts.set(t[1], 0);
    } else {
      const numMatch = text.match(/([0-9,]+)\s+contribution/i);
      if (numMatch) tooltipCounts.set(t[1], Number(numMatch[1].replace(/,/g, "")));
    }
  }

  const levelToCount = [0, 1, 3, 6, 10];
  const out: Array<{ day: string; count: number }> = [];
  const tdRe = /<td\b([^>]*)>/g;
  let m: RegExpExecArray | null;
  while ((m = tdRe.exec(html))) {
    const attrs = m[1];
    const dateMatch = attrs.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/);
    const levelMatch = attrs.match(/\bdata-level="(\d+)"/);
    if (!dateMatch || !levelMatch) continue;
    const idMatch = attrs.match(/\bid="([^"]+)"/);
    const id = idMatch?.[1];
    const day = dateMatch[1];
    const level = Number(levelMatch[1]);
    const tipCount = id ? tooltipCounts.get(id) : undefined;
    const count = tipCount !== undefined ? tipCount : levelToCount[Math.min(level, 4)];
    out.push({ day, count });
  }
  return { daily: out, headingTotal };
}

async function fetchContributionCalendar(handle: string): Promise<{
  daily: Array<{ day: string; count: number }>;
  headingTotal: number;
}> {
  // Scrape the public contribution graph. Attribute order on <td> varies in GitHub markup.
  try {
    const res = await fetch(`https://github.com/users/${encodeURIComponent(handle)}/contributions`, {
      headers: { "User-Agent": UA },
    });
    if (!res.ok) return { daily: [], headingTotal: 0 };
    const html = await res.text();
    return parseGitHubContributionsHtml(html);
  } catch {
    return { daily: [], headingTotal: 0 };
  }
}

export async function fetchGitHub(
  handle: string,
  options?: { token?: string | null },
): Promise<PlatformFetchResult> {
  try {
    const token = options?.token?.trim() || process.env.GITHUB_TOKEN?.trim() || null;

    const [user, events, repos, calendar, gqlCal] = await Promise.all([
      ghGet<GHUser>(`/users/${encodeURIComponent(handle)}`, token),
      ghGet<GHEvent[]>(
        `/users/${encodeURIComponent(handle)}/events/public?per_page=100`,
        token,
      ).catch(() => [] as GHEvent[]),
      ghGet<GHRepo[]>(
        `/users/${encodeURIComponent(handle)}/repos?sort=pushed&per_page=30`,
        token,
      ).catch(() => [] as GHRepo[]),
      fetchContributionCalendar(handle),
      token ? fetchGraphQLContributions(handle, token) : Promise.resolve(null),
    ]);

    const daily = gqlCal && gqlCal.daily.length > 0 ? gqlCal.daily : calendar.daily;

    const submissions: NonNullable<PlatformFetchResult["submissions"]> = [];
    const seenShas = new Set<string>();
    const repoLangMap = new Map<string, string>();
    for (const r of repos) {
      if (r.language) repoLangMap.set(`${handle}/${r.name}`.toLowerCase(), r.language);
    }

    let eventCommits = 0;
    let prs = 0;
    for (const ev of events) {
      const repoLang = repoLangMap.get(ev.repo.name.toLowerCase()) ?? null;
      if (ev.type === "PushEvent") {
        if (ev.payload.commits?.length) {
          for (const c of ev.payload.commits) {
            eventCommits++;
            if (seenShas.has(c.sha)) continue;
            seenShas.add(c.sha);
            submissions.push({
              external_id: `gh-${c.sha}`,
              title: c.message.split("\n")[0].slice(0, 120),
              url: `https://github.com/${ev.repo.name}/commit/${c.sha}`,
              difficulty: null,
              language: repoLang,
              verdict: c.sha.slice(0, 7),
              tags: [ev.repo.name],
              solved_at: ev.created_at,
            });
          }
        } else if (ev.payload.head) {
          eventCommits += ev.payload.size || 1;
          const sha = ev.payload.head;
          if (!seenShas.has(sha)) {
            seenShas.add(sha);
            const branch = ev.payload.ref?.replace(/^refs\/heads\//, "") || "main";
            submissions.push({
              external_id: `gh-${sha}`,
              title: ev.payload.size
                ? `Pushed ${ev.payload.size} ${ev.payload.size === 1 ? "commit" : "commits"} to ${branch}`
                : `Pushed commit to ${branch}`,
              url: `https://github.com/${ev.repo.name}/commit/${sha}`,
              difficulty: null,
              language: repoLang,
              verdict: sha.slice(0, 7),
              tags: [ev.repo.name, branch],
              solved_at: ev.created_at,
            });
          }
        }
      } else if (ev.type === "PullRequestEvent" && ev.payload.pull_request) {
        prs++;
        const prTag = ev.payload.pull_request.merged
          ? "merged"
          : ev.payload.action || "pr";
        submissions.push({
          external_id: `gh-pr-${ev.id}`,
          title: `PR: ${ev.payload.pull_request.title}`,
          url: ev.payload.pull_request.html_url,
          difficulty: null,
          language: repoLang,
          verdict: ev.payload.pull_request.number ? `pr` : prTag,
          tags: [ev.repo.name],
          solved_at: ev.created_at,
        });
      } else if (ev.type === "CreateEvent" && (ev.payload.ref_type === "repository" || ev.payload.ref_type === "branch")) {
        submissions.push({
          external_id: `gh-create-${ev.id}`,
          title:
            ev.payload.ref_type === "repository"
              ? `Created repository ${ev.repo.name.split("/").pop() || ev.repo.name}`
              : `Created branch ${ev.payload.ref || "branch"}`,
          url: `https://github.com/${ev.repo.name}`,
          difficulty: null,
          language: repoLang,
          verdict: ev.payload.ref_type === "repository" ? "repo" : "branch",
          tags: [ev.repo.name],
          solved_at: ev.created_at,
        });
      }
    }

    // Fetch actual commit messages from the top recently pushed public repos so Recent activity is always rich & detailed
    const activeRepos = repos.filter((r) => !r.fork).slice(0, 8);
    const repoCommitBatches = await Promise.all(
      activeRepos.map((r) =>
        ghGet<GHRepoCommit[]>(
          `/repos/${encodeURIComponent(handle)}/${encodeURIComponent(r.name)}/commits?per_page=8`,
          token,
        )
          .then((list) => ({ repo: r, list }))
          .catch(() => ({ repo: r, list: [] as GHRepoCommit[] })),
      ),
    );
    for (const { repo: r, list } of repoCommitBatches) {
      const fullName = `${handle}/${r.name}`;
      for (const c of list) {
        if (seenShas.has(c.sha)) continue;
        seenShas.add(c.sha);
        submissions.push({
          external_id: `gh-${c.sha}`,
          title: (c.commit.message.split("\n")[0] || "Update repository").slice(0, 120),
          url: c.html_url,
          difficulty: null,
          language: r.language ?? null,
          verdict: c.sha.slice(0, 7),
          tags: [fullName],
          solved_at: c.commit.author?.date || r.pushed_at,
        });
      }
    }

    submissions.sort((a, b) => new Date(b.solved_at).getTime() - new Date(a.solved_at).getTime());

    // Total contributions from GraphQL (includes private if viewer token matched) or public contribution graph
    const calendarTotal = daily.reduce((a, b) => a + b.count, 0);
    const total =
      gqlCal && gqlCal.totalContributions > 0
        ? gqlCal.totalContributions
        : calendar.headingTotal > 0
          ? Math.max(calendarTotal, calendar.headingTotal)
          : calendarTotal;

    const topRepos = repos
      .filter((r) => !r.fork)
      .concat(repos.filter((r) => r.fork))
      .slice(0, 30)
      .map((r) => ({
        name: r.name,
        url: r.html_url,
        description: r.description ?? "",
        language: r.language ?? "Other",
        stars: r.stargazers_count ?? 0,
        forks: r.forks_count ?? 0,
        updated_at: r.pushed_at,
      }));

    return {
      ok: true,
      stats: {
        total_solved: total,
        easy_solved: gqlCal ? gqlCal.commitContributions + gqlCal.restrictedContributions : Math.max(eventCommits, seenShas.size),
        medium_solved: gqlCal ? gqlCal.prContributions : prs,
        hard_solved: gqlCal?.totalRepos ?? user.public_repos,
        rating: null,
        max_rating: null,
        rank: null,
        contests_count: 0,
        extra: {
          followers: user.followers,
          following: user.following,
          public_repos: gqlCal?.totalRepos ?? user.public_repos,
          bio: user.bio,
          created_at: user.created_at,
          top_repos: topRepos,
          includes_private: Boolean(gqlCal && gqlCal.restrictedContributions > 0),
          restricted_contributions: gqlCal?.restrictedContributions ?? 0,
          public_contributions: calendar.headingTotal || calendarTotal,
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
