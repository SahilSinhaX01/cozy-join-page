import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  ChevronRight,
  Clock3,
  CodeXml,
  Copy,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  NotebookPen,
  Plus,
  Search,
  Star,
  BookOpen,
  CheckCircle2,
  FolderGit2,
  Timer,
  ChevronDown,
} from "lucide-react";
import { problems, repos, type Problem, type SolveLog } from "./platformData";
import { rankings } from "./rankings";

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
type Props = {
  p: number;
  name: string;
  logo: ReactNode;
  handle: string;
  profileUrl: string;
  total: number;
  logs: SolveLog[];
  back: () => void;
  log: () => void;
  data: WorkspaceData;
  setData: Dispatch<SetStateAction<WorkspaceData>>;
  detail?: {
    rating: number | null;
    rank: string | null;
    contests_count: number;
    repos: number;
    followers: number;
  };
};
const number = (n: number) => n.toLocaleString("en-US");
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
  item,
  review,
  update,
}: {
  item: Problem;
  review: Review;
  update: (r: Review) => void;
}) {
  const [writing, write] = useState(false);
  return (
    <div className="pd-stack">
      <section className="panel pd-problem">
        <div className="between">
          <span className="pd-tag">
            {item.ref ? `#${item.ref}` : "Logged solve"} · {item.detail}
          </span>
          <small>{item.time}</small>
        </div>
        <h1>{item.title}</h1>
        <p>
          {item.topic || item.language || "Personal solve"} ·{" "}
          {item.example ? "Sample submission" : "Self-reported"}
        </p>
        {metrics([
          [item.minutes ? `${item.minutes}m` : "—", "Time spent"],
          [item.runtime ? `${item.runtime} ms` : "—", "Runtime"],
          [item.attempts ?? "—", "Attempts"],
        ])}
        {item.summary && <p>{item.summary}</p>}
        {item.url && (
          <a className="link" href={item.url} target="_blank" rel="noreferrer">
            Open original problem <ArrowUpRight size={15} />
          </a>
        )}
      </section>
      {item.approach && (
        <section className="panel">
          <h2>
            <BookOpen size={19} />
            Approach
          </h2>
          <p>{item.approach}</p>
          <div className="pd-cost">{item.cost}</div>
          <div className="between">
            <b>Reference solution</b>
            <small>{item.language}</small>
          </div>
          <CopyCode code={item.solution!} />
        </section>
      )}
      <section className="panel">
        <div className="between">
          <h2>
            <NotebookPen size={19} />
            My solution
          </h2>
          <button className="link" onClick={() => write(!writing)}>
            {writing
              ? "Cancel"
              : review.code || review.notes || (!item.example && item.solution)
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
              <input type="number" min="1" max="9999" name="minutes" defaultValue={item.minutes} />
            </label>
            <label>
              Language
              <input
                name="lang"
                defaultValue={review.language ?? (!item.example ? item.language : "")}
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
                defaultValue={review.code ?? (!item.example ? item.solution : "")}
              />
            </label>
            <label>
              Review notes
              <textarea
                rows={3}
                name="notes"
                defaultValue={review.notes}
                placeholder="Key idea, mistakes, what to revisit…"
              />
            </label>
            <button className="primary">Save for this session</button>
          </form>
        ) : (
          <>
            <p className="pd-notes">
              {review.notes || "Record your approach and any edge cases to review later."}
            </p>
            {(review.code ?? (!item.example && item.solution)) && (
              <>
                <b>{review.language || (!item.example && item.language) || "Code"}</b>
                <CopyCode code={review.code ?? item.solution!} />
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
export default function PlatformPage({
  p,
  name,
  logo,
  handle,
  profileUrl,
  total,
  logs,
  back,
  log,
  data,
  setData,
  detail,
}: Props) {
  const github = p === 2;
  const [tab, choose] = useState(0),
    [query, search] = useState(""),
    [filter, select] = useState("All"),
    [sort, order] = useState("Recent"),
    [savedOnly, bookmark] = useState(false),
    [selected, pick] = useState(""),
    [onlyOpen, hideDone] = useState(false);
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
  const history: Problem[] = [
    ...logs.map((l, i) => ({ ...l, id: `log-${logs.length - i}` })),
    ...problems,
  ]
    .filter((l) => l.platform === p)
    .map((l) => ({ ...l, minutes: data.reviews[l.id]?.minutes ?? l.minutes }));
  const timed = history.filter((l) => l.minutes);
  const average = timed.length
    ? Math.round(timed.reduce((sum, l) => sum + l.minutes!, 0) / timed.length)
    : 0;
  const current = history.find((l) => l.id === selected);
  const repo = repos.find((r) => r.name === selected);
  const matches = (s: string) => s.toLowerCase().includes(query.trim().toLowerCase());
  const entries = history.filter(
    (l) =>
      matches(`${l.title} ${l.ref || ""} ${l.topic || ""} ${data.reviews[l.id]?.notes || ""}`) &&
      (!savedOnly || data.reviews[l.id]?.saved) &&
      (filter === "All" || filter === l.detail),
  );
  if (sort === "Longest") entries.sort((a, b) => (b.minutes || 0) - (a.minutes || 0));
  if (sort === "Fastest") entries.sort((a, b) => (a.minutes ?? Infinity) - (b.minutes ?? Infinity));
  const options = [...new Set(history.map((l) => l.detail))];
  const projects = repos.filter(
    (r) =>
      matches([r.name, r.description, r.language, ...r.stack].join(" ")) &&
      (!savedOnly || data.reviews[r.name]?.saved) &&
      (filter === "All" || r.language === filter),
  );
  const tasks = (r: (typeof repos)[number]) =>
    [...r.tasks, ...(data.tasks[r.name] || [])].map((title, i) => {
      const id = `${r.name}-${i}`;
      return { id, title, done: data.completed[id] ?? i === 2 };
    });
  function changes(r: (typeof repos)[number]) {
    return (
      <div>
        {r.changes.map(([title, path, time, body]) => (
          <details key={title} className="pd-change">
            <summary>
              <GitCommitHorizontal size={20} />
              <div>
                <b>{title}</b>
                <small>
                  {r.name} · {time}
                </small>
              </div>
              <ChevronDown size={16} />
            </summary>
            <p>{body}</p>
            <code>{path}</code>
          </details>
        ))}
      </div>
    );
  }
  function taskRows(r: (typeof repos)[number]) {
    return tasks(r)
      .filter((t) => !onlyOpen || !t.done)
      .map((t) => (
        <button
          className="pd-task"
          key={t.id}
          aria-pressed={t.done}
          onClick={() => setData((d) => ({ ...d, completed: { ...d.completed, [t.id]: !t.done } }))}
        >
          <CheckCircle2 size={20} />
          <span>{t.title}</span>
        </button>
      ));
  }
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
  const empty = (
    <div className="pd-empty">
      <Search />
      <p>No matches in this sample.</p>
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
    </div>
  );
  const tools = (
    <>
      <div className="pd-search">
        <Search size={17} />
        <input
          type="search"
          aria-label="Search"
          placeholder={
            github ? "Search projects or technology" : "Search problems, topics or notes"
          }
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <div className="pd-tools">
        <select
          aria-label={github ? "Language" : "Difficulty or rating"}
          value={filter}
          onChange={(e) => select(e.target.value)}
        >
          <option value="All">{github ? "All languages" : p ? "All ratings" : "All levels"}</option>
          {(github ? repos.map((r) => r.language) : options).map((s) => (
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
          item={current}
          review={data.reviews[selected] || {}}
          update={(patch) => update(selected, patch)}
        />
      ) : repo ? (
        <div className="pd-stack">
          <section className="panel pd-problem">
            <span className="pd-tag">Sample repository</span>
            <h1>{repo.name}</h1>
            <p>{repo.description}</p>
            {metrics([
              [repo.commits, "Commits"],
              [repo.stars, "Stars"],
              [repo.forks, "Forks"],
            ])}
            <div className="pd-chips">
              {[repo.language, ...repo.stack, repo.license].map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
            <p className="flex gap-2 items-center">
              <GitBranch size={15} />
              main · Updated {repo.changes[0][2]}
            </p>
          </section>
          <section className="panel">
            <h2>
              <GitCommitHorizontal size={19} />
              Recent commits
            </h2>
            {changes(repo)}
          </section>
          <section className="panel">
            <div className="between">
              <h2>Project tasks</h2>
              <b>
                {tasks(repo).filter((t) => t.done).length}/{tasks(repo).length}
              </b>
            </div>
            <p>Session only · Not synced to GitHub</p>
            {taskRows(repo)}
            <form
              className="pd-add"
              onSubmit={(e) => {
                e.preventDefault();
                const title = String(new FormData(e.currentTarget).get("title")).trim();
                if (!title) return;
                setData((d) => ({
                  ...d,
                  tasks: { ...d.tasks, [repo.name]: [...(d.tasks[repo.name] || []), title] },
                }));
                hideDone(false);
                e.currentTarget.reset();
              }}
            >
              <input
                name="title"
                aria-label="New task"
                placeholder="New task"
                required
                maxLength={100}
              />
              <button className="primary" aria-label="Add task">
                <Plus size={17} />
              </button>
            </form>
          </section>
        </div>
      ) : (
        <>
          <section className="pd-hero">
            <div className="pd-brand">
              {logo}
              <div>
                <b>@{handle || "not-linked"}</b>
                <small>{detail ? "Synced data · All time" : "Sample data · All time"}</small>
              </div>
            </div>
            <div className="pd-count">
              <strong>{number(total)}</strong>
              {github ? "contributions" : "problems solved"}
            </div>
            {metrics(
              github
                ? [
                    [detail?.repos ?? 0, "Repos"],
                    [detail?.followers ?? 0, "Followers"],
                    [0, "Following"],
                  ]
                : [
                    [detail?.rating ?? "—", "Rating"],
                    [detail?.rank || "Unranked", "Rank"],
                    [detail?.contests_count ?? 0, "Contests"],
                  ],
            )}
          </section>
          {tabs(github ? ["Repositories", "Commits", "Tasks"] : ["Problems", "Performance"])}
          <div className="pd-stack" key={tab}>
            {tab === 0 && (
              <section className="panel pd-list">
                <div className="between">
                  <h2>{github ? "Project explorer" : "Solve history"}</h2>
                  {!github && (
                    <button className="link" onClick={log}>
                      <Plus size={15} />
                      Log solve
                    </button>
                  )}
                </div>
                {tools}
                <small>
                  {github
                    ? `${projects.length} sample projects`
                    : `${entries.length} entries · ${average} min avg. across ${timed.length} timed solves`}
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
                            <p>{r.description}</p>
                            <small>
                              {r.language} · {r.commits} commits · <Star size={12} />
                              {r.stars} <GitFork size={12} />
                              {r.forks}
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
                            <small>
                              {l.ref ? `#${l.ref} · ` : ""}
                              {l.time}
                            </small>
                            <b>{l.title}</b>
                            <div className="pd-meta">
                              <span className="pd-tag" data-level={l.detail}>
                                {l.detail}
                              </span>
                              <Clock3 size={14} />
                              {l.minutes ? `${l.minutes}m` : "Not timed"}
                              <CodeXml size={15} />
                              {l.topic || l.language || "Solve"}
                            </div>
                          </button>
                          {saveButton(l.id, l.title)}
                        </div>
                      ))
                    : empty}
              </section>
            )}
            {github && tab > 0 && (
              <>
                <div className="between">
                  <h2>{tab === 1 ? "Recent commits" : "Project tasks"}</h2>
                  {tab === 2 && (
                    <button className="link" onClick={() => hideDone(!onlyOpen)}>
                      {onlyOpen ? "Show completed" : "Open only"}
                    </button>
                  )}
                </div>
                {repos.map((r) => (
                  <section key={r.name} className="panel">
                    <button className="between w-full" onClick={() => inspect(r.name)}>
                      <b>{r.name}</b>
                      <ChevronRight size={17} />
                    </button>
                    {tab === 1 ? changes(r) : taskRows(r)}
                    {tab === 2 && onlyOpen && tasks(r).every((t) => t.done) && <p>No open tasks</p>}
                  </section>
                ))}
              </>
            )}
            {!github && tab === 1 && (
              <>
                <section className="panel">
                  <h2>
                    <Timer size={20} />
                    Time by {p ? "rating" : "difficulty"}
                  </h2>
                  <p>Average for timed entries shown in this history.</p>
                  {options.map((level) => {
                    const subset = timed.filter((l) => l.detail === level);
                    if (!subset.length) return null;
                    const avg = Math.round(
                      subset.reduce((n, l) => n + l.minutes!, 0) / subset.length,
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
                            {level} · {subset.length} solves
                          </b>
                          {avg} min
                        </span>
                        <span className="meter">
                          <div
                            style={{
                              width: `${(avg / Math.max(...timed.map((l) => l.minutes!), 1)) * 100}%`,
                            }}
                          />
                        </span>
                      </button>
                    );
                  })}
                </section>
                <section className="panel">
                  <h2>Topics to review</h2>
                  <p>Problems that took more than one attempt.</p>
                  {history
                    .filter((l) => (l.attempts || 0) > 1)
                    .map((l) => (
                      <button key={l.id} className="pd-task" onClick={() => inspect(l.id)}>
                        <div>
                          <b>{l.title}</b>
                          <p>
                            {l.topic} · {l.attempts} attempts
                          </p>
                        </div>
                        <ChevronRight size={17} />
                      </button>
                    ))}
                </section>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
