import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isValidPlatformHandle, normalizePlatformHandle, type CodingPlatformKey } from "./handle-utils";

const handleField = (platform: CodingPlatformKey) =>
  z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((val) => normalizePlatformHandle(val ?? "", platform))
    .refine(
      (val) => val === "" || isValidPlatformHandle(val),
      "Enter a valid username (letters, numbers, _, -, or .) or profile URL",
    );

const saveSchema = z.object({
  leetcode: handleField("leetcode"),
  codeforces: handleField("codeforces"),
  github: handleField("github"),
});

export type AccountsRow = {
  leetcode_handle: string | null;
  codeforces_handle: string | null;
  github_handle: string | null;
  last_synced_at: string | null;
  last_sync_status: Record<string, { ok: boolean; error?: string; at?: string }> | null;
};

export const getCoderAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("coder_accounts")
      .select("leetcode_handle, codeforces_handle, github_handle, last_synced_at, last_sync_status")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw error;
    return (data as AccountsRow | null) ?? {
      leetcode_handle: null,
      codeforces_handle: null,
      github_handle: null,
      last_synced_at: null,
      last_sync_status: null,
    };
  });

export const saveCoderAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => saveSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: prev } = await supabase
      .from("coder_accounts")
      .select("leetcode_handle, codeforces_handle, github_handle")
      .eq("user_id", userId)
      .maybeSingle();

    const nextLeetcode = data.leetcode || null;
    const nextCodeforces = data.codeforces || null;
    const nextGithub = data.github || null;

    const changedPlatforms: CodingPlatformKey[] = [];
    if ((prev?.leetcode_handle ?? null) !== nextLeetcode) changedPlatforms.push("leetcode");
    if ((prev?.codeforces_handle ?? null) !== nextCodeforces) changedPlatforms.push("codeforces");
    if ((prev?.github_handle ?? null) !== nextGithub) changedPlatforms.push("github");

    const payload: Record<string, unknown> = {
      user_id: userId,
      leetcode_handle: nextLeetcode,
      codeforces_handle: nextCodeforces,
      github_handle: nextGithub,
    };

    if (changedPlatforms.length > 0) {
      payload.last_synced_at = null;
      payload.last_sync_status = null;
    }

    const { error } = await supabase
      .from("coder_accounts")
      .upsert(payload, { onConflict: "user_id" });
    if (error) throw error;

    if (changedPlatforms.length > 0) {
      await Promise.all([
        supabase.from("platform_stats").delete().eq("user_id", userId).in("platform", changedPlatforms),
        supabase.from("submissions").delete().eq("user_id", userId).in("platform", changedPlatforms),
        supabase.from("contests").delete().eq("user_id", userId).in("platform", changedPlatforms),
      ]);
      if (!nextLeetcode && !nextCodeforces && !nextGithub) {
        await supabase.from("daily_activity").delete().eq("user_id", userId);
      }
    }

    return { ok: true, changed: changedPlatforms.length > 0 };
  });

const syncAllSchema = z
  .object({
    githubToken: z.string().trim().max(400).optional(),
  })
  .optional();

