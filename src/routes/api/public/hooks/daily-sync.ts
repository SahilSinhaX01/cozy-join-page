import { createFileRoute } from "@tanstack/react-router";

// Background sync endpoint invoked by pg_cron once per day.
// - Authenticated via the Lovable Cloud publishable/anon key `apikey` header
// - Iterates every user with at least one linked handle whose last sync is
//   older than MIN_INTERVAL_HOURS (or never synced)
// - Processes users sequentially with a short delay to respect the external
//   platform rate limits (LeetCode / Codeforces / GitHub)
// - Caps work per invocation so a single cron run stays well under the
//   serverless request budget; remaining users are picked up on the next run

const MIN_INTERVAL_HOURS = 20;
const MAX_USERS_PER_RUN = 25;
const DELAY_BETWEEN_USERS_MS = 1500;

export const Route = createFileRoute("/api/public/hooks/daily-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = request.headers.get("apikey") ?? request.headers.get("x-api-key");
        const expected = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
        if (!expected || apiKey !== expected) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { syncUserAccounts } = await import("@/lib/sync-user.server");

        const cutoff = new Date(Date.now() - MIN_INTERVAL_HOURS * 60 * 60 * 1000).toISOString();

        // Users with at least one linked handle AND (never synced OR synced before cutoff)
        const { data: due, error } = await supabaseAdmin
          .from("coder_accounts")
          .select("user_id, leetcode_handle, codeforces_handle, github_handle, last_synced_at")
          .or("leetcode_handle.not.is.null,codeforces_handle.not.is.null,github_handle.not.is.null")
          .or(`last_synced_at.is.null,last_synced_at.lt.${cutoff}`)
          .order("last_synced_at", { ascending: true, nullsFirst: true })
          .limit(MAX_USERS_PER_RUN);

        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        const users = due ?? [];
        let succeeded = 0;
        let failed = 0;
        const results: Array<{ user_id: string; ok: boolean; error?: string }> = [];

        for (let i = 0; i < users.length; i++) {
          const u = users[i];
          try {
            await syncUserAccounts(supabaseAdmin, {
              user_id: u.user_id,
              leetcode_handle: u.leetcode_handle,
              codeforces_handle: u.codeforces_handle,
              github_handle: u.github_handle,
            });
            succeeded++;
            results.push({ user_id: u.user_id, ok: true });
          } catch (e) {
            failed++;
            results.push({ user_id: u.user_id, ok: false, error: e instanceof Error ? e.message : String(e) });
          }
          // Space out external API calls between users
          if (i < users.length - 1) {
            await new Promise((r) => setTimeout(r, DELAY_BETWEEN_USERS_MS));
          }
        }

        return new Response(
          JSON.stringify({
            ok: true,
            processed: users.length,
            succeeded,
            failed,
            remaining_hint: users.length === MAX_USERS_PER_RUN ? "more users may be due; next cron tick will continue" : "none",
            results,
          }),
          { headers: { "Content-Type": "application/json" } },
        );
      },
    },
  },
});
