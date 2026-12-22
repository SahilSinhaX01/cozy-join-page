import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bell,
  Bookmark,
  CalendarDays,
  ChevronRight,
  Clock3,
  Code2,
  Compass,
  Cpu,
  Globe2,
  GraduationCap,
  Layers3,
  MapPin,
  Mic2,
  Monitor,
  Orbit,
  RefreshCw,
  Rocket,
  Search,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Trophy,
  Users,
  Workflow,
} from "lucide-react";
import { PlatformLogo } from "@/components/PlatformLogo";
import { PLATFORMS } from "@/components/PlatformsGrid";
import { fetchDevpostHackathons } from "@/lib/devpost.functions";
import { fetchInsideKampusCompetitions } from "@/lib/insidekampus.functions";
import { fetchUnstopOpportunities } from "@/lib/unstop.functions";
import { catalog, categories, calendarFile, schedule, type Listing } from "./eventCatalog";
import {
  devpostToListing,
  insideKampusToListing,
  platformToListing,
  unstopToListing,
  type LiveListing,
} from "./liveEventMappers";

const types = ["All", ...categories];
const symbols = [Layers3, Rocket, Trophy, Mic2, Workflow, GraduationCap];
const sources = [
  { key: "All", label: "All feeds" },
  { key: "unstop", label: "Unstop" },
  { key: "devpost", label: "Devpost" },
  { key: "insidekampus", label: "InsideKampus" },
  { key: "platform", label: "More sites" },
] as const;
type SourceFilter = (typeof sources)[number]["key"];

const LeetCodeHost = () => <PlatformLogo platform="leetcode" size={20} />;
const CodeforcesHost = () => <PlatformLogo platform="codeforces" size={20} />;
const GitHubHost = () => <PlatformLogo platform="github" size={20} />;
const hosts: Record<string, React.ElementType> = {
  LeetCode: LeetCodeHost,
  Codeforces: CodeforcesHost,
  Devpost: Code2,
  GitHub: GitHubHost,
  MLH: Award,
  Google: Globe2,
  NASA: Orbit,
  CodeChef: Terminal,
  Kaggle: Cpu,
  "Python community": Code2,
  freeCodeCamp: Sparkles,
  HackerEarth: Code2,
  HackerRank: Terminal,
  AtCoder: Cpu,
  TopCoder: Trophy,
  SIH: Rocket,
  Internshala: GraduationCap,
};

const defaults = { mode: "Any", format: "Any", level: "Any", time: "Any", sort: "Recommended" };
const fields = [
  ["mode", "Attendance", ["Any", "Online", "In person", "Hybrid"]],
  ["format", "Participation", ["Any", "Solo", "Teams"]],
  ["level", "Experience", ["Any", "Beginner", "Intermediate", "All levels"]],
  ["time", "Schedule", ["Any", "Dated rounds", "Next 7 days", "Self-paced"]],
  ["sort", "Sort by", ["Recommended", "Soonest first", "A–Z"]],
] as const;

type Props = {
  saved: Listing[];
  save: (s: Listing[]) => void;
  initial: string;
  alerts: () => void;
  Modal: ComponentType<{ title: string; close: () => void; children: ReactNode }>;
};

const MONOGRAMS: Record<string, string> = {
  Devfolio: "D",
  Unstop: "un",
  InsideKampus: "IK",
  SIH: "SIH",
  Internshala: "IN",
  AtCoder: "AC",
  TopCoder: "TC",
  HackerEarth: "HE",
  HackerRank: "HR",
};

function Logo({ item }: { item: LiveListing }) {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = hosts[item.host];
  if (item.thumbnail && !imgFailed) {
    return (
      <span className="ev-logo ev-logo-img" data-brand={item.host}>
        <img
          src={item.thumbnail}
          alt=""
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      </span>
    );
  }
  return (
    <span className="ev-logo" data-brand={item.host}>
      {Icon ? <Icon size={22} /> : MONOGRAMS[item.host] ?? item.host.slice(0, 2).toUpperCase()}
    </span>
  );
}

function isLive(e: Listing, now: number) {
  return !!e.start && e.start <= now && e.start + e.duration! > now;
}