export const syncAllPlatforms = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => syncAllSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: acc } = await supabase
      .from("coder_accounts")
      .select("leetcode_handle, codeforces_handle, github_handle, last_synced_at")
      .eq("user_id", userId)
      .maybeSingle();

    if (!acc || (!acc.leetcode_handle && !acc.codeforces_handle && !acc.github_handle)) {
      return { ok: false, error: "No linked accounts. Link at least one handle first." };
    }

    // 60s rate limit
    if (acc.last_synced_at) {
      const diff = Date.now() - new Date(acc.last_synced_at).getTime();
      if (diff < 60_000) {
        return { ok: false, error: `Please wait ${Math.ceil((60_000 - diff) / 1000)}s before syncing again.` };
      }
    }

    const [{ fetchLeetCode }, { fetchCodeforces }, { fetchGitHub }] = await Promise.all([
      import("./platforms/leetcode.server"),
      import("./platforms/codeforces.server"),
      import("./platforms/github.server"),
    ]);

    const timed = async <T>(platform: "leetcode" | "codeforces" | "github", handle: string, p: Promise<T>) => {
      const startedAt = new Date().toISOString();
      const t0 = Date.now();
      try {
        const result = await p;
        return { platform, handle, result, startedAt, durationMs: Date.now() - t0 };
      } catch (e) {
        return {
          platform,
          handle,
          result: { ok: false, error: e instanceof Error ? e.message : String(e) } as import("./platforms/leetcode.server").PlatformFetchResult,
          startedAt,
          durationMs: Date.now() - t0,
        };
      }
    };

    const jobs = [
      acc.leetcode_handle ? timed("leetcode", acc.leetcode_handle, fetchLeetCode(acc.leetcode_handle)) : null,
      acc.codeforces_handle ? timed("codeforces", acc.codeforces_handle, fetchCodeforces(acc.codeforces_handle)) : null,
      acc.github_handle
        ? timed("github", acc.github_handle, fetchGitHub(acc.github_handle, { token: data?.githubToken }))
        : null,
    ].filter(Boolean) as Array<Promise<{ platform: "leetcode" | "codeforces" | "github"; handle: string; result: import("./platforms/leetcode.server").PlatformFetchResult; startedAt: string; durationMs: number }>>;

    const results = await Promise.all(jobs);
    const status: Record<string, { ok: boolean; error?: string; at: string }> = {};

    // Record sync run history
    const runRows = results.map((r) => ({
      user_id: userId,
      platform: r.platform,
      handle: r.handle,
      ok: r.result.ok,
      duration_ms: r.durationMs,
      error: r.result.ok ? null : (r.result.error ?? "Unknown error"),
      started_at: r.startedAt,
    }));
    if (runRows.length) {
      await supabase.from("sync_runs").insert(runRows);
    }


    // Aggregate daily activity
    const dailyMap = new Map<string, { leetcode: number; codeforces: number; github: number }>();

    for (const { platform, handle, result } of results) {
      status[platform] = { ok: result.ok, error: result.error, at: new Date().toISOString() };
      if (!result.ok || !result.stats) continue;

      // Upsert platform_stats
      await supabase.from("platform_stats").upsert(
        {
          user_id: userId,
          platform,
          handle,
          total_solved: result.stats.total_solved,
          easy_solved: result.stats.easy_solved,
          medium_solved: result.stats.medium_solved,
          hard_solved: result.stats.hard_solved,
          rating: result.stats.rating,
          max_rating: result.stats.max_rating,
          rank: result.stats.rank,
          contests_count: result.stats.contests_count,
          extra: result.stats.extra as never,
          synced_at: new Date().toISOString(),
        },
        { onConflict: "user_id,platform" },
      );

      // Upsert submissions
      if (result.submissions?.length) {
        const rows = result.submissions.map((s) => ({ user_id: userId, platform, ...s }));
        await supabase.from("submissions").upsert(rows, { onConflict: "user_id,platform,external_id" });
      }

      // Upsert contests
      if (result.contests?.length) {
        const rows = result.contests.map((c) => ({ user_id: userId, platform, ...c }));
        await supabase.from("contests").upsert(rows, { onConflict: "user_id,platform,external_id" });
      }

      // Daily
      if (result.daily?.length) {
        for (const { day, count } of result.daily) {
          if (!count) continue;
          const cur = dailyMap.get(day) ?? { leetcode: 0, codeforces: 0, github: 0 };
          cur[platform] = count;
          dailyMap.set(day, cur);
        }
      }
    }

    if (dailyMap.size) {
      const rows = Array.from(dailyMap.entries()).map(([day, v]) => ({
        user_id: userId,
        day,
        leetcode_count: v.leetcode,
        codeforces_count: v.codeforces,
        github_count: v.github,
      }));
      // upsert in chunks of 500 to be safe
      for (let i = 0; i < rows.length; i += 500) {
        await supabase.from("daily_activity").upsert(rows.slice(i, i + 500), { onConflict: "user_id,day" });
      }
    }

    await supabase
      .from("coder_accounts")
      .update({ last_synced_at: new Date().toISOString(), last_sync_status: status })
      .eq("user_id", userId);

    return { ok: true, status };
  });

