import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  ChevronRight,
  Clock3,
  CodeXml,
  Copy,
  FolderGit2,
  GitCommitHorizontal,
  GitFork,
  NotebookPen,
  Plus,
  RefreshCw,
  Search,
  Star,
  Timer,
  Trophy,
} from "lucide-react";
import { getLeetCodeProblemDetails } from "@/lib/coding-sync.functions";
import type { Problem, RepoSummary, SolveLog } from "./platformData";

type Review = {
  saved?: boolean;
  notes?: string;
  code?: string;
  minutes?: number;
  language?: string;
};
export type WorkspaceData = {
  reviews: Record<string, Review>;
  completed: Record<string, boolean>;
  tasks: Record<string, string[]>;
};
type ContestItem = {
  id: string;
  platform: "leetcode" | "codeforces" | "github";
  name: string;
  rank: number | null;
  participated_at: string;
};
type Props = {
  p: number;
  name: string;
  logo: ReactNode;
  handle: string;
  profileUrl: string;
  total: number;
  logs: SolveLog[];
  contests?: ContestItem[];
  onSyncNow?: () => Promise<void>;
  back: () => void;
  log: () => void;
  data: WorkspaceData;
  setData: Dispatch<SetStateAction<WorkspaceData>>;
  initialTitle?: string;
  onConsumeInitial?: () => void;
  detail?: {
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
  };
};

const HERO_BG: Record<number, string> = {
  0: "/leetcode-card-bg.jpg",
  1: "/codeforces-card-bg.jpg",
  2: "/github-card-bg.jpg",
};

const number = (n: number) => n.toLocaleString("en-US");

