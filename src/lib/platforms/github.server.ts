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

async function ghGet<T>(path: string): Promise<T> {
  const res = await fetch(`${GH}${path}`, {
    headers: { "User-Agent": UA, Accept: "application/vnd.github+json" },
  });
  if (res.status === 404) throw new Error("GitHub user not found");
  if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
  return (await res.json()) as T;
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
        const numMatch = text.match(/(\d+)\s+contribution/i);
        if (numMatch) tooltipCounts.set(t[1], Number(numMatch[1]));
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
  } catch {
    return { daily: [], headingTotal: 0 };
  }
}

export async function fetchGitHub(handle: string): Promise<PlatformFetchResult> {
  try {
    const [user, events, repos, calendar] = await Promise.all([
      ghGet<GHUser>(`/users/${encodeURIComponent(handle)}`),
      ghGet<GHEvent[]>(`/users/${encodeURIComponent(handle)}/events/public?per_page=100`).catch(() => [] as GHEvent[]),
      ghGet<GHRepo[]>(`/users/${encodeURIComponent(handle)}/repos?sort=pushed&per_page=30`).catch(() => [] as GHRepo[]),
      fetchContributionCalendar(handle),
    ]);
    const daily = calendar.daily;

    const submissions: NonNullable<PlatformFetchResult["submissions"]> = [];
    const seenShas = new Set<string>();
    const repoLangMap = new Map<string, string>();
    for (const r of repos) {
      if (r.language) repoLangMap.set(`${handle}/${r.name}`.toLowerCase(), r.language);
    }

    let commits = 0;
    let prs = 0;
    for (const ev of events) {
      const repoLang = repoLangMap.get(ev.repo.name.toLowerCase()) ?? null;
      if (ev.type === "PushEvent") {
        if (ev.payload.commits?.length) {
          for (const c of ev.payload.commits) {
            commits++;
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
          commits++;
          const sha = ev.payload.head;
          if (!seenShas.has(sha)) {
            seenShas.add(sha);
            const branch = ev.payload.ref?.replace(/^refs\/heads\//, "") || "main";
            submissions.push({
              external_id: `gh-${sha}`,
              title: `Pushed ${ev.payload.size || 1} ${(ev.payload.size || 1) === 1 ? "commit" : "commits"} to ${branch}`,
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
    const activeRepos = repos.filter((r) => !r.fork).slice(0, 6);
    const repoCommitBatches = await Promise.all(
      activeRepos.map((r) =>
        ghGet<GHRepoCommit[]>(
          `/repos/${encodeURIComponent(handle)}/${encodeURIComponent(r.name)}/commits?per_page=5`,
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

    // Total contributions from calendar, falling back to heading count if needed
    const calendarTotal = daily.reduce((a, b) => a + b.count, 0);
    const total = calendarTotal > 0 ? calendarTotal : calendar.headingTotal;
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
          top_repos: topRepos,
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
