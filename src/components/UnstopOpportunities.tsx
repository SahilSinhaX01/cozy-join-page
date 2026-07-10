import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Flame, Globe, MapPin, Trophy, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { fetchUnstopOpportunities, type UnstopOpportunity } from "@/lib/unstop.functions";

const TABS: { key: "hackathons" | "competitions"; label: string }[] = [
  { key: "hackathons", label: "Hackathons" },
  { key: "competitions", label: "Competitions" },
];

export function UnstopOpportunities({
  search,
  category,
  mode,
}: {
  search: string;
  category: string;
  mode: string;
}) {
  const fn = useServerFn(fetchUnstopOpportunities);
  const [type, setType] = useState<"hackathons" | "competitions">("hackathons");

  useEffect(() => {
    if (category === "Hackathon") {
      setType("hackathons");
    } else if (category === "Contest") {
      setType("competitions");
    }
  }, [category]);
  const query = useQuery({
    queryKey: ["unstop", type],
    queryFn: () => fn({ data: { type, perPage: 20 } }) as Promise<UnstopOpportunity[]>,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const items = query.data ?? [];
  const filtered = useMemo(() => {
    let list = items;
    const term = search.trim().toLowerCase();
    if (term) {
      list = list.filter(
        (o) =>
          o.title.toLowerCase().includes(term) ||
          o.organization.toLowerCase().includes(term),
      );
    }
    if (mode !== "All") {
      list = list.filter((o) => {
        const isOnline = o.region.toLowerCase() === "online";
        return mode === "Online" ? isOnline : !isOnline;
      });
    }
    return list;
  }, [items, search, mode]);

  if (category !== "All" && category !== "Hackathon" && category !== "Contest") {
    return null;
  }

  return (
    <section className="space-y-4 rounded-3xl border border-slate-200/60 bg-slate-100/80 p-6 shadow-xs transition-all duration-300 hover:shadow-sm">
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/70 bg-white text-slate-700 shadow-xs">
            <Flame className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <h3 className="font-display text-base font-black tracking-tight">
              Live from Unstop
            </h3>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {query.isLoading
                ? "Loading…"
                : query.isError
                  ? "Failed to load"
                  : `${filtered.length} open`}
            </p>
          </div>
        </div>
        {category === "All" && (
          <div className="flex items-center gap-1 rounded-full border border-slate-200/70 bg-white p-0.5 shadow-xs">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setType(t.key)}
                className={
                  type === t.key
                    ? "rounded-full bg-slate-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white"
                    : "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 hover:text-[#0b1220]"
                }
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {query.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-3xl border border-slate-200/70 bg-white" />
          ))}
        </div>
      ) : query.isError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Couldn't reach Unstop.{" "}
          <button onClick={() => query.refetch()} className="font-semibold underline">
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No Unstop {type} match your search.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((o) => (
            <UnstopCard key={o.id} o={o} />
          ))}
        </div>
      )}
    </section>
  );
}

function UnstopCard({ o }: { o: UnstopOpportunity }) {
  const image = o.thumbnail || o.organizationLogo;
  return (
    <a
      href={o.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex gap-4 overflow-hidden rounded-3xl border border-slate-200/50 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      {image ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200/70"
        />
      ) : (
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <Flame className="h-6 w-6" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-orange-700">
            Unstop
          </span>
          {o.registrationOpen && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              Open
            </span>
          )}
        </div>
        <h4 className="mt-1.5 line-clamp-2 font-display text-sm font-black leading-snug tracking-tight text-[#0b1220]">
          {o.title}
        </h4>
        <p className="mt-0.5 truncate text-[11px] text-slate-500">by {o.organization || "—"}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1">
            {o.region === "online" ? (
              <Globe className="h-3 w-3 text-slate-500" />
            ) : (
              <MapPin className="h-3 w-3 text-slate-500" />
            )}
            {o.region === "online" ? "Online" : o.region}
          </span>
          {o.prizeText && (
            <span className="inline-flex items-center gap-1">
              <Trophy className="h-3 w-3 text-amber-500" />
              {o.prizeText}
            </span>
          )}
          {o.registrations > 0 && (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3 text-slate-500" />
              {o.registrations.toLocaleString()}
            </span>
          )}
        </div>
        {o.daysLeftText && (
          <p className="mt-1 truncate text-[11px] font-semibold text-slate-500">
            {o.daysLeftText}
          </p>
        )}
      </div>
      <ExternalLink className="absolute right-3 top-3 h-3.5 w-3.5 text-slate-300 transition group-hover:text-[#0b1220]" />
    </a>
  );
}
