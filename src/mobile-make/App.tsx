import { lazy, Suspense, useLayoutEffect, useEffect, useRef, useState } from "react";
import { catalog as eventCatalog, type Listing } from "./eventCatalog";
import { isValidPlatformHandle, normalizePlatformHandle, type CodingPlatformKey } from "@/lib/handle-utils";
import {
  Download,
  Zap,
  ArrowRight,
  ArrowUpRight,
  Award,
  Archive,
  ArchiveRestore,
  Mail,
  MailOpen,
  Ellipsis,
  CheckCheck,
  ListFilter,
  Inbox as InboxIcon,
  Bell,
  Bookmark,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CodeXml,
  Flame,
  House,
  UserRound,
  Sparkles,
  Medal,
  Pencil,
  Plus,
  RefreshCw,
  Shuffle,
  Search,
  Settings2,
  ArrowLeft,
  History,
  Share2,
  MapPin,
  HelpCircle,
  LogOut,
  Headphones,
  Link2,
  Copy,
  Target,
  Trophy,
  X,
} from "lucide-react";
import { PlatformLogo } from "@/components/PlatformLogo";
import { AmbientVideo } from "@/components/AmbientVideo";

import { rankings } from "./rankings";
import WeeklyPace, { initialPlan, PlanEditor } from "./GoalPlanner";
import ModePicker from "./ModePicker";
import type { WorkspaceData } from "./PlatformPage";
import type { RepoSummary, SolveLog } from "./platformData";
import {
  defaults as defaultPreferences,
  accents,
  darkAccents,
  type Preferences,
} from "./preferences";
const PreferenceSheet = lazy(() => import("./Preferences"));
const Events = lazy(() => import("./Events"));
const PlatformPage = lazy(() => import("./PlatformPage"));
const pages = ["Overview", "Insights", "Goals", "Badges", "Events"];
const icons = [House, ChartNoAxesColumn, Target, Medal, CalendarDays, UserRound];
const platforms = ["LeetCode", "Codeforces", "GitHub"];
const colors = ["#ffad25", "#589fff", "#a887ff"];
const profileUrls = [
  "https://leetcode.com/u/",
  "https://codeforces.com/profile/",
  "https://github.com/",
];
type LogEntry = SolveLog;
const levels = ["Easy", "Medium", "Hard"];
const library = [
  ["Contains Duplicate", "Arrays", "contains-duplicate"],
  ["Valid Parentheses", "Stacks", "valid-parentheses"],
  ["Bit++", "Implementation", "282/A"],
  ["3Sum", "Two pointers", "3sum"],
  ["Group Anagrams", "Hash maps", "group-anagrams"],
  ["Books", "Sliding window", "279/B"],
  ["Trapping Rain Water", "Two pointers", "trapping-rain-water"],
  ["Merge k Sorted Lists", "Heaps", "merge-k-sorted-lists"],
  ["Largest Rectangle in Histogram", "Stacks", "largest-rectangle-in-histogram"],
].map(([title, topic, slug], i) => ({
  title,
  topic,
  detail: levels[Math.floor(i / 3)],
  platform: slug.includes("/") ? 1 : 0,
  url: slug.includes("/")
    ? `https://codeforces.com/problemset/problem/${slug}`
    : `https://leetcode.com/problems/${slug}/`,
}));
function usePractice(logs: LogEntry[]) {
  const [level, setLevel] = useState("Medium");
  const solved = (id: number) =>
    logs.some(
      (l) =>
        l.platform === library[id].platform &&
        l.title.trim().toLowerCase() === library[id].title.toLowerCase(),
    );
  const ids = library.map((_, i) => i).filter((i) => library[i].detail === level);
  return { level, setLevel, solved, ids, count: library.filter((_, i) => solved(i)).length };
}
function Practice({
  practice,
  record,
}: {
  practice: ReturnType<typeof usePractice>;
  record: (entry: LogEntry) => void;
}) {
  const { level, setLevel, ids, solved } = practice;
  const [selected, pick] = useState<number | null>(null);
  const done = ids.filter(solved).length;
  return (
    <section className="panel practice">
      <div className="between">
        <h2>Practice sets</h2>
        <b className="green">
          {done} / {ids.length}
        </b>
      </div>
      <p>Open a problem, then log your solve here.</p>
      <div className="segmented">
        {levels.map((l) => (
          <button key={l} aria-pressed={l === level} onClick={() => setLevel(l)}>
            {l}
          </button>
        ))}
      </div>
      <div key={level}>
        {ids.map((id) => (
          <button key={id} className="row w-full text-left" onClick={() => pick(id)}>
            <Logo p={library[id].platform} />
            <div className="grow">
              <b>{library[id].title}</b>
              <p>{library[id].topic}</p>
            </div>
            {solved(id) ? <CircleCheck className="green" /> : <ChevronRight size={17} />}
          </button>
        ))}
      </div>
      {done === ids.length && <p className="green">Set complete! Try another difficulty.</p>}
      {selected !== null && (
        <ProblemSheet
          selected={selected}
          solved={solved}
          record={record}
          close={() => pick(null)}
        />
      )}
    </section>
  );
}
function ProblemSheet({
  selected,
  solved,
  record,
  close,
}: {
  selected: number;
  solved: (id: number) => boolean;
  record: (entry: LogEntry) => void;
  close: () => void;
}) {
  const problem = library[selected];
  return (
    <Modal title={problem.title} close={() => close()}>
      <p>
        {platforms[problem.platform]} · {problem.detail} · {problem.topic}
      </p>
      <a className="secondary my-4" target="_blank" rel="noreferrer" href={problem.url}>
        Open on {platforms[problem.platform]} <ArrowUpRight size={16} />
      </a>
      {solved(selected) ? (
        <p className="green">Already logged</p>
      ) : (
        <button
          className="primary w-full"
          onClick={() => {
            record({
              title: problem.title,
              detail: problem.detail,
              platform: problem.platform,
              time: "Just now",
            });
            close();
          }}
        >
          Mark solved & log
        </button>
      )}
    </Modal>
  );
}

function PracticePick({
  practice,
  record,
  browse,
}: {
  practice: ReturnType<typeof usePractice>;
  record: (entry: LogEntry) => void;
  browse: () => void;
}) {
  const [preferred, choose] = useState<number | null>(null);
  const [opened, show] = useState(false);
  const remaining = library.map((_, id) => id).filter((id) => !practice.solved(id));
  const id =
    preferred !== null && remaining.includes(preferred)
      ? preferred
      : (remaining.find((i) => library[i].detail === practice.level) ?? remaining[0]);
  const pick = library[id];
  return (
    <section className="panel home-pick">
      <button className="pick-main" onClick={() => (pick ? show(true) : browse())}>
        <span className="pick-icon">
          {pick ? <Logo p={pick.platform} /> : <CircleCheck size={23} />}
        </span>
        <span className="pick-copy" aria-live="polite">
          <small>Practice pick</small>
          <b>{pick?.title ?? "All sets complete"}</b>
          <span>{pick ? `${pick.detail} · ${pick.topic}` : "Review practice sets"}</span>
        </span>
        <ArrowRight size={17} className="green" />
      </button>
      {remaining.length > 1 && (
        <button
          className="pick-swap"
          aria-label="Suggest another unsolved problem"
          onClick={() => choose(remaining[(remaining.indexOf(id) + 1) % remaining.length])}
        >
          <Shuffle size={18} />
        </button>
      )}
      {opened && pick && (
        <ProblemSheet
          selected={id}
          solved={practice.solved}
          record={record}
          close={() => show(false)}
        />
      )}
    </section>
  );
}

function WeekOverview({
  plan,
  series,
  saved,
  goals,
  openSolves,
  openQuests,
  events,
}: {
  plan: ReturnType<typeof useGoals>;
  series: number[];
  saved: Listing[];
  goals: () => void;
  openSolves: () => void;
  openQuests: () => void;
  events: (id: string) => void;
}) {
  const weekly = plan.quests.filter((q) => q.weekly);
  const solved = series.slice(-(monday + 1)).reduce((sum, n) => sum + n, 0);
  const metrics = [
    { name: "Solves", count: solved, target: plan.weeklyGoal, Icon: CodeXml, onOpen: openSolves },
    {
      name: "Quests",
      count: weekly.filter((q) => q.count >= q.target).length,
      target: weekly.length,
      Icon: Zap,
      onOpen: openQuests,
    },
  ];
  const event = saved
    .filter((item) => !item.start || item.start + (item.duration ?? 0) > Date.now())
    .sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity))[0];
  return (
    <section className="panel home-week">
      <div className="between">
        <h2>This week</h2>
        <button className="link" onClick={goals}>
          View goals <ChevronRight size={15} />
        </button>
      </div>
      <div className="week-metrics">
        {metrics.map(({ name, count, target, Icon, onOpen }) => (
          <button
            type="button"
            className="week-metric-btn"
            key={name}
            onClick={onOpen}
            aria-label={`Open ${name} details`}
          >
            <span className="week-ring" aria-hidden="true">
              <svg viewBox="0 0 44 44" fill="none" strokeWidth="4">
                <circle cx="22" cy="22" r="19" stroke="var(--line)" />
                <circle
                  cx="22"
                  cy="22"
                  r="19"
                  stroke="currentColor"
                  strokeLinecap="round"
                  pathLength="100"
                  strokeDasharray={`${target ? Math.min(100, (count / target) * 100) : 0} 100`}
                />
              </svg>
              <Icon size={18} />
            </span>
            <span>
              <b>
                {target ? (
                  <>
                    {count}
                    <small> / {target}</small>
                  </>
                ) : (
                  "Add"
                )}
              </b>
              <small className="week-metric-label">
                {name} <ChevronRight size={12} />
              </small>
            </span>
          </button>
        ))}
      </div>
      <button className="week-event" onClick={() => events(event?.id ?? "")}>
        <span>{event ? <Bookmark size={19} /> : <CalendarDays size={19} />}</span>
        <span>
          <b>{event?.title ?? "Discover hackathons & contests"}</b>
          <span>{event ? `Saved · ${event.when}` : "Live from Unstop, Devpost & InsideKampus"}</span>
        </span>
        <ChevronRight size={17} />
      </button>
    </section>
  );
}