function matchesSearchAndFilters(
  e: LiveListing,
  query: string,
  type: string,
  options: typeof defaults,
  now: number,
) {
  const haystack = [
    e.title,
    e.host,
    e.organization ?? "",
    e.category,
    e.about,
    e.eligibility,
    e.mode,
    e.level,
    e.format,
    ...(e.tags ?? []),
  ]
    .join(" ")
    .toLowerCase();

  if (
    !query
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .every((word) => haystack.includes(word))
  ) {
    return false;
  }
  if (type !== "All" && type !== e.category) return false;
  if (
    options.mode !== "Any" &&
    e.mode !== options.mode &&
    !(options.mode !== "Hybrid" && e.mode === "Hybrid")
  ) {
    return false;
  }
  if (options.format !== "Any" && e.format !== options.format && e.format !== "Multiple") {
    return false;
  }
  if (options.level !== "Any" && e.level !== options.level && e.level !== "All levels") {
    return false;
  }
  if (options.time === "Self-paced") return !e.start && e.when === "Self-paced";
  if (options.time === "Dated rounds") return !!e.start;
  if (options.time === "Next 7 days") {
    return !!e.start && e.start + e.duration! > now && e.start <= now + 7 * 86400000;
  }
  return true;
}

type CardProps = {
  item: LiveListing;
  index: number;
  now: number;
  onInspect: (item: LiveListing) => void;
  bookmarkNode: ReactNode;
};

function EventCard({ item, index, now, onInspect, bookmarkNode }: CardProps) {
  const liveNow = isLive(item, now) || Boolean(item.sourceKey && item.sourceKey !== "platform");
  return (
    <article
      className="ev-card"
      data-type={item.category}
      data-source={item.sourceKey ?? "catalog"}
      key={item.id}
      style={{ animationDelay: `${Math.min(4, index) * 45}ms` }}
    >
      <button className="ev-body" onClick={() => onInspect(item)}>
        <div>
          <Logo item={item} />
          <div>
            <small>
              {liveNow && <span className="ev-live-dot" aria-hidden="true" />}
              {item.statusTag ?? `${isLive(item, now) ? "Live now · " : ""}${item.category.slice(0, -1)}`}
            </small>
            <h3>{item.title}</h3>
            <p>{item.organization && item.organization !== item.host ? `${item.organization} · ${item.host}` : item.host}</p>
          </div>
        </div>
        <div className="ev-meta">
          {item.prize && (
            <span className="ev-prize-chip">
              <Trophy />
              {item.prize}
            </span>
          )}
          <span>
            {item.mode === "In person" ? <MapPin /> : <Globe2 />}
            {item.mode}
          </span>
          <span>
            <Users />
            {item.format === "Multiple" ? "Solo / Teams" : item.format}
          </span>
          {item.registrations ? (
            <span>{item.registrations.toLocaleString("en-IN")} joined</span>
          ) : (
            <span>{item.level}</span>
          )}
        </div>
        <div className="between ev-time">
          <span>
            {item.start ? <CalendarDays /> : <Clock3 />}
            {item.when}
          </span>
          <b>
            Details <ChevronRight size={14} />
          </b>
        </div>
      </button>
      {bookmarkNode}
    </article>
  );
}

type FeedSectionProps = {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  brand: string;
  portalUrl: string;
  items: LiveListing[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  emptyMessage: string;
  controls?: ReactNode;
  expanded: boolean;
  onToggleExpand: () => void;
  now: number;
  onInspect: (item: LiveListing) => void;
  renderBookmark: (item: LiveListing) => ReactNode;
};

function LiveFeedSection({
  id,
  title,
  subtitle,
  badgeText,
  brand,
  portalUrl,
  items,
  isLoading,
  isError,
  onRetry,
  emptyMessage,
  controls,
  expanded,
  onToggleExpand,
  now,
  onInspect,
  renderBookmark,
}: FeedSectionProps) {
  const shown = expanded ? items : items.slice(0, 4);
  return (
    <section className="ev-live-section" id={id} aria-labelledby={`${id}-heading`}>
      <div className="between ev-section-head">
        <div className="ev-section-title">
          <span className="ev-section-badge" data-brand={brand}>
            {badgeText}
          </span>
          <div>
            <div className="ev-section-kicker">
              <span className="ev-live-dot" aria-hidden="true" />
              <span>{subtitle}</span>
            </div>
            <h2 id={`${id}-heading`}>
              {title} <small>{isLoading ? "…" : items.length}</small>
            </h2>
          </div>
        </div>
        <a
          className="ev-portal-link"
          href={portalUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${title} website`}
        >
          Open <ArrowUpRight size={13} />
        </a>
      </div>

      {controls}

      {isLoading ? (
        <div className="ev-results">
          {[0, 1, 2].map((i) => (
            <div className="ev-card ev-skeleton" key={i} aria-hidden="true" />
          ))}
        </div>
      ) : isError ? (
        <div className="panel ev-empty ev-empty-compact">
          <p>{`Couldn't load ${title} right now.`}</p>
          <button className="link" onClick={onRetry}>
            <RefreshCw size={14} /> Retry feed
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="panel ev-empty ev-empty-compact">
          <p>{emptyMessage}</p>
        </div>
      ) : (
        <>
          <div className="ev-results">
            {shown.map((item, i) => (
              <EventCard
                key={item.id}
                item={item}
                index={i}
                now={now}
                onInspect={onInspect}
                bookmarkNode={renderBookmark(item)}
              />
            ))}
          </div>
          {items.length > 4 && (
            <button className="secondary ev-expand-btn" onClick={onToggleExpand}>
              {expanded ? "Show fewer" : `Show all ${items.length} from ${title}`}
              <ChevronRight size={15} className={expanded ? "ev-rot-up" : ""} />
            </button>
          )}
        </>
      )}
    </section>
  );
}

