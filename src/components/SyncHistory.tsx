import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, ChevronDown, ChevronUp, Clock, History, XCircle } from "lucide-react";
import { useState } from "react";
import { getSyncHistory, type SyncRun } from "@/lib/coding-sync.functions";

const PLATFORM_LABEL: Record<SyncRun["platform"], string> = {
  leetcode: "LeetCode",
  codeforces: "Codeforces",
  github: "GitHub",
};

const PLATFORM_TONE: Record<SyncRun["platform"], string> = {
  leetcode: "bg-amber-50 text-amber-700 ring-amber-200",
  codeforces: "bg-sky-50 text-sky-700 ring-sky-200",
  github: "bg-slate-100 text-slate-700 ring-slate-200",
};

function relTime(iso: string): string {
  const d = Date.now() - new Date(iso).getTime();
  const s = Math.floor(d / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function fmtDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(ms < 10000 ? 2 : 1)}s`;
}

export function SyncHistory({ userId, refreshKey }: { userId: string; refreshKey?: number }) {
  const fn = useServerFn(getSyncHistory);
  const query = useQuery({
    queryKey: ["coder", "sync-history", userId, refreshKey ?? 0],
    queryFn: () => fn() as Promise<SyncRun[]>,
  });
  const [expanded, setExpanded] = useState(false);
  const runs = query.data ?? [];
  const visible = expanded ? runs.slice(0, 20) : runs.slice(0, 5);

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-lg font-extrabold text-[#0b1220]">Sync History</h3>
          {runs.length > 0 && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              {runs.length}
            </span>
          )}
        </div>
        {runs.length > 5 && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {expanded ? "Show less" : "Show all"}
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      <div className="rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
        {query.isLoading ? (
          <div className="p-6 text-center text-sm text-slate-500">Loading history…</div>
        ) : runs.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-8 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <History className="h-5 w-5" />
            </div>
            <p className="font-display text-sm font-extrabold text-[#0b1220]">No sync runs yet</p>
            <p className="text-xs text-slate-500">Tap Sync to fetch your latest platform stats.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((r) => (
              <li key={r.id} className="p-3.5">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      r.ok ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
                    }`}
                  >
                    {r.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ${PLATFORM_TONE[r.platform]}`}
                      >
                        {PLATFORM_LABEL[r.platform]}
                      </span>
                      <span className="truncate font-mono text-xs text-slate-500">@{r.handle}</span>
                      <span
                        className={`ml-auto text-[11px] font-semibold ${
                          r.ok ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {r.ok ? "Success" : "Failed"}
                      </span>
                    </div>
                    {!r.ok && r.error && (
                      <p className="mt-1 line-clamp-2 rounded-md bg-red-50/70 px-2 py-1 text-[11px] text-red-700">
                        {r.error}
                      </p>
                    )}
                    <div className="mt-1 flex items-center gap-3 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {relTime(r.started_at)}
                      </span>
                      <span>·</span>
                      <span>{fmtDuration(r.duration_ms)}</span>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