const platformEnum = z.enum(["leetcode", "codeforces", "github"]);

export const syncPlatform = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z.object({ platform: platformEnum, githubToken: z.string().trim().max(400).optional() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { platform, githubToken } = data;

    const { data: acc } = await supabase
      .from("coder_accounts")
      .select("leetcode_handle, codeforces_handle, github_handle, last_sync_status")
      .eq("user_id", userId)
      .maybeSingle();
    if (!acc) return { ok: false, error: "No linked accounts. Link at least one handle first." };

    const handle =
      platform === "leetcode" ? acc.leetcode_handle : platform === "codeforces" ? acc.codeforces_handle : acc.github_handle;
    if (!handle) return { ok: false, error: `No ${platform} handle linked.` };

    const [{ fetchLeetCode }, { fetchCodeforces }, { fetchGitHub }] = await Promise.all([
      import("./platforms/leetcode.server"),
      import("./platforms/codeforces.server"),
      import("./platforms/github.server"),
    ]);
    const fetcher =
      platform === "leetcode"
        ? fetchLeetCode
        : platform === "codeforces"
          ? fetchCodeforces
          : (h: string) => fetchGitHub(h, { token: githubToken });

    const startedAt = new Date().toISOString();
    const t0 = Date.now();
    let result: import("./platforms/leetcode.server").PlatformFetchResult;
    try {
      result = await fetcher(handle);
    } catch (e) {
      result = { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
    const durationMs = Date.now() - t0;

    await supabase.from("sync_runs").insert({
      user_id: userId,
      platform,
      handle,
      ok: result.ok,
      duration_ms: durationMs,
      error: result.ok ? null : (result.error ?? "Unknown error"),
      started_at: startedAt,
    });

    if (result.ok && result.stats) {
      await supabase.from("platform_stats").upsert(
        {
          user_id: userId,
          platform,
          handle,
          total_solved: result.stats.total_solved,
          easy_solved: result.stats.easy_solved,
          medium_solved: result.stats.medium_solved,
          hard_solved: result.stats.hard_solved,
          rating: result.stats.rating,
          max_rating: result.stats.max_rating,
          rank: result.stats.rank,
          contests_count: result.stats.contests_count,
          extra: result.stats.extra as never,
          synced_at: new Date().toISOString(),
        },
        { onConflict: "user_id,platform" },
      );

      if (result.submissions?.length) {
        const rows = result.submissions.map((s) => ({ user_id: userId, platform, ...s }));
        await supabase.from("submissions").upsert(rows, { onConflict: "user_id,platform,external_id" });
      }
      if (result.contests?.length) {
        const rows = result.contests.map((c) => ({ user_id: userId, platform, ...c }));
        await supabase.from("contests").upsert(rows, { onConflict: "user_id,platform,external_id" });
      }
      if (result.daily?.length) {
        // Read existing rows so we can preserve counts from other platforms
        const days = result.daily.filter((d) => d.count).map((d) => d.day);
        const existingMap = new Map<string, { leetcode_count: number; codeforces_count: number; github_count: number }>();
        if (days.length) {
          const { data: existing } = await supabase
            .from("daily_activity")
            .select("day, leetcode_count, codeforces_count, github_count")
            .eq("user_id", userId)
            .in("day", days);
          for (const row of existing ?? []) {
            existingMap.set(row.day, {
              leetcode_count: row.leetcode_count ?? 0,
              codeforces_count: row.codeforces_count ?? 0,
              github_count: row.github_count ?? 0,
            });
          }
        }
        const rows = result.daily
          .filter((d) => d.count)
          .map(({ day, count }) => {
            const cur = existingMap.get(day) ?? { leetcode_count: 0, codeforces_count: 0, github_count: 0 };
            return {
              user_id: userId,
              day,
              leetcode_count: platform === "leetcode" ? count : cur.leetcode_count,
              codeforces_count: platform === "codeforces" ? count : cur.codeforces_count,
              github_count: platform === "github" ? count : cur.github_count,
            };
          });
        for (let i = 0; i < rows.length; i += 500) {
          await supabase.from("daily_activity").upsert(rows.slice(i, i + 500), { onConflict: "user_id,day" });
        }
      }
    }

    // Merge status
    const prev = (acc.last_sync_status ?? {}) as Record<string, { ok: boolean; error?: string; at?: string }>;
    const merged = { ...prev, [platform]: { ok: result.ok, error: result.error, at: new Date().toISOString() } };
    await supabase
      .from("coder_accounts")
      .update({ last_sync_status: merged })
      .eq("user_id", userId);

    return { ok: result.ok, error: result.error, platform };
  });


export const getPlatformStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("platform_stats")
      .select("*")
      .eq("user_id", context.userId);
    if (error) throw error;
    return data ?? [];
  });