export default function Events({ saved, save, initial, alerts, Modal }: Props) {
  const [slide, slideTo] = useState(0);
  const [query, search] = useState("");
  const [type, choose] = useState("All");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("All");
  const [bookmarks, toggle] = useState(false);

  const [unstopTab, setUnstopTab] = useState<"hackathons" | "competitions">("hackathons");
  const [devpostTab, setDevpostTab] = useState<"open" | "upcoming">("open");
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  const [selected, inspect] = useState<LiveListing | undefined>(
    () => saved.find((e) => e.id === initial) ?? catalog.find((e) => e.id === initial),
  );
  const [options, apply] = useState(defaults);
  const [draft, edit] = useState(defaults);
  const [filtering, show] = useState(false);
  const [rounds, load] = useState<Listing[]>([]);
  const [now, tick] = useState(Date.now);
  const [status, report] = useState("Loading schedule…");
  const first = useRef(0);
  const categoriesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const timer = setInterval(() => tick(Date.now()), 60000);
    let alive = true;
    fetch("https://codeforces.com/api/contest.list?gym=false", {
      signal: controller.signal,
      credentials: "omit",
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => {
        if (alive) {
          const result = schedule(data, Date.now());
          load(result);
          report(result.length ? "" : "No upcoming rounds listed.");
        }
      })
      .catch(() => {
        if (alive) report("Schedule unavailable. Check Codeforces for dates.");
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      alive = false;
      controller.abort();
      clearInterval(timer);
      clearTimeout(timeout);
    };
  }, []);

  // Automatically align Unstop sub-tab when user switches category pill to Contests
  const activeUnstopTab = type === "Contests" ? "competitions" : unstopTab;

  const unstopQuery = useQuery({
    queryKey: ["mobile-events", "unstop", activeUnstopTab],
    queryFn: () => fetchUnstopOpportunities({ data: { type: activeUnstopTab, perPage: 20 } }),
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  const devpostQuery = useQuery({
    queryKey: ["mobile-events", "devpost", devpostTab],
    queryFn: () => fetchDevpostHackathons({ data: { status: devpostTab, perPage: 24 } }),
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  const insideKampusQuery = useQuery({
    queryKey: ["mobile-events", "insidekampus"],
    queryFn: () => fetchInsideKampusCompetitions({ data: { perPage: 20 } }),
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  const unstopItems = useMemo(
    () => (unstopQuery.data ?? []).map((o) => unstopToListing(o, activeUnstopTab)),
    [unstopQuery.data, activeUnstopTab],
  );
  const devpostItems = useMemo(
    () => (devpostQuery.data ?? []).map(devpostToListing),
    [devpostQuery.data],
  );
  const insideKampusItems = useMemo(
    () => (insideKampusQuery.data ?? []).map(insideKampusToListing),
    [insideKampusQuery.data],
  );
  const platformItems = useMemo(() => PLATFORMS.map(platformToListing), []);

  const filters = fields.filter(([key]) => options[key] !== defaults[key]).length;
  const savedId = (e: Listing) => saved.some((s) => s.id === e.id);

  function bookmark(e: LiveListing) {
    const active = savedId(e);
    return (
      <button
        className="ev-book"
        aria-label={`Save ${e.title}`}
        aria-pressed={active}
        onClick={() => save(active ? saved.filter((s) => s.id !== e.id) : [e, ...saved])}
      >
        <Bookmark size={18} fill={active ? "currentColor" : "none"} />
      </button>
    );
  }

  const sortList = (list: LiveListing[]) => {
    const copy = [...list];
    if (options.sort === "Soonest first") {
      copy.sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity));
    } else if (options.sort === "A–Z") {
      copy.sort((a, b) => a.title.localeCompare(b.title));
    }
    return copy;
  };

  const liveRounds = rounds.filter((r) => r.start! + r.duration! > now);
  const discoverSource: LiveListing[] = bookmarks
    ? saved.map((s) => rounds.find((r) => r.id === s.id) ?? s)
    : [
        ...catalog.slice(0, 2),
        ...liveRounds.slice(0, 2),
        ...catalog.slice(2),
        ...liveRounds.slice(2),
      ];

  const visibleDiscover = sortList(
    discoverSource.filter((e) => matchesSearchAndFilters(e, query, type, options, now)),
  );
  const visibleUnstop = sortList(
    unstopItems.filter((e) => matchesSearchAndFilters(e, query, type, options, now)),
  );
  const visibleDevpost = sortList(
    devpostItems.filter((e) => matchesSearchAndFilters(e, query, type, options, now)),
  );
  const visibleInsideKampus = sortList(
    insideKampusItems.filter((e) => matchesSearchAndFilters(e, query, type, options, now)),
  );
  const visiblePlatforms = sortList(
    platformItems.filter((e) => matchesSearchAndFilters(e, query, type, options, now)),
  );

  function reset() {
    search("");
    apply(defaults);
    choose("All");
    setSourceFilter("All");
    if (categoriesRef.current) categoriesRef.current.scrollLeft = 0;
  }

  function toggleExpand(sectionKey: string) {
    setExpandedSections((prev) => ({ ...prev, [sectionKey]: !prev[sectionKey] }));
  }

  const featured = catalog[slide];
  const needsDates = options.time === "Next 7 days" || options.time === "Dated rounds";
  const hasFiltersActive = Boolean(filters || query || type !== "All" || sourceFilter !== "All");

  // Keep Discover concise when viewing All feeds unfiltered so Unstop/Devpost/InsideKampus shine immediately
  const discoverExpanded = Boolean(expandedSections.discover) || hasFiltersActive || bookmarks;
  const shownDiscover = discoverExpanded ? visibleDiscover : visibleDiscover.slice(0, 4);

  const showUnstopSection =
    !bookmarks &&
    (sourceFilter === "All" || sourceFilter === "unstop") &&
    (type === "All" || type === "Hackathons" || type === "Contests");
  const showDevpostSection =
    !bookmarks &&
    (sourceFilter === "All" || sourceFilter === "devpost") &&
    (type === "All" || type === "Hackathons");
  const showInsideKampusSection =
    !bookmarks &&
    (sourceFilter === "All" || sourceFilter === "insidekampus") &&
    (type === "All" || type === "Hackathons" || type === "Contests");
  const showPlatformsSection =
    !bookmarks &&
    (sourceFilter === "All" || sourceFilter === "platform") &&
    (type === "All" || type === "Hackathons" || type === "Contests");

  const sourceCounts: Record<SourceFilter, number> = {
    All:
      visibleDiscover.length +
      visibleUnstop.length +
      visibleDevpost.length +
      visibleInsideKampus.length +
      visiblePlatforms.length,
    unstop: visibleUnstop.length,
    devpost: visibleDevpost.length,
    insidekampus: visibleInsideKampus.length,
    platform: visiblePlatforms.length,
  };

  return (
    <div className="events-hub">
      <div className="between ev-heading">
        <h1>Events</h1>
        <div>
          <button aria-label="Configure event alerts" onClick={alerts}>
            <Bell size={18} />
          </button>
          <button
            aria-pressed={bookmarks}
            onClick={() => {
              toggle(!bookmarks);
              reset();
            }}
          >
            <Bookmark size={16} fill={bookmarks ? "currentColor" : "none"} />
            Saved {saved.length}
          </button>
        </div>
      </div>

      {!bookmarks && !query && type === "All" && sourceFilter === "All" && !filters && (
        <section
          className="ev-feature"
          aria-label="Featured events"
          onTouchStart={(e) => (first.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - first.current;
            if (Math.abs(dx) > 45) slideTo((slide + (dx < 0 ? 1 : 2)) % 3);
          }}
        >
          <button
            key={slide}
            className="ev-art"
            data-video={slide === 0 ? "true" : undefined}
            style={
              slide === 0
                ? undefined
                : {
                    backgroundImage: `linear-gradient(90deg,#0b07344d,transparent 75%),url('/event-${slide}.webp')`,
                  }
            }
            onClick={() => inspect(featured)}
          >
            {slide === 0 && (
              <video
                className="ev-feature-video"
                src="/build-with-ai-bg.mp4"
                poster="/event-0.webp"
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                aria-hidden="true"
                ref={(el) => {
                  if (el) {
                    el.defaultMuted = true;
                    el.muted = true;
                    el.setAttribute("muted", "");
                    void el.play().catch(() => {});
                  }
                }}
              />
            )}
            <small>
              <Sparkles size={12} />
              Featured
            </small>
            <strong>{featured.title}</strong>
            <span>
              {featured.host} · {featured.mode}
            </span>
            <b>
              Explore <ArrowRight size={14} />
            </b>
          </button>
          <div>
            {catalog.slice(0, 3).map((e, i) => (
              <button
                key={e.id}
                aria-label={`Show ${e.title}`}
                aria-pressed={slide === i}
                onClick={() => slideTo(i)}
              >
                <i />
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="ev-find">
        <label>
          <Search size={19} />
          <input
            type="search"
            aria-label="Search events"
            placeholder="Search hackathons, Unstop, Devpost, topics"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button
          aria-label="Filter and sort events"
          onClick={() => {
            edit(options);
            show(true);
          }}
        >
          <SlidersHorizontal size={19} />
          {!!filters && <b>{filters}</b>}
        </button>
      </div>

      <div className="ev-rail" ref={categoriesRef}>
        {types.map((s, i) => {
          const Icon = symbols[i];
          return (
            <button
              key={s}
              aria-pressed={s === type}
              onClick={(e) => {
                choose(s);
                e.currentTarget.scrollIntoView({ block: "nearest", inline: "center" });
              }}
            >
              <Icon size={15} />
              {s}
            </button>
          );
        })}
      </div>

      {!bookmarks && (
        <div className="ev-source-rail" role="tablist" aria-label="Platform feeds">
          {sources.map((src) => (
            <button
              key={src.key}
              type="button"
              role="tab"
              aria-selected={sourceFilter === src.key}
              aria-pressed={sourceFilter === src.key}
              onClick={(e) => {
                setSourceFilter(src.key);
                e.currentTarget.scrollIntoView({ block: "nearest", inline: "center" });
              }}
            >
              {src.key !== "All" && <span className="ev-live-dot" aria-hidden="true" />}
              <span>{src.label}</span>
              <small>{sourceCounts[src.key]}</small>
            </button>
          ))}
        </div>
      )}

      {(bookmarks || sourceFilter === "All") && (
        <>
          <div className="between ev-title">
            <h2>
              {bookmarks ? "Saved events" : type === "All" ? "Discover events" : type}{" "}
              <small>{visibleDiscover.length}</small>
            </h2>
            {hasFiltersActive ? (
              <button className="link" onClick={reset}>
                Clear filters
              </button>
            ) : (
              <button
                className="link"
                onClick={() => {
                  edit(options);
                  show(true);
                }}
              >
                {options.sort}
                <ChevronRight size={13} />
              </button>
            )}
          </div>

          {needsDates && (
            <p className="ev-note">{status || "Dated rounds from Codeforces · Local times"}</p>
          )}

          <div className="ev-results" key={type + bookmarks + sourceFilter}>
            {shownDiscover.map((e, i) => (
              <EventCard
                key={e.id}
                item={e}
                index={i}
                now={now}
                onInspect={inspect}
                bookmarkNode={bookmark(e)}
              />
            ))}
          </div>

          {!bookmarks && !hasFiltersActive && visibleDiscover.length > 4 && (
            <button
              className="secondary ev-expand-btn"
              onClick={() => toggleExpand("discover")}
            >
              {discoverExpanded
                ? "Show fewer"
                : `Show all ${visibleDiscover.length} featured & rated rounds`}
              <ChevronRight size={15} className={discoverExpanded ? "ev-rot-up" : ""} />
            </button>
          )}

          {!visibleDiscover.length && bookmarks && (
            <section className="panel ev-empty">
              <Compass size={32} />
              <h2>{!saved.length ? "Save events for later" : "No matching events"}</h2>
              <p>
                {!saved.length
                  ? "Tap the bookmark beside any event to add it here."
                  : "Try another category or broaden your filters."}
              </p>
              <button
                className="link"
                onClick={() => {
                  reset();
                  toggle(false);
                }}
              >
                Browse all events
              </button>
            </section>
          )}
        </>
      )}

      {showUnstopSection && (
        <LiveFeedSection
          id="feed-unstop"
          title="Live from Unstop"
          subtitle="Hackathons & case competitions"
          badgeText="un"
          brand="Unstop"
          portalUrl="https://unstop.com/hackathons"
          items={visibleUnstop}
          isLoading={unstopQuery.isLoading}
          isError={unstopQuery.isError}
          onRetry={() => unstopQuery.refetch()}
          emptyMessage={`No Unstop ${activeUnstopTab} match your filters.`}
          expanded={Boolean(expandedSections.unstop) || sourceFilter === "unstop" || Boolean(query)}
          onToggleExpand={() => toggleExpand("unstop")}
          now={now}
          onInspect={inspect}
          renderBookmark={bookmark}
          controls={
            type !== "Contests" && (
              <div className="segmented ev-feed-switch" role="group" aria-label="Unstop feed type">
                <button
                  type="button"
                  aria-pressed={unstopTab === "hackathons"}
                  onClick={() => setUnstopTab("hackathons")}
                >
                  Hackathons
                </button>
                <button
                  type="button"
                  aria-pressed={unstopTab === "competitions"}
                  onClick={() => setUnstopTab("competitions")}
                >
                  Case & Competitions
                </button>
              </div>
            )
          }
        />
      )}

      {showDevpostSection && (
        <LiveFeedSection
          id="feed-devpost"
          title="Live from Devpost"
          subtitle="Global hackathon feed"
          badgeText="DP"
          brand="Devpost"
          portalUrl="https://devpost.com/hackathons"
          items={visibleDevpost}
          isLoading={devpostQuery.isLoading}
          isError={devpostQuery.isError}
          onRetry={() => devpostQuery.refetch()}
          emptyMessage="No Devpost hackathons match your filters."
          expanded={Boolean(expandedSections.devpost) || sourceFilter === "devpost" || Boolean(query)}
          onToggleExpand={() => toggleExpand("devpost")}
          now={now}
          onInspect={inspect}
          renderBookmark={bookmark}
          controls={
            <div className="segmented ev-feed-switch" role="group" aria-label="Devpost status">
              <button
                type="button"
                aria-pressed={devpostTab === "open"}
                onClick={() => setDevpostTab("open")}
              >
                Open now
              </button>
              <button
                type="button"
                aria-pressed={devpostTab === "upcoming"}
                onClick={() => setDevpostTab("upcoming")}
              >
                Upcoming
              </button>
            </div>
          }
        />
      )}

      {showInsideKampusSection && (
        <LiveFeedSection
          id="feed-insidekampus"
          title="InsideKampus"
          subtitle="Campus hackathons & competitions"
          badgeText="IK"
          brand="InsideKampus"
          portalUrl="https://insidekampus.com"
          items={visibleInsideKampus}
          isLoading={insideKampusQuery.isLoading}
          isError={insideKampusQuery.isError}
          onRetry={() => insideKampusQuery.refetch()}
          emptyMessage="No InsideKampus competitions match your filters."
          expanded={
            Boolean(expandedSections.insidekampus) ||
            sourceFilter === "insidekampus" ||
            Boolean(query)
          }
          onToggleExpand={() => toggleExpand("insidekampus")}
          now={now}
          onInspect={inspect}
          renderBookmark={bookmark}
        />
      )}

      {showPlatformsSection && (
        <section className="ev-live-section" id="feed-platforms" aria-labelledby="feed-platforms-heading">
          <div className="between ev-section-head">
            <div className="ev-section-title">
              <span className="ev-section-badge" data-brand="Platforms">
                <Globe2 size={18} />
              </span>
              <div>
                <div className="ev-section-kicker">
                  <span>Integrated directories</span>
                </div>
                <h2 id="feed-platforms-heading">
                  More platforms <small>{visiblePlatforms.length}</small>
                </h2>
              </div>
            </div>
          </div>

          {visiblePlatforms.length === 0 ? (
            <div className="panel ev-empty ev-empty-compact">
              <p>No platform portals match your filters.</p>
            </div>
          ) : (
            <div className="ev-platform-grid">
              {visiblePlatforms.map((item, i) => (
                <article
                  className="ev-card ev-platform-card"
                  data-type={item.category}
                  key={item.id}
                  style={{ animationDelay: `${Math.min(4, i) * 35}ms` }}
                >
                  <button className="ev-body" onClick={() => inspect(item)}>
                    <div>
                      <Logo item={item} />
                      <div>
                        <small>{item.statusTag}</small>
                        <h3>{item.title}</h3>
                      </div>
                    </div>
                    <p className="ev-platform-desc">{item.about}</p>
                    <div className="between ev-time">
                      <span>{item.category}</span>
                      <b>
                        Explore <ArrowUpRight size={14} />
                      </b>
                    </div>
                  </button>
                  {bookmark(item)}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {!bookmarks && (
        <p className="ev-note">
          {!needsDates && status ? `${status} ` : ""}Dates and registration depend on the organizer.
          Check the official listing before joining.
        </p>
      )}

      {filtering && (
        <Modal title="Filters & sorting" close={() => show(false)}>
          <div className="ev-options">
            {fields.map(([key, label, choices]) => (
              <fieldset key={key}>
                <legend>{label}</legend>
                {choices.map((c) => (
                  <button
                    key={c}
                    aria-pressed={draft[key] === c}
                    onClick={() => edit({ ...draft, [key]: c })}
                  >
                    {c}
                  </button>
                ))}
              </fieldset>
            ))}
            <div className="ev-apply">
              <button className="secondary" onClick={() => edit(defaults)}>
                Reset
              </button>
              <button
                className="primary grow"
                onClick={() => {
                  apply(draft);
                  show(false);
                }}
              >
                Apply filters
              </button>
            </div>
          </div>
        </Modal>
      )}

      {selected && (
        <Modal title="Event details" close={() => inspect(undefined)}>
          <div className="ev-detail">
            <div className="ev-brand">
              <Logo item={selected} />
              <div>
                <small>
                  {selected.organization || selected.host} · {selected.category.slice(0, -1)}
                </small>
                <h2>{selected.title}</h2>
              </div>
              {bookmark(selected)}
            </div>
            <div className="ev-facts">
              <span>
                <CalendarDays />
                {selected.when}
              </span>
              <span>
                <Monitor />
                {selected.mode}
              </span>
              <span>
                <Users />
                {selected.format === "Multiple" ? "Solo / Teams" : selected.format}
              </span>
              <span>
                {selected.prize ? <Trophy /> : <GraduationCap />}
                {selected.prize
                  ? `Prize: ${selected.prize}`
                  : selected.registrations
                    ? `${selected.registrations.toLocaleString("en-IN")} joined`
                    : selected.level}
              </span>
            </div>
            <h3>What to expect</h3>
            <p>{selected.about}</p>
            <h3>How to participate</h3>
            <p>{selected.eligibility}</p>
            <div className="ev-advice">
              {selected.start
                ? selected.start + selected.duration! <= now
                  ? "This round has ended. Check the official page for practice problems."
                  : "Scheduled by Codeforces. Confirm registration and eligibility on the contest page."
                : selected.sourceKey && selected.sourceKey !== "platform"
                  ? `Live listing fetched directly from ${selected.host}. Confirm deadlines and rules on the official event page.`
                  : "This is a series or event directory. Check the organizer’s page for current dates, fees and registration."}
            </div>
            {selected.start && selected.start + selected.duration! > now && (
              <a
                className="secondary mb-3"
                download={`${selected.id}.ics`}
                href={calendarFile(selected)}
              >
                <CalendarDays size={16} />
                Add to calendar
              </a>
            )}
            <a className="primary" href={selected.url} target="_blank" rel="noopener noreferrer">
              {selected.start
                ? "Open contest"
                : selected.sourceKey && selected.sourceKey !== "platform"
                  ? `Open on ${selected.host}`
                  : `Visit ${selected.host}`}{" "}
              <ArrowUpRight size={17} />
            </a>
          </div>
        </Modal>
      )}
    </div>
  );
}
