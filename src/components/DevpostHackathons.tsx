import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Globe, MapPin, Sparkles, Trophy, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { fetchDevpostHackathons, type DevpostHackathon } from "@/lib/devpost.functions";

const STATUS_TABS: { key: "open" | "upcoming"; label: string }[] = [
  { key: "open", label: "Open now" },
  { key: "upcoming", label: "Upcoming" },
];

export function DevpostHackathons({
  search,
  category,
  mode,
}: {
  search: string;
  category: string;
  mode: string;
}) {
  const fn = useServerFn(fetchDevpostHackathons);
  const [status, setStatus] = useState<"open" | "upcoming">("open");
  const query = useQuery({
    queryKey: ["devpost", status],
    queryFn: () => fn({ data: { status, perPage: 24 } }) as Promise<DevpostHackathon[]>,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const items = query.data ?? [];
  const filtered = useMemo(() => {
    let list = items;
    const term = search.trim().toLowerCase();
    if (term) {
      list = list.filter(
        (h) =>
          h.title.toLowerCase().includes(term) ||
          h.organization.toLowerCase().includes(term) ||
          h.themes.some((t) => t.toLowerCase().includes(term)),
      );
    }
    if (mode !== "All") {
      list = list.filter((h) => {
        const isOnline =
          h.location.toLowerCase().includes("online") ||
          h.location.toLowerCase().includes("virtual");
        return mode === "Online" ? isOnline : !isOnline;
      });
    }
    return list;
  }, [items, search, mode]);

  if (category !== "All" && category !== "Hackathon") {
    return null;
  }

  return (
    <section className="space-y-4 rounded-3xl border border-slate-200/60 bg-slate-100/80 p-6 shadow-xs transition-all duration-300 hover:shadow-sm">
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/70 bg-white text-slate-700 shadow-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <h3 className="font-display text-base font-black tracking-tight">
              Live from Devpost
            </h3>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {query.isLoading
                ? "Loading…"
                : query.isError
                  ? "Failed to load"
                  : `${filtered.length} hackathon${filtered.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-slate-200/70 bg-white p-0.5 shadow-xs">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setStatus(t.key)}
              className={
                status === t.key
                  ? "rounded-full bg-slate-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white"
                  : "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 hover:text-[#0b1220]"
              }
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {query.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-3xl border border-slate-200/70 bg-white"
            />
          ))}
        </div>
      ) : query.isError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Couldn't reach Devpost. <button onClick={() => query.refetch()} className="font-semibold underline">Retry</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No Devpost hackathons match your search.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((h) => (
            <DevpostCard key={h.id} h={h} />
          ))}
        </div>
      )}
    </section>
  );
}

function DevpostCard({ h }: { h: DevpostHackathon }) {
  return (
    <a
      href={h.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex gap-4 overflow-hidden rounded-3xl border border-slate-200/50 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      {h.thumbnailUrl ? (
        <img
          src={h.thumbnailUrl}
          alt=""
          loading="lazy"
          className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200/70"
        />
      ) : (
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <Sparkles className="h-6 w-6" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-fuchsia-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-fuchsia-700">
            Devpost
          </span>
          {h.featured && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700">
              Featured
            </span>
          )}
          {h.inviteOnly && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
              Invite only
            </span>
          )}
        </div>
        <h4 className="mt-1.5 line-clamp-2 font-display text-sm font-black leading-snug tracking-tight text-[#0b1220]">
          {h.title}
        </h4>
        <p className="mt-0.5 truncate text-[11px] text-slate-500">
          by {h.organization || "—"}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1">
            {h.locationIcon === "map-marker" ? (
              <MapPin className="h-3 w-3 text-slate-500" />
            ) : (
              <Globe className="h-3 w-3 text-slate-500" />
            )}
            {h.location}
          </span>
          {h.prizeAmount && (
            <span className="inline-flex items-center gap-1">
              <Trophy className="h-3 w-3 text-amber-500" />${h.prizeAmount}
            </span>
          )}
          {h.registrations > 0 && (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3 text-slate-500" />
              {h.registrations.toLocaleString()}
            </span>
          )}
        </div>
        {(h.timeLeft || h.submissionPeriod) && (
          <p className="mt-1 truncate text-[11px] font-semibold text-slate-500">
            {h.timeLeft || h.submissionPeriod}
          </p>
        )}
      </div>
      <ExternalLink className="absolute right-3 top-3 h-3.5 w-3.5 text-slate-300 transition group-hover:text-[#0b1220]" />
    </a>
  );
}