export const getRecentSubmissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("submissions")
      .select("id, platform, title, url, difficulty, language, verdict, tags, solved_at")
      .eq("user_id", context.userId)
      .order("solved_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return data ?? [];
  });

export const getHeatmap = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const since = new Date();
    since.setDate(since.getDate() - 365);
    const { data, error } = await context.supabase
      .from("daily_activity")
      .select("day, leetcode_count, codeforces_count, github_count, total_count")
      .eq("user_id", context.userId)
      .gte("day", since.toISOString().slice(0, 10))
      .order("day", { ascending: true });
    if (error) throw error;
    return data ?? [];
  });

export const getContestHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("contests")
      .select("id, platform, name, rank, old_rating, new_rating, rating_change, participated_at")
      .eq("user_id", context.userId)
      .order("participated_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return data ?? [];
  });

export type SyncRun = {
  id: string;
  platform: "leetcode" | "codeforces" | "github";
  handle: string;
  ok: boolean;
  duration_ms: number;
  error: string | null;
  started_at: string;
};

export const getSyncHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("sync_runs")
      .select("id, platform, handle, ok, duration_ms, error, started_at")
      .eq("user_id", context.userId)
      .order("started_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return (data ?? []) as SyncRun[];
  });

export type LeetCodeProblemDetail = {
  questionFrontendId: string;
  title: string;
  titleSlug: string;
  difficulty: string;
  acRate: number | null;
  likes: number;
  topicTags: string[];
  summary: string;
  examples: string[];
};

