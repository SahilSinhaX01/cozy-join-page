import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, useSyncExternalStore } from "react";
import { z } from "zod";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import {
  ArrowLeft,
  ArrowUpDown,
  Bell,
  Bolt,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Filter,
  Globe,
  Heart,
  MapPin,
  Search,
  Sliders,
  Sparkles,
  Star,
  Tags,
  Trophy,
  X,
} from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { DevpostHackathons } from "@/components/DevpostHackathons";
import { UnstopOpportunities } from "@/components/UnstopOpportunities";
import { InsideKampusCompetitions } from "@/components/InsideKampusCompetitions";
import { PlatformsGrid } from "@/components/PlatformsGrid";
import { PreferencesModal } from "@/components/PreferencesModal";
import { EVENTS, type CodingEvent, type EventCategory } from "@/lib/events-data";
import { listFavorites, subscribeFavorites } from "@/lib/event-favorites";
import { FavoriteToggleButton } from "@/components/EventFavoriteControls";
import { AddToCalendarButton } from "@/components/AddToCalendarButton";
import { parseEventStart } from "@/lib/event-ics";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  cat: fallback(z.string(), "All").default("All"),
  mode: fallback(z.string(), "All").default("All"),
  difficulty: fallback(z.string(), "All").default("All"),
  from: fallback(z.string(), "").default(""),
  to: fallback(z.string(), "").default(""),
  prize: fallback(z.string(), "All").default("All"),
  duration: fallback(z.string(), "All").default("All"),
  theme: fallback(z.string(), "All").default("All"),
  sort: fallback(z.string(), "featured").default("featured"),
  saved: fallback(z.string(), "off").default("off"),
});

export const Route = createFileRoute("/_authenticated/events")({
  head: () => ({
    meta: [
      { title: "Upcoming Hackathons & Coding Events — GitFit" },
      {
        name: "description",
        content:
          "Discover upcoming hackathons, coding contests, and tech competitions across LeetCode, Codeforces, MLH, Devpost, Kaggle and more.",
      },
    ],
  }),
  validateSearch: zodValidator(searchSchema),
  component: EventsPage,
});

const CATEGORIES: (EventCategory | "All")[] = [
  "All",
  "Hackathon",
  "Contest",
  "Conference",
  "Bootcamp",
];
const MODES = ["All", "Online", "In-person", "Hybrid"] as const;
const DIFFICULTIES = ["All", "Beginner", "Intermediate", "Advanced"] as const;
const PRIZES = [
  { key: "All", label: "Any" },
  { key: "Free", label: "Free / None" },
  { key: "Any", label: "Has prize" },
  { key: "1k", label: "$1k+" },
  { key: "10k", label: "$10k+" },
  { key: "100k", label: "$100k+" },
] as const;
const DURATIONS = [
  { key: "All", label: "Any" },
  { key: "Sprint", label: "≤ 24h Sprint" },
  { key: "Weekend", label: "24–72h Weekend" },
  { key: "Extended", label: "> 72h Extended" },
  { key: "Ongoing", label: "Ongoing / Rolling" },
] as const;
const THEMES = [
  { key: "All", label: "All", match: [] as string[] },
  { key: "ai", label: "AI / ML", match: ["ai", "ml", "machine learning", "data science", "data"] },
  { key: "web3", label: "Web3", match: ["web3", "blockchain", "crypto", "eth"] },
  { key: "dsa", label: "DSA / CP", match: ["algorithm", "dsa", "competitive", "rated", "div"] },
  { key: "web", label: "Web / DevTools", match: ["web", "devtools", "frontend", "backend"] },
  { key: "cloud", label: "Cloud / K8s", match: ["cloud", "k8s", "kubernetes", "cncf"] },
  { key: "oss", label: "Open Source", match: ["oss", "open source", "opensource"] },
  { key: "student", label: "Student", match: ["student", "collegiate", "university", "school"] },
  { key: "mobile", label: "Mobile / iOS", match: ["ios", "swift", "mobile", "android"] },
] as const;
const SORTS = [
  { key: "featured", label: "Featured" },
  { key: "prize", label: "Prize $" },
  { key: "az", label: "A–Z" },
  { key: "latest", label: "Soonest" },
] as const;