function WeekSectionView({
  section,
  plan,
  history,
  feed,
  back,
  log,
  editTarget,
  openPlatform,
  openProblem,
}: {
  section: "solves" | "quests";
  plan: ReturnType<typeof useGoals>;
  history: ReturnType<typeof buildLiveHistory>;
  feed: Array<{
    title: string;
    platform: number;
    detail: string;
    time: string;
    language?: string;
    dateKey?: string;
  }>;
  back: () => void;
  log: () => void;
  editTarget: () => void;
  openPlatform: (index: number) => void;
  openProblem: (platformIndex: number, title: string) => void;
}) {
  const [questPeriod, setQuestPeriod] = useState<"weekly" | "daily">("weekly");

  const weekDays = Array.from({ length: monday + 1 }, (_, i) => {
    const offset = monday - i;
    const entries = history[offset] ?? [];
    return {
      offset,
      dayName: weekday(offset),
      dateText: shortDate(offset),
      dateKey: dateAgo(offset).toLocaleDateString("sv-SE"),
      entries,
    };
  });
  const weekSolved = weekDays.reduce((sum, d) => sum + d.entries.length, 0);
  const weekPercent = Math.min(100, Math.round((weekSolved / Math.max(plan.weeklyGoal, 1)) * 100));
  const platformSplit = [0, 1, 2].map((p) =>
    weekDays.reduce((sum, d) => sum + d.entries.filter((e) => e.platform === p).length, 0),
  );
  const weekDateKeys = new Set(weekDays.map((d) => d.dateKey));
  const weekFeed = feed.filter((item) => !item.dateKey || weekDateKeys.has(item.dateKey));

  const isWeekly = questPeriod === "weekly";
  const questList = plan.quests.filter((q) => q.weekly === isWeekly);
  const questDone = questList.filter((q) => q.count >= q.target);
  const xpEarned = questDone.reduce((sum, q) => sum + q.xp, 0);
  const xpTotal = questList.reduce((sum, q) => sum + q.xp, 0);
  const questPercent = Math.min(100, Math.round((questDone.length / Math.max(questList.length, 1)) * 100));

  function toggleQuest(q: Quest, nextCount: number) {
    plan.setQuests(plan.quests.map((item) => (item.id === q.id ? { ...item, count: nextCount } : item)));
  }

  return (
    <div className="pd-stack">
      <div className="pd-top">
        <button aria-label="Back to Home" onClick={back}>
          <ArrowLeft size={20} />
        </button>
        <h1>{section === "solves" ? "Weekly solves" : "Weekly quests"}</h1>
        {section === "solves" ? (
          <button className="link" onClick={log}>
            <Plus size={16} />
            Log
          </button>
        ) : (
          <span className="pd-ed-meta">
            {xpEarned} XP
          </span>
        )}
      </div>

      {section === "solves" ? (
        <>
          <section className="panel week-hero-card">
            <div className="between">
              <span className="week-hero-chip">
                {shortDate(monday)} – {shortDate(0)}
              </span>
              <button className="week-hero-edit" onClick={editTarget}>
                <Pencil size={13} /> Edit target
              </button>
            </div>
            <div className="week-hero-main">
              <div>
                <strong>
                  {weekSolved} <small>/ {plan.weeklyGoal}</small>
                </strong>
                <p>
                  {weekSolved >= plan.weeklyGoal
                    ? "Weekly target reached!"
                    : `${plan.weeklyGoal - weekSolved} more ${plan.weeklyGoal - weekSolved === 1 ? "solve" : "solves"} to reach your weekly goal`}
                </p>
              </div>
              <div className="week-hero-pct">
                <span>{weekPercent}%</span>
              </div>
            </div>
            <div className="week-hero-meter" role="progressbar" aria-valuenow={weekPercent}>
              <div style={{ width: `${weekPercent}%` }} />
            </div>
            <div className="week-hero-splits">
              {[0, 1, 2].map((p) => (
                <button key={p} type="button" onClick={() => openPlatform(p)}>
                  <Logo p={p} />
                  <span>
                    <b>{platformSplit[p]}</b>
                    <small>{platforms[p]}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="panel pd-editorial-card">
            <div className="between pd-ed-head">
              <h2>Day-by-day cadence</h2>
              <span className="pd-ed-meta">{weekSolved} this week</span>
            </div>
            <div className="week-bars-grid">
              {weekDays.map((d) => {
                const maxDay = Math.max(...weekDays.map((x) => x.entries.length), 1);
                const hPct = d.entries.length ? Math.max(18, Math.round((d.entries.length / maxDay) * 100)) : 6;
                const isToday = d.offset === 0;
                return (
                  <div
                    key={d.dateKey}
                    className={`week-bar-col${d.entries.length > 0 ? " is-active" : ""}${isToday ? " is-today" : ""}`}
                  >
                    <small className="week-bar-num">{d.entries.length}</small>
                    <div className="week-bar-track">
                      <i style={{ height: `${hPct}%` }} />
                    </div>
                    <b>{d.dayName.slice(0, 3)}</b>
                  </div>
                );
              })}
            </div>
            <div className="streak-recent-days mt-3">
              {weekDays
                .slice()
                .reverse()
                .map((d) => (
                  <div className="streak-day-row" key={d.dateKey}>
                    <div>
                      <b>
                        {d.dayName} · {d.dateText}
                      </b>
                      <small>
                        {d.entries.length > 0
                          ? [
                              d.entries.filter((e) => e.platform === 0).length
                                ? `${d.entries.filter((e) => e.platform === 0).length} LeetCode`
                                : "",
                              d.entries.filter((e) => e.platform === 1).length
                                ? `${d.entries.filter((e) => e.platform === 1).length} Codeforces`
                                : "",
                              d.entries.filter((e) => e.platform === 2).length
                                ? `${d.entries.filter((e) => e.platform === 2).length} GitHub`
                                : "",
                            ]
                              .filter(Boolean)
                              .join(" · ")
                          : "No activity recorded"}
                      </small>
                    </div>
                    <span className={d.entries.length > 0 ? "is-done" : ""}>
                      {d.entries.length} {d.entries.length === 1 ? "solve" : "solves"}
                    </span>
                  </div>
                ))}
            </div>
          </section>

          <section className="panel pd-list">
            <div className="between">
              <div>
                <h2>Solved &amp; synced items</h2>
                <small className="muted">
                  {weekFeed.length} synced {weekFeed.length === 1 ? "item" : "items"} matched this week
                </small>
              </div>
              <button className="link" onClick={log}>
                <Plus size={15} /> Log solve
              </button>
            </div>
            {weekFeed.length === 0 ? (
              <p className="muted py-3 text-sm">
                No synced or logged solves recorded this week yet. Tap Log solve to add one now.
              </p>
            ) : (
              <div className="week-feed-cards">
                {weekFeed.map((item, i) => (
                  <button
                    className="week-feed-card"
                    key={`${item.title}-${i}`}
                    onClick={() => openProblem(item.platform, item.title)}
                  >
                    <Logo p={item.platform} />
                    <div className="grow min-w-0">
                      <div className="week-feed-top">
                        <span>{platforms[item.platform]}</span>
                        <small>{item.time}</small>
                      </div>
                      <b className="block truncate">{item.title}</b>
                      <div className="pd-meta mt-1">
                        <span className="pd-tag" data-level={item.detail}>
                          {item.detail}
                        </span>
                        {item.language && <span className="pd-lang-chip">{item.language}</span>}
                      </div>
                    </div>
                    <ChevronRight size={16} className="muted shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <div className="period-switch" data-week={isWeekly}>
            {(["weekly", "daily"] as const).map((mode) => (
              <button
                key={mode}
                aria-pressed={questPeriod === mode}
                onClick={() => setQuestPeriod(mode)}
              >
                {mode === "weekly" ? "This week" : "Today"}
              </button>
            ))}
          </div>

          <section className="panel week-hero-card">
            <div className="between">
              <span className="week-hero-chip">{isWeekly ? "Weekly quests" : "Daily quests"}</span>
              <span className="week-hero-chip">
                {isWeekly ? `${shortDate(monday)} – ${shortDate(0)}` : shortDate(0)}
              </span>
            </div>
            <div className="week-hero-main">
              <div>
                <strong>
                  {questDone.length} <small>/ {questList.length}</small>
                </strong>
                <p>
                  {xpEarned} / {xpTotal} XP earned ·{" "}
                  {questDone.length === questList.length
                    ? "All quests completed!"
                    : `${xpTotal - xpEarned} XP remaining`}
                </p>
              </div>
              <div className="week-hero-pct">
                <span>{questPercent}%</span>
              </div>
            </div>
            <div className="week-hero-meter" role="progressbar" aria-valuenow={questPercent}>
              <div style={{ width: `${questPercent}%` }} />
            </div>
          </section>

          <section className="panel quest-panel">
            {questList.map((q) => {
              const complete = q.count >= q.target;
              return (
                <div className="quest-line row" key={q.id}>
                  {q.rule ? (
                    <div className="quest-check auto-count">
                      <span>{complete ? <CircleCheck size={17} /> : <RefreshCw size={14} />}</span>
                    </div>
                  ) : (
                    <button
                      className="quest-check"
                      aria-label={`${complete ? "Undo" : "Advance"} ${q.title}`}
                      aria-pressed={complete}
                      onClick={() => toggleQuest(q, complete ? q.target - 1 : q.count + 1)}
                    >
                      <span>
                        {complete ? (
                          <Check size={16} strokeWidth={3} />
                        ) : q.target > 1 ? (
                          <Plus size={16} />
                        ) : null}
                      </span>
                    </button>
                  )}
                  <div className="quest-copy grow">
                    <b className={complete ? "line-through muted" : ""}>{q.title}</b>
                    {q.rule && (
                      <p className="quest-rule">
                        Auto · {platforms[q.rule.platform] ?? "Both platforms"} ·{" "}
                        {q.rule.difficulty === "Any" ? "All levels" : q.rule.difficulty}
                      </p>
                    )}
                    <div>
                      <span className="xp-chip">+{q.xp} XP</span>
                      {q.target > 1 && (
                        <small>
                          {q.count} / {q.target}
                        </small>
                      )}
                      {complete && <small className="green">Completed</small>}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
// Build all reporting periods strictly from real synced heatmap + submissions + session logs.
function buildLiveHistory(
  heatmapData:
    | { date: string; count: number; leetcode?: number; codeforces?: number; github?: number }[]
    | undefined,
  recentLogs: { platform: number; detail: string; dateKey: string }[] | undefined,
  logs: LogEntry[],
) {
  const mapByDate = new Map<string, { count: number; leetcode: number; codeforces: number; github: number }>();
  for (const h of heatmapData ?? []) {
    const prev = mapByDate.get(h.date) ?? { count: 0, leetcode: 0, codeforces: 0, github: 0 };
    mapByDate.set(h.date, {
      count: prev.count + h.count,
      leetcode: prev.leetcode + (h.leetcode ?? 0),
      codeforces: prev.codeforces + (h.codeforces ?? 0),
      github: prev.github + (h.github ?? 0),
    });
  }
  const subsByDate = new Map<string, { platform: number; detail: string }[]>();
  for (const s of recentLogs ?? []) {
    const arr = subsByDate.get(s.dateKey) ?? [];
    arr.push({ platform: s.platform, detail: s.detail });
    subsByDate.set(s.dateKey, arr);
  }
  return Array.from({ length: 180 }, (_, ago) => {
    const key = dateAgo(ago).toLocaleDateString("sv-SE");
    const realSubs = subsByDate.get(key) ?? [];
    const dayRow = mapByDate.get(key);
    const lcTotal = dayRow?.leetcode ?? 0;
    const cfTotal = dayRow?.codeforces ?? 0;
    const ghTotal = dayRow?.github ?? 0;
    const lcFromSubs = realSubs.filter((s) => s.platform === 0).length;
    const cfFromSubs = realSubs.filter((s) => s.platform === 1).length;
    const ghFromSubs = realSubs.filter((s) => s.platform === 2).length;
    const extraLc = Math.max(0, lcTotal - lcFromSubs);
    const extraCf = Math.max(0, cfTotal - cfFromSubs);
    const extraGh = Math.max(0, ghTotal - ghFromSubs);
    const entries = [
      ...realSubs,
      ...Array.from({ length: extraLc }, () => ({ platform: 0, detail: "Synced" })),
      ...Array.from({ length: extraCf }, () => ({ platform: 1, detail: "Synced" })),
      ...Array.from({ length: extraGh }, () => ({ platform: 2, detail: "Contribution" })),
    ];
    return ago === 0 ? [...entries, ...logs] : entries;
  });
}
function Insights({
  history,
  range,
  setRange,
  goal,
  start,
  platformDetails,
}: {
  history: ReturnType<typeof buildLiveHistory>;
  range: number;
  setRange: (n: number) => void;
  goal: number;
  start: (level: string) => void;
  platformDetails?: [LivePlatformDetail, LivePlatformDetail, LivePlatformDetail];
}) {
  const [source, choose] = useState(-1);
  const filtered = history.map((day) =>
    day.filter((e) => (source === -1 ? e.platform !== 2 : e.platform === source)),
  );
  const windowDays = filtered.slice(0, range);
  const entries = windowDays.flat();
  const total = entries.length;
  const previous = filtered.slice(range, range * 2).flat().length;
  const liveDiffCounts = platformDetails
    ? (() => {
        const list = source === -1 ? [platformDetails[0], platformDetails[1]] : [platformDetails[source]];
        return [
          list.reduce((s, p) => s + (p?.easy_solved ?? 0), 0),
          list.reduce((s, p) => s + (p?.medium_solved ?? 0), 0),
          list.reduce((s, p) => s + (p?.hard_solved ?? 0), 0),
        ];
      })()
    : null;
  const liveDiffTotal = liveDiffCounts ? liveDiffCounts.reduce((a, b) => a + b, 0) : 0;
  const counts =
    liveDiffCounts && liveDiffTotal > 0
      ? liveDiffCounts
      : levels.map((l) => entries.filter((e) => e.detail === l).length);
  const mixTotal = counts.reduce((a, b) => a + b, 0);
  const series = windowDays.map((d) => d.length);
  const best = series.indexOf(Math.max(...series));
  const [difficulty, focus] = useState("Medium");
  function download() {
    const rows = windowDays.map((day, i) =>
      [
        dateAgo(i).toLocaleDateString("sv-SE"),
        day.length,
        ...levels.map((l) => day.filter((e) => e.detail === l).length),
      ].join(","),
    );
    const link = document.createElement("a");
    link.href =
      "data:text/csv;charset=utf-8," +
      encodeURIComponent(["Date,Solves,Easy,Medium,Hard", ...rows].join("\n"));
    link.download = `gitfit-${platforms[source] ?? "all"}-${range}d.csv`;
    link.click();
  }
  return (
    <div className="report">
      <div className="segmented">
        {["All solves", "LeetCode", "Codeforces"].map((p, i) => (
          <button key={p} aria-pressed={i - 1 === source} onClick={() => choose(i - 1)}>
            {p}
          </button>
        ))}
      </div>
      <section className="panel mb-5 insights-hero-panel">
        <div className="between">
          <strong>
            {total} <small>solved</small>
          </strong>
          <div className="chart-range">
            {[7, 30, 90].map((n) => (
              <button key={n} aria-pressed={n === range} onClick={() => setRange(n)}>
                {n}D
              </button>
            ))}
          </div>
        </div>
        <p className="insights-delta-line">
          <span className="insights-delta-badge">
            {total >= previous ? "+" : ""}
            {total - previous}
          </span>{" "}
          vs. previous {range} days
        </p>
        <SolveChart key={`${source}-${range}`} series={[...series].reverse()} />
        <div className="report-stats">
          <div>
            <b>{(total / range).toFixed(1)}</b>
            <small>Per day</small>
          </div>
          <div>
            <b>
              {series.filter((n) => n > 0).length}/{range}
            </b>
            <small>Active days</small>
          </div>
          <div>
            <b>{shortDate(best)}</b>
            <small>Best · {series[best]} solves</small>
          </div>
        </div>
        <button className="link mx-auto" onClick={download}>
          <Download size={15} />
          Export daily counts
        </button>
      </section>
      <section className="panel mb-5 breakdown">
        <div className="between">
          <div className="flex items-center gap-2.5">
            <span className="insights-icon-pill purple">
              <Sparkles size={16} />
            </span>
            <div>
              <h2>Difficulty mix</h2>
              <p>Choose a level to practice in Goals.</p>
            </div>
          </div>
        </div>
        <div className="mix-bar">
          {counts.map((n, i) => (
            <i key={i} style={{ flex: mixTotal ? n : 1 }} />
          ))}
        </div>
        {levels.map((l, i) => (
          <button
            className="between w-full"
            key={l}
            onClick={() => focus(l)}
            aria-pressed={l === difficulty}
          >
            <span>
              <i />
              {l}
            </span>
            <small>
              {counts[i]} solves · {Math.round((counts[i] / Math.max(mixTotal, 1)) * 100)}%
            </small>
            <CircleCheck size={16} />
          </button>
        ))}
        <button className="primary w-full mt-4" onClick={() => start(difficulty)}>
          Practice {difficulty.toLowerCase()} problems <ArrowRight size={15} />
        </button>
      </section>
      <section className="panel mb-5 goal-consistency-card">
        <div className="between">
          <div className="flex items-center gap-2.5">
            <span className="insights-icon-pill teal">
              <Target size={16} />
            </span>
            <h2>Goal consistency</h2>
          </div>
          <span className="insights-pct-pill">
            {Math.round((100 * history.slice(0, range).filter((d) => d.length >= goal).length) / range)}%
          </span>
        </div>
        <p className="mt-2">
          At least {goal} solves across platforms on{" "}
          {history.slice(0, range).filter((d) => d.length >= goal).length} of {range} days.
        </p>
        <div className="meter mt-4">
          <div
            style={{
              width: `${(100 * history.slice(0, range).filter((d) => d.length >= goal).length) / range}%`,
            }}
          />
        </div>
      </section>
    </div>
  );
}

function useRewards(
  total: number,
  leet: number,
  logs: LogEntry[],
  quests: Quest[],
  practice: number,
  liveMetrics?: {
    streakBest: number;
    ghRepos: number;
    ghContribs: number;
    contestsTotal: number;
    todayTotal: number;
    cfToday: number;
    lcToday: number;
  },
) {
  const [tracked, track] = useState(5);
  const [favorites, saveFavorites] = useState<number[]>([]);
  const [featuredId, feature] = useState(0);
  const streakBest = liveMetrics?.streakBest ?? 0;
  const ghRepos = liveMetrics?.ghRepos ?? 0;
  const ghContribs = liveMetrics?.ghContribs ?? 0;
  const contestsTotal = liveMetrics?.contestsTotal ?? 0;
  const todayTotal = liveMetrics?.todayTotal ?? logs.length;
  const cfToday = liveMetrics?.cfToday ?? logs.filter((l) => l.platform === 1).length;
  const lcToday = liveMetrics?.lcToday ?? logs.filter((l) => l.platform === 0).length;
  const badges = [
    {
      name: "7-Day Warrior",
      description: "Reach a 7-day coding streak",
      value: streakBest,
      max: 7,
      color: "#ff842b",
    },
    {
      name: "Repo Builder",
      description: "Create 25 GitHub repositories",
      value: ghRepos,
      max: 25,
      color: "#b385ff",
    },
    {
      name: "Commit Champion",
      description: "Earn 1,000 GitHub contributions",
      value: ghContribs,
      max: 1000,
      color: "#36e9c1",
    },
    {
      name: "Contest Veteran",
      description: "Join 50 coding contests",
      value: contestsTotal,
      max: 50,
      color: "#60acff",
    },
    {
      name: "Unstoppable",
      description: "Reach a 30-day coding streak",
      value: streakBest,
      max: 30,
      color: "#dd73fb",
    },
    {
      name: "Problem Solver",
      description: "Solve 500 problems across LeetCode and Codeforces",
      value: total,
      max: 500,
      color: "#ffbf3e",
    },
    {
      name: "Triple Digits",
      description: "Solve 100 LeetCode problems",
      value: leet,
      max: 100,
      color: "#53ceff",
    },
    {
      name: "Coding Royalty",
      description: "Solve 1,000 problems across LeetCode and Codeforces",
      value: total,
      max: 1000,
      color: "#ff6853",
    },

    {
      name: "Full Throttle",
      description: "Log five problems in one day",
      value: todayTotal,
      max: 5,
      color: "#fa8061",
    },
    {
      name: "Practice Pro",
      description: "Complete three different practice problems in Goals",
      value: practice,
      max: 3,
      color: "#8865ff",
    },
    {
      name: "Quest Master",
      description: "Have five completed daily or weekly quests",
      value: quests.filter((q) => q.count >= q.target).length,
      max: 5,
      color: "#ff903f",
    },
    {
      name: "Heavy Lifter",
      description: "Log a hard problem today",
      value: logs.filter((l) => l.detail === "Hard").length,
      max: 1,
      color: "#8044f0",
    },
    {
      name: "Orbit",
      description: "Solve three Codeforces problems today",
      value: cfToday,
      max: 3,
      color: "#2474da",
    },
    {
      name: "Double Duty",
      description: "Solve on both LeetCode and Codeforces today",
      value: (lcToday > 0 ? 1 : 0) + (cfToday > 0 ? 1 : 0),
      max: 2,
      color: "#ee5476",
    },
    {
      name: "Summit",
      description: "Finish all nine practice problems in Goals",
      value: practice,
      max: 9,
      color: "#f7920b",
    },
  ].map((b, i) => ({ ...b, id: i, earned: b.value >= b.max, ratio: Math.min(1, b.value / b.max) }));

  return {
    badges,
    tracked,
    track,
    favorites,
    saveFavorites,
    featured: badges[featuredId].earned ? featuredId : 0,
    feature,
  };
}
function art(id: number) {
  const n = id + 1;
  return (
    <div
      aria-hidden="true"
      className="medallion"
      style={{ backgroundPosition: `${((n % 4) * 100) / 3}% ${(Math.floor(n / 4) * 100) / 3}%` }}
    />
  );
}
export type Rewards = ReturnType<typeof useRewards>;
const BadgeRoom = lazy(() => import("./BadgeRoom"));
const now = new Date();
function dateAgo(n: number) {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  return d;
}
const shortDate = (n: number) =>
  dateAgo(n).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const weekday = (n: number) => dateAgo(n).toLocaleDateString("en-US", { weekday: "short" });
const monday = (now.getDay() + 6) % 7;
function Logo({ p }: { p: number }) {
  return p === 0 ? (
    <PlatformLogo platform="leetcode" size={23} />
  ) : p === 2 ? (
    <PlatformLogo platform="github" size={24} />
  ) : (
    <PlatformLogo platform="codeforces" size={24} />
  );
}
const weekActivity = [
  [2, 4, 1, 5, 1, 3, 1],
  [0, 1, 2, 2, 3, 3, 1],
  [4, 9, 3, 7, 5, 10, 1],
];
function ActivityBars({ platform, data }: { platform: number; data: number[] }) {
  const peak = Math.max(...data, 1);
  return (
    <span
      className="spark"
      role="img"
      aria-label={`Last seven days: ${data.join(", ")}`}
      style={{ color: colors[platform] }}
      key={data.join(",")}
    >
      {data.map((n, i) => (
        <i
          key={i}
          title={`${shortDate(6 - i)}: ${n}`}
          style={{
            height: `${n ? Math.max(14, (n / peak) * 100) : 6}%`,
            animationDelay: `${i * 85 + platform * 100}ms`,
            opacity: n ? 1 : 0.26,
          }}
        />
      ))}
    </span>
  );
}
function SolveChart({ series }: { series: number[] }) {
  const days = series.length;
  const size = days === 7 ? 1 : days === 30 ? 5 : 10;
  const groups = Array.from({ length: days / size }, (_, i) => {
    const start = days - i * size - 1,
      end = start - size + 1;
    return {
      n: series.slice(i * size, (i + 1) * size).reduce((sum, v) => sum + v, 0),
      label: size === 1 ? weekday(start) : String(dateAgo(start).getDate()),
      date: size === 1 ? shortDate(start) : `${shortDate(start)} – ${shortDate(end)}`,
    };
  });
  const [index, pick] = useState(groups.length - 1);
  const peak = Math.max(...groups.map((g) => g.n), 1);
  const current = groups[index];
  return (
    <div className="solve-chart">
      <div className="between chart-summary" aria-live="polite">
        <span>{current.date}</span>
        <b key={index}>
          {current.n} {current.n === 1 ? "solve" : "solves"}
        </b>
      </div>
      <div className="columns">
        {groups.map(({ n, date, label }, i) => (
          <button
            key={i}
            aria-label={`${date}: ${n} solved`}
            aria-pressed={index === i}
            onClick={() => pick(i)}
            onFocus={() => pick(i)}
          >
            <span className="column">
              <i
                style={{
                  height: `${Math.max(2, (n / peak) * 100)}%`,
                  animationDelay: `${i * 75}ms`,
                }}
              />
            </span>
            <small>{label}</small>
          </button>
        ))}
      </div>
      {size > 1 && <small className="group-note">{size}-day totals · Tap a bar for dates</small>}
    </div>
  );
}
function Heatmap({
  extra,
  heatmapData,
}: {
  extra: number;
  heatmapData?: { date: string; count: number }[];
}) {
  const [months, setMonths] = useState(6);
  const weeks = months === 6 ? 27 : 14;
  const days = (weeks - 1) * 7 + monday + 1;
  const [hover, setHover] = useState<number | null>(null);
  const countMap = new Map<string, number>();
  for (const h of heatmapData ?? []) {
    countMap.set(h.date, (countMap.get(h.date) ?? 0) + h.count);
  }
  const data = Array.from({ length: days }, (_, i) => {
    const n = days - 1 - i;
    const key = dateAgo(n).toLocaleDateString("sv-SE");
    return (countMap.get(key) ?? 0) + (n === 0 ? extra : 0);
  });
  return (
    <section className="panel heat">
      <div className="between">
        <h2>Activity map</h2>
        <label className="select">
          Last {months} months <ChevronDown size={14} />
          <select
            aria-label="Activity range"
            value={months}
            onChange={(e) => {
              setHover(null);
              setMonths(+e.target.value);
            }}
          >
            <option value={3}>Last 3 months</option>
            <option value={6}>Last 6 months</option>
          </select>
        </label>
      </div>
      <div
        className="map"
        key={months}
        style={{ gridTemplateColumns: `25px repeat(${weeks},minmax(0,1fr))` }}
        onMouseLeave={() => setHover(null)}
      >
        {Array.from({ length: weeks }, (_, w) => {
          const d = dateAgo(days - 1 - w * 7);
          return d.getDate() <= 7 && w < weeks - 1 ? (
            <small key={w} style={{ gridColumn: w + 2, gridRow: 1 }}>
              {d.toLocaleString("en-US", { month: "short" })}
            </small>
          ) : null;
        })}
        {["Mon", "Wed", "Fri"].map((s, i) => (
          <small key={s} style={{ gridColumn: 1, gridRow: 2 + i * 2 }}>
            {s}
          </small>
        ))}
        {data.map((v, i) => (
          <i
            key={i}
            onMouseEnter={() => setHover(i)}
            onClick={() => setHover(i)}
            className={"lv" + Math.min(4, Math.ceil(v / 2))}
            style={{
              animationDelay: `${i * 4}ms`,
              gridColumn: 2 + Math.floor(i / 7),
              gridRow: 2 + (i % 7),
            }}
          />
        ))}
      </div>
      <div className="between muted text-xs">
        <span>
          {hover === null
            ? `${data.reduce((a, b) => a + b, 0)} contributions`
            : `${shortDate(days - 1 - hover)} · ${data[hover]} contributions`}
        </span>
        <div className="flex items-center gap-1">
          Less{" "}
          {[0, 1, 2, 3, 4].map((n) => (
            <i key={n} className={"lv" + n} />
          ))}{" "}
          More
        </div>
      </div>
    </section>
  );
}
type Quest = {
  id: number;
  title: string;
  weekly: boolean;
  count: number;
  target: number;
  xp: number;
  rule?: { platform: number; difficulty: string };
};
const initialQuests: Quest[] = [
  { id: 1, title: "Solve an easy problem", weekly: false, count: 0, target: 1, xp: 100, rule: { platform: -1, difficulty: "Easy" } },
  { id: 2, title: "Complete a daily challenge", weekly: false, count: 0, target: 1, xp: 250, rule: { platform: -1, difficulty: "Any" } },
  { id: 3, title: "Refactor a function", weekly: false, count: 0, target: 1, xp: 80 },
  { id: 4, title: "Solve 3 problems this week", weekly: true, count: 0, target: 3, xp: 300, rule: { platform: -1, difficulty: "Any" } },
  { id: 5, title: "Join a coding contest", weekly: true, count: 0, target: 1, xp: 500 },
  { id: 6, title: "Study a new algorithm", weekly: true, count: 0, target: 1, xp: 200 },
];
function useGoals(history: ReturnType<typeof buildLiveHistory>) {
  const [weekly, setWeekly] = useState(false);
  const [targets, setTargets] = useState(initialPlan);
  const [items, setQuests] = useState(initialQuests);
  const week = history.slice(0, monday + 1).flat();
  const quests = items.map((q) => {
    const rule = q.rule;
    if (!rule) return q;
    const count = (q.weekly ? week : history[0]).filter(
      (entry) =>
        (rule.platform === -1 || rule.platform === entry.platform) &&
        (rule.difficulty === "Any" || rule.difficulty === entry.detail),
    ).length;
    return { ...q, count: Math.min(count, q.target) };
  });
  return { weekly, setWeekly, weeklyGoal: targets.weekly, targets, setTargets, quests, setQuests };
}
function Goals({
  reward,
  practice,
  plan,
  editPlan,
  series,
  log,
  badges,
  extra,
  streakNow,
  streakMax,
  heatmapData,
}: {
  reward: ReturnType<typeof useRewards>["badges"][number];
  practice: React.ReactNode;
  plan: ReturnType<typeof useGoals>;
  editPlan: () => void;
  series: number[];
  log: () => void;
  badges: () => void;
  extra: number;
  streakNow: number;
  streakMax: number;
  heatmapData?: {
    date: string;
    count: number;
    leetcode?: number;
    codeforces?: number;
    github?: number;
  }[];
}) {
  const { weekly, setWeekly, weeklyGoal, quests, setQuests } = plan;
  const [sheet, show] = useState<"quest" | "delete" | "streak" | "quests-info" | null>(null);
  const [editing, edit] = useState<Quest | null>(null);
  const period = weekly ? "Weekly" : "Daily";
  const [automatic, setAutomatic] = useState(false);
  const target = weekly ? weeklyGoal : plan.targets.daily;
  const solved = series.slice(weekly ? -(monday + 1) : -1).reduce((sum, n) => sum + n, 0);
  const percent = Math.min(100, Math.round((100 * solved) / target));
  const list = quests.filter((q) => q.weekly === weekly);
  const done = list.filter((q) => q.count >= q.target);
  const xp = done.reduce((a, q) => a + q.xp, 0);
  const possible = list.reduce((a, q) => a + q.xp, 0);

  const bestStreak = Math.max(streakNow, streakMax);
  const todayCount = series[series.length - 1] ?? 0;
  const weekCounts = series.slice(-(monday + 1));
  const weekTotal = weekCounts.reduce((sum, n) => sum + n, 0);
  const weekActiveDays = weekCounts.filter((n) => n > 0).length;
  const todayKey = dateAgo(0).toLocaleDateString("sv-SE");
  const activeDayMap = new Map<
    string,
    { date: string; count: number; leetcode: number; codeforces: number; github: number }
  >();
  for (const h of heatmapData ?? []) {
    const prev = activeDayMap.get(h.date) ?? {
      date: h.date,
      count: 0,
      leetcode: 0,
      codeforces: 0,
      github: 0,
    };
    activeDayMap.set(h.date, {
      date: h.date,
      count: prev.count + h.count,
      leetcode: prev.leetcode + (h.leetcode ?? 0),
      codeforces: prev.codeforces + (h.codeforces ?? 0),
      github: prev.github + (h.github ?? 0),
    });
  }
  if (extra > 0) {
    const prevToday = activeDayMap.get(todayKey) ?? {
      date: todayKey,
      count: 0,
      leetcode: 0,
      codeforces: 0,
      github: 0,
    };
    activeDayMap.set(todayKey, { ...prevToday, count: prevToday.count + extra });
  }
  const activeDays = Array.from(activeDayMap.values())
    .filter((d) => d.count > 0)
    .sort((a, b) => b.date.localeCompare(a.date));
  function update(q: Quest, count: number) {
    setQuests(quests.map((item) => (item.id === q.id ? { ...q, count } : item)));
  }
  function create() {
    setAutomatic(false);
    edit(null);
    show("quest");
  }
  return (
    <div className="planner">
      <div className="between">
        <h1>My goals</h1>
        <button className="primary" onClick={create}>
          <Plus size={17} />
          New quest
        </button>
      </div>
      <div className="period-switch" data-week={weekly}>
        {["Today", "This week"].map((s, i) => (
          <button key={s} aria-pressed={weekly === !!i} onClick={() => setWeekly(!!i)}>
            {s}
          </button>
        ))}
      </div>
      <div key={period}>
        <section className="goal-summary">
          <div className="aim">
            <button className="edit-target" onClick={editPlan}>
              {period} target <Pencil size={14} />
            </button>
            <div className="score" key={solved}>
              {solved}
              <span> / {target}</span>
            </div>
            <p>{solved >= target ? "Target reached!" : "Problems solved"}</p>
            <div
              className="meter"
              role="progressbar"
              aria-label="Solve target"
              aria-valuenow={percent}
            >
              <div style={{ width: `${percent}%` }} />
            </div>
            <button className="primary" onClick={log}>
              <Plus size={16} />
              Log solve
            </button>
          </div>
          <div className="goal-metrics">
            <button
              type="button"
              className="goal-metric-btn"
              onClick={() => show("streak")}
              aria-label="Inspect streak and consistency details"
            >
              <b>
                <Flame size={17} fill="#ff9a34" color="#ff782f" />
                {streakNow} {streakNow === 1 ? "day" : "days"}
              </b>
              <small>
                Current streak <ChevronRight size={12} />
              </small>
            </button>
            <button
              type="button"
              className="goal-metric-btn"
              onClick={() => show("quests-info")}
              aria-label="Inspect quest XP details"
            >
              <b key={xp}>
                <Zap size={17} color="#e49a05" fill="#ffc53d" />
                {xp}
              </b>
              <small>
                Quest XP <ChevronRight size={12} />
              </small>
            </button>
            <button
              type="button"
              className="goal-metric-btn"
              onClick={() => show("quests-info")}
              aria-label="Inspect completed quests breakdown"
            >
              <b>
                <CircleCheck size={17} className="green" />
                {done.length}/{list.length}
              </b>
              <small>
                Quests done <ChevronRight size={12} />
              </small>
            </button>
          </div>
        </section>
        <WeeklyPace value={plan.targets} today={monday} series={series} edit={editPlan} />
        <div className="between quest-title">
          <h2>{period} quests</h2>
          <small>{weekly ? `${shortDate(monday)} – ${shortDate(monday - 6)}` : shortDate(0)}</small>
        </div>
        <section className="panel quest-panel">
          {list.map((q) => {
            const complete = q.count >= q.target;
            return (
              <div className="quest-line row" key={q.id}>
                {q.rule ? (
                  <div className="quest-check auto-count">
                    <span>{complete ? <CircleCheck size={17} /> : <RefreshCw size={14} />}</span>
                  </div>
                ) : (
                  <button
                    className="quest-check"
                    title={
                      complete ? "Undo completion" : q.target === 1 ? "Mark complete" : "Add one"
                    }
                    aria-label={`${complete ? "Undo" : "Advance"} ${q.title}`}
                    aria-pressed={complete}
                    onClick={() => update(q, complete ? q.target - 1 : q.count + 1)}
                  >
                    <span>
                      {complete ? (
                        <Check size={16} strokeWidth={3} />
                      ) : q.target > 1 ? (
                        <Plus size={16} />
                      ) : null}
                    </span>
                  </button>
                )}
                <button
                  className="quest-copy"
                  onClick={() => {
                    setAutomatic(!!q.rule);
                    edit(q);
                    show("quest");
                  }}
                >
                  <b className={complete ? "line-through muted" : ""}>{q.title}</b>
                  {q.rule && (
                    <p className="quest-rule">
                      Auto · {platforms[q.rule.platform] ?? "Both platforms"} ·{" "}
                      {q.rule.difficulty === "Any" ? "All levels" : q.rule.difficulty}
                    </p>
                  )}
                  <div>
                    <span className="xp-chip">+{q.xp} XP</span>
                    {q.target > 1 && (
                      <small>
                        {q.count} / {q.target}
                      </small>
                    )}
                    {complete && <small className="green">Completed</small>}
                  </div>
                  {q.target > 1 && (
                    <div className="meter">
                      <div style={{ width: `${(q.count / q.target) * 100}%` }} />
                    </div>
                  )}
                </button>
                <button
                  className="quest-more"
                  aria-label={"Edit " + q.title}
                  onClick={() => {
                    setAutomatic(!!q.rule);
                    edit(q);
                    show("quest");
                  }}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            );
          })}
          {!list.length && (
            <button className="link" onClick={create}>
              <Plus size={16} />
              Add your first quest
            </button>
          )}
          {!!list.length && (
            <div className="quest-reward">
              <Trophy size={19} />
              <b>
                {done.length === list.length
                  ? "All quests complete!"
                  : `${possible - xp} XP left to earn`}
              </b>
              <span>
                {xp} / {possible} XP
              </span>
            </div>
          )}
        </section>
      </div>
      {practice}
      <button className="milestone panel" onClick={badges}>
        {art(reward.id)}
        <div>
          <small>{reward.earned ? "Badge unlocked" : "Tracking badge"}</small>
          <h2>{reward.name}</h2>
          <p>{reward.description}</p>
          <p>
            {reward.value} / {reward.max}
          </p>
          <div className="meter">
            <div style={{ width: `${reward.ratio * 100}%` }} />
          </div>
        </div>
        <ChevronRight size={18} />
      </button>
      <Heatmap extra={extra} heatmapData={heatmapData} />
      {sheet && (
        <Modal
          title={
            sheet === "delete"
              ? "Delete quest?"
              : sheet === "streak"
                ? "Streak & consistency"
                : sheet === "quests-info"
                  ? `${period} quest details`
                  : editing
                    ? "Edit quest"
                    : "New quest"
          }
          close={() => show(null)}
        >
          {sheet === "streak" && (
            <div className="streak-detail-sheet">
              <div className="streak-detail-grid">
                <div className="streak-detail-tile">
                  <strong>
                    <Flame size={16} fill="#ff9a34" color="#ff782f" />
                    {streakNow} {streakNow === 1 ? "day" : "days"}
                  </strong>
                  <small>Current streak</small>
                </div>
                <div className="streak-detail-tile">
                  <strong>
                    <Trophy size={16} color="#5853dc" />
                    {bestStreak} {bestStreak === 1 ? "day" : "days"}
                  </strong>
                  <small>Best streak</small>
                </div>
                <div className="streak-detail-tile">
                  <strong>{activeDays.length}</strong>
                  <small>Active days</small>
                </div>
              </div>

              <div className="streak-period-box">
                <div className="between">
                  <b>{weekly ? "This week’s streak" : "Today’s status"}</b>
                  <span>
                    {weekly
                      ? `${weekActiveDays}/${monday + 1} active days · ${weekTotal} total`
                      : todayCount > 0
                        ? `${todayCount} logged today`
                        : "0 logged today"}
                  </span>
                </div>
                <p>
                  {todayCount > 0
                    ? `Streak active today with ${todayCount} ${todayCount === 1 ? "activity" : "activities"} recorded.`
                    : streakNow > 0
                      ? `Log 1 problem or commit today to extend your ${streakNow}-day streak.`
                      : bestStreak > 0
                        ? `Your best run is ${bestStreak} ${bestStreak === 1 ? "day" : "days"}. Log 1 problem or commit today to start a new streak.`
                        : "Solve a problem on LeetCode or Codeforces or push a GitHub commit today to start your streak."}
                </p>
                <div className="streak-week-pills">
                  {Array.from({ length: 7 }, (_, i) => {
                    const offset = monday - i;
                    const count =
                      offset >= 0 ? (weekCounts[i] ?? 0) : 0;
                    const active = offset >= 0 && count > 0;
                    const isToday = i === monday;
                    return (
                      <div
                        key={i}
                        className={`streak-week-pill${active ? " is-active" : ""}${isToday ? " is-today" : ""}`}
                      >
                        <small>{weekday(offset)}</small>
                        <span>{active ? <Check size={13} strokeWidth={3} /> : dateAgo(offset).getDate()}</span>
                        <em>{offset < 0 ? "—" : active ? count : "0"}</em>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="streak-recent-days">
                <div className="between mb-2">
                  <b>Recent active days</b>
                  <small className="muted">{activeDays.length} total recorded</small>
                </div>
                {activeDays.length === 0 ? (
                  <p className="muted">No active coding days recorded in the current history yet.</p>
                ) : (
                  activeDays.slice(0, 7).map((d) => {
                    const parsed = new Date(`${d.date}T00:00:00`);
                    const label = Number.isNaN(parsed.getTime())
                      ? d.date
                      : parsed.toLocaleDateString("en-IN", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        });
                    const parts = [
                      d.leetcode ? `${d.leetcode} LC` : "",
                      d.codeforces ? `${d.codeforces} CF` : "",
                      d.github ? `${d.github} GH` : "",
                    ].filter(Boolean);
                    return (
                      <div className="streak-day-row" key={d.date}>
                        <div>
                          <b>{label}</b>
                          <small>{parts.length ? parts.join(" · ") : "Synced platform activity"}</small>
                        </div>
                        <span>
                          {d.count} {d.count === 1 ? "activity" : "activities"}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4">
                <button className="secondary" onClick={() => show(null)}>
                  Close
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    show(null);
                    log();
                  }}
                >
                  <Plus size={16} />
                  Log solve
                </button>
              </div>
            </div>
          )}
          {sheet === "quests-info" && (
            <div className="streak-detail-sheet">
              <div className="streak-detail-grid">
                <div className="streak-detail-tile">
                  <strong>
                    <Zap size={16} color="#e49a05" fill="#ffc53d" />
                    {xp} XP
                  </strong>
                  <small>Earned ({period})</small>
                </div>
                <div className="streak-detail-tile">
                  <strong>{possible - xp} XP</strong>
                  <small>Remaining</small>
                </div>
                <div className="streak-detail-tile">
                  <strong>
                    {done.length}/{list.length}
                  </strong>
                  <small>Quests done</small>
                </div>
              </div>
              <div className="streak-recent-days">
                {list.map((q) => {
                  const isDone = q.count >= q.target;
                  return (
                    <div className="streak-day-row" key={q.id}>
                      <div>
                        <b>{q.title}</b>
                        <small>
                          {q.rule ? "Auto-synced" : "Manual"} · +{q.xp} XP
                        </small>
                      </div>
                      <span className={isDone ? "is-done" : ""}>
                        {isDone ? "Completed" : `${q.count}/${q.target}`}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <button className="secondary" onClick={() => show(null)}>
                  Close
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    setAutomatic(false);
                    edit(null);
                    show("quest");
                  }}
                >
                  <Plus size={16} />
                  New quest
                </button>
              </div>
            </div>
          )}
          {sheet === "quest" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const target = Number(data.get("target"));
                const updated = {
                  id: editing?.id ?? Date.now(),
                  weekly: data.get("period") === "Weekly",
                  title: String(data.get("title")).trim(),
                  count: Math.min(Number(data.get("count")), target),
                  target,
                  xp: Number(data.get("xp")),
                  rule: automatic
                    ? {
                        platform: Number(data.get("source")),
                        difficulty: String(data.get("level")),
                      }
                    : undefined,
                };
                setQuests(
                  editing
                    ? quests.map((q) => (q.id === updated.id ? updated : q))
                    : [updated, ...quests],
                );
                setWeekly(updated.weekly);
                show(null);
              }}
            >
              <label>
                Quest name
                <input
                  required
                  name="title"
                  pattern=".*\S.*"
                  maxLength={64}
                  placeholder="e.g. Practice dynamic programming"
                  defaultValue={editing?.title}
                />
              </label>
              <label>
                Time frame
                <select name="period" defaultValue={period}>
                  <option>Daily</option>
                  <option>Weekly</option>
                </select>
              </label>
              <label>
                Track progress
                <select
                  value={automatic ? "solves" : "manual"}
                  onChange={(e) => setAutomatic(e.target.value === "solves")}
                >
                  <option value="manual">Check off manually</option>
                  <option value="solves">Count matching solves automatically</option>
                </select>
              </label>
              {automatic && (
                <div className="grid grid-cols-2 gap-3">
                  <label>
                    Platform
                    <select name="source" defaultValue={editing?.rule?.platform ?? -1}>
                      <option value={-1}>Both</option>
                      <option value={0}>LeetCode</option>
                      <option value={1}>Codeforces</option>
                    </select>
                  </label>
                  <label>
                    Difficulty
                    <select name="level" defaultValue={editing?.rule?.difficulty ?? "Any"}>
                      {["Any", ...levels].map((level) => (
                        <option key={level}>{level}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <label>
                  Target count
                  <input
                    name="target"
                    type="number"
                    min={1}
                    max={999}
                    required
                    defaultValue={editing?.target ?? 1}
                  />
                </label>
                <label>
                  XP reward
                  <select name="xp" defaultValue={editing?.xp ?? 100}>
                    {Array.from(new Set([50, 100, 250, 500, editing?.xp ?? 100]))
                      .sort((a, b) => a - b)
                      .map((n) => (
                        <option key={n} value={n}>
                          {n} XP
                        </option>
                      ))}
                  </select>
                </label>
              </div>
              {editing && !automatic && (
                <label>
                  Completed
                  <input
                    name="count"
                    type="number"
                    min={0}
                    max={999}
                    required
                    defaultValue={editing.count}
                  />
                </label>
              )}
              <p>
                {automatic
                  ? "Counts matching solves for today or this week, including sample history and new logs. No separate check-in needed."
                  : "Tap the circle to advance this quest. Logging a solve won’t change it."}
              </p>
              <button className="primary">{editing ? "Save changes" : "Create quest"}</button>
              {editing && (
                <button type="button" className="text-red-600" onClick={() => show("delete")}>
                  Delete quest
                </button>
              )}
            </form>
          )}
          {sheet === "delete" && editing && (
            <>
              <p>Remove “{editing.title}” and its progress?</p>
              <div className="grid grid-cols-2 gap-3 mt-5">
                <button className="secondary" onClick={() => show("quest")}>
                  Cancel
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    setQuests(quests.filter((q) => q.id !== editing.id));
                    show(null);
                  }}
                >
                  Delete
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="panel"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="p-6">
        <div className="between mb-6">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
const channels = {
  reminders: { name: "Goals", icon: Target },
  awards: { name: "Badges", icon: Trophy },
  reports: { name: "Insights", icon: ChartNoAxesColumn },
  competitions: { name: "Contests", icon: CalendarDays },
  hackathons: { name: "Hackathons", icon: CodeXml },
  conferences: { name: "Conferences", icon: CalendarDays },
  streaks: { name: "Streaks", icon: Flame },
  updates: { name: "Updates", icon: Sparkles },
  activity: { name: "Activity", icon: CodeXml },
};
type Notice = {
  id: string;
  kind: keyof typeof channels;
  title: string;
  body: string;
  time: string;
  earlier?: boolean;
  action: string;
  visit: () => void;
};
type NoticeState = { read: boolean; saved: boolean; archived: boolean };
function useInbox(items: Notice[], prefs: Preferences) {
  const [flags, setFlags] = useState<Record<string, NoticeState>>({});
  const enabled = items
    .filter((item) => prefs[item.kind])
    .map((item) => ({
      ...item,
      ...(flags[item.id] ?? { read: !!item.earlier, saved: false, archived: false }),
    }));
  const unread = enabled.filter((item) => !item.read && !item.archived).length;
  function update(ids: string[], patch: Partial<NoticeState>) {
    setFlags((old) => {
      const next = { ...old };
      for (const item of enabled) {
        if (ids.includes(item.id))
          next[item.id] = { read: item.read, saved: item.saved, archived: item.archived, ...patch };
      }
      return next;
    });
  }
  return { enabled, unread, update };
}
function Inbox({
  box,
  back,
  settings,
}: {
  box: ReturnType<typeof useInbox>;
  back: () => void;
  settings: () => void;
}) {
  const { enabled, unread, update } = box;
  const [tab, setTab] = useState("All");
  const [type, setType] = useState("");
  const [more, showMore] = useState("");
  const selected = enabled.find((n) => n.id === more);
  const list = enabled.filter(
    (n) =>
      (!type || n.kind === type) &&
      (tab === "Archived"
        ? n.archived
        : !n.archived && (tab === "All" || (tab === "Saved" ? n.saved : !n.read))),
  );
  const clear = () => {
    setTab("All");
    setType("");
  };
  function modify(patch: Partial<NoticeState>) {
    update([more], patch);
    showMore("");
  }
  return (
    <div className="inbox">
      <div className="between inbox-title">
        <button aria-label="Back" onClick={back}>
          <ArrowLeft size={21} />
        </button>
        <h1>Notifications</h1>
        <button aria-label="Notification settings" onClick={settings}>
          <Settings2 size={21} />
        </button>
      </div>
      <section className="mail-hero">
        <div aria-live="polite" key={unread}>
          {unread ? (
            <>
              <strong>{unread} unread</strong>
              <p>{unread === 1 ? "One new update waiting" : "Updates tailored for you"}</p>
            </>
          ) : (
            <>
              <strong>All caught up</strong>
              <p>No unread notifications</p>
            </>
          )}
        </div>
        {unread ? (
          <button
            onClick={() =>
              update(
                enabled.filter((n) => !n.archived).map((n) => n.id),
                { read: true },
              )
            }
          >
            <CheckCheck size={17} />
            Mark all read
          </button>
        ) : (
          <button onClick={settings}>
            <Settings2 size={16} />
            Manage alerts
          </button>
        )}
      </section>
      <div className="mail-tabs">
        {["All", "Unread", "Saved", "Archived"].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
            {t === "Unread" && unread > 0 ? ` (${unread})` : ""}
          </button>
        ))}
      </div>
      <div className="between mail-sort">
        <b>
          {list.length} {list.length === 1 ? "notification" : "notifications"}
        </b>
        <label>
          <ListFilter size={15} />
          {type ? channels[type as keyof typeof channels].name : "All categories"}
          <ChevronDown size={14} />
          <select
            aria-label="Filter notifications by category"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">All categories</option>
            {Object.entries(channels).map(([key, c]) => (
              <option key={key} value={key}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div key={tab + type}>
        {[false, true].map((earlier) => {
          const group = list.filter((n) => !!n.earlier === earlier);
          return (
            group.length > 0 && (
              <section className="mail-group" key={String(earlier)}>
                <h2>{earlier ? "Earlier" : "Today"}</h2>
                {group.map((n, i) => {
                  const Icon = channels[n.kind].icon;
                  return (
                    <article
                      key={n.id}
                      className={`mail-item ${n.kind} ${n.read ? "" : "fresh"}`}
                      style={{ animationDelay: `${Math.min(i, 5) * 60}ms` }}
                    >
                      <button
                        className="mail-open"
                        onClick={() => {
                          update([n.id], { read: true });
                          n.visit();
                        }}
                      >
                        <span className="mail-icon">
                          <Icon size={20} />
                        </span>
                        <div className="mail-copy">
                          <small>
                            {channels[n.kind].name} <span>· {n.time}</span>
                            {!n.read && <em className="mail-unread-pill">Unread</em>}
                          </small>
                          <b>{n.title}</b>
                          <p>{n.body}</p>
                          <span className="mail-action">
                            {n.action}
                            <ChevronRight size={14} />
                          </span>
                        </div>
                      </button>
                      <div className="mail-side-actions">
                        <button
                          className="mail-more"
                          aria-label={`Options for ${n.title}`}
                          onClick={() => showMore(n.id)}
                        >
                          <Ellipsis size={17} />
                        </button>
                        <button
                          className="mail-save"
                          aria-label={`Save ${n.title}`}
                          aria-pressed={n.saved}
                          onClick={() => update([n.id], { saved: !n.saved })}
                        >
                          <Bookmark size={16} fill={n.saved ? "currentColor" : "none"} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>
            )
          );
        })}
      </div>
      {!list.length && (
        <section className="panel mail-empty">
          <InboxIcon size={35} />
          <h2>
            {type
              ? "No matching alerts"
              : tab === "Unread"
                ? "All caught up"
                : tab === "Saved"
                  ? "No saved alerts"
                  : tab === "Archived"
                    ? "Archive is empty"
                    : "No notifications"}
          </h2>
          <p>
            {type
              ? "Try another category."
              : tab === "Saved"
                ? "Tap the bookmark on a notification to keep it here."
                : tab === "Archived"
                  ? "Use the three dots on an alert to archive it."
                  : "New updates will appear here."}
          </p>
          {tab !== "All" || type ? (
            <button className="link" onClick={clear}>
              Show all notifications
            </button>
          ) : (
            <button className="link" onClick={settings}>
              Manage alerts
            </button>
          )}
        </section>
      )}
      {selected && (
        <Modal title="Notification options" close={() => showMore("")}>
          <p className="mb-3">{selected.title}</p>
          <button className="row w-full" onClick={() => modify({ read: !selected.read })}>
            {selected.read ? <Mail /> : <MailOpen />}Mark as {selected.read ? "unread" : "read"}
          </button>
          <button className="row w-full" onClick={() => modify({ saved: !selected.saved })}>
            <Bookmark />
            {selected.saved ? "Remove from saved" : "Save for later"}
          </button>
          <button className="row w-full" onClick={() => modify({ archived: !selected.archived })}>
            {selected.archived ? <ArchiveRestore /> : <Archive />}
            {selected.archived ? "Restore to inbox" : "Archive"}
          </button>
          <button
            className="row w-full"
            onClick={() => {
              showMore("");
              settings();
            }}
          >
            <Settings2 />
            Manage notifications
          </button>
        </Modal>
      )}
    </div>
  );
}

function ShareProfile({ text }: { text: string }) {
  const [status, setStatus] = useState("");
  const preview = useRef<HTMLTextAreaElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied to clipboard.");
    } catch {
      preview.current?.focus();
      preview.current?.select();
      setStatus("Text selected. Use your device’s Copy command.");
    }
  }
  return (
    <div className="share-profile">
      <p>This is what you’ll share. Change what’s included in Preferences → Privacy.</p>
      <textarea ref={preview} aria-label="Profile preview" value={text} readOnly rows={9} />
      <div className="flex gap-2">
        <button className="primary grow" onClick={copy}>
          <Copy size={16} />
          Copy text
        </button>
        <a
          className="secondary grow"
          download="GitFit-portfolio.txt"
          href={"data:text/plain;charset=utf-8," + encodeURIComponent(text)}
        >
          <Download size={16} />
          Save file
        </a>
      </div>
      <p role="status">{status}</p>
    </div>
  );
}
function EditIdentity({
  name,
  bio,
  location,
  initials,
  save,
}: {
  name: string;
  bio: string;
  location: string;
  initials: boolean;
  save: (name: string, bio: string, location: string, initials: boolean) => void;
}) {
  const [draft, setDraft] = useState(name),
    [letters, setLetters] = useState(initials);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fields = new FormData(e.currentTarget);
        save(
          draft.trim(),
          String(fields.get("bio")).trim(),
          String(fields.get("location")).trim(),
          letters,
        );
      }}
    >
      <div className="identity-options">
        <button
          type="button"
          aria-label="Use profile photo"
          aria-pressed={!letters}
          onClick={() => setLetters(false)}
        >
          <img src="/avatar.webp" alt="" />
        </button>
        <button
          type="button"
          aria-label="Use initials"
          aria-pressed={letters}
          onClick={() => setLetters(true)}
        >
          <span className="initials">{monogram(draft)}</span>
        </button>
      </div>
      <label>
        Display name
        <input
          required
          pattern=".*\S.*"
          maxLength={32}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      <label>
        Bio
        <input name="bio" defaultValue={bio} placeholder="What are you building?" maxLength={90} />
      </label>
      <label>
        Location (optional)
        <input
          name="location"
          defaultValue={location}
          placeholder="City or time zone"
          maxLength={40}
        />
      </label>
      <button className="primary">Save changes</button>
    </form>
  );
}
function monogram(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function SupportCenter({ open }: { open: (title: string) => void }) {
  const [hi, language] = useState(false);
  const [query, search] = useState("");
  const faq = hi
    ? [
        [
          "अपना अकाउंट कैसे जोड़ूँ?",
          "प्रोफ़ाइल में Developer portfolio के पास Manage चुनें और अपना LeetCode, Codeforces या GitHub यूज़रनेम या प्रोफ़ाइल लिंक डालें। सेव करते ही लाइव डेटा सिंक हो जाता है।",
        ],
        [
          "फ़ोन पर अलर्ट कैसे जाँचूँ?",
          "Notifications में +91 के बाद अपना 10 अंकों का नंबर डालें और Test alert चुनें। यह सिर्फ़ प्रीव्यू है, असली SMS नहीं भेजा जाता।",
        ],
        [
          "अपनी प्रगति कैसे सेव करूँ?",
          "साइन आउट करने से पहले Export session से अपनी प्रगति की कॉपी डाउनलोड करें। इसे अभी वापस इम्पोर्ट नहीं कर सकते।",
        ],
        [
          "मेरी प्रोफ़ाइल कौन देख सकता है?",
          "आपकी प्रोफ़ाइल ऑनलाइन प्रकाशित नहीं होती। Privacy में तय करें कि शेयर करते समय कौन सी जानकारी दिखाई दे।",
        ],
        [
          "सवाल कैसे दर्ज करूँ?",
          "Home पर Log solve चुनें। सवाल का नाम, प्लेटफ़ॉर्म और कठिनाई भरें। समय और कोड भी जोड़ सकते हैं।",
        ],
      ]
    : [
        [
          "How do I connect a platform?",
          "In Profile → Developer portfolio, select Manage (or tap any unlinked platform) and enter your username or profile URL to connect and sync live activity.",
        ],
        [
          "How do I test an Indian mobile number?",
          "Go to Notifications and enter a 10-digit number next to +91. Test alert previews a message without sending an SMS.",
        ],
        [
          "How can I keep my progress?",
          "Export a session snapshot before reloading or signing out. You can read the JSON file, but this demo cannot import it.",
        ],
        [
          "Who can see my profile?",
          "Nothing is published. Privacy controls what appears in your visitor preview and the profile text you choose to share.",
        ],
        [
          "How do I log a solve?",
          "On Home, select Log solve. Add the problem, platform and difficulty. Solve time and solution code are optional.",
        ],
      ];
  const matches = faq.filter((row) =>
    row.join(" ").toLowerCase().includes(query.toLowerCase().trim()),
  );
  return (
    <div className="help-center" lang={hi ? "hi" : "en"}>
      <div className="segmented">
        {["English", "हिन्दी"].map((s, i) => (
          <button
            key={s}
            aria-pressed={hi === !!i}
            onClick={() => {
              language(!!i);
              search("");
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <input
        type="search"
        placeholder={hi ? "मदद खोजें" : "Search help articles"}
        aria-label="Search support"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {matches.map(([q, a]) => (
        <details key={q}>
          <summary>
            {q}
            <ChevronDown size={16} />
          </summary>
          <p>{a}</p>
        </details>
      ))}
      {!matches.length && <p>{hi ? "कोई नतीजा नहीं मिला।" : "No results. Try another keyword."}</p>}
      <div className="flex gap-2 mt-4">
        <button className="secondary grow" onClick={() => open("Preferences")}>
          {hi ? "सूचनाएँ" : "Notifications"}
        </button>
        <button className="primary grow" onClick={() => open("Export session")}>
          {hi ? "डेटा डाउनलोड करें" : "Export session"}
        </button>
      </div>
    </div>
  );
}
export type LivePlatformDetail = {
  total_solved: number;
  easy_solved: number;
  medium_solved: number;
  hard_solved: number;
  rating: number | null;
  rank: string | null;
  contests_count: number;
  repos: number;
  followers: number;
  following?: number;
  topRepos?: RepoSummary[];
  includesPrivate?: boolean;
};

export type LiveContest = {
  id: string;
  platform: "leetcode" | "codeforces" | "github";
  name: string;
  rank: number | null;
  participated_at: string;
};

export type LiveSubmission = LogEntry & {
  dateKey: string;
};

export type MobileMakeProps = {
  initialPage?: number;
  displayName?: string;
  avatarUrl?: string | null;
  handles?: { leetcode: string; codeforces: string; github: string };
  stats?: { leetcode: number; codeforces: number; github: number };
  platformDetails?: [LivePlatformDetail, LivePlatformDetail, LivePlatformDetail];
  heatmap?: { date: string; count: number; leetcode?: number; codeforces?: number; github?: number }[];
  contests?: LiveContest[];
  todayCount?: number;
  streakNow?: number;
  streakMax?: number;
  recentLogs?: LiveSubmission[];
  onSyncNow?: () => Promise<void>;
  onSyncPlatform?: (platform: "leetcode" | "codeforces" | "github") => Promise<void>;
  onSaveHandles?: (handles: { leetcode: string; codeforces: string; github: string }) => Promise<void>;
  onSignOut?: () => Promise<void>;
};

export default function App(live?: MobileMakeProps) {
  const [ended, end] = useState("");
  if (!ended)
    return (
      <Session
        live={live}
        end={(message) => {
          window.scrollTo(0, 0);
          if (live?.onSignOut && message === "Signed out") {
            void live.onSignOut();
            return;
          }
          end(message);
        }}
      />
    );
  return (
    <main className="wrap exit-view">
      <div className="panel">
        <CodeXml size={42} />
        <h1>{ended}</h1>
        <p>
          Your demo session has ended. Your LeetCode, Codeforces and GitHub accounts are unchanged.
        </p>
        <button className="primary w-full" onClick={() => end("")}>
          Start a new demo
        </button>
      </div>
    </main>
  );
}
const HANDLE_KEYS: CodingPlatformKey[] = ["leetcode", "codeforces", "github"];
const HANDLE_PLACEHOLDERS = [
  "username or leetcode.com/u/...",
  "handle or codeforces.com/profile/...",
  "username or github.com/...",
];

function PlatformHandlesForm({
  initial,
  onSave,
}: {
  initial: [string, string, string];
  onSave: (handles: [string, string, string]) => Promise<void>;
}) {
  const [values, setValues] = useState<[string, string, string]>(initial);
  const [errors, setErrors] = useState<string[]>(["", "", ""]);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    setValues(initial);
    setErrors(["", "", ""]);
    setSubmitError("");
  }, [initial[0], initial[1], initial[2]]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const normalized = values.map((v, i) => normalizePlatformHandle(v, HANDLE_KEYS[i])) as [
      string,
      string,
      string,
    ];
    const nextErrors = normalized.map((h) =>
      h && !isValidPlatformHandle(h) ? "Enter a valid username or profile URL" : "",
    );
    if (nextErrors.some(Boolean)) {
      setErrors(nextErrors);
      return;
    }
    setErrors(["", "", ""]);
    setSubmitError("");
    setSaving(true);
    try {
      await onSave(normalized);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save handles");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <p>
        Enter your usernames or profile URLs to connect LeetCode, Codeforces &amp; GitHub and sync
        your live stats. Leave any field blank to skip or unlink.
      </p>
      {platforms.map((s, i) => (
        <label key={s}>
          {s}
          <input
            name={s}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={160}
            placeholder={HANDLE_PLACEHOLDERS[i]}
            value={values[i]}
            onChange={(e) => {
              const next = [...values] as [string, string, string];
              next[i] = e.target.value;
              setValues(next);
              if (errors[i]) {
                const nextErr = [...errors];
                nextErr[i] = "";
                setErrors(nextErr);
              }
            }}
          />
          {errors[i] && <small className="text-red-500">{errors[i]}</small>}
        </label>
      ))}
      {submitError && <p className="text-xs font-medium text-red-500">{submitError}</p>}
      <button className="primary" disabled={saving}>
        {saving ? "Saving & syncing…" : "Save & sync handles"}
      </button>
    </form>
  );
}

function Session({ end, live }: { end: (message: string) => void; live?: MobileMakeProps }) {
  const [prefs, setPrefs] = useState<Preferences>(() => {
    try {
      const saved = localStorage.getItem("gitfit_prefs_v1");
      if (saved) return { ...defaultPreferences, ...(JSON.parse(saved) as Partial<Preferences>) };
    } catch {
      // ignore storage failure
    }
    return defaultPreferences;
  });
  const [preview, setPreview] = useState<Preferences | null>(null);
  const [prefTab, setPrefTab] = useState(0);
  const appearance = preview ?? prefs;
  useEffect(() => {
    try {
      localStorage.setItem("gitfit_prefs_v1", JSON.stringify(prefs));
    } catch {
      // ignore storage failure
    }
  }, [prefs]);
  function openPreferences(initialTab = 0) {
    setPrefTab(initialTab);
    open("Preferences");
  }
  const [settings, showSettings] = useState(false);
  const [page, change] = useState(live?.initialPage ?? 0),
    [modal, open] = useState(""),
    [logs, add] = useState<LogEntry[]>([]),
    [range, setRange] = useState(7),
    [savedEvents, saveEvents] = useState<Listing[]>([]),
    [eventId, previewEvent] = useState(""),
    [profile, edit] = useState([
      live?.displayName || "Coder",
      live?.handles?.leetcode ?? "",
      live?.handles?.codeforces ?? "",
      live?.handles?.github ?? "",
    ]),
    history = buildLiveHistory(live?.heatmap, live?.recentLogs, logs),
    plan = useGoals(history),
    goal = plan.targets.daily,
    [filter, select] = useState("All");

  useEffect(() => {
    if (typeof live?.initialPage === "number") {
      change(live.initialPage);
    }
  }, [live?.initialPage]);

  useEffect(() => {
    if (!live) return;
    edit((prev) => [
      live.displayName || prev[0],
      live.handles?.leetcode ?? "",
      live.handles?.codeforces ?? "",
      live.handles?.github ?? "",
    ]);
  }, [live?.displayName, live?.handles?.leetcode, live?.handles?.codeforces, live?.handles?.github]);
  const [platform, setPlatform] = useState<number | null>(null);
  const [weekSection, setWeekSection] = useState<"solves" | "quests" | null>(null);
  const [initialProblemTitle, setInitialProblemTitle] = useState<string>("");
  const [workspace, setWorkspace] = useState<WorkspaceData>({
    reviews: {},
    completed: {},
    tasks: {},
  });
  const returnScroll = useRef<number | null>(null);
  function showPlatform(index: number, problemTitle = "") {
    returnScroll.current = window.scrollY;
    open("");
    setWeekSection(null);
    setInitialProblemTitle(problemTitle);
    setPlatform(index);
    window.scrollTo(0, 0);
  }
  function showWeekSection(section: "solves" | "quests") {
    returnScroll.current = window.scrollY;
    open("");
    setPlatform(null);
    setWeekSection(section);
    window.scrollTo(0, 0);
  }
  useLayoutEffect(() => {
    if (platform === null && weekSection === null && returnScroll.current !== null) {
      window.scrollTo(0, returnScroll.current);
      returnScroll.current = null;
    }
  }, [platform, weekSection]);
  function go(i: number) {
    previewEvent("");
    returnScroll.current = null;
    setInitialProblemTitle("");
    setWeekSection(null);
    setPlatform(null);
    showSettings(false);
    inspectBadge(null);
    change(i);
    open("");
    window.scrollTo(0, 0);
  }
  const baseLc = live?.stats?.leetcode ?? 0;
  const baseCf = live?.stats?.codeforces ?? 0;
  const baseGh = live?.stats?.github ?? 0;
  const lcDetail = live?.platformDetails?.[0];
  const cfDetail = live?.platformDetails?.[1];
  const ghDetail = live?.platformDetails?.[2];
  const totalContests = (lcDetail?.contests_count ?? 0) + (cfDetail?.contests_count ?? 0);
  const bestRank = lcDetail?.rank || cfDetail?.rank || "Unranked";
  const today = (live?.todayCount ?? 0) + logs.length,
    percent = Math.min(100, Math.round((today / goal) * 100)),
    total = baseLc + baseCf + logs.length;
  const stats = [
    baseLc + logs.filter((l) => !l.platform).length,
    baseCf + logs.filter((l) => l.platform === 1).length,
    baseGh,
  ];
  const streakNow = live?.streakNow ?? 0;
  const streakMax = live?.streakMax ?? 0;
  const feed = [...logs, ...(live?.recentLogs ?? [])];
  const sparkData = [0, 1, 2].map((p) =>
    history
      .slice(0, 7)
      .reverse()
      .map((day) => day.filter((e) => e.platform === p).length),
  );

  const panels = (
    <div className="platforms">
      {platforms.map((name, i) => (
        <button key={name} className="panel platform" data-brand={name.toLowerCase()} onClick={() => showPlatform(i)}>
          <div className="flex gap-3 items-center">
            <Logo p={i} />
            <h2>{name}</h2>
            <ArrowUpRight size={18} className="ml-auto muted" />
          </div>
          <div className="between mt-5 mb-4">
            <div>
              <strong>{stats[i].toLocaleString("en-US")}</strong>
              <p>{i === 2 ? "Contributions" : "Problems solved"}</p>
            </div>
            <ActivityBars platform={i} data={sparkData[i]} />
          </div>
          <div className="between foot">
            {i === 0 ? (
              <>
                <span>
                  <i />
                  Easy{" "}
                  <b>{(lcDetail?.easy_solved ?? 0) + logs.filter((l) => l.platform === 0 && l.detail === "Easy").length}</b>
                </span>
                <span>
                  <i />
                  Med{" "}
                  <b>
                    {(lcDetail?.medium_solved ?? 0) + logs.filter((l) => l.platform === 0 && l.detail === "Medium").length}
                  </b>
                </span>
                <span>
                  <i />
                  Hard{" "}
                  <b>{(lcDetail?.hard_solved ?? 0) + logs.filter((l) => l.platform === 0 && l.detail === "Hard").length}</b>
                </span>
              </>
            ) : i === 1 ? (
              <>
                <span>
                  Rating <b>{(cfDetail?.rating ?? 0).toLocaleString("en-US")}</b>
                </span>
                <span>
                  Rank <b style={{ color: colors[i] }}>{cfDetail?.rank || "Unranked"}</b>
                </span>
              </>
            ) : (
              <>
                <span>
                  Repos <b>{ghDetail?.repos ?? 0}</b>
                </span>
                <span>
                  Followers <b>{ghDetail?.followers ?? 0}</b>
                </span>
              </>
            )}
          </div>
        </button>
      ))}
    </div>
  );
  const series = history
    .slice(0, range)
    .map((day) => day.length)
    .reverse();
  const practice = usePractice(logs);
  const rewards = useRewards(total, stats[0], logs, plan.quests, practice.count, {
    streakBest: Math.max(streakNow, streakMax),
    ghRepos: ghDetail?.repos ?? 0,
    ghContribs: baseGh,
    contestsTotal: totalContests,
    todayTotal: today,
    cfToday: history[0].filter((e) => e.platform === 1).length,
    lcToday: history[0].filter((e) => e.platform === 0).length,
  });
  const previousBadges = useRef(rewards.badges);
  const [unlocks, setUnlocks] = useState<number[]>([]);
  const [badgeAlerts, setBadgeAlerts] = useState<number[]>([]);
  const latest = rewards.badges[unlocks[0]];
  useEffect(() => {
    const earned = rewards.badges.filter((b) => b.earned && !previousBadges.current[b.id].earned);
    previousBadges.current = rewards.badges;
    if (earned.length && prefs.awards) {
      setBadgeAlerts((ids) => Array.from(new Set([...earned.map((b) => b.id), ...ids])));
      setUnlocks((queue) => [...queue, ...earned.map((b) => b.id)]);
    }
  }, [rewards.badges, prefs.awards]);
  useEffect(() => {
    if (!unlocks.length) return;
    const timer = window.setTimeout(() => setUnlocks((queue) => queue.slice(1)), 4500);
    return () => window.clearTimeout(timer);
  }, [unlocks]);
  const [initialBadge, inspectBadge] = useState<number | null>(null);
  const [scrollPractice, requestPractice] = useState(false);
  function start(level: string) {
    practice.setLevel(level);
    requestPractice(true);
    go(2);
  }
  useEffect(() => {
    if (scrollPractice && page === 2) {
      document.querySelector(".practice")?.scrollIntoView({ block: "center" });
      requestPractice(false);
    }
  }, [page, scrollPractice]);
  function viewBadge(id: number) {
    go(3);
    inspectBadge(id);
  }
  const [returnTo, setReturnTo] = useState({ page: 0, settings: false });
  function toggleInbox() {
    if (page === 6) {
      go(returnTo.page);
      showSettings(returnTo.settings);
      return;
    }
    setReturnTo({ page, settings });
    go(6);
  }
  const noticeItems: Notice[] = [
    ...badgeAlerts
      .filter((id) => rewards.badges[id].earned)
      .map((id) => ({
        id: `badge-${id}`,
        kind: "awards" as const,
        title: `${rewards.badges[id].name} unlocked`,
        body: rewards.badges[id].description + ".",
        time: "Just now",
        action: "View badge",
        visit: () => viewBadge(id),
      })),
    {
      id: `daily-${today}-${goal}`,
      kind: "reminders",
      title:
        today >= goal
          ? "Daily target reached!"
          : `${goal - today} more ${goal - today === 1 ? "solve" : "solves"} to go`,
      body: `You’ve logged ${today} of ${goal} activities today. ${today >= goal ? "Check your remaining quests." : streakNow > 0 ? `Keep your ${streakNow}-day streak going.` : "Start a fresh streak today."}`,
      time: "Today",
      action: "View goals",
      visit: () => {
        plan.setWeekly(false);
        go(2);
      },
    },
    ...logs.map((entry, i) => ({
      id: `log-${logs.length - i}`,
      kind: "activity" as const,
      title: entry.title,
      body: `${entry.detail} logged on ${platforms[entry.platform]}.`,
      time: "This session",
      action: "View activity",
      visit: () => {
        select(platforms[entry.platform]);
        open("Activity history");
      },
    })),
    {
      id: "digest",
      kind: "reports",
      title: "Weekly recap",
      body: `${history.slice(0, 7).flat().filter((e) => e.platform !== 2).length} problems solved across LeetCode and Codeforces in the last 7 days.`,
      time: "7-day summary",
      action: "See insights",
      visit: () => {
        setRange(7);
        go(1);
      },
    },
    {
      id: "streak",
      kind: "streaks",
      title: streakNow > 0 ? `${streakNow}-day streak active` : "Start your streak today",
      body: streakNow > 0 ? `Current streak: ${streakNow} days (Best: ${streakMax} days).` : "Solve a problem or push a commit to start a new streak.",
      time: "Live status",
      earlier: true,
      action: "See streak",
      visit: () => go(2),
    },
    ...(eventCatalog
      .filter((ev) => ev.category === "Contests")
      .slice(0, 1)
      .map((ev) => ({
        id: `contest-${ev.id}`,
        kind: "competitions" as const,
        title: ev.title,
        body: `${ev.host} · ${ev.when}`,
        time: "Upcoming",
        earlier: true,
        action: "View contest",
        visit: () => {
          go(4);
          previewEvent(ev.id);
        },
      }))),
    ...(eventCatalog
      .filter((ev) => ev.category === "Hackathons")
      .slice(0, 1)
      .map((ev) => ({
        id: `hack-${ev.id}`,
        kind: "hackathons" as const,
        title: ev.title,
        body: `${ev.host} · ${ev.when}`,
        time: "Live",
        earlier: true,
        action: "View hackathon",
        visit: () => {
          go(4);
          previewEvent(ev.id);
        },
      }))),
    ...(eventCatalog
      .filter((ev) => ev.category === "Conferences" || ev.category === "Workshops")
      .slice(0, 1)
      .map((ev) => ({
        id: `conf-${ev.id}`,
        kind: "conferences" as const,
        title: ev.title,
        body: `${ev.host} · ${ev.when}`,
        time: "Featured",
        earlier: true,
        action: "View session",
        visit: () => {
          go(4);
          previewEvent(ev.id);
        },
      }))),
    {
      id: "github",
      kind: "activity",
      title: `${baseGh} GitHub contributions`,
      body: `${ghDetail?.repos ?? 0} public repositories · ${ghDetail?.followers ?? 0} followers synced from GitHub.`,
      time: "Synced",
      earlier: true,
      action: "View GitHub",
      visit: () => showPlatform(2),
    },
    {
      id: "updates-release",
      kind: "updates",
      title: "Dark & Liquid Glass UI upgraded",
      body: "Deep Codeforces & GitHub repo views, pastel charts, and auto location privacy are live.",
      time: "What’s new",
      earlier: true,
      action: "Try Theme",
      visit: () => openPreferences(1),
    },
  ];
  const inbox = useInbox(noticeItems, prefs);

  const focus = (
    <section className="focus-card">
      <div className="orbit">
        <AmbientVideo className="orbit-video" src="/orbit-goal-bg.mp4" />
        <span className="stardust" aria-hidden="true" />
        <button className="edit-target" onClick={() => open("Coding targets")}>
          Today’s goal <Pencil size={13} />
        </button>
        <div className="score" key={`${goal}-${today}`}>
          {today}
          <span> / {goal}</span>
        </div>
        <p>{percent === 100 ? "Goal completed!" : "Problems solved"}</p>
        <button className="log-button" onClick={() => open("Log solve")}>
          <Plus size={17} strokeWidth={2.5} />
          Log solve
        </button>
      </div>
      <button className="streak-strip" onClick={() => go(page === 0 ? 2 : 1)}>
        <div className="between">
          <b>
            <Flame size={20} color="#ff792f" fill="#ff9c44" />
            {streakNow}-day streak
          </b>
          <span>
            <Trophy size={14} /> Best: {streakMax} days
          </span>
        </div>
        <div className="calendar-week">
          {Array.from({ length: 7 }, (_, i) => {
            const offset = monday - i;
            const coded = offset >= 0 && (history[offset]?.length ?? 0) > 0;
            return (
              <div key={i} className={i === monday ? "current" : ""}>
                <small>{weekday(offset)}</small>
                <span>
                  {coded ? <Check size={16} strokeWidth={3} /> : dateAgo(offset).getDate()}
                </span>
              </div>
            );
          })}
        </div>
      </button>
    </section>
  );
  const recent = (full = false) => {
    const visibleItems = feed
      .filter((item) => !full || filter === "All" || platforms[item.platform] === filter)
      .slice(0, full ? undefined : 3);
    if (visibleItems.length === 0) {
      return <p className="muted py-3 text-sm">No recent activity synced yet.</p>;
    }
    return (
      <div>
        {visibleItems.map((item, i) => (
          <button
            className="row w-full text-left"
            key={`${item.title}-${i}`}
            onClick={() => showPlatform(item.platform, item.title)}
          >
            <Logo p={item.platform} />
            <div className="grow min-w-0">
              <b className="block truncate">{item.title}</b>
              <p>
                {platforms[item.platform]} · {item.detail}
                {item.language ? ` · ${item.language}` : ""}
              </p>
            </div>
            <small>{item.time}</small>
            <ChevronRight size={15} className="muted shrink-0" />
          </button>
        ))}
      </div>
    );
  };

  const [identity, setIdentity] = useState(() => {
    try {
      const saved = localStorage.getItem("gitfit_identity_v1");
      if (saved) {
        return {
          bio: "Multi-platform coder",
          location: "",
          initials: false,
          ...(JSON.parse(saved) as { bio?: string; location?: string; initials?: boolean }),
        };
      }
    } catch {
      // ignore storage failure
    }
    return {
      bio: "Multi-platform coder",
      location: "",
      initials: false,
    };
  });
  useEffect(() => {
    try {
      localStorage.setItem("gitfit_identity_v1", JSON.stringify(identity));
    } catch {
      // ignore storage failure
    }
  }, [identity]);

  const avatar = identity.initials ? (
    <span className="initials">{monogram(profile[0])}</span>
  ) : (
    <img src={live?.avatarUrl || "/avatar.webp"} alt="" />
  );
  const earnedBadges = rewards.badges.filter((b) => b.earned);
  const featured = rewards.badges[rewards.featured];
  const shareText = [
    profile[0],
    identity.bio,
    prefs.includeLocation ? identity.location : "",
    prefs.includeStats
      ? `${total} problems solved · ${totalContests} contests · ${streakNow}-day streak\n${earnedBadges.length} badges${earnedBadges.length > 0 ? ` · Featured: ${featured.name}` : ""}`
      : "",
    ...(prefs.includeLinks
      ? platforms
          .map((name, i) =>
            profile[i + 1] ? `${name}: ${profileUrls[i]}${encodeURIComponent(profile[i + 1])}` : "",
          )
          .filter(Boolean)
      : []),
    prefs.heatmap
      ? `Last 7 days: ${history
          .slice(0, 7)
          .reverse()
          .map((d) => "▁▂▃▄▅▆▇█"[Math.min(d.length, 7)])
          .join("")}`
      : "",
    "GitFit",
  ]
    .filter(Boolean)
    .join("\n");
  function settingsPage(value: boolean) {
    showSettings(value);
    window.scrollTo(0, 0);
  }
  const support = (
    <>
      <div className="between account-title">
        <h2>Help & support</h2>
      </div>
      <section className="panel account-menu">
        {menuItem(Headphones, "Support center", "FAQs and guides · English / हिन्दी")}
        {menuItem(HelpCircle, "About GitFit", "Data sources, sync & session limits")}
      </section>
      <button className="exit-button" onClick={() => open("Sign out")}>
        <LogOut size={17} />
        Sign out
      </button>
    </>
  );
  function menuItem(icon: typeof Target, label: string, note: string, action = () => open(label)) {
    const Icon = icon;
    return (
      <button className="account-link" onClick={action}>
        <span>
          <Icon size={18} />
        </span>
        <div>
          <b>{label}</b>
          <p>{note}</p>
        </div>
        <ChevronRight size={17} />
      </button>
    );
  }
  const quickSettings = (
    <section className="panel account-menu">
      {menuItem(Settings2, "Preferences", "Notifications, theme & privacy", () => openPreferences(0))}
      {menuItem(Target, "Coding targets", `${goal} daily · ${plan.weeklyGoal} weekly`)}
    </section>
  );
  const accountPage = settings ? (
    <div className="account settings-view" key="settings">
      <div className="account-heading">
        <button aria-label="Back to profile" onClick={() => settingsPage(false)}>
          <ArrowLeft size={21} />
        </button>
        <h1>Settings</h1>
      </div>
      <h2>Account</h2>
      <section className="panel account-menu">
        {menuItem(UserRound, "Edit profile", "Photo, display name, bio & location")}
        {menuItem(Link2, "Platform handles", "LeetCode, Codeforces & GitHub")}
        {menuItem(Award, "Featured badge", earnedBadges.length > 0 ? featured.name : "No badge unlocked yet")}
      </section>
      <h2>Personalization</h2>
      <ModePicker dark={prefs.dark} change={(dark) => setPrefs({ ...prefs, dark })} />
      {quickSettings}
      <h2>Activity & data</h2>
      <section className="panel account-menu">
        {menuItem(History, "Activity history", "Review logged solves and contributions", () => {
          select("All");
          open("Activity history");
        })}
        {menuItem(Download, "Export session", "Save a JSON snapshot of your progress")}
      </section>
      {support}
      <p className="session-note">Preview settings apply until you reload.</p>
    </div>
  ) : (
    <div className="account" key="profile">
      <div className="between account-heading">
        <h1>My profile</h1>
        <button className="settings-button" onClick={() => settingsPage(true)}>
          <Settings2 size={17} />
          Settings
        </button>
      </div>
      {prefs.publicProfile && (
        <button className="link w-full justify-center" onClick={() => open("Visitor preview")}>
          Preview public profile <ArrowUpRight size={16} />
        </button>
      )}
      <section className="panel profile-hero">
        <div className="sky-cover">
          <AmbientVideo className="sky-cover-video" src="/profile-cover-bg.mp4" />
        </div>
        <button
          aria-label="Edit avatar"
          className="profile-avatar"
          onClick={() => open("Edit profile")}
        >
          {avatar}
          <i>
            <Pencil size={13} />
          </i>
        </button>
        <h2>{profile[0]}</h2>
        {identity.bio && <p>{identity.bio}</p>}
        {identity.location && (
          <small>
            <MapPin size={13} />
            {identity.location}
          </small>
        )}
        <button className="rank-pill" onClick={() => open("Platform rankings")}>
          <Trophy size={16} />
          Best rank <b>{bestRank}</b>
          <ChevronRight size={14} />
        </button>
        <div className="account-actions">
          <button className="primary" onClick={() => open("Edit profile")}>
            <Pencil size={15} />
            Edit profile
          </button>
          <button className="secondary" onClick={() => open("Share profile")}>
            <Share2 size={15} />
            Share
          </button>
        </div>
        <div className="account-stats">
          {[total, streakNow, earnedBadges.length].map((n, i) => (
            <button key={i} onClick={() => go(i + 1)}>
              <strong>{n}</strong>
              <small>{["Solved", "Day streak", "Badges"][i]}</small>
            </button>
          ))}
        </div>
      </section>
      <button
        className="feature-ribbon"
        onClick={() => (earnedBadges.length > 0 ? open("Featured badge") : go(3))}
      >
        {art(featured.id)}
        <span>
          <small>Featured badge</small>
          <b>{earnedBadges.length > 0 ? featured.name : "No badge unlocked yet"}</b>
        </span>
        <span>{earnedBadges.length > 0 ? "Change" : "Explore"}</span>
      </button>
      <div className="between account-title">
        <h2>Developer portfolio</h2>
        <button className="link" onClick={() => open("Platform handles")}>
          Manage
        </button>
      </div>
      <section className="panel portfolio-rows">
        {platforms.map((name, i) => {
          const handle = profile[i + 1];
          return (
            <button
              className="platform-row"
              key={name}
              onClick={() => (handle ? showPlatform(i) : open("Platform handles"))}
            >
              <span className="platform-mark">
                <Logo p={i} />
              </span>
              <div className="platform-info">
                <b>{name}</b>
                <p>{handle ? `@${handle}` : "Not linked · Tap to connect"}</p>
              </div>
              <span className="profile-total">
                <b>{stats[i].toLocaleString("en-US")}</b>
                <small>{i === 2 ? "Contributions" : "Solved"}</small>
              </span>
              <ChevronRight size={16} />
            </button>
          );
        })}
      </section>
      <div className="between account-title">
        <h2>Quick settings</h2>
        <button className="link" onClick={() => settingsPage(true)}>
          View all
          <ChevronRight size={15} />
        </button>
      </div>
      {quickSettings}
      {support}
    </div>
  );
  return (
    <div
      className="app-theme"
      data-motion={appearance.motion}
      data-glass={appearance.glass}
      data-mode={appearance.dark ? "dark" : "light"}
      style={
        {
          "--green": (appearance.dark ? darkAccents : accents)[appearance.accent],
          "--frost": `${appearance.frost}%`,
          "--lens": [0, 1, 2, 3, 5].indexOf(page),
        } as React.CSSProperties
      }
    >
      <header>
        <div className="wrap between">
          <button className="brand" onClick={() => go(0)}>
            <span>
              <img src="/gitfit-logo.png" alt="GitFit" className="brand-logo" />
            </span>
            GitFit
          </button>
          <nav>
            {[0, 1, 2, 3, 5].map((i) => {
              const name = i === 5 ? "Profile" : pages[i];
              const Icon = icons[i];
              return (
                <button
                  key={name}
                  aria-current={page === i ? "page" : undefined}
                  className={page === i ? "active" : ""}
                  onClick={() => go(i)}
                >
                  <span>
                    <Icon size={21} />
                  </span>
                  {i === 0 ? "Home" : name}
                </button>
              );
            })}
          </nav>
          <div className="flex items-center gap-5">
            <button
              aria-label={`Notifications, ${inbox.unread} unread`}
              aria-pressed={page === 6}
              className="relative mail-bell"
              onClick={toggleInbox}
            >
              <Bell size={21} />
              {inbox.unread > 0 && (
                <span key={inbox.unread}>{inbox.unread > 9 ? "9+" : inbox.unread}</span>
              )}
            </button>
            <button
              aria-label="Events"
              aria-pressed={page === 4}
              onClick={() => go(page === 4 ? 0 : 4)}
            >
              <CalendarDays size={20} />
            </button>
            <button aria-label="My profile" onClick={() => go(5)}>
              {avatar}
            </button>
          </div>
        </div>
      </header>
      {platform !== null && (
        <main className="wrap">
          <Suspense fallback={<div className="panel">Opening {platforms[platform]}…</div>}>
            <PlatformPage
              p={platform}
              name={platforms[platform]}
              logo={<Logo p={platform} />}
              handle={profile[platform + 1]}
              profileUrl={profileUrls[platform] + encodeURIComponent(profile[platform + 1])}
              total={stats[platform]}
              logs={[...logs, ...(live?.recentLogs ?? [])]}
              contests={live?.contests}
              onSyncNow={
                live?.onSyncPlatform
                  ? () => live.onSyncPlatform!(HANDLE_KEYS[platform])
                  : live?.onSyncNow
              }
              onConnect={() => {
                setPlatform(null);
                open("Platform handles");
              }}
              detail={live?.platformDetails?.[platform]}
              data={workspace}
              setData={setWorkspace}
              initialTitle={initialProblemTitle}
              onConsumeInitial={() => setInitialProblemTitle("")}
              back={() => {
                setInitialProblemTitle("");
                setPlatform(null);
              }}
              log={() => open("Log solve")}
            />
          </Suspense>
        </main>
      )}
      {weekSection !== null && platform === null && (
        <main className="wrap">
          <WeekSectionView
            section={weekSection}
            plan={plan}
            history={history}
            feed={feed}
            back={() => setWeekSection(null)}
            log={() => open("Log solve")}
            editTarget={() => open("Coding targets")}
            openPlatform={(idx) => showPlatform(idx)}
            openProblem={(pIdx, title) => showPlatform(pIdx, title)}
          />
        </main>
      )}
      <main hidden={platform !== null || weekSection !== null} className="wrap" key={page}>
        {page === 1 && (
          <div className="heading">
            <h1>Performance Insights</h1>
            <p>
              Last {range} days · {shortDate(range - 1)} – {shortDate(0)}
            </p>
          </div>
        )}
        {page === 0 && (
          <div className="greeting">
            <h1>Hey, {profile[0].split(" ")[0]}!</h1>
            <p>
              {now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            </p>
          </div>
        )}
        {page === 0 && focus}
        {page === 0 && (
          <>
            <PracticePick
              practice={practice}
              record={(entry) => add([entry, ...logs])}
              browse={() => start(practice.level)}
            />
            <div className="between sectionTitle">
              <h2>My platforms</h2>
              {profile[1] || profile[2] || profile[3] ? (
                <button
                  className="link"
                  onClick={() => {
                    if (live?.onSyncNow) {
                      void live.onSyncNow();
                    } else {
                      open("Platform sync");
                    }
                  }}
                >
                  <RefreshCw size={14} /> Sync now
                </button>
              ) : (
                <button className="link" onClick={() => open("Platform handles")}>
                  <Link2 size={14} /> Link accounts
                </button>
              )}
            </div>
            {!profile[1] && !profile[2] && !profile[3] && (
              <section className="panel mb-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <b className="block text-sm">Connect your coding accounts</b>
                  <p className="mt-0.5 text-xs">
                    Add your LeetCode, Codeforces, or GitHub handle to sync live stats.
                  </p>
                </div>
                <button
                  type="button"
                  className="primary shrink-0"
                  onClick={() => open("Platform handles")}
                >
                  Connect
                </button>
              </section>
            )}
            <div className="platform-list">
              {platforms.map((name, i) => {
                const handle = profile[i + 1];
                return (
                  <button
                    className="platform-row"
                    key={name}
                    onClick={() => (handle ? showPlatform(i) : open("Platform handles"))}
                  >
                    <span className="platform-mark">
                      <Logo p={i} />
                    </span>
                    <div className="platform-info">
                      <b>{name}</b>
                      <p>
                        {handle
                          ? `@${handle} · ${i === 2 ? "Contributions" : "Problems solved"}`
                          : "Not linked · Tap to connect"}
                      </p>
                    </div>
                    <ActivityBars platform={i} data={sparkData[i]} />
                    <strong>{stats[i].toLocaleString("en-US")}</strong>
                    <ChevronRight size={16} />
                  </button>
                );
              })}
            </div>
            <button className="totals" onClick={() => go(1)}>
              <span>
                <Sparkles size={16} />
                {total} total solves
              </span>
              <span>
                View insights <ArrowRight size={15} />
              </span>
            </button>
            <WeekOverview
              plan={plan}
              series={series}
              saved={savedEvents}
              goals={() => {
                plan.setWeekly(true);
                go(2);
              }}
              openSolves={() => showWeekSection("solves")}
              openQuests={() => showWeekSection("quests")}
              events={(id) => {
                go(4);
                previewEvent(id);
              }}
            />
            <div className="split mt-6">
              <section className="panel">
                <div className="between mb-2">
                  <h2>Recent activity</h2>
                  <button
                    className="link"
                    onClick={() => {
                      select("All");
                      open("Activity history");
                    }}
                  >
                    View all <ChevronRight size={15} />
                  </button>
                </div>
                {recent()}
              </section>
            </div>
          </>
        )}
        {page === 1 && (
          <>
            <Insights
              history={history}
              range={range}
              setRange={setRange}
              goal={goal}
              start={start}
              platformDetails={live?.platformDetails}
            />
            <h2 className="mb-4">All-time stats</h2>
            {panels}
            <div className="split mt-6">
              <Heatmap extra={logs.length} heatmapData={live?.heatmap} />
              <section className="panel contest-panel">
                <div className="between mb-2">
                  <div className="flex items-center gap-2.5">
                    <span className="insights-icon-pill amber">
                      <Trophy size={16} />
                    </span>
                    <h2>Contest history</h2>
                  </div>
                </div>
                {(live?.contests ?? []).length === 0 ? (
                  <p className="py-4">No contests synced yet.</p>
                ) : (
                  (live?.contests ?? []).slice(0, 5).map((c) => (
                    <div className="row" key={c.id}>
                      <Trophy className="green" />
                      <div className="grow min-w-0">
                        <b className="block truncate">{c.name}</b>
                        <p>{new Date(c.participated_at).toLocaleDateString()}</p>
                      </div>
                      {c.rank && <b className="ml-auto">#{c.rank}</b>}
                    </div>
                  ))
                )}
              </section>
            </div>
          </>
        )}
        {page === 2 && (
          <Goals
            plan={plan}
            editPlan={() => open("Coding targets")}
            series={series}
            log={() => open("Log solve")}
            badges={() => viewBadge(rewards.tracked)}
            reward={rewards.badges[rewards.tracked]}
            practice={<Practice practice={practice} record={(entry) => add([entry, ...logs])} />}
            extra={logs.length}
            streakNow={streakNow}
            streakMax={streakMax}
            heatmapData={live?.heatmap}
          />
        )}
        {page === 3 && (
          <Suspense fallback={<div className="panel">Opening trophy room…</div>}>
            <BadgeRoom
              art={art}
              Modal={Modal}
              displayName={profile[0]}
              key={initialBadge ?? "room"}
              rewards={rewards}
              go={go}
              start={start}
              initial={initialBadge}
              log={() => open("Log solve")}
            />
          </Suspense>
        )}
        {page === 4 && (
          <Suspense fallback={<div className="panel">Opening events…</div>}>
            <Events
              saved={savedEvents}
              save={saveEvents}
              initial={eventId}
              alerts={() => openPreferences(0)}
              Modal={Modal}
            />
          </Suspense>
        )}
        {page === 6 && (
          <Inbox box={inbox} back={toggleInbox} settings={() => openPreferences(0)} />
        )}
        {page === 5 && accountPage}
      </main>
      {prefs.awards && latest?.earned && (
        <div className="unlock-notice" role="status" key={latest.id}>
          <button
            onClick={() => {
              setUnlocks([]);
              viewBadge(latest.id);
            }}
          >
            {art(latest.id)}
            <span>
              <small>Badge unlocked</small>
              {latest.name}
            </span>
          </button>
          <button
            aria-label="Dismiss achievement"
            onClick={() => setUnlocks((queue) => queue.slice(1))}
          >
            <X size={18} />
          </button>
        </div>
      )}
      {modal === "Preferences" && (
        <Suspense
          fallback={
            <Modal title="Preferences" close={() => open("")}>
              Loading preferences…
            </Modal>
          }
        >
          <PreferenceSheet
            value={prefs}
            draft={appearance}
            initialTab={prefTab}
            location={identity.location}
            onUpdateLocation={(nextLoc) => setIdentity((prev) => ({ ...prev, location: nextLoc }))}
            set={setPreview}
            save={(next) => {
              setPrefs(next);
              setPreview(null);
              open("");
            }}
            close={() => {
              setPreview(null);
              open("");
            }}
            remove={() => end("Demo profile deleted")}
          />
        </Suspense>
      )}
      {modal && modal !== "Preferences" && (
        <Modal title={modal} close={() => open("")}>
          {modal === "Platform rankings" && (
            <div className="rank-list">
              <p>Live platform ratings &amp; rankings from your synced accounts.</p>
              {[lcDetail, cfDetail, ghDetail].map((detail, i) => (
                <button
                  key={platforms[i]}
                  className="row w-full text-left"
                  onClick={() => showPlatform(i)}
                >
                  <Logo p={i} />
                  <div className="grow">
                    <b>{platforms[i]}</b>
                    <p>
                      {i === 2
                        ? `${detail?.repos ?? 0} repos · ${detail?.followers ?? 0} followers`
                        : `Rating ${(detail?.rating ?? 0).toLocaleString("en-US")}`}
                    </p>
                  </div>
                  <strong>{detail?.rank || `${stats[i]} ${i === 2 ? "contrib" : "solved"}`}</strong>
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
          )}
          {modal === "Log solve" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                add([
                  {
                    title: String(data.get("title")).trim(),
                    platform: platform ?? Number(data.get("platform")),
                    detail: String(data.get("difficulty")),
                    minutes: Number(data.get("minutes")) || undefined,
                    language: String(data.get("language")).trim(),
                    solution: String(data.get("solution")).trim(),
                    time: "Just now",
                  },
                  ...logs,
                ]);
                open("");
              }}
            >
              <label>
                Problem name
                <input
                  required
                  pattern=".*\S.*"
                  name="title"
                  maxLength={80}
                  placeholder="e.g. Contains Duplicate"
                />
              </label>
              <label>
                Platform
                <select
                  name="platform"
                  defaultValue={String(platform ?? 0)}
                  disabled={platform !== null}
                >
                  <option value="0">LeetCode</option>
                  <option value="1">Codeforces</option>
                </select>
              </label>
              <label>
                Difficulty
                <select name="difficulty">
                  <option>Easy</option>
                  <option>Medium</option>
                  <option>Hard</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label>
                  Time (min)
                  <input name="minutes" type="number" min="1" max="9999" placeholder="Optional" />
                </label>
                <label>
                  Language
                  <input name="language" maxLength={30} placeholder="e.g. Python" />
                </label>
              </div>
              <label>
                Solution code (optional)
                <textarea
                  className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-slate-900 mt-2"
                  name="solution"
                  rows={3}
                  spellCheck={false}
                  placeholder="Paste your solution here"
                />
              </label>
              <button className="primary">Log solve</button>
            </form>
          )}
          {modal === "Edit profile" && (
            <EditIdentity
              name={profile[0]}
              {...identity}
              save={(name, bio, location, initials) => {
                edit([name, ...profile.slice(1)]);
                setIdentity({ bio, location, initials });
                open("");
              }}
            />
          )}
          {modal === "Share profile" && <ShareProfile text={shareText} />}
          {modal === "Platform handles" && (
            <PlatformHandlesForm
              initial={[profile[1], profile[2], profile[3]]}
              onSave={async (nextHandles) => {
                edit([profile[0], ...nextHandles]);
                if (live?.onSaveHandles) {
                  await live.onSaveHandles({
                    leetcode: nextHandles[0] ?? "",
                    codeforces: nextHandles[1] ?? "",
                    github: nextHandles[2] ?? "",
                  });
                }
                open("");
              }}
            />
          )}
          {modal === "Featured badge" && (
            <>
              <p>Pick an unlocked badge to showcase on your profile.</p>
              <div className="badge-picker">
                {earnedBadges.map((b) => (
                  <button
                    key={b.id}
                    aria-pressed={featured.id === b.id}
                    onClick={() => {
                      rewards.feature(b.id);
                      open("");
                    }}
                  >
                    {art(b.id)}
                    <b>{b.name}</b>
                    {featured.id === b.id && <Check size={18} />}
                  </button>
                ))}
              </div>
              <button className="link mx-auto" onClick={() => go(3)}>
                Trophy Room <ArrowRight size={16} />
              </button>
            </>
          )}
          {modal === "Coding targets" && (
            <PlanEditor
              value={plan.targets}
              save={(value) => {
                plan.setTargets(value);
                open("");
              }}
            />
          )}
          {modal === "Support center" && <SupportCenter open={open} />}
          {modal === "Sign out" && (
            <>
              <p>
                Signing out clears this demo session, including your settings, logged solves and
                notes. Export a copy first if you need it.
              </p>
              <button className="link my-3" onClick={() => open("Export session")}>
                <Download size={16} />
                Export session
              </button>
              <div className="grid grid-cols-2 gap-3">
                <button className="secondary" onClick={() => open("")}>
                  Cancel
                </button>
                <button className="danger-action" onClick={() => end("Signed out")}>
                  Sign out
                </button>
              </div>
            </>
          )}
          {modal === "Visitor preview" && (
            <>
              <p>Only a preview. No public page has been published.</p>
              <div className="visitor-view">{shareText}</div>
              <button className="primary w-full" onClick={() => open("Share profile")}>
                Share profile
              </button>
            </>
          )}
          {modal === "Export session" && (
            <>
              <p>
                Download your current profile, handles, preferences, targets, quests, earned badges
                and manually logged solves, solution notes, code and project tasks. Includes
                personal details, regardless of your sharing preferences.
              </p>
              <a
                className="primary mt-5"
                download="gitfit-session.json"
                href={
                  "data:application/json;charset=utf-8," +
                  encodeURIComponent(
                    JSON.stringify(
                      {
                        exportedAt: new Date().toISOString(),
                        savedEvents,
                        workspace,
                        profile: {
                          name: profile[0],
                          ...identity,
                          handles: Object.fromEntries(platforms.map((s, i) => [s, profile[i + 1]])),
                        },
                        preferences: prefs,
                        targets: plan.targets,
                        quests: plan.quests,
                        badges: earnedBadges.map((b) => b.name),
                        featured: earnedBadges.length > 0 ? featured.name : null,
                        favoriteBadges: rewards.favorites.map((id) => rewards.badges[id].name),
                        logs,
                      },
                      null,
                      2,
                    ),
                  )
                }
              >
                <Download size={17} />
                Download JSON
              </a>
            </>
          )}
          {modal === "About GitFit" && (
            <div className="about-app">
              <b>What’s included?</b>
              <p>
                GitFit combines a sample coding history with solves you log during this session.
                Platform handles link to public profiles, not authenticated accounts.
              </p>
              <b>How do I keep my progress?</b>
              <p>
                Reloading resets your changes. Export a snapshot before leaving if you want a
                personal copy. The snapshot can’t be imported into this preview.
              </p>
              <button className="secondary w-full" onClick={() => open("Export session")}>
                Export session
              </button>
            </div>
          )}
          {modal === "Platform sync" && (
            <>
              <p>
                This preview uses sample data. Live sync requires a connection to each platform.
              </p>
              {platforms.map((s, i) => (
                <button
                  key={s}
                  className="row w-full"
                  onClick={() => (profile[i + 1] ? showPlatform(i) : open("Platform handles"))}
                >
                  <Logo p={i} />
                  {s}
                  <small className="ml-auto">
                    {profile[i + 1] ? `@${profile[i + 1]}` : "Not linked"}
                  </small>
                </button>
              ))}
              <button className="secondary w-full" onClick={() => open("Platform handles")}>
                Manage handles
              </button>
            </>
          )}
          {modal === "Activity history" && (
            <>
              <select
                aria-label="Filter platform"
                value={filter}
                onChange={(e) => select(e.target.value)}
              >
                {["All", ...platforms].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              {recent(true)}
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