function stripQuestionHtml(html: string): { summary: string; examples: string[] } {
  const clean = html
    .replace(/<\/(p|div|li|pre|h\d)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<sup>(.*?)<\/sup>/gi, "^$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const exampleIdx = clean.search(/\bExample\s*1\s*:/i);
  const summary =
    (exampleIdx > 0 ? clean.slice(0, exampleIdx) : clean.slice(0, 700)).trim();
  const examplesPart = exampleIdx > 0 ? clean.slice(exampleIdx) : "";
  const constraintIdx = examplesPart.search(/\bConstraints\s*:/i);
  const rawExamples =
    (constraintIdx > 0 ? examplesPart.slice(0, constraintIdx) : examplesPart).trim();
  const examples = rawExamples
    ? rawExamples
        .split(/(?=\bExample\s*\d+\s*:)/i)
        .map((ex) => ex.trim())
        .filter(Boolean)
        .slice(0, 2)
    : [];

  return { summary, examples };
}

export const getLeetCodeProblemDetails = createServerFn({ method: "GET" })
  .validator((input: { titleSlug: string }) => z.object({ titleSlug: z.string().min(1) }).parse(input))
  .handler(async ({ data }): Promise<LeetCodeProblemDetail | null> => {
    const query = `
      query questionData($titleSlug: String!) {
        question(titleSlug: $titleSlug) {
          questionFrontendId
          title
          titleSlug
          difficulty
          stats
          likes
          content
          topicTags { name }
        }
      }`;
    try {
      const res = await fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Mozilla/5.0 (GitFit tracker)",
          Referer: "https://leetcode.com",
        },
        body: JSON.stringify({ query, variables: { titleSlug: data.titleSlug } }),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        data?: {
          question?: {
            questionFrontendId: string;
            title: string;
            titleSlug: string;
            difficulty: string;
            stats: string;
            likes: number;
            content: string | null;
            topicTags: Array<{ name: string }>;
          } | null;
        };
      };
      const q = json.data?.question;
      if (!q) return null;
      let acRate: number | null = null;
      try {
        const parsedStats = JSON.parse(q.stats) as { acRate?: string };
        if (parsedStats.acRate) {
          acRate = parseFloat(parsedStats.acRate.replace("%", ""));
        }
      } catch {
        acRate = null;
      }
      const { summary, examples } = stripQuestionHtml(q.content ?? "");
      return {
        questionFrontendId: q.questionFrontendId,
        title: q.title,
        titleSlug: q.titleSlug,
        difficulty: q.difficulty,
        acRate: Number.isFinite(acRate) ? acRate : null,
        likes: q.likes ?? 0,
        topicTags: (q.topicTags ?? []).map((t) => t.name),
        summary,
        examples,
      };
    } catch {
      return null;
    }
  });

export type GitHubRepoDetail = {
  fullName: string;
  name: string;
  description: string;
  homepage: string | null;
  defaultBranch: string;
  visibility: string;
  isFork: boolean;
  license: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  watchers: number;
  sizeKb: number;
  topics: string[];
  createdAt: string;
  pushedAt: string;
  htmlUrl: string;
  languages: Array<{ name: string; bytes: number; percent: number }>;
  commits: Array<{
    sha: string;
    shortSha: string;
    message: string;
    author: string;
    date: string;
    url: string;
  }>;
  readmeExcerpt: string | null;
};

