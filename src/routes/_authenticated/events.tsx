import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Bolt,
  Calendar,
  ExternalLink,
  Filter,
  Globe,
  MapPin,
  Search,
  Sparkles,
  Trophy,
} from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { EVENTS, type CodingEvent, type EventCategory } from "@/lib/events-data";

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
  component: EventsPage,
});

type EventCategory = "Hackathon" | "Contest" | "Conference" | "Bootcamp";

type CodingEvent = {
  id: string;
  title: string;
  host: string;
  category: EventCategory;
  mode: "Online" | "In-person" | "Hybrid";
  location: string;
  starts: string; // ISO-ish label
  endsLabel?: string;
  prize?: string;
  url: string;
  tags: string[];
  featured?: boolean;
};

// Curated, well-known recurring events. Links point to the official host pages
// that always list the latest edition so the list stays useful over time.
const EVENTS: CodingEvent[] = [
  {
    id: "lc-weekly",
    title: "LeetCode Weekly Contest",
    host: "LeetCode",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Every Sunday · 08:00 UTC",
    prize: "Global ranking + LeetCoins",
    url: "https://leetcode.com/contest/",
    tags: ["Algorithms", "DSA", "Rated"],
    featured: true,
  },
  {
    id: "lc-biweekly",
    title: "LeetCode Biweekly Contest",
    host: "LeetCode",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Alt. Saturdays · 14:30 UTC",
    prize: "Global ranking",
    url: "https://leetcode.com/contest/",
    tags: ["Algorithms", "Rated"],
  },
  {
    id: "cf-round",
    title: "Codeforces Round",
    host: "Codeforces",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Weekly · check schedule",
    prize: "Rating change",
    url: "https://codeforces.com/contests",
    tags: ["Competitive", "Rated"],
    featured: true,
  },
  {
    id: "cf-educational",
    title: "Codeforces Educational Round",
    host: "Codeforces",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Monthly",
    url: "https://codeforces.com/contests",
    tags: ["Learning", "Div.2"],
  },
  {
    id: "atcoder-abc",
    title: "AtCoder Beginner Contest",
    host: "AtCoder",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Every Saturday · 12:00 UTC",
    url: "https://atcoder.jp/contests/",
    tags: ["Algorithms", "Beginner"],
  },
  {
    id: "gcj",
    title: "Meta Hacker Cup",
    host: "Meta",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Annual · Qualifiers open",
    prize: "$20,000 + finals invite",
    url: "https://www.facebook.com/codingcompetitions/hacker-cup",
    tags: ["Competitive", "Finals"],
    featured: true,
  },
  {
    id: "mlh-season",
    title: "MLH Hackathon Season",
    host: "Major League Hacking",
    category: "Hackathon",
    mode: "Hybrid",
    location: "Worldwide",
    starts: "Rolling · every weekend",
    prize: "Varies · swag & cash",
    url: "https://mlh.io/seasons/2026/events",
    tags: ["Students", "48h", "Global"],
    featured: true,
  },
  {
    id: "devpost-featured",
    title: "Devpost Featured Hackathons",
    host: "Devpost",
    category: "Hackathon",
    mode: "Online",
    location: "Global",
    starts: "Rolling",
    prize: "Cash + APIs credits",
    url: "https://devpost.com/hackathons",
    tags: ["Web", "AI", "Open"],
  },
  {
    id: "kaggle",
    title: "Kaggle Competitions",
    host: "Kaggle",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Rolling",
    prize: "Up to $100,000",
    url: "https://www.kaggle.com/competitions",
    tags: ["ML", "Data Science"],
  },
  {
    id: "hackthenorth",
    title: "Hack the North",
    host: "University of Waterloo",
    category: "Hackathon",
    mode: "In-person",
    location: "Waterloo, Canada",
    starts: "September (annual)",
    prize: "$50k+ prize pool",
    url: "https://hackthenorth.com/",
    tags: ["Flagship", "Student"],
  },
  {
    id: "pennapps",
    title: "PennApps",
    host: "University of Pennsylvania",
    category: "Hackathon",
    mode: "In-person",
    location: "Philadelphia, USA",
    starts: "Fall (annual)",
    url: "https://pennapps.com/",
    tags: ["Oldest collegiate"],
  },
  {
    id: "hackmit",
    title: "HackMIT",
    host: "MIT",
    category: "Hackathon",
    mode: "In-person",
    location: "Cambridge, USA",
    starts: "September (annual)",
    url: "https://hackmit.org/",
    tags: ["Elite", "Student"],
  },
  {
    id: "smart-india",
    title: "Smart India Hackathon",
    host: "Govt. of India",
    category: "Hackathon",
    mode: "Hybrid",
    location: "India",
    starts: "Winter edition · annual",
    prize: "₹1L per team",
    url: "https://www.sih.gov.in/",
    tags: ["Nationwide", "Govt"],
  },
  {
    id: "google-summer",
    title: "Google Summer of Code",
    host: "Google",
    category: "Bootcamp",
    mode: "Online",
    location: "Global",
    starts: "Applications open Feb",
    prize: "$1,500 – $6,600 stipend",
    url: "https://summerofcode.withgoogle.com/",
    tags: ["OSS", "Mentorship"],
    featured: true,
  },
  {
    id: "hacktoberfest",
    title: "Hacktoberfest",
    host: "DigitalOcean",
    category: "Bootcamp",
    mode: "Online",
    location: "Global",
    starts: "October · every year",
    prize: "Swag + tree planted",
    url: "https://hacktoberfest.com/",
    tags: ["OSS", "Beginner-friendly"],
  },
  {
    id: "github-universe",
    title: "GitHub Universe",
    host: "GitHub",
    category: "Conference",
    mode: "Hybrid",
    location: "San Francisco",
    starts: "October (annual)",
    url: "https://githubuniverse.com/",
    tags: ["DevTools", "AI"],
  },
  {
    id: "kubecon",
    title: "KubeCon + CloudNativeCon",
    host: "CNCF",
    category: "Conference",
    mode: "Hybrid",
    location: "Rotating cities",
    starts: "Multiple editions / year",
    url: "https://www.cncf.io/kubecon-cloudnativecon-events/",
    tags: ["Cloud", "K8s"],
  },
  {
    id: "wwdc",
    title: "Apple WWDC",
    host: "Apple",
    category: "Conference",
    mode: "Hybrid",
    location: "Cupertino, USA",
    starts: "June (annual)",
    url: "https://developer.apple.com/wwdc/",
    tags: ["iOS", "Swift"],
  },
];

