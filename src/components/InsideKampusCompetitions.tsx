import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, GraduationCap, Globe, Users } from "lucide-react";
import { useMemo } from "react";
import { fetchInsideKampusCompetitions, type InsideKampusCompetition } from "@/lib/insidekampus.functions";

export function InsideKampusCompetitions({
  search,
  category,
  mode,
}: {
  search: string;
  category: string;
  mode: string;
}) {
  const fn = useServerFn(fetchInsideKampusCompetitions);
  const query = useQuery({
    queryKey: ["insidekampus"],
    queryFn: () => fn({ data: { perPage: 20 } }) as Promise<InsideKampusCompetition[]>,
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
          o.organization.toLowerCase().includes(term) ||
          o.categories.some((c) => c.toLowerCase().includes(term)),
      );
    }
    // InsideKampus competitions are usually online
    if (mode === "In-person") {
      return []; // None are explicitly in-person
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
            <GraduationCap className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <h3 className="font-display text-base font-black tracking-tight">
              Live from InsideKampus
            </h3>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {query.isLoading
                ? "Loading…"
                : query.isError
                  ? "Failed to load"
                  : `${filtered.length} competition${filtered.length === 1 ? "" : "s"}`}
            </p>
          </div>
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
          Couldn't reach InsideKampus.{" "}
          <button onClick={() => query.refetch()} className="font-semibold underline">
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No InsideKampus competitions match your search.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((o) => (
            <InsideKampusCard key={o.id} o={o} />
          ))}
        </div>
      )}
    </section>
  );
}

function InsideKampusCard({ o }: { o: InsideKampusCompetition }) {
  const cleanDescription = useMemo(() => {
    if (!o.description) return "";
    return o.description
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }, [o.description]);

  return (
    <a
      href={o.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex gap-4 overflow-hidden rounded-3xl border border-slate-200/50 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      {o.thumbnail ? (
        <img
          src={o.thumbnail}
          alt=""
          loading="lazy"
          className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200/70"
        />
      ) : (
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <GraduationCap className="h-6 w-6" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700">
            InsideKampus
          </span>
          {o.categories.slice(0, 2).map((c) => (
            <span
              key={c}
              className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600"
            >
              {c}
            </span>
          ))}
        </div>
        <h4 className="mt-1.5 line-clamp-2 font-display text-sm font-black leading-snug tracking-tight text-[#0b1220]">
          {o.title}
        </h4>
        <p className="mt-0.5 truncate text-[11px] text-slate-500">by {o.organization || "—"}</p>

        {cleanDescription && (
          <p className="mt-1 line-clamp-1 text-[11px] font-medium text-slate-400">
            {cleanDescription}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Globe className="h-3 w-3 text-slate-500" />
            Online
          </span>
          {o.noOfParticipants > 0 && (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3 text-slate-500" />
              {o.noOfParticipants.toLocaleString()}
            </span>
          )}
        </div>
      </div>
      <ExternalLink className="absolute right-3 top-3 h-3.5 w-3.5 text-slate-300 transition group-hover:text-[#0b1220]" />
    </a>
  );
}