function cleanMarkdownExcerpt(md: string): string | null {
  const cleaned = md
    .replace(/```[\s\S]*?```/g, "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/[*_`>#]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!cleaned) return null;
  return cleaned.length > 680 ? `${cleaned.slice(0, 680).trim()}…` : cleaned;
}

export const getGitHubRepoDetails = createServerFn({ method: "GET" })
  .validator((input: { owner: string; repo: string }) =>
    z.object({ owner: z.string().min(1), repo: z.string().min(1) }).parse(input),
  )
  .handler(async ({ data }): Promise<GitHubRepoDetail | null> => {
    const owner = encodeURIComponent(data.owner.trim());
    const repo = encodeURIComponent(data.repo.trim());
    const headers = { "User-Agent": "GitFit tracker", Accept: "application/vnd.github+json" };
    try {
      const [metaRes, langRes, commitsRes, readmeRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers }),
        fetch(`https://api.github.com/repos/${owner}/${repo}/languages`, { headers }),
        fetch(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=8`, { headers }),
        fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
          headers: { "User-Agent": "GitFit tracker", Accept: "application/vnd.github.raw+json" },
        }),
      ]);
      if (!metaRes.ok) return null;
      const meta = (await metaRes.json()) as {
        full_name: string;
        name: string;
        description: string | null;
        homepage: string | null;
        default_branch: string;
        visibility?: string;
        fork: boolean;
        license?: { spdx_id?: string | null; name?: string | null } | null;
        stargazers_count: number;
        forks_count: number;
        open_issues_count: number;
        subscribers_count?: number;
        watchers_count?: number;
        size: number;
        topics?: string[];
        created_at: string;
        pushed_at: string;
        html_url: string;
      };

      let languages: GitHubRepoDetail["languages"] = [];
      if (langRes.ok) {
        const langObj = (await langRes.json()) as Record<string, number>;
        const totalBytes = Object.values(langObj).reduce((sum, n) => sum + n, 0);
        if (totalBytes > 0) {
          languages = Object.entries(langObj)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([name, bytes]) => ({
              name,
              bytes,
              percent: Math.round((bytes / totalBytes) * 1000) / 10,
            }));
        }
      }

      let commits: GitHubRepoDetail["commits"] = [];
      if (commitsRes.ok) {
        const rawCommits = (await commitsRes.json()) as Array<{
          sha: string;
          html_url: string;
          author?: { login?: string } | null;
          commit: { message: string; author?: { name?: string; date?: string } | null };
        }>;
        commits = rawCommits.map((c) => ({
          sha: c.sha,
          shortSha: c.sha.slice(0, 7),
          message: c.commit.message.split("\n")[0].trim(),
          author: c.author?.login || c.commit.author?.name || data.owner,
          date: c.commit.author?.date || meta.pushed_at,
          url: c.html_url,
        }));
      }

      const readmeText = readmeRes.ok ? await readmeRes.text() : "";
      const readmeExcerpt = readmeText ? cleanMarkdownExcerpt(readmeText) : null;

      return {
        fullName: meta.full_name,
        name: meta.name,
        description: meta.description ?? "",
        homepage: meta.homepage && /^https?:\/\//i.test(meta.homepage) ? meta.homepage : null,
        defaultBranch: meta.default_branch || "main",
        visibility: meta.visibility === "private" ? "Private" : "Public",
        isFork: Boolean(meta.fork),
        license: meta.license?.spdx_id && meta.license.spdx_id !== "NOASSERTION"
          ? meta.license.spdx_id
          : meta.license?.name || null,
        stars: meta.stargazers_count ?? 0,
        forks: meta.forks_count ?? 0,
        openIssues: meta.open_issues_count ?? 0,
        watchers: meta.subscribers_count ?? meta.watchers_count ?? 0,
        sizeKb: meta.size ?? 0,
        topics: Array.isArray(meta.topics) ? meta.topics : [],
        createdAt: meta.created_at,
        pushedAt: meta.pushed_at,
        htmlUrl: meta.html_url,
        languages,
        commits,
        readmeExcerpt,
      };
    } catch {
      return null;
    }
  });

export type CodeforcesProblemDetail = {
  contestId: number;
  index: string;
  name: string;
  contestName: string | null;
  rating: number | null;
  tags: string[];
  timeLimit: string | null;
  memoryLimit: string | null;
  statement: string;
  inputSpec: string | null;
  outputSpec: string | null;
  examples: string[];
};

function stripCodeforcesHtml(raw: string): string {
  return raw
    .replace(/\$\$\$/g, "")
    .replace(/<\/(p|div|li|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<sup>(.*?)<\/sup>/gi, "^$1")
    .replace(/<sub>(.*?)<\/sub>/gi, "_$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&le;/g, "<=")
    .replace(/&ge;/g, ">=")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function parseCodeforcesHtml(html: string): Omit<
  CodeforcesProblemDetail,
  "contestId" | "index" | "name" | "contestName" | "rating" | "tags"
> | null {
  const start = html.indexOf('class="problem-statement"');
  if (start < 0) return null;
  const chunk = html.slice(start, start + 24000);

  const timeMatch = chunk.match(/time limit per test<\/div>([\s\S]*?)<\/div>/i);
  const memMatch = chunk.match(/memory limit per test<\/div>([\s\S]*?)<\/div>/i);
  const inputMatch = chunk.match(/<div class="input-specification">[\s\S]*?<\/div>([\s\S]*?)<div class="output-specification">/i);
  const outputMatch = chunk.match(/<div class="output-specification">[\s\S]*?<\/div>([\s\S]*?)<div class="sample-tests">/i);

  const headerEnd = chunk.indexOf("<div>", chunk.indexOf('class="output-file"'));
  const inputStart = chunk.indexOf('<div class="input-specification">');
  const rawBody =
    headerEnd > 0 && inputStart > headerEnd
      ? chunk.slice(headerEnd, inputStart)
      : inputStart > 0
        ? chunk.slice(0, inputStart)
        : "";

  const examples: string[] = [];
  const sampleRe =
    /<div class="input">[\s\S]*?<pre[^>]*>([\s\S]*?)<\/pre>[\s\S]*?<div class="output">[\s\S]*?<pre[^>]*>([\s\S]*?)<\/pre>/gi;
  let m: RegExpExecArray | null;
  while ((m = sampleRe.exec(chunk)) && examples.length < 2) {
    const inp = stripCodeforcesHtml(m[1]);
    const out = stripCodeforcesHtml(m[2]);
    if (inp || out) examples.push(`Input:\n${inp}\n\nOutput:\n${out}`);
  }

  return {
    timeLimit: timeMatch ? stripCodeforcesHtml(timeMatch[1]) : null,
    memoryLimit: memMatch ? stripCodeforcesHtml(memMatch[1]) : null,
    statement: stripCodeforcesHtml(rawBody).slice(0, 1200),
    inputSpec: inputMatch ? stripCodeforcesHtml(inputMatch[1]).slice(0, 500) : null,
    outputSpec: outputMatch ? stripCodeforcesHtml(outputMatch[1]).slice(0, 500) : null,
    examples,
  };
}

export const getCodeforcesProblemDetails = createServerFn({ method: "GET" })
  .validator((input: { contestId: number; index: string }) =>
    z.object({ contestId: z.number().int().positive(), index: z.string().min(1).max(6) }).parse(input),
  )
  .handler(async ({ data }): Promise<CodeforcesProblemDetail | null> => {
    const ua =
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
    const idx = data.index.toUpperCase();
    try {
      const [metaRes, pageRes] = await Promise.all([
        fetch(
          `https://codeforces.com/api/contest.standings?contestId=${data.contestId}&from=1&count=1`,
          { headers: { "User-Agent": ua, Accept: "application/json" } },
        ).catch(() => null),
        fetch(`https://codeforces.com/contest/${data.contestId}/problem/${encodeURIComponent(idx)}`, {
          headers: { "User-Agent": ua, "Accept-Language": "en-US,en;q=0.9" },
        }).catch(() => null),
      ]);

      let name = `${idx}`;
      let contestName: string | null = null;
      let rating: number | null = null;
      let tags: string[] = [];

      if (metaRes?.ok) {
        const json = (await metaRes.json()) as {
          status?: string;
          result?: {
            contest?: { name?: string };
            problems?: Array<{ index: string; name: string; rating?: number; tags?: string[] }>;
          };
        };
        if (json.status === "OK" && json.result) {
          contestName = json.result.contest?.name ?? null;
          const prob = json.result.problems?.find((p) => p.index.toUpperCase() === idx);
          if (prob) {
            name = prob.name;
            rating = prob.rating ?? null;
            tags = prob.tags ?? [];
          }
        }
      }

      let html = pageRes?.ok ? await pageRes.text() : "";
      let parsed = html ? parseCodeforcesHtml(html) : null;
      if (!parsed) {
        const proxied = await fetch(
          `https://r.jina.ai/http://codeforces.com/contest/${data.contestId}/problem/${encodeURIComponent(idx)}`,
          { headers: { "User-Agent": ua, "x-respond-with": "html" } },
        ).catch(() => null);
        if (proxied?.ok) {
          html = await proxied.text();
          parsed = parseCodeforcesHtml(html);
        }
      }

      return {
        contestId: data.contestId,
        index: idx,
        name,
        contestName,
        rating,
        tags,
        timeLimit: parsed?.timeLimit ?? null,
        memoryLimit: parsed?.memoryLimit ?? null,
        statement: parsed?.statement ?? "",
        inputSpec: parsed?.inputSpec ?? null,
        outputSpec: parsed?.outputSpec ?? null,
        examples: parsed?.examples ?? [],
      };
    } catch {
      return null;
    }
  });