function parsePrizeUsd(prize?: string): number {
  if (!prize) return 0;
  const s = prize.toLowerCase().replace(/,/g, "").replace(/\s/g, "");
  const m = s.match(/(?:\$|usd|inr|₹)?([\d.]+)([klmb]?)(\+)?/);
  if (!m) return 0;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n)) return 0;
  const mult =
    m[2] === "k" ? 1_000 : m[2] === "l" ? 100_000 : m[2] === "m" ? 1_000_000 : m[2] === "b" ? 1_000_000_000 : 1;
  const inr = s.includes("₹") || s.includes("inr") || s.includes("lakh") || m[2] === "l";
  return n * mult * (inr ? 0.012 : 1);
}

function matchPrize(e: CodingEvent, key: string): boolean {
  const usd = parsePrizeUsd(e.prize);
  if (key === "All") return true;
  if (key === "Free") return !e.prize || usd < 50;
  if (key === "Any") return usd > 0;
  if (key === "1k") return usd >= 1_000;
  if (key === "10k") return usd >= 10_000;
  if (key === "100k") return usd >= 100_000;
  return true;
}

function classifyDuration(e: CodingEvent): "Sprint" | "Weekend" | "Extended" | "Ongoing" {
  const hay = ((e.format ?? "") + " " + e.starts).toLowerCase();
  if (/(rolling|every|weekly|monthly|annual|alt\.)/.test(hay)) return "Ongoing";
  const hourMatch = hay.match(/(\d{1,3})\s*(?:h|hours|hour|hr)/);
  if (hourMatch) {
    const h = parseInt(hourMatch[1], 10);
    if (h <= 24) return "Sprint";
    if (h <= 72) return "Weekend";
    return "Extended";
  }
  const dayMatch = hay.match(/(\d{1,2})\s*day/);
  if (dayMatch) {
    const d = parseInt(dayMatch[1], 10);
    if (d <= 1) return "Sprint";
    if (d <= 3) return "Weekend";
    return "Extended";
  }
  if (/(week|month)/.test(hay)) return "Extended";
  return "Ongoing";
}

function matchTheme(e: CodingEvent, key: string): boolean {
  if (key === "All") return true;
  const theme = THEMES.find((t) => t.key === key);
  if (!theme) return true;
  const hay = (
    e.title +
    " " +
    e.tags.join(" ") +
    " " +
    (e.format ?? "") +
    " " +
    (e.description ?? "")
  ).toLowerCase();
  return theme.match.some((m) => hay.includes(m));
}

function inferDifficulty(e: CodingEvent): "Beginner" | "Intermediate" | "Advanced" {
  const hay = (e.tags.join(" ") + " " + (e.eligibility ?? "") + " " + (e.format ?? "")).toLowerCase();
  if (/(beginner|intro|newcomer|first[- ]?time|student|novice)/.test(hay)) return "Beginner";
  if (/(advanced|expert|elite|world final|icpc|hacker cup|grandmaster)/.test(hay)) return "Advanced";
  return "Intermediate";
}

