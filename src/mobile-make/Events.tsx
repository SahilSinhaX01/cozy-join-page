import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Bookmark,
  CalendarDays,
  ChevronRight,
  Clock3,
  Compass,
  Globe2,
  GraduationCap,
  Layers3,
  MapPin,
  Mic2,
  Monitor,
  Orbit,
  Rocket,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Users,
  Workflow,
  Code2,
  Award,
  Cpu,
  Terminal,
} from "lucide-react";
import { PlatformLogo } from "@/components/PlatformLogo";
import { DevpostHackathons } from "@/components/DevpostHackathons";
import { UnstopOpportunities } from "@/components/UnstopOpportunities";
import { InsideKampusCompetitions } from "@/components/InsideKampusCompetitions";
import { PlatformsGrid } from "@/components/PlatformsGrid";
import { catalog, categories, calendarFile, schedule, type Listing } from "./eventCatalog";
const types = ["All", ...categories];
const symbols = [Layers3, Rocket, Trophy, Mic2, Workflow, GraduationCap];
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
function Logo({ item }: { item: Listing }) {
  const Icon = hosts[item.host];
  return (
    <span className="ev-logo" data-brand={item.host}>
      {Icon ? (
        <Icon size={23} />
      ) : item.host === "Devfolio" ? (
        "D"
      ) : item.host === "Unstop" ? (
        "un"
      ) : (
        "O"
      )}
    </span>
  );
}
function isLive(e: Listing, now: number) {
  return !!e.start && e.start <= now && e.start + e.duration! > now;
}
export default function Events({ saved, save, initial, alerts, Modal }: Props) {
  const [slide, slideTo] = useState(0),
    [query, search] = useState(""),
    [type, choose] = useState("All"),
    [bookmarks, toggle] = useState(false);
  const [selected, inspect] = useState<Listing | undefined>(
    () => saved.find((e) => e.id === initial) ?? catalog.find((e) => e.id === initial),
  );
  const [options, apply] = useState(defaults),
    [draft, edit] = useState(defaults),
    [filtering, show] = useState(false);
  const [rounds, load] = useState<Listing[]>([]),
    [now, tick] = useState(Date.now),
    [status, report] = useState("Loading schedule…");
  const first = useRef(0),
    categoriesRef = useRef<HTMLDivElement>(null);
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
  const filters = fields.filter(([key]) => options[key] !== defaults[key]).length;
  const savedId = (e: Listing) => saved.some((s) => s.id === e.id);
  function bookmark(e: Listing) {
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
  const liveRounds = rounds.filter((r) => r.start! + r.duration! > now);
  const source = bookmarks
    ? saved.map((s) => rounds.find((r) => r.id === s.id) ?? s)
    : [
        ...catalog.slice(0, 2),
        ...liveRounds.slice(0, 2),
        ...catalog.slice(2),
        ...liveRounds.slice(2),
      ];
  const visible = source.filter((e) => {
    const haystack = [
      e.title,
      e.host,
      e.category,
      e.about,
      e.eligibility,
      e.mode,
      e.level,
      e.format,
    ]
      .join(" ")
      .toLowerCase();
    if (
      !query
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every((word) => haystack.includes(word))
    )
      return false;
    if (type !== "All" && type !== e.category) return false;
    if (
      options.mode !== "Any" &&
      e.mode !== options.mode &&
      !(options.mode !== "Hybrid" && e.mode === "Hybrid")
    )
      return false;
    if (options.format !== "Any" && e.format !== options.format && e.format !== "Multiple")
      return false;
    if (options.level !== "Any" && e.level !== options.level && e.level !== "All levels")
      return false;
    if (options.time === "Self-paced") return e.when === "Self-paced";
    if (options.time === "Dated rounds") return !!e.start;
    if (options.time === "Next 7 days")
      return !!e.start && e.start + e.duration! > now && e.start <= now + 7 * 86400000;
    return true;
  });
  if (options.sort === "Soonest first")
    visible.sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity));
  if (options.sort === "A–Z") visible.sort((a, b) => a.title.localeCompare(b.title));
  function reset() {
    search("");
    apply(defaults);
    choose("All");
    if (categoriesRef.current) categoriesRef.current.scrollLeft = 0;
  }
  const featured = catalog[slide];
  const needsDates = options.time === "Next 7 days" || options.time === "Dated rounds";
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
      {!bookmarks && !query && type === "All" && !filters && (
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
            style={{
              backgroundImage: `linear-gradient(90deg,#0b07344d,transparent 75%),url('/event-${slide}.webp')`,
            }}
            onClick={() => inspect(featured)}
          >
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
            placeholder="Search events, hosts or topics"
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
      <div className="between ev-title">
        <h2>
          {bookmarks ? "Saved events" : type === "All" ? "Discover events" : type}{" "}
          <small>{visible.length}</small>
        </h2>
        {filters || query || type !== "All" ? (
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
      <div className="ev-results" key={type + bookmarks}>
        {visible.map((e, i) => (
          <article
            className="ev-card"
            data-type={e.category}
            key={e.id}
            style={{ animationDelay: `${Math.min(4, i) * 55}ms` }}
          >
            <button className="ev-body" onClick={() => inspect(e)}>
              <div>
                <Logo item={e} />
                <div>
                  <small>
                    {isLive(e, now) ? "Live now · " : ""}
                    {e.category.slice(0, -1)}
                  </small>
                  <h3>{e.title}</h3>
                  <p>{e.host}</p>
                </div>
              </div>
              <div className="ev-meta">
                <span>
                  {e.mode === "In person" ? <MapPin /> : <Globe2 />}
                  {e.mode}
                </span>
                <span>
                  <Users />
                  {e.format === "Multiple" ? "Solo / Teams" : e.format}
                </span>
                <span>{e.level}</span>
              </div>
              <div className="between ev-time">
                <span>
                  {e.start ? <CalendarDays /> : <Clock3 />}
                  {e.when}
                </span>
                <b>
                  Details <ChevronRight size={14} />
                </b>
              </div>
            </button>
            {bookmark(e)}
          </article>
        ))}
      </div>
      {!visible.length && (
        <section className="panel ev-empty">
          <Compass size={32} />
          <h2>{bookmarks && !saved.length ? "Save events for later" : "No matching events"}</h2>
          <p>
            {bookmarks && !saved.length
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
      {!bookmarks && (
        <div className="ev-live-integrations space-y-4 mt-6">
          <DevpostHackathons
            search={query}
            category={type === "Hackathons" ? "Hackathon" : type === "Contests" ? "Contest" : type}
            mode={options.mode === "Any" ? "All" : options.mode === "In person" ? "In-person" : options.mode}
          />
          <UnstopOpportunities
            search={query}
            category={type === "Hackathons" ? "Hackathon" : type === "Contests" ? "Contest" : type}
            mode={options.mode === "Any" ? "All" : options.mode === "In person" ? "In-person" : options.mode}
          />
          <InsideKampusCompetitions
            search={query}
            category={type === "Hackathons" ? "Hackathon" : type === "Contests" ? "Contest" : type}
            mode={options.mode === "Any" ? "All" : options.mode === "In person" ? "In-person" : options.mode}
          />
          <PlatformsGrid />
        </div>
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
                  {selected.host} · {selected.category.slice(0, -1)}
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
                <GraduationCap />
                {selected.level}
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
              {selected.start ? "Open contest" : `Visit ${selected.host}`}{" "}
              <ArrowUpRight size={17} />
            </a>
          </div>
        </Modal>
      )}
    </div>
  );
}
