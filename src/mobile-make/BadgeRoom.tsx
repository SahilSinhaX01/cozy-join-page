import { useState, type ReactNode, type ComponentType } from "react";
import {
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  LayoutGrid,
  List,
  ListFilter,
  LockKeyhole,
  Pin,
  Search,
  Sparkle,
  Star,
  X,
} from "lucide-react";
import type { Rewards } from "./App";

type Badge = Rewards["badges"][number];
type Props = {
  rewards: Rewards;
  art: (id: number) => ReactNode;
  Modal: ComponentType<{ title: string; close: () => void; children: ReactNode }>;
  displayName: string;
  log: () => void;
  go: (page: number) => void;
  start: (level: string) => void;
  initial: number | null;
};
const milestones = [
  ["Consistency", "days"],
  ["GitHub", "repositories"],
  ["GitHub", "contributions"],
  ["Contests", "contests"],
  ["Consistency", "days"],
  ["Problem solving", "solves"],
  ["LeetCode", "solves"],
  ["Problem solving", "solves"],
  ["Problem solving", "solves"],
  ["Practice", "problems"],
  ["Practice", "quests"],
  ["Problem solving", "hard solves"],
  ["Codeforces", "solves"],
  ["Problem solving", "platforms"],
  ["Practice", "problems"],
];
const categories = [...new Set(milestones.map((m) => m[0]))];
function progress(b: Badge) {
  return `${b.value.toLocaleString()} / ${b.max.toLocaleString()}`;
}
function meter(ratio: number) {
  return (
    <div className="meter">
      <div style={{ width: `${ratio * 100}%` }} />
    </div>
  );
}
function tip(b: Badge) {
  const left = b.max - b.value;
  if (b.id === 4) return `Stay active for ${left} more days in a row.`;
  if (b.id === 3)
    return `Enter ${left} more contests. Explore upcoming events to plan your next round.`;
  if (b.id === 10)
    return `Complete ${left} more quests in Goals. Daily and weekly quests both count.`;
  if (b.id === 11) return "Choose a hard problem from the practice set and log it today.";
  if ([9, 14].includes(b.id))
    return `Log ${left} more distinct problems from the practice sets in Goals.`;
  if (b.id === 8 || b.id === 12)
    return `Log ${left} more ${b.id === 12 ? "Codeforces " : ""}${left === 1 ? "solve" : "solves"} today.`;
  return `${left} solves left. At 3 per day, you could reach this in ${Math.ceil(left / 3)} days.`;
}
async function exportCard(b: Badge, name: string) {
  const img = new Image();
  img.src = "/enamel.webp";
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1080;
  const c = canvas.getContext("2d")!;
  const background = c.createRadialGradient(540, 390, 40, 540, 390, 760);
  background.addColorStop(0, "#6454b8");
  background.addColorStop(1, "#171335");
  c.fillStyle = background;
  c.fillRect(0, 0, 1080, 1080);
  c.textAlign = "center";
  c.fillStyle = "#fff";
  c.font = "bold 51px sans-serif";
  c.fillText("GitFit", 540, 107);
  const n = b.id + 1;
  const cell = img.width / 4;
  c.drawImage(img, (n % 4) * cell, Math.floor(n / 4) * cell, cell, cell, 290, 145, 500, 500);
  c.fillStyle = "#fcd989";
  c.font = "bold 29px sans-serif";
  c.fillText("ACHIEVEMENT UNLOCKED", 540, 702);
  c.fillStyle = "white";
  c.font = "bold 71px sans-serif";
  c.fillText(b.name, 540, 803, 950);
  c.font = "36px sans-serif";
  c.fillText(name, 540, 884, 940);
  c.fillStyle = "#d2cbff";
  c.font = "30px sans-serif";
  c.fillText(b.description, 540, 984, 930);
  const link = document.createElement("a");
  link.download = `GitFit-${b.name}.png`;
  link.href = canvas.toDataURL();
  link.click();
}
export default function BadgeRoom({
  rewards,
  art,
  Modal,
  go,
  log,
  start,
  initial,
  displayName,
}: Props) {
  const { badges, tracked, track, featured, feature, favorites, saveFavorites } = rewards;
  const [status, choose] = useState("All"),
    [category, group] = useState("All categories"),
    [order, sort] = useState("Collection order");
  const [query, search] = useState(""),
    [searching, expand] = useState(false),
    [compact, layout] = useState(false);
  const [selected, show] = useState<number | null>(initial),
    [filters, configure] = useState(false),
    [failed, error] = useState(false);
  const unlocked = badges.filter((b) => b.earned);
  const remaining = badges.filter((b) => !b.earned).sort((a, b) => b.ratio - a.ratio);
  const next = remaining.find((b) => b.id === tracked) ?? remaining[0];
  const selectedBadge = selected === null ? null : badges[selected];
  const displayed = badges.filter(
    (b) =>
      (category === "All categories" || milestones[b.id][0] === category) &&
      (status === "All" ||
        (status === "Favorites"
          ? favorites.includes(b.id)
          : status === "Earned"
            ? b.earned
            : !b.earned)) &&
      [b.name, b.description, milestones[b.id][0]]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (order === "Closest first")
    displayed.sort((a, b) => Number(a.earned) - Number(b.earned) || b.ratio - a.ratio);
  if (order === "Name A–Z") displayed.sort((a, b) => a.name.localeCompare(b.name));
  const percent = Math.round((unlocked.length / badges.length) * 100);
  function reset() {
    choose("All");
    group("All categories");
    sort("Collection order");
    search("");
  }
  function browse(delta: number) {
    const index = displayed.findIndex((b) => b.id === selected);
    error(false);
    show(displayed[(index + delta + displayed.length) % displayed.length].id);
  }
  return (
    <div className="vault">
      <div className="between vault-heading">
        <h1>Trophy room</h1>
        <button
          aria-label="Search badges"
          aria-expanded={searching}
          onClick={() => {
            expand(!searching);
            search("");
          }}
        >
          {searching ? <X size={19} /> : <Search size={19} />}
        </button>
      </div>
      {searching ? (
        <div className="vault-search">
          <Search size={18} />
          <input
            autoFocus
            aria-label="Search badges and requirements"
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Search badges or requirements"
          />
        </div>
      ) : (
        <>
          <section className="vault-hero">
            <video
              className="vault-hero-video"
              src="/badges-hero-bg.mp4"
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
            <div className="vault-copy">
              <div className="vault-caption">Badges earned</div>
              <strong>
                {unlocked.length} <span>/ {badges.length}</span>
              </strong>
              {meter(unlocked.length / badges.length)}
              <p>{percent}% of collection complete</p>
            </div>
            <div className="vault-prize">
              <Sparkle />
              <Sparkle />
              <Sparkle />
              {art(-1)}
            </div>
          </section>
          {next && (
            <button className="vault-next" onClick={() => show(next.id)}>
              {art(next.id)}
              <div>
                <small>{tracked === next.id ? "Tracking in Goals" : "Closest to unlocking"}</small>
                <b>{next.name}</b>
                <p>
                  {next.max - next.value} {milestones[next.id][1]} to go
                </p>
              </div>
              <span
                className="vault-gauge"
                style={{ "--angle": `${next.ratio * 360}deg` } as React.CSSProperties}
              >
                <b>{Math.floor(next.ratio * 100)}%</b>
              </span>
            </button>
          )}
        </>
      )}
      <div className="between vault-tools">
        <h2>
          Collection <small>{displayed.length}</small>
        </h2>
        <div>
          <button
            aria-label="Filter and sort"
            onClick={() => configure(true)}
            aria-pressed={category !== "All categories" || order !== "Collection order"}
          >
            <ListFilter size={19} />
          </button>
          <button
            aria-label={compact ? "Show gallery" : "Show compact list"}
            onClick={() => layout(!compact)}
          >
            {compact ? <LayoutGrid size={18} /> : <List size={20} />}
          </button>
        </div>
      </div>
      <div className="vault-tabs">
        {["All", "Earned", "Locked", "Favorites"].map((t) => (
          <button key={t} aria-pressed={status === t} onClick={() => choose(t)}>
            {t === "Favorites" && <Heart size={13} />}
            {t}
          </button>
        ))}
      </div>
      {(category !== "All categories" || order !== "Collection order") && (
        <button
          className="vault-clear"
          onClick={() => {
            group("All categories");
            sort("Collection order");
          }}
        >
          {category} · {order}
          <X size={14} />
        </button>
      )}
      <div
        className={compact ? "vault-list" : "vault-grid"}
        key={status + category + order + compact}
      >
        {displayed.map((b, i) => (
          <button
            key={b.id}
            className={`vault-tile ${b.earned ? "owned" : ""}`}
            style={
              {
                "--gem": b.color,
                animationDelay: `${Math.min(7, i) * 47}ms`,
              } as React.CSSProperties
            }
            onClick={() => {
              error(false);
              show(b.id);
            }}
          >
            <div className="vault-art">
              {art(b.id)}
              <i>{b.earned ? <Check size={12} strokeWidth={3} /> : <LockKeyhole size={11} />}</i>
            </div>
            <div className="vault-info">
              <b>{b.name}</b>
              {compact && <p>{b.description}</p>}
              {b.earned ? (
                <small>{featured === b.id ? "Featured" : "Earned"}</small>
              ) : (
                <>
                  {meter(b.ratio)}
                  <small>{progress(b)}</small>
                </>
              )}
            </div>
            <div className="vault-flags">
              {favorites.includes(b.id) && <Heart size={13} fill="currentColor" />}
              {b.id === (b.earned ? featured : tracked) && <Pin size={13} />}
            </div>
          </button>
        ))}
      </div>
      {!displayed.length && (
        <div className="panel vault-empty">
          <Heart />
          <h2>
            {status === "Favorites" && !favorites.length
              ? "No favorites yet"
              : "No matching badges"}
          </h2>
          <p>Tap the heart on a badge’s detail card to save it here.</p>
          <button className="link mx-auto" onClick={reset}>
            Show all badges
          </button>
        </div>
      )}
      {filters && (
        <Modal title="Filter & sort" close={() => configure(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              group(String(f.get("category")));
              sort(String(f.get("order")));
              configure(false);
            }}
          >
            <label>
              Category
              <select name="category" defaultValue={category}>
                {["All categories", ...categories].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Sort by
              <select name="order" defaultValue={order}>
                {["Collection order", "Closest first", "Name A–Z"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <button className="primary">Apply filters</button>
            <button
              type="button"
              onClick={() => {
                reset();
                configure(false);
              }}
            >
              Reset all
            </button>
          </form>
        </Modal>
      )}
      {selectedBadge && (
        <Modal title={selectedBadge.name} close={() => show(null)}>
          <div
            className="gem-detail"
            key={selectedBadge.id}
            style={{ "--gem": selectedBadge.color } as React.CSSProperties}
          >
            <section>
              <button
                className="gem-heart"
                aria-label="Favorite badge"
                aria-pressed={favorites.includes(selectedBadge.id)}
                onClick={() =>
                  saveFavorites(
                    favorites.includes(selectedBadge.id)
                      ? favorites.filter((id) => id !== selectedBadge.id)
                      : [...favorites, selectedBadge.id],
                  )
                }
              >
                <Heart
                  size={19}
                  fill={favorites.includes(selectedBadge.id) ? "currentColor" : "none"}
                />
              </button>
              {displayed.length > 1 && (
                <button aria-label="Previous badge" onClick={() => browse(-1)}>
                  <ChevronLeft />
                </button>
              )}
              {art(selectedBadge.id)}
              {displayed.length > 1 && (
                <button aria-label="Next badge" onClick={() => browse(1)}>
                  <ChevronRight />
                </button>
              )}
            </section>
            <div className="between gem-category">
              <b>{milestones[selectedBadge.id][0]}</b>
              <span>
                {selectedBadge.earned
                  ? "Unlocked"
                  : `${Math.floor(selectedBadge.ratio * 100)}% complete`}
              </span>
            </div>
            <p>{selectedBadge.description}</p>
            {meter(selectedBadge.ratio)}
            <small>
              {progress(selectedBadge)} {milestones[selectedBadge.id][1]}
            </small>
            {selectedBadge.earned ? (
              <>
                <button
                  className="primary w-full"
                  onClick={() => {
                    feature(selectedBadge.id);
                    go(5);
                  }}
                >
                  <Award size={17} />
                  {featured === selectedBadge.id ? "View on profile" : "Feature on profile"}
                </button>
                <button
                  className="secondary w-full"
                  onClick={() => exportCard(selectedBadge, displayName).catch(() => error(true))}
                >
                  <Download size={16} />
                  Save achievement card
                </button>
                <small>
                  {failed ? "Download failed. Try again." : "PNG includes your display name."}
                </small>
              </>
            ) : (
              <>
                <div className="gem-tip">
                  <Star size={17} />
                  {tip(selectedBadge)}
                </div>
                <button
                  className="primary w-full"
                  onClick={() => {
                    show(null);
                    if (selectedBadge.id === 3) go(4);
                    else if ([4, 10].includes(selectedBadge.id)) go(2);
                    else if ([9, 11, 14].includes(selectedBadge.id))
                      start(selectedBadge.id === 11 ? "Hard" : "Medium");
                    else log();
                  }}
                >
                  {selectedBadge.id === 3
                    ? "Explore events"
                    : [4, 10].includes(selectedBadge.id)
                      ? "Open Goals"
                      : [9, 11, 14].includes(selectedBadge.id)
                        ? "Start practice"
                        : "Log solve"}
                  <ArrowRight size={16} />
                </button>
                <button
                  className="secondary w-full"
                  onClick={() => {
                    track(selectedBadge.id);
                    go(2);
                  }}
                >
                  <Pin size={16} />
                  {tracked === selectedBadge.id ? "View in Goals" : "Track in Goals"}
                </button>
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
