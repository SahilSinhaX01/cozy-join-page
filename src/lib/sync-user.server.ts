import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchLeetCode } from "./platforms/leetcode.server";
import { fetchCodeforces } from "./platforms/codeforces.server";
import { fetchGitHub } from "./platforms/github.server";
import type { PlatformFetchResult } from "./platforms/leetcode.server";

type Platform = "leetcode" | "codeforces" | "github";

export type SyncUserAccount = {
  user_id: string;
  leetcode_handle: string | null;
  codeforces_handle: string | null;
  github_handle: string | null;
};

async function timed(platform: Platform, handle: string, p: Promise<PlatformFetchResult>) {
  const startedAt = new Date().toISOString();
  const t0 = Date.now();
  try {
    const result = await p;
    return { platform, handle, result, startedAt, durationMs: Date.now() - t0 };
  } catch (e) {
    return {
      platform,
      handle,
      result: { ok: false, error: e instanceof Error ? e.message : String(e) } as PlatformFetchResult,
      startedAt,
      durationMs: Date.now() - t0,
    };
  }
}

/**
 * Sync a single user across all their linked platforms. Uses whichever
 * Supabase client is passed in (RLS-scoped for user-triggered syncs, or
 * service-role for background cron runs).
 */
export async function syncUserAccounts(
  supabase: SupabaseClient,
  acc: SyncUserAccount,
): Promise<{ status: Record<string, { ok: boolean; error?: string }> }> {
  const { user_id: userId } = acc;

  const jobs = [
    acc.leetcode_handle ? timed("leetcode", acc.leetcode_handle, fetchLeetCode(acc.leetcode_handle)) : null,
    acc.codeforces_handle ? timed("codeforces", acc.codeforces_handle, fetchCodeforces(acc.codeforces_handle)) : null,
    acc.github_handle ? timed("github", acc.github_handle, fetchGitHub(acc.github_handle)) : null,
  ].filter(Boolean) as Array<ReturnType<typeof timed>>;

  const results = await Promise.all(jobs);
  const status: Record<string, { ok: boolean; error?: string; at: string }> = {};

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

  const dailyMap = new Map<string, { leetcode: number; codeforces: number; github: number }>();

  for (const { platform, handle, result } of results) {
    status[platform] = { ok: result.ok, error: result.error, at: new Date().toISOString() };
    if (!result.ok || !result.stats) continue;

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
    for (let i = 0; i < rows.length; i += 500) {
      await supabase.from("daily_activity").upsert(rows.slice(i, i + 500), { onConflict: "user_id,day" });
    }
  }

  await supabase
    .from("coder_accounts")
    .update({ last_synced_at: new Date().toISOString(), last_sync_status: status })
    .eq("user_id", userId);

  return { status };
}