function extractLeetCodeSlug(item: Problem): string {
  if (item.url) {
    const match = item.url.match(/leetcode\.com\/problems\/([^/?#]+)/i);
    if (match?.[1]) return match[1].toLowerCase();
  }
  return item.title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function extractCodeforcesRef(item: Problem): string | null {
  if (!item.url) return null;
  const match = item.url.match(/problem(?:set\/problem)?\/(\d+)\/([A-Z0-9]+)/i);
  if (match) return `${match[1]}${match[2]}`;
  return null;
}

function formatLanguage(raw: string): string {
  const key = raw.trim().toLowerCase();
  const map: Record<string, string> = {
    python3: "Python 3",
    python: "Python",
    cpp: "C++",
    "c++": "C++",
    c: "C",
    java: "Java",
    javascript: "JavaScript",
    typescript: "TypeScript",
    golang: "Go",
    go: "Go",
    rust: "Rust",
    kotlin: "Kotlin",
    swift: "Swift",
  };
  return map[key] ?? raw;
}

const LANG_COLORS = ["#4f46e5", "#06b6d4", "#f59e0b", "#10b981", "#ec4899"];
const DIFF_COLORS: Record<"Easy" | "Medium" | "Hard", string> = {
  Easy: "#10b981",
  Medium: "#f59e0b",
  Hard: "#f43f5e",
};

function DifficultyDonut({
  rows,
  total,
}: {
  rows: Array<{ level: "Easy" | "Medium" | "Hard"; count: number }>;
  total: number;
}) {
  const r = 42;
  const circumference = 2 * Math.PI * r;
  const nonZero = rows.filter((row) => row.count > 0);
  const gap = nonZero.length > 1 ? 5 : 0;
  const usable = Math.max(circumference - gap * nonZero.length, 0);

  let offset = 0;
  return (
    <div className="pd-donut-wrap">
      <svg viewBox="0 0 108 108" className="pd-donut" aria-hidden="true">
        <circle className="pd-donut-track" cx="54" cy="54" r={r} />
        {nonZero.map((row) => {
          const slice = (row.count / Math.max(total, 1)) * usable;
          const dashArray = `${slice} ${circumference - slice}`;
          const dashOffset = -offset;
          offset += slice + gap;
          return (
            <circle
              key={row.level}
              className="pd-donut-arc"
              cx="54"
              cy="54"
              r={r}
              stroke={DIFF_COLORS[row.level]}
              strokeDasharray={dashArray}
              strokeDashoffset={dashOffset}
            />
          );
        })}
      </svg>
      <div className="pd-donut-center">
        <strong>{number(total)}</strong>
        <small>SOLVED</small>
      </div>
    </div>
  );
}

function metrics(items: [string | number, string][]) {
  return (
    <div className="pd-numbers">
      {items.map(([v, k]) => (
        <div key={k}>
          <b>{v}</b>
          <small>{k}</small>
        </div>
      ))}
    </div>
  );
}

function CopyCode({ code }: { code: string }) {
  const [label, set] = useState("Copy");
  const pre = useRef<HTMLPreElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      set("Copied");
    } catch {
      if (pre.current) {
        const selection = window.getSelection();
        selection?.selectAllChildren(pre.current);
        set("Selected · copy manually");
      }
    }
  }
  return (
    <div className="pd-code">
      <button onClick={copy}>
        <Copy size={14} />
        {label}
      </button>
      <pre ref={pre}>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function ProblemView({
  p,
  item,
  review,
  update,
}: {
  p: number;
  item: Problem;
  review: Review;
  update: (r: Review) => void;
}) {
  const [writing, write] = useState(false);
  const lcSlug = p === 0 ? extractLeetCodeSlug(item) : "";
  const cfRef = p === 1 ? extractCodeforcesRef(item) : null;

  const lcDetailQuery = useQuery({
    queryKey: ["lc-problem-detail", lcSlug],
    queryFn: () => getLeetCodeProblemDetails({ data: { titleSlug: lcSlug } }),
    enabled: p === 0 && Boolean(lcSlug),
    staleTime: 1000 * 60 * 60,
    retry: 1,
  });

  const lcInfo = lcDetailQuery.data;
  const displayDifficulty =
    lcInfo?.difficulty || (item.detail && item.detail !== "Solved" ? item.detail : "Accepted");
  const displayTags =
    lcInfo?.topicTags?.length ? lcInfo.topicTags : (item.tags ?? []);

  return (
    <div className="pd-stack">
      <section className="panel pd-problem">
        <div className="between">
          <span className="pd-tag" data-level={displayDifficulty}>
            {lcInfo?.questionFrontendId
              ? `#${lcInfo.questionFrontendId} · ${displayDifficulty}`
              : cfRef
                ? `Problem ${cfRef} · ${displayDifficulty}`
                : displayDifficulty}
          </span>
          <small>{item.time}</small>
        </div>
        <h1>{lcInfo?.title || item.title}</h1>
        <p>
          {p === 0
            ? "LeetCode submission"
            : p === 1
              ? "Codeforces submission"
              : "GitHub activity"}
          {item.language ? ` · ${item.language}` : ""}
        </p>

        {displayTags.length > 0 && (
          <div className="pd-chips mt-3">
            {displayTags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        )}

        {metrics(
          p === 0
            ? [
                [lcInfo?.acRate != null ? `${lcInfo.acRate.toFixed(1)}%` : "—", "Acceptance"],
                [item.language || "—", "Language"],
                [
                  item.minutes
                    ? `${item.minutes}m`
                    : lcInfo?.likes
                      ? lcInfo.likes.toLocaleString("en-US")
                      : item.verdict || "Accepted",
                  item.minutes ? "Time logged" : lcInfo?.likes ? "Likes" : "Verdict",
                ],
              ]
            : [
                [item.detail || "Rated", p === 1 ? "Rating" : "Type"],
                [item.language || item.tags?.[0] || "—", p === 1 ? "Language" : "Repository"],
                [item.verdict || "Accepted", "Verdict"],
              ],
        )}

        {item.url && (
          <a className="primary mt-2" href={item.url} target="_blank" rel="noreferrer">
            Open on {p === 0 ? "LeetCode" : p === 1 ? "Codeforces" : "GitHub"}{" "}
            <ArrowUpRight size={16} />
          </a>
        )}
      </section>

      {p === 0 && (
        <section className="panel pd-perf-panel">
          <div className="between mb-2">
            <div className="flex items-center gap-2.5">
              <span className="insights-icon-pill purple">
                <BookOpen size={16} />
              </span>
              <h2>Problem description</h2>
            </div>
          </div>
          {lcDetailQuery.isLoading ? (
            <p className="muted">Loading statement &amp; examples from LeetCode…</p>
          ) : lcInfo?.summary ? (
            <>
              <p className="pd-statement">{lcInfo.summary}</p>
              {lcInfo.examples.length > 0 && (
                <div className="pd-examples">
                  {lcInfo.examples.map((ex, idx) => (
                    <pre className="pd-example-box" key={idx}>
                      {ex}
                    </pre>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="muted">
              Full statement is available on LeetCode using the button above.
            </p>
          )}
        </section>
      )}

      <section className="panel">
        <div className="between">
          <h2>
            <NotebookPen size={19} />
            My notes &amp; solution
          </h2>
          <button className="link" onClick={() => write(!writing)}>
            {writing
              ? "Cancel"
              : review.code || review.notes || item.solution
                ? "Edit"
                : "Add notes"}
          </button>
        </div>
        {writing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              update({
                minutes: Number(f.get("minutes")) || undefined,
                language: String(f.get("lang")).trim(),
                code: String(f.get("code")).trim(),
                notes: String(f.get("notes")).trim(),
              });
              write(false);
            }}
          >
            <label>
              Time spent (minutes)
              <input
                type="number"
                min="1"
                max="9999"
                name="minutes"
                defaultValue={review.minutes ?? item.minutes}
              />
            </label>
            <label>
              Language
              <input
                name="lang"
                defaultValue={review.language ?? item.language ?? ""}
                placeholder="e.g. C++17"
                maxLength={30}
              />
            </label>
            <label>
              Solution code
              <textarea
                rows={6}
                name="code"
                spellCheck={false}
                defaultValue={review.code ?? item.solution ?? ""}
              />
            </label>
            <label>
              Review notes
              <textarea
                rows={3}
                name="notes"
                defaultValue={review.notes}
                placeholder="Key idea, edge cases, time/space complexity…"
              />
            </label>
            <button className="primary">Save for this session</button>
          </form>
        ) : (
          <>
            <p className="pd-notes">
              {review.notes || "Record your approach, intuition, and complexity for quick revision."}
            </p>
            {(review.code ?? item.solution) && (
              <>
                <b>{review.language || item.language || "Code"}</b>
                <CopyCode code={review.code ?? item.solution!} />
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function formatRepoDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "Updated recently";
  return `Updated ${dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;
}

export default function PlatformPage({
  p,
  name,
  logo,
  handle,
  profileUrl,
  total,
  logs,
  contests = [],
  onSyncNow,
  back,
  log,
  data,
  setData,
  initialTitle,
  onConsumeInitial,
  detail,
}: Props) {
  const github = p === 2;
  const platformKey = p === 0 ? "leetcode" : p === 1 ? "codeforces" : "github";
  const [tab, choose] = useState(0);
  const [query, search] = useState("");
  const [filter, select] = useState("All");
  const [sort, order] = useState("Recent");
  const [savedOnly, bookmark] = useState(false);
  const [selected, pick] = useState("");

  useEffect(() => {
    if (!initialTitle) return;
    const match = logs
      .filter((l) => l.platform === p)
      .map((l, i) => ({ id: `${platformKey}-${i}-${l.title}`, title: l.title }))
      .find((entry) => entry.title === initialTitle);
    if (match) {
      choose(0);
      pick(match.id);
    }
    onConsumeInitial?.();
  }, [initialTitle, logs, p, platformKey, onConsumeInitial]);

  const position = useRef(0);
  const previousCount = useRef(logs.length);
  useLayoutEffect(() => {
    if (logs.length > previousCount.current) {
      search("");
      select("All");
      order("Recent");
      bookmark(false);
    }
    previousCount.current = logs.length;
  }, [logs.length]);

  useLayoutEffect(() => {
    window.scrollTo(0, selected ? 0 : position.current);
  }, [selected]);

  function inspect(key: string) {
    position.current = window.scrollY;
    pick(key);
  }
  function update(id: string, patch: Review) {
    setData((d) => ({ ...d, reviews: { ...d.reviews, [id]: { ...d.reviews[id], ...patch } } }));
  }
  function saveButton(id: string, title: string) {
    const active = !!data.reviews[id]?.saved;
    return (
      <button
        className="pd-save"
        aria-label={`Bookmark ${title}`}
        aria-pressed={active}
        onClick={() => update(id, { saved: !active })}
      >
        <Bookmark size={18} fill={active ? "currentColor" : "none"} />
      </button>
    );
  }

  // Strictly real synced submissions + session-logged solves for this platform
  const history: Problem[] = logs
    .filter((l) => l.platform === p)
    .map((l, i) => {
      const id = `${platformKey}-${i}-${l.title}`;
      return {
        ...l,
        id,
        minutes: data.reviews[id]?.minutes ?? l.minutes,
        language: data.reviews[id]?.language ?? l.language,
      };
    });

  const timed = history.filter((l) => typeof l.minutes === "number" && l.minutes > 0);
  const average = timed.length
    ? Math.round(timed.reduce((sum, l) => sum + (l.minutes ?? 0), 0) / timed.length)
    : 0;

  const current = history.find((l) => l.id === selected);
  const realRepos: RepoSummary[] = detail?.topRepos ?? [];
  const repo = realRepos.find((r) => r.name === selected);

  const matches = (s: string) => s.toLowerCase().includes(query.trim().toLowerCase());
  const entries = history.filter(
    (l) =>
      matches(
        `${l.title} ${l.detail} ${l.language || ""} ${(l.tags ?? []).join(" ")} ${data.reviews[l.id]?.notes || ""}`,
      ) &&
      (!savedOnly || data.reviews[l.id]?.saved) &&
      (filter === "All" || filter === l.detail),
  );
  if (sort === "Longest") entries.sort((a, b) => (b.minutes || 0) - (a.minutes || 0));
  if (sort === "Fastest") entries.sort((a, b) => (a.minutes ?? Infinity) - (b.minutes ?? Infinity));

  const detailOptions = [...new Set(history.map((l) => l.detail).filter(Boolean))];
  const repoLanguages = [...new Set(realRepos.map((r) => r.language).filter(Boolean))];

  const projects = realRepos.filter(
    (r) =>
      matches(`${r.name} ${r.description} ${r.language}`) &&
      (!savedOnly || data.reviews[r.name]?.saved) &&
      (filter === "All" || r.language === filter),
  );

  // Real difficulty counts from synced stats (LeetCode)
  const difficultyRows: Array<{ level: "Easy" | "Medium" | "Hard"; count: number }> =
    p === 0 && detail
      ? [
          { level: "Easy", count: detail.easy_solved },
          { level: "Medium", count: detail.medium_solved },
          { level: "Hard", count: detail.hard_solved },
        ]
      : [];
  const diffTotal = difficultyRows.reduce((acc, r) => acc + r.count, 0);

  // Real language breakdown from synced submissions
  const langMap = new Map<string, number>();
  for (const item of history) {
    const lang = item.language?.trim();
    if (!lang) continue;
    const pretty = formatLanguage(lang);
    langMap.set(pretty, (langMap.get(pretty) ?? 0) + 1);
  }
  const languageBreakdown = Array.from(langMap.entries()).sort((a, b) => b[1] - a[1]);
  const langTotal = languageBreakdown.reduce((acc, [, n]) => acc + n, 0);

  // Real topic breakdown from synced submissions
  const tagMap = new Map<string, number>();
  for (const item of history) {
    for (const tag of item.tags ?? []) {
      tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1);
    }
  }
  const topicBreakdown = Array.from(tagMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const maxTopicCount = Math.max(...topicBreakdown.map(([, n]) => n), 1);

  const platformContests = contests.filter((c) => c.platform === platformKey);

  function tabs(labels: string[]) {
    return (
      <div className="segmented pd-tabs">
        {labels.map((s, i) => (
          <button key={s} aria-pressed={tab === i} onClick={() => choose(i)}>
            {s}
          </button>
        ))}
      </div>
    );
  }

  const hasFilters = Boolean(query || filter !== "All" || savedOnly);
  const empty = (
    <div className="pd-empty">
      <Search />
      <p>
        {hasFilters
          ? `No matching ${github ? "repositories" : "problems"} found.`
          : github
            ? realRepos.length === 0 && (detail?.repos ?? 0) > 0
              ? `Tap Sync now to load your ${detail?.repos} public GitHub repositories.`
              : `No public repositories found${handle ? ` for @${handle}` : ""}.`
            : total > 0 && history.length === 0
              ? `${number(total)} problems solved overall, with no recent public submissions synced yet.`
              : `No synced problems yet${handle ? ` for @${handle}` : ""}. Solve a problem on ${name} and tap Sync now.`}
      </p>
      {hasFilters ? (
        <button
          className="link"
          onClick={() => {
            bookmark(false);
            search("");
            select("All");
          }}
        >
          Clear filters
        </button>
      ) : (
        onSyncNow && (
          <button className="link" onClick={() => void onSyncNow()}>
            <RefreshCw size={14} /> Sync now
          </button>
        )
      )}
    </div>
  );

  const tools = (
    <>
      <div className="pd-search">
        <Search size={17} />
        <input
          type="search"
          aria-label="Search"
          placeholder={github ? "Search repositories or language" : "Search synced problems or topics"}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <div className="pd-tools">
        <select
          aria-label={github ? "Language" : "Difficulty or verdict"}
          value={filter}
          onChange={(e) => select(e.target.value)}
        >
          <option value="All">{github ? "All languages" : "All levels"}</option>
          {(github ? repoLanguages : detailOptions).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {!github && (
          <select aria-label="Sort history" value={sort} onChange={(e) => order(e.target.value)}>
            {["Recent", "Longest", "Fastest"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        <button aria-pressed={savedOnly} onClick={() => bookmark(!savedOnly)}>
          <Bookmark size={14} />
          Saved
        </button>
      </div>
    </>
  );

  return (
    <div className={`platform-detail pd-${p}`} key={selected}>
      <div className="pd-top">
        <button aria-label="Back" onClick={() => (selected ? pick("") : back())}>
          <ArrowLeft size={20} />
        </button>
        <h1>{selected ? (github ? "Repository" : "Problem details") : name}</h1>
        {selected ? (
          saveButton(selected, current?.title || selected)
        ) : (
          <a href={profileUrl} target="_blank" rel="noreferrer" aria-label={`Open ${name} profile`}>
            <ArrowUpRight size={19} />
          </a>
        )}
      </div>

      {current ? (
        <ProblemView
          p={p}
          item={current}
          review={data.reviews[selected] || {}}
          update={(patch) => update(selected, patch)}
        />
      ) : repo ? (
        <div className="pd-stack">
          <section className="panel pd-problem">
            <span className="pd-tag">{repo.language || "Repository"}</span>
            <h1>{repo.name}</h1>
            <p>{repo.description || "Public GitHub repository"}</p>
            {metrics([
              [repo.stars, "Stars"],
              [repo.forks, "Forks"],
              [repo.language || "—", "Language"],
            ])}
            <p>{formatRepoDate(repo.updated_at)}</p>
            <a className="primary mt-2" href={repo.url} target="_blank" rel="noreferrer">
              Open repository on GitHub <ArrowUpRight size={16} />
            </a>
          </section>
          <section className="panel">
            <h2>
              <GitCommitHorizontal size={19} />
              Recent synced activity
            </h2>
            {(() => {
              const matchingCommits = history.filter((item) =>
                (item.tags ?? []).some((tag) => tag.endsWith(`/${repo.name}`) || tag === repo.name),
              );
              if (matchingCommits.length === 0) {
                return <p>No recent public push or PR events recorded for this repository.</p>;
              }
              return (
                <div>
                  {matchingCommits.map((c) => (
                    <div className="pd-entry" key={c.id}>
                      <a href={c.url || repo.url} target="_blank" rel="noreferrer">
                        <small>
                          {c.detail} · {c.time}
                        </small>
                        <b>{c.title}</b>
                      </a>
                    </div>
                  ))}
                </div>
              );
            })()}
          </section>
        </div>
      ) : (
        <>
          <section className="pd-hero">
            <img
              className="pd-hero-bg"
              src={HERO_BG[p]}
              alt=""
              aria-hidden="true"
            />
            <div className="pd-brand">
              {logo}
              <div>
                <b>@{handle || "not-linked"}</b>
                <small>{handle ? "Synced live data · All time" : "Account not linked"}</small>
              </div>
            </div>
            <div className="pd-count">
              <strong>{number(total)}</strong>
              {github ? "contributions (last year)" : "problems solved"}
            </div>
            {metrics(
              github
                ? [
                    [detail?.repos ?? 0, "Repos"],
                    [detail?.followers ?? 0, "Followers"],
                    [detail?.following ?? 0, "Following"],
                  ]
                : [
                    [detail?.rating ?? "—", "Rating"],
                    [detail?.rank || "Unranked", "Rank"],
                    [detail?.contests_count ?? 0, "Contests"],
                  ],
            )}
          </section>

          {tabs(github ? ["Repositories", "Recent activity"] : ["Problems", "Performance"])}

          <div className="pd-stack" key={tab}>
            {tab === 0 && (
              <section className="panel pd-list">
                <div className="between">
                  <h2>{github ? "Public repositories" : "Synced submissions"}</h2>
                  {!github ? (
                    <button className="link" onClick={log}>
                      <Plus size={15} />
                      Log solve
                    </button>
                  ) : (
                    onSyncNow && (
                      <button className="link" onClick={() => void onSyncNow()}>
                        <RefreshCw size={14} />
                        Sync now
                      </button>
                    )
                  )}
                </div>
                {tools}
                <small>
                  {github
                    ? `${projects.length} ${projects.length === 1 ? "repository" : "repositories"}`
                    : timed.length > 0
                      ? `${entries.length} synced entries · ${average} min avg across ${timed.length} logged`
                      : `${entries.length} recent synced ${entries.length === 1 ? "entry" : "entries"}${total > entries.length ? ` · ${number(total)} solved all-time` : ""}`}
                </small>
                {github
                  ? projects.length
                    ? projects.map((r) => (
                        <div key={r.name} className="pd-entry">
                          <button onClick={() => inspect(r.name)}>
                            <b>
                              <FolderGit2 size={17} />
                              {r.name}
                            </b>
                            <p>{r.description || formatRepoDate(r.updated_at)}</p>
                            <small>
                              <span className="pd-tag">{r.language}</span>
                              <Star size={12} /> {r.stars} · <GitFork size={12} /> {r.forks}
                            </small>
                          </button>
                          {saveButton(r.name, r.name)}
                        </div>
                      ))
                    : empty
                  : entries.length
                    ? entries.map((l) => (
                        <div className="pd-entry" key={l.id}>
                          <button onClick={() => inspect(l.id)}>
                            <small>{l.time}</small>
                            <b>{l.title}</b>
                            <div className="pd-meta">
                              <span className="pd-tag" data-level={l.detail}>
                                {l.detail}
                              </span>
                              {l.minutes ? (
                                <>
                                  <Clock3 size={14} />
                                  {l.minutes}m
                                </>
                              ) : null}
                              {(l.language || l.tags?.[0]) && (
                                <span className="pd-lang-chip">
                                  <CodeXml size={13} />
                                  {l.language || l.tags?.[0]}
                                </span>
                              )}
                            </div>
                          </button>
                          {saveButton(l.id, l.title)}
                        </div>
                      ))
                    : empty}
              </section>
            )}

            {github && tab === 1 && (
              <section className="panel pd-list">
                <div className="between">
                  <h2>Recent commits &amp; PRs</h2>
                  {onSyncNow && (
                    <button className="link" onClick={() => void onSyncNow()}>
                      <RefreshCw size={14} />
                      Sync
                    </button>
                  )}
                </div>
                {history.length === 0 ? (
                  <p>
                    No recent public push or PR events synced from GitHub yet. Private commits appear
                    in your contribution count above.
                  </p>
                ) : (
                  history.map((item) => (
                    <div className="pd-entry" key={item.id}>
                      <a href={item.url || profileUrl} target="_blank" rel="noreferrer">
                        <small>
                          {item.tags?.[0] ? `${item.tags[0]} · ` : ""}
                          {item.time}
                        </small>
                        <b>{item.title}</b>
                        <div className="pd-meta">
                          <span className="pd-tag">{item.detail}</span>
                          <span>Open on GitHub</span>
                          <ArrowUpRight size={14} />
                        </div>
                      </a>
                    </div>
                  ))
                )}
              </section>
            )}

            {!github && tab === 1 && (
              <>
                {p === 0 && (
                  <section className="panel pd-editorial-card">
                    <div className="between pd-ed-head">
                      <h2>Difficulty breakdown</h2>
                      <span className="pd-ed-meta">{number(total)} total</span>
                    </div>

                    {total === 0 ? (
                      <p className="mt-2">No problems solved on LeetCode yet.</p>
                    ) : (
                      <div className="pd-donut-layout">
                        <DifficultyDonut rows={difficultyRows} total={diffTotal || total} />
                        <div className="pd-legend">
                          {difficultyRows.map(({ level, count }) => {
                            const pct = Math.round((count / Math.max(diffTotal || total, 1)) * 100);
                            return (
                              <div key={level} className="pd-legend-row">
                                <span className="pd-legend-left">
                                  <i
                                    className="pd-legend-bar"
                                    style={{ background: DIFF_COLORS[level] }}
                                  />
                                  <span>{level}</span>
                                </span>
                                <span className="pd-legend-right">
                                  <b>{count}</b>
                                  <small>{pct}%</small>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {p === 1 && (
                  <section className="panel pd-editorial-card">
                    <div className="between pd-ed-head">
                      <h2>Contest rating &amp; history</h2>
                      <span className="pd-ed-meta">
                        {detail?.contests_count ?? platformContests.length} contests
                      </span>
                    </div>
                    {platformContests.length === 0 && !detail?.rating ? (
                      <p>No Codeforces solves or rated contests synced yet.</p>
                    ) : (
                      <>
                        {metrics([
                          [detail?.rating ?? "—", "Current rating"],
                          [detail?.rank || "Unranked", "Rank tier"],
                          [detail?.contests_count ?? platformContests.length, "Contests"],
                        ])}
                        {platformContests.slice(0, 6).map((c) => (
                          <div className="row" key={c.id}>
                            <Trophy className="green" />
                            <div className="grow min-w-0">
                              <b className="block truncate">{c.name}</b>
                              <p>{new Date(c.participated_at).toLocaleDateString()}</p>
                            </div>
                            {c.rank && <b className="ml-auto">#{c.rank}</b>}
                          </div>
                        ))}
                      </>
                    )}
                  </section>
                )}

                {timed.length > 0 && (
                  <section className="panel pd-editorial-card">
                    <div className="between pd-ed-head">
                      <h2>Logged solve time</h2>
                      <span className="pd-ed-meta">{average}m avg</span>
                    </div>
                    {detailOptions.map((level) => {
                      const subset = timed.filter((l) => l.detail === level);
                      if (!subset.length) return null;
                      const avg = Math.round(
                        subset.reduce((n, l) => n + (l.minutes ?? 0), 0) / subset.length,
                      );
                      return (
                        <button
                          key={level}
                          className="pd-level"
                          onClick={() => {
                            search("");
                            bookmark(false);
                            select(level);
                            choose(0);
                          }}
                        >
                          <span className="between">
                            <b>
                              {level} · {subset.length} {subset.length === 1 ? "solve" : "solves"}
                            </b>
                            {avg} min
                          </span>
                          <span className="meter">
                            <div
                              style={{
                                width: `${(avg / Math.max(...timed.map((l) => l.minutes ?? 0), 1)) * 100}%`,
                              }}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </section>
                )}

                <section className="panel pd-editorial-card">
                  <div className="between pd-ed-head">
                    <h2>Languages &amp; topics</h2>
                    {onSyncNow && (
                      <button className="link" onClick={() => void onSyncNow()}>
                        <RefreshCw size={13} /> Sync
                      </button>
                    )}
                  </div>

                  {languageBreakdown.length === 0 && topicBreakdown.length === 0 ? (
                    <p>No recent synced submissions yet to analyze.</p>
                  ) : (
                    <>
                      {languageBreakdown.length > 0 && (
                        <>
                          <div className="pd-seg-track" aria-label="Language distribution">
                            {languageBreakdown.map(([lang, count], idx) => (
                              <span
                                key={lang}
                                style={{
                                  flex: count,
                                  background: LANG_COLORS[idx % LANG_COLORS.length],
                                }}
                              />
                            ))}
                          </div>
                          <div className="pd-lang-grid">
                            {languageBreakdown.map(([lang, count], idx) => {
                              const pct = Math.round((count / Math.max(langTotal, 1)) * 100);
                              return (
                                <div key={lang} className="pd-lang-item">
                                  <i
                                    className="pd-lang-dot"
                                    style={{ background: LANG_COLORS[idx % LANG_COLORS.length] }}
                                  />
                                  <span className="pd-lang-name">{lang}</span>
                                  <b className="pd-lang-val">{pct}%</b>
                                  <small className="pd-lang-count">({count})</small>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}

                      {topicBreakdown.length > 0 && (
                        <div className="pd-topics-block">
                          <div className="between pd-topics-head">
                            <span>Topics practiced</span>
                            <small>{topicBreakdown.length}</small>
                          </div>
                          <div className="pd-topic-bars">
                            {topicBreakdown.map(([topic, count]) => (
                              <div key={topic} className="pd-topic-row">
                                <div className="between">
                                  <span>{topic}</span>
                                  <b>{count}</b>
                                </div>
                                <div className="pd-topic-track">
                                  <i style={{ width: `${(count / maxTopicCount) * 100}%` }} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </section>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
