# Multi-Platform Coding Tracker

Turn GitFit into a unified tracker where users link their **LeetCode**, **Codeforces**, and **GitHub** usernames and see all their coding activity in one place. Public APIs only, no OAuth, manual "Sync Now" refresh.

## What you'll be able to do

- Link/unlink your LC, CF, and GitHub handles from the Profile page
- Tap **Sync Now** to pull fresh data from all three platforms
- See on Dashboard / Insights / Goals / Badges / Profile:
  - **Problem counts** by difficulty (LC Easy/Med/Hard, CF by rating bucket)
  - **Recent submissions feed** — unified timeline across all 3 platforms
  - **Daily streak & combined heatmap** (LC submissions + CF submissions + GitHub commits)
  - **Contest history & ratings** (CF rating graph, LC contest rank, GitHub PR/commit activity)
  - **Aggregate stats**: total solved, total contests, current streak, longest streak, XP
  - **Per-platform breakdown cards** on Profile (already exist — will be wired to live data)
  - **Language/tag distribution** (from LC tags + CF problem tags)
  - **Last sync timestamp** + stale indicator

## Data sources (all public, no keys)

- **LeetCode**: `leetcode.com/graphql` — user profile, submission calendar, recent AC, contest ranking, tag counts
- **Codeforces**: `codeforces.com/api/user.info`, `user.status`, `user.rating` — rating, submissions, contests
- **GitHub**: `api.github.com/users/{u}`, `/users/{u}/events` + contributions via GraphQL scrape — commits, PRs, contribution calendar

## Architecture

```text
Profile → [Link accounts modal] → save handles to `coder_accounts` table
                                        ↓
Sync Now button → server fn `syncAllPlatforms({userId})`
                                        ↓
        ┌───────────────┼───────────────┐
    fetchLeetCode   fetchCodeforces   fetchGitHub   (parallel, server-side)
        └───────────────┼───────────────┘
                                        ↓
              upsert into `platform_stats`, `submissions`, `contests`, `daily_activity`
                                        ↓
   TanStack Query invalidates → Dashboard/Insights/Goals/Badges/Profile refresh
```

## Database (new tables, all RLS-scoped to `auth.uid()`)

- `coder_accounts` — `user_id`, `leetcode_handle`, `codeforces_handle`, `github_handle`, `last_synced_at`
- `platform_stats` — per (user, platform): total solved, easy/med/hard, rating, contests, streak, raw JSON
- `submissions` — unified: platform, problem_title, difficulty, url, verdict, solved_at, tags
- `contests` — platform, name, rank, rating_change, participated_at
- `daily_activity` — user_id, date, lc_count, cf_count, gh_count (for heatmap)

## Implementation steps

1. **DB migration**: create the 5 tables above with GRANTs + RLS.
2. **Server functions** (`src/lib/coding-sync.functions.ts`) using `requireSupabaseAuth`:
   - `getCoderAccounts()` — read linked handles + last sync
   - `saveCoderAccounts({leetcode, codeforces, github})` — upsert handles
   - `syncAllPlatforms()` — fetches all 3 in parallel, upserts stats/submissions/contests/activity, returns summary
   - `getUnifiedStats()` — aggregate for dashboard
   - `getRecentSubmissions({limit})` — merged timeline
   - `getHeatmap({days})` — daily activity
   - `getContestHistory()` — combined contest timeline
3. **Server-only fetchers** (`src/lib/platforms/*.server.ts`):
   - `leetcode.server.ts` — GraphQL query for profile + calendar + recent AC + contests
   - `codeforces.server.ts` — REST calls for user.info/status/rating
   - `github.server.ts` — REST for user + events + contribution graph
4. **Link Accounts modal** (`src/components/LinkAccountsModal.tsx`) — 3 inputs with validation + "Verify" ping per platform.
5. **Wire pages** to live data (replace mock arrays with `useSuspenseQuery`):
   - Profile: portfolio cards + skill mastery + hero stats
   - Dashboard: hero streak + stat grid + recent activity
   - Insights: charts + platform progress + contest ratings
   - Goals: streak + daily quests derived from today's activity
   - Badges: unlock progress from real totals
6. **Sync Now button** in top bar (Profile) + last-synced chip. Toast on success/error per platform.
7. **Empty states** when no accounts linked → prompt to open Link modal.

## Technical notes

- All external HTTP fetches happen in `.server.ts` files invoked from `createServerFn` handlers — never from the browser (CORS + rate limits).
- Per-platform fetch wrapped in try/catch; one platform failing doesn't fail the whole sync — return `{leetcode: 'ok'|'error', codeforces: ..., github: ...}`.
- Rate-limit protection: server-side check `last_synced_at` — reject if <60s ago.
- Zod validation on all handle inputs (alphanumeric + `-_`, max 40 chars).
- TanStack Query keys: `['coder', 'stats', userId]`, `['coder', 'submissions', userId]`, etc. Invalidate all `['coder']` on sync success.

## Out of scope (for this pass)

- OAuth (would need per-platform provider setup)
- Background/scheduled sync (you chose manual)
- Private LeetCode submissions (public API only exposes accepted ones)
- Editorial/solution content