const CATEGORIES: (EventCategory | "All")[] = [
  "All",
  "Hackathon",
  "Contest",
  "Conference",
  "Bootcamp",
];

function EventsPage() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EVENTS.filter((e) => {
      if (cat !== "All" && e.category !== cat) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.host.toLowerCase().includes(q) ||
        e.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [query, cat]);

  const featured = filtered.filter((e) => e.featured);
  const rest = filtered.filter((e) => !e.featured);

  return (
    <div className="min-h-dvh bg-slate-50 pb-28 font-body text-[#0b1220]">
      <nav className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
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

      <main className="mx-auto w-full max-w-[1200px] space-y-5 px-5 pt-5">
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
              <StatChip label="Events" value={String(EVENTS.length)} />
              <StatChip
                label="Hackathons"
                value={String(
                  EVENTS.filter((e) => e.category === "Hackathon").length,
                )}
              />
              <StatChip
                label="Contests"
                value={String(
                  EVENTS.filter((e) => e.category === "Contest").length,
                )}
              />
            </div>
          </div>
        </section>

        {/* Search + filters */}
        <section className="space-y-3">
          <label className="flex items-center gap-2 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-xs">
            <Search className="h-4 w-4 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hackathons, hosts, tags…"
              className="w-full bg-transparent text-sm text-[#0b1220] placeholder:text-slate-400 focus:outline-none"
            />
          </label>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Filter className="h-3.5 w-3.5" /> Filter
            </div>
            {CATEGORIES.map((c) => {
              const active = cat === c;
              return (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  className={
                    active
                      ? "rounded-full bg-slate-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white"
                      : "rounded-full border border-slate-200/70 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 hover:text-[#0b1220]"
                  }
                >
                  {c}
                </button>
              );
            })}
          </div>
        </section>

        {featured.length > 0 && (
          <section className="space-y-3">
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

        <section className="space-y-3">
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

function EventCard({
  event,
  featured,
}: {
  event: CodingEvent;
  featured?: boolean;
}) {
  return (
    <a
      href={event.url}
      target="_blank"
      rel="noreferrer noopener"
      className={
        "group relative flex flex-col gap-3 rounded-3xl border p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md " +
        (featured
          ? "border-indigo-200 bg-gradient-to-br from-white to-indigo-50/40"
          : "border-slate-200/70 bg-white")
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
        <ExternalLink className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-[#0b1220]" />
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
    </a>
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
