import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import {
  getCoderAccounts,
  syncPlatform,
  type AccountsRow,
} from "@/lib/coding-sync.functions";
import { getGitHubOAuthToken } from "@/lib/auth-session";

const POLL_INTERVAL_MS = 2500;
const POLL_TIMEOUT_MS = 30_000;

const SURFACE =
  "rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]";

type Platform = "leetcode" | "codeforces" | "github";
const PLATFORMS: { id: Platform; label: string }[] = [
  { id: "leetcode", label: "LeetCode" },
  { id: "codeforces", label: "Codeforces" },
  { id: "github", label: "GitHub" },
];

type Props = { userId: string };

export function SyncStatusPanel({ userId }: Props) {
  const qc = useQueryClient();
  const accountsFn = useServerFn(getCoderAccounts);
  const syncFn = useServerFn(syncPlatform);

  // Platforms we're actively polling for post-retry updates.
  const [pending, setPending] = useState<Record<Platform, number>>(
    {} as Record<Platform, number>,
  );
  const baselinesRef = useRef<Partial<Record<Platform, string | null>>>({});
  const isPolling = Object.keys(pending).length > 0;

  const accountsQuery = useQuery({
    queryKey: ["coder", "accounts", userId],
    queryFn: () => accountsFn() as Promise<AccountsRow>,
    refetchInterval: isPolling ? POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: false,
  });

  const [busy, setBusy] = useState<Platform | null>(null);

  // When accounts data or time changes, resolve/expire any pending polls.
  useEffect(() => {
    if (!isPolling) return;
    const data = accountsQuery.data;
    const now = Date.now();
    const nextPending: Record<Platform, number> = { ...pending };
    let changed = false;
    (Object.keys(pending) as Platform[]).forEach((p) => {
      const startedAt = pending[p];
      const baseline = baselinesRef.current[p] ?? null;
      const current = data?.last_sync_status?.[p]?.at ?? null;
      const advanced = current && current !== baseline;
      const expired = now - startedAt > POLL_TIMEOUT_MS;
      if (advanced || expired) {
        delete nextPending[p];
        changed = true;
        if (advanced) {
          qc.invalidateQueries({ queryKey: ["coder"] });
        }
      }
    });
    if (changed) setPending(nextPending);
    // Force a periodic re-tick even if data reference is stable.
    if (isPolling && !changed) {
      const t = setTimeout(() => setPending((p) => ({ ...p })), POLL_INTERVAL_MS);
      return () => clearTimeout(t);
    }
  }, [accountsQuery.dataUpdatedAt, isPolling]); // eslint-disable-line react-hooks/exhaustive-deps

  const retry = useMutation({
    mutationFn: async (platform: Platform) => {
      setBusy(platform);
      // Capture baseline timestamp before firing sync.
      const currentAt =
        accountsQuery.data?.last_sync_status?.[platform]?.at ?? null;
      baselinesRef.current[platform] = currentAt;
      const githubToken = platform === "github" ? await getGitHubOAuthToken() : undefined;
      return (await syncFn({ data: { platform, githubToken } })) as {
        ok: boolean;
        error?: string;
        platform: Platform;
      };
    },
    onSuccess: (res, platform) => {
      if (res.ok) {
        toast.success(`${labelFor(platform)} synced`, {
          id: `retry-${platform}`,
          description: "Refreshing badge progress…",
          icon: <CheckCircle2 className="h-4 w-4" />,
        });
      } else {
        toast.error(`${labelFor(platform)} still failing`, {
          id: `retry-${platform}`,
          description: res.error ?? "Unknown error",
          icon: <AlertTriangle className="h-4 w-4" />,
        });
      }
      qc.invalidateQueries({ queryKey: ["coder"] });
      // Kick off polling until the account row reflects a new timestamp.
      setPending((prev) => ({ ...prev, [platform]: Date.now() }));
    },
    onError: (err, platform) => {
      toast.error(`${labelFor(platform)} retry failed`, {
        id: `retry-${platform}`,
        description: err instanceof Error ? err.message : String(err),
        icon: <AlertTriangle className="h-4 w-4" />,
      });
    },
    onSettled: () => setBusy(null),
  });

  const acc = accountsQuery.data;
  if (accountsQuery.isLoading || !acc) return null;

  const handleFor = (p: Platform) =>
    p === "leetcode"
      ? acc.leetcode_handle
      : p === "codeforces"
        ? acc.codeforces_handle
        : acc.github_handle;

  const rows = PLATFORMS.filter((p) => !!handleFor(p.id)).map((p) => {
    const status = acc.last_sync_status?.[p.id];
    const state: "ok" | "failed" | "pending" = !status
      ? "pending"
      : status.ok
        ? "ok"
        : "failed";
    return {
      ...p,
      state,
      error: status?.error,
      at: status?.at ?? null,
      handle: handleFor(p.id)!,
    };
  });

  const failed = rows.filter((r) => r.state === "failed");

  if (rows.length === 0) return null;

  return (
    <div
      className={`${SURFACE} p-4`}
      data-testid="sync-status-panel"
      aria-live="polite"
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h4 className="font-display text-sm font-extrabold text-[#0b1220]">
            Sync Status
          </h4>
          <p className="text-[11px] text-slate-500">
            {failed.length > 0
              ? `${failed.length} platform${failed.length === 1 ? "" : "s"} failing — retry to refresh badges.`
              : "All linked platforms are up to date."}
          </p>
        </div>
        {failed.length > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-rose-700">
            <AlertTriangle className="h-3 w-3" /> {failed.length} error
          </span>
        )}
      </div>

      <ul className="space-y-2">
        {rows.map((r) => {
          const isBusy = busy === r.id;
          const isPollingRow = pending[r.id] !== undefined;
          const showSpinner = isBusy || isPollingRow;
          const tone =
            r.state === "ok"
              ? "border-emerald-200 bg-emerald-50/60"
              : r.state === "failed"
                ? "border-rose-200 bg-rose-50/60"
                : "border-slate-200 bg-white";
          const icon =
            r.state === "ok" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : r.state === "failed" ? (
              <AlertTriangle className="h-4 w-4 text-rose-600" />
            ) : (
              <RefreshCw className="h-4 w-4 text-slate-500" />
            );
          const statusLabel =
            r.state === "ok"
              ? "Synced"
              : r.state === "failed"
                ? "Failed"
                : "Never synced";
          return (
            <li
              key={r.id}
              className={`flex items-center gap-3 rounded-xl border p-3 ${tone}`}
            >
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white ring-1 ring-slate-200">
                {icon}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <p className="truncate font-display text-sm font-bold text-[#0b1220]">
                    {r.label}
                  </p>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    {statusLabel}
                  </span>
                  {r.at && (
                    <span
                      className={`text-[10px] font-medium ${r.state === "failed" ? "text-rose-600" : "text-slate-500"}`}
                      title={new Date(r.at).toLocaleString()}
                    >
                      · {formatRelative(r.at)}
                    </span>
                  )}
                </div>
                {r.state === "failed" && r.error ? (
                  <p
                    className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-rose-700"
                    title={r.error}
                  >
                    {r.error}
                  </p>
                ) : (
                  <p className="truncate text-[11px] text-slate-600" title={r.handle}>
                    @{r.handle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => retry.mutate(r.id)}
                disabled={showSpinner}
                aria-label={`Retry ${r.label} sync`}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                  r.state === "failed"
                    ? "bg-[#0b1220] text-white shadow-[0_10px_24px_-14px_rgba(11,18,32,0.7)] hover:-translate-y-0.5"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                {showSpinner ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {isBusy
                  ? "Syncing"
                  : isPollingRow
                    ? "Refreshing"
                    : r.state === "failed"
                      ? "Retry"
                      : "Sync"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function labelFor(p: Platform): string {
  return PLATFORMS.find((x) => x.id === p)?.label ?? p;
}

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const diff = Date.now() - then;
  if (diff < 0) return "just now";
  const s = Math.floor(diff / 1000);
  if (s < 45) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}