function EventsPage() {
  const { q, cat, mode, difficulty, from, to, prize, duration, theme, sort, saved } =
    Route.useSearch();
  const navigate = Route.useNavigate();
  type SearchState = z.infer<typeof searchSchema>;
  const setSearch = (patch: Partial<SearchState>) =>
    navigate({
      to: ".",
      search: (prev: SearchState) => ({ ...prev, ...patch }),
    });
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);

  const favorites = useSyncExternalStore(
    subscribeFavorites,
    listFavorites,
    () => [],
  );
  const savedIds = new Set(favorites.map((f) => f.eventId));
  const savedEvents = favorites
    .map((f) => EVENTS.find((e) => e.id === f.eventId))
    .filter(Boolean) as CodingEvent[];

  const fromTs = from ? Date.parse(from) : NaN;
  const toTs = to ? Date.parse(to) + 24 * 60 * 60 * 1000 - 1 : NaN;
  const savedOnly = saved === "on";

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = EVENTS.filter((e) => {
      if (cat !== "All" && e.category !== cat) return false;
      if (mode !== "All" && e.mode !== mode) return false;
      if (difficulty !== "All" && inferDifficulty(e) !== difficulty) return false;
      if (!matchPrize(e, prize)) return false;
      if (duration !== "All" && classifyDuration(e) !== duration) return false;
      if (!matchTheme(e, theme)) return false;
      if (savedOnly && !savedIds.has(e.id)) return false;
      if (!Number.isNaN(fromTs) || !Number.isNaN(toTs)) {
        const eventTs = parseEventStart(e.starts).date.getTime();
        if (!Number.isNaN(fromTs) && eventTs < fromTs) return false;
        if (!Number.isNaN(toTs) && eventTs > toTs) return false;
      }
      if (!term) return true;
      return (
        e.title.toLowerCase().includes(term) ||
        e.host.toLowerCase().includes(term) ||
        e.tags.some((t) => t.toLowerCase().includes(term))
      );
    });

    const sorted = [...list];
    if (sort === "prize") {
      sorted.sort((a, b) => parsePrizeUsd(b.prize) - parsePrizeUsd(a.prize));
    } else if (sort === "az") {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sort === "latest") {
      sorted.sort(
        (a, b) => parseEventStart(a.starts).date.getTime() - parseEventStart(b.starts).date.getTime(),
      );
    } else {
      sorted.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    }
    return sorted;
  }, [q, cat, mode, difficulty, prize, duration, theme, sort, savedOnly, savedIds, fromTs, toTs]);

  const featured = filtered.filter((e) => e.featured);
  const rest = filtered.filter((e) => !e.featured);
  const activeCount =
    (cat !== "All" ? 1 : 0) +
    (mode !== "All" ? 1 : 0) +
    (difficulty !== "All" ? 1 : 0) +
    (prize !== "All" ? 1 : 0) +
    (duration !== "All" ? 1 : 0) +
    (theme !== "All" ? 1 : 0) +
    (savedOnly ? 1 : 0) +
    (from ? 1 : 0) +
    (to ? 1 : 0);

  return (
    <div className="relative min-h-dvh overflow-hidden bg-slate-50/50 pb-28 font-body text-[#0b1220]">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full min-h-screen overflow-hidden">
        <div className="absolute -left-[25%] -top-[10%] h-[600px] w-[600px] rounded-full bg-[#BCBBD8]/35 blur-[120px]" />
        <div className="absolute -right-[25%] top-[15%] h-[600px] w-[600px] rounded-full bg-[#BCBBD8]/25 blur-[120px]" />
        <div className="absolute -left-[10%] top-[50%] h-[700px] w-[700px] rounded-full bg-[#BCBBD8]/30 blur-[130px]" />
      </div>

      <nav className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-5 py-3">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              aria-label="Back to dashboard"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-slate-700 shadow-xs transition hover:text-[#0b1220]"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex flex-col leading-tight">
              <h1 className="font-display text-xl font-black tracking-tight text-[#0b1220]">
                Events
              </h1>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                Hackathons · Contests · Conferences
              </span>
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-slate-700 shadow-xs">
            <Bolt className="h-5 w-5" />
          </div>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-[1200px] space-y-6 px-5 pt-5">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-800/60 bg-gradient-to-br from-slate-900 via-slate-900 to-[#0b1220] p-6 text-white shadow-xl shadow-slate-900/20">
          <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:14px_14px]" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-slate-200">
              <Sparkles className="h-3 w-3" /> What's next
            </span>
            <h2 className="mt-3 font-display text-2xl font-black tracking-tight">
              Upcoming hackathons & contests
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-300">
              Curated list of the biggest coding events worldwide — jump into a
              contest, ship a weekend project, or meet the community.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <StatChip label="Events" value={String(filtered.length)} />
              <StatChip
                label="Hackathons"
                value={String(
                  filtered.filter((e) => e.category === "Hackathon").length,
                )}
              />
              <StatChip
                label="Contests"
                value={String(
                  filtered.filter((e) => e.category === "Contest").length,
                )}
              />
            </div>
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setPrefsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white/20 active:scale-[0.98]"
              >
                <Bell className="h-3.5 w-3.5" /> Configure Mobile Alerts
              </button>
            </div>
          </div>
        </section>

        {/* Search + filters */}
        <section className="space-y-3">
          <label className="flex items-center gap-2 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-xs">
            <Search className="h-4 w-4 text-slate-500" />
            <input
              value={q}
              onChange={(e) => setSearch({ q: e.target.value })}
              placeholder="Search hackathons, hosts, tags…"
              className="w-full bg-transparent text-sm text-[#0b1220] placeholder:text-slate-400 focus:outline-none"
            />
            {q && (
              <button
                type="button"
                onClick={() => setSearch({ q: "" })}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>

          <div className="rounded-2xl border border-slate-200/70 bg-white p-3 shadow-xs">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <Filter className="h-3.5 w-3.5" /> Filters
                {activeCount > 0 && (
                  <span className="ml-1 rounded-full bg-slate-900 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    {activeCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSearch({ saved: savedOnly ? "off" : "on" })}
                  className={
                    savedOnly
                      ? "inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white"
                      : "inline-flex items-center gap-1 rounded-full border border-slate-200/70 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 hover:text-[#0b1220]"
                  }
                >
                  <Heart className={"h-3 w-3 " + (savedOnly ? "fill-current" : "")} />
                  Saved
                </button>
                {activeCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSearch({
                        cat: "All",
                        mode: "All",
                        difficulty: "All",
                        prize: "All",
                        duration: "All",
                        theme: "All",
                        saved: "off",
                        from: "",
                        to: "",
                      })
                    }
                    className="text-[11px] font-semibold text-slate-600 underline-offset-2 hover:text-[#0b1220] hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>
            </div>

            <FilterRow label="Category">
              {CATEGORIES.map((c) => (
                <Chip
                  key={c}
                  active={cat === c}
                  onClick={() => setSearch({ cat: c })}
                >
                  {c}
                </Chip>
              ))}
            </FilterRow>

            <FilterRow label="Mode">
              {MODES.map((m) => (
                <Chip key={m} active={mode === m} onClick={() => setSearch({ mode: m })}>
                  {m}
                </Chip>
              ))}
            </FilterRow>

            <FilterRow label={<><ArrowUpDown className="h-3 w-3" /> Sort</>}>
              {SORTS.map((s) => (
                <Chip key={s.key} active={sort === s.key} onClick={() => setSearch({ sort: s.key })}>
                  {s.label}
                </Chip>
              ))}
            </FilterRow>

            <div className="mt-1 flex items-center justify-between border-t border-slate-100 pt-2">
              <button
                type="button"
                onClick={() => setAdvancedOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 hover:bg-slate-100 hover:text-[#0b1220]"
              >
                <Sliders className="h-3 w-3" /> Advanced
                {advancedOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Prize · Duration · Theme · Difficulty · Dates
              </span>
            </div>

            {advancedOpen && (
              <div className="mt-1 space-y-0">
                <FilterRow label={<><Trophy className="h-3 w-3" /> Prize</>}>
                  {PRIZES.map((p) => (
                    <Chip key={p.key} active={prize === p.key} onClick={() => setSearch({ prize: p.key })}>
                      {p.label}
                    </Chip>
                  ))}
                </FilterRow>

                <FilterRow label={<><Clock className="h-3 w-3" /> Duration</>}>
                  {DURATIONS.map((d) => (
                    <Chip key={d.key} active={duration === d.key} onClick={() => setSearch({ duration: d.key })}>
                      {d.label}
                    </Chip>
                  ))}
                </FilterRow>

                <FilterRow label={<><Tags className="h-3 w-3" /> Theme</>}>
                  {THEMES.map((t) => (
                    <Chip key={t.key} active={theme === t.key} onClick={() => setSearch({ theme: t.key })}>
                      {t.label}
                    </Chip>
                  ))}
                </FilterRow>

                <FilterRow label={<><Star className="h-3 w-3" /> Difficulty</>}>
                  {DIFFICULTIES.map((d) => (
                    <Chip key={d} active={difficulty === d} onClick={() => setSearch({ difficulty: d })}>
                      {d}
                    </Chip>
                  ))}
                </FilterRow>

                <FilterRow label={<><Calendar className="h-3 w-3" /> Dates</>}>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={from}
                      max={to || undefined}
                      onChange={(e) => setSearch({ from: e.target.value })}
                      className="rounded-full border border-slate-200/70 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-700 focus:border-slate-900 focus:outline-none"
                    />
                    <span className="text-[11px] font-semibold text-slate-500">→</span>
                    <input
                      type="date"
                      value={to}
                      min={from || undefined}
                      onChange={(e) => setSearch({ to: e.target.value })}
                      className="rounded-full border border-slate-200/70 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-700 focus:border-slate-900 focus:outline-none"
                    />
                    {(from || to) && (
                      <button
                        type="button"
                        onClick={() => setSearch({ from: "", to: "" })}
                        className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Clear dates"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </FilterRow>
              </div>
            )}
          </div>
        </section>

        <DevpostHackathons search={q} category={cat} mode={mode} />

        <UnstopOpportunities search={q} category={cat} mode={mode} />

        <InsideKampusCompetitions search={q} category={cat} mode={mode} />

        <PlatformsGrid />

        {savedEvents.length > 0 && (
          <section className="space-y-4 rounded-3xl border border-slate-200/60 bg-slate-100/80 p-6 shadow-xs transition-all duration-300 hover:shadow-sm">
            <SectionHeader
              icon={<Heart className="h-4 w-4" />}
              title="Saved"
              subtitle={`${savedEvents.length} event${savedEvents.length === 1 ? "" : "s"} you saved`}
            />
            <div className="grid gap-3 md:grid-cols-2">
              {savedEvents.map((e) => (
                <EventCard key={"saved-" + e.id} event={e} />
              ))}
            </div>
          </section>
        )}

        {featured.length > 0 && (
          <section className="space-y-4 rounded-3xl border border-slate-200/60 bg-slate-100/80 p-6 shadow-xs transition-all duration-300 hover:shadow-sm">
            <SectionHeader
              icon={<Trophy className="h-4 w-4" />}
              title="Featured"
              subtitle="Top picks this season"
            />
            <div className="grid gap-3 md:grid-cols-2">
              {featured.map((e) => (
                <EventCard key={e.id} event={e} featured />
              ))}
            </div>
          </section>
        )}

        <section className="space-y-4 rounded-3xl border border-slate-200/60 bg-slate-100/80 p-6 shadow-xs transition-all duration-300 hover:shadow-sm">
          <SectionHeader
            icon={<Calendar className="h-4 w-4" />}
            title={cat === "All" ? "All events" : `${cat}s`}
            subtitle={`${rest.length + (featured.length ? 0 : 0)} listed`}
          />
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No events match your search.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {rest.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          )}
        </section>

        <p className="pt-2 text-center text-[11px] text-slate-500">
          Dates are the recurring cadence — tap a card to open the official
          page for exact schedule & registration.
        </p>
      </main>

      <BottomNav active="home" />
      <PreferencesModal open={prefsOpen} onClose={() => setPrefsOpen(false)} />
    </div>
  );
}

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
      <div className="font-display text-xl font-black">{value}</div>
      <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-300">
        {label}
      </div>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-end justify-between">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/70 bg-white text-slate-700 shadow-xs">
          {icon}
        </div>
        <div className="leading-tight">
          <h3 className="font-display text-base font-black tracking-tight">
            {title}
          </h3>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
}

function FilterRow({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 border-t border-slate-100 py-2 first:border-t-0">
      <div className="flex sm:w-24 shrink-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
        {label}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "rounded-full bg-slate-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white"
          : "rounded-full border border-slate-200/70 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 hover:text-[#0b1220]"
      }
    >
      {children}
    </button>
  );
}

function EventCard({
  event,
  featured,
}: {
  event: CodingEvent;
  featured?: boolean;
}) {
  return (
    <Link
      to="/events/$eventId"
      params={{ eventId: event.id }}
      className={
        "group relative flex flex-col gap-3 rounded-3xl border p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md " +
        (featured
          ? "border-indigo-200 bg-gradient-to-br from-white to-indigo-50/40"
          : "border-slate-200/50 bg-white shadow-sm")
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={
                "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider " +
                categoryClass(event.category)
              }
            >
              {event.category}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {event.host}
            </span>
          </div>
          <h4 className="mt-2 font-display text-lg font-black tracking-tight text-[#0b1220]">
            {event.title}
          </h4>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <AddToCalendarButton event={event} />
          <FavoriteToggleButton eventId={event.id} />
          <ExternalLink className="h-4 w-4 text-slate-400 transition group-hover:text-[#0b1220]" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-slate-500" />
          {event.starts}
        </span>
        <span className="inline-flex items-center gap-1.5">
          {event.mode === "Online" ? (
            <Globe className="h-3.5 w-3.5 text-slate-500" />
          ) : (
            <MapPin className="h-3.5 w-3.5 text-slate-500" />
          )}
          {event.location}
        </span>
      </div>

      {event.prize && (
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
          <Trophy className="h-3 w-3" /> {event.prize}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 pt-1">
        {event.tags.map((t) => (
          <span
            key={t}
            className="rounded-full border border-slate-200/70 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600"
          >
            {t}
          </span>
        ))}
      </div>
    </Link>
  );
}

function categoryClass(c: EventCategory) {
  switch (c) {
    case "Hackathon":
      return "bg-indigo-100 text-indigo-700";
    case "Contest":
      return "bg-emerald-100 text-emerald-700";
    case "Conference":
      return "bg-sky-100 text-sky-700";
    case "Bootcamp":
      return "bg-fuchsia-100 text-fuchsia-700";
  }
}
