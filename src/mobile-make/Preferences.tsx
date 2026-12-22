import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Bell,
  Check,
  LockKeyhole,
  Palette,
  Trash2,
  X,
  Smartphone,
  Award,
  Flame,
  Target,
  ChartNoAxesColumn,
  CodeXml,
  Megaphone,
  Trophy,
  Rocket,
  Mic2,
  Globe2,
  Link2,
  CalendarDays,
  MapPin,
  Activity,
  ChevronDown,
  Layers,
  Droplets,
  RefreshCw,
} from "lucide-react";
import { accents, defaults, type Preferences } from "./preferences";
import ModePicker from "./ModePicker";

const alerts = [
  "reminders",
  "awards",
  "streaks",
  "reports",
  "activity",
  "updates",
  "competitions",
  "hackathons",
  "conferences",
] as const;
const glyphs = {
  reminders: Target,
  awards: Award,
  streaks: Flame,
  reports: ChartNoAxesColumn,
  activity: CodeXml,
  updates: Megaphone,
  competitions: Trophy,
  hackathons: Rocket,
  conferences: Mic2,
  publicProfile: Globe2,
  includeLinks: Link2,
  heatmap: CalendarDays,
  includeStats: ChartNoAxesColumn,
  includeLocation: MapPin,
  analytics: Activity,
  motion: Palette,
};
type Props = {
  value: Preferences;
  draft: Preferences;
  set: (next: Preferences) => void;
  save: (next: Preferences) => void;
  close: () => void;
  remove: () => void;
  location?: string;
  onUpdateLocation?: (location: string) => void;
  initialTab?: number;
};

async function detectApproximateLocation(): Promise<string | null> {
  const reverseGeocode = async (lat: number, lon: number): Promise<string | null> => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`,
        { headers: { Accept: "application/json" } },
      );
      if (!res.ok) return null;
      const data = (await res.json()) as {
        address?: { city?: string; town?: string; village?: string; state?: string; country?: string };
      };
      const a = data.address;
      const locality = a?.city || a?.town || a?.village || a?.state;
      const country = a?.country;
      if (locality && country) return `${locality}, ${country}`;
      return locality || country || null;
    } catch {
      return null;
    }
  };

  if (typeof navigator !== "undefined" && navigator.geolocation) {
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 6500,
          maximumAge: 300000,
        });
      });
      const label = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
      if (label) return label;
    } catch {
      // Fall back to HTTPS IP lookup when GPS permission is unavailable/declined
    }
  }

  try {
    const res = await fetch("https://get.geojs.io/v1/ip/geo.json");
    if (res.ok) {
      const ip = (await res.json()) as { city?: string; region?: string; country?: string };
      const place = [ip.city || ip.region, ip.country].filter(Boolean).join(", ");
      if (place) return place;
    }
  } catch {
    // ignore
  }
  return null;
}

export default function PreferenceSheet({
  value,
  draft,
  set,
  save,
  close,
  remove,
  location = "",
  onUpdateLocation,
  initialTab = 0,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, select] = useState(initialTab),
    [phone, enter] = useState(() => {
      try {
        return localStorage.getItem("gitfit_alert_phone_v1") || "";
      } catch {
        return "";
      }
    }),
    [preview, test] = useState(""),
    [locStatus, setLocStatus] = useState<"idle" | "detecting" | "ready" | "error">("idle"),
    [locMessage, setLocMessage] = useState(""),
    [confirm, ask] = useState(false);
  const changed = Object.keys(defaults).some(
    (k) => draft[k as keyof Preferences] !== value[k as keyof Preferences],
  );
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const count = alerts.filter((key) => draft[key]).length;
  const previous = useRef<Preferences | null>(null);
  function mute() {
    const next = { ...draft };
    if (count) previous.current = draft;
    for (const key of alerts)
      next[key] = count ? false : (previous.current?.[key] ?? defaults[key]);
    set(next);
  }
  function runLocationDetect() {
    setLocStatus("detecting");
    setLocMessage("Detecting your current location…");
    void detectApproximateLocation().then((place) => {
      if (place) {
        onUpdateLocation?.(place);
        setLocStatus("ready");
        setLocMessage(`Detected: ${place}`);
        toast.success(`Location updated to ${place}`);
      } else {
        setLocStatus("error");
        setLocMessage(location ? `Using saved location: ${location}` : "Could not auto-detect location. Set it in Edit profile.");
      }
    });
  }
  function toggle(key: keyof typeof glyphs, name: string, hint: string) {
    const Icon = glyphs[key];
    const nextValue = !draft[key];
    return (
      <button
        type="button"
        className="pref-row"
        aria-labelledby={`pref-${key}`}
        aria-describedby={`hint-${key}`}
        role="switch"
        aria-checked={draft[key]}
        onClick={() => {
          set({ ...draft, [key]: nextValue });
          if (key === "includeLocation" && nextValue) {
            runLocationDetect();
          }
        }}
      >
        {tab !== 1 && (
          <span className="setting-glyph" data-kind={key}>
            <Icon size={18} />
          </span>
        )}
        <span className="setting-copy">
          <b id={`pref-${key}`}>{name}</b>
          <span id={`hint-${key}`}>{hint}</span>
        </span>
        <i className="setting-track" aria-hidden="true" />
      </button>
    );
  }
  function simulate() {
    const cleaned = phone.replace(/[\s()-]/g, "").replace(/^\+91/, "");
    const valid = /^[6-9]\d{9}$/.test(cleaned) || /^\+?\d{10,14}$/.test(cleaned);
    if (!valid) {
      test("Enter a valid 10-digit mobile number.");
      return;
    }
    try {
      localStorage.setItem("gitfit_alert_phone_v1", phone.trim());
    } catch {
      // ignore storage failure
    }
    const masked = cleaned.slice(-4);
    const msg = `Alert ready for +91 ••••••${masked}: Daily goal & streak reminders active.`;
    test(msg);
    toast.success(`Test alert sent to ••••••${masked}`);
  }
  return (
    <dialog
      className="panel pref-sheet"
      data-section={["notifications", "theme", "privacy"][tab]}
      aria-labelledby="pref-title"
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="pref-wrap">
        <div className="between pref-head">
          <div>
            <h2 id="pref-title">Preferences</h2>
            <p>Notifications, theme, and privacy controls</p>
          </div>
          <button aria-label="Close preferences" onClick={close}>
            <X size={18} />
          </button>
        </div>
        <div className="pref-switch">
          {[Bell, Palette, LockKeyhole].map((Icon, i) => (
            <button
              key={i}
              aria-pressed={i === tab}
              onClick={() => {
                select(i);
                ask(false);
              }}
            >
              <Icon size={15} />
              {["Notifications", "Theme", "Privacy"][i]}
            </button>
          ))}
        </div>
        <div className="pref-content" key={tab}>
          {tab === 0 && (
            <>
              <button
                className="alert-master"
                role="switch"
                aria-checked={count > 0}
                aria-labelledby="alerts-label"
                aria-describedby="alerts-count"
                onClick={mute}
              >
                <span className="setting-art" aria-hidden="true" />
                <span className="setting-copy">
                  <b id="alerts-label">In-app alerts</b>
                  <span id="alerts-count" aria-live="polite">
                    {count ? `${count} of ${alerts.length} enabled` : "All alerts muted"}
                  </span>
                </span>
                <i className="setting-track" aria-hidden="true" />
              </button>
              <h3>Personal progress</h3>
              <div className="setting-group">
                {toggle("reminders", "Daily goals", "Today’s solve progress")}
                {toggle("streaks", "Streak reminders", "Keep your streak going")}
                {toggle("awards", "Badge unlocks", "New achievements")}
              </div>
              <h3>Contests & events</h3>
              <div className="setting-group">
                {toggle("competitions", "Coding contests", "LeetCode & Codeforces")}
                {toggle("hackathons", "Hackathons", "Devpost & Unstop")}
                {toggle("conferences", "Conferences", "Bootcamps & workshops")}
              </div>
              <h3>Activity & updates</h3>
              <div className="setting-group">
                {toggle("reports", "Weekly digest", "Your week in review")}
                {toggle("activity", "Coding activity", "Solves & milestones")}
                {toggle("updates", "Product updates", "New GitFit features")}
              </div>
              <h3>Mobile alerts</h3>
              <div className="sms-box">
                <label htmlFor="mobile">
                  <Smartphone size={15} />
                  Mobile phone number
                </label>
                <div className="sms-controls">
                  <div>
                    <b>+91</b>
                    <input
                      id="mobile"
                      type="tel"
                      inputMode="tel"
                      placeholder="98765 43210"
                      value={phone}
                      onChange={(e) => {
                        enter(e.target.value);
                        test("");
                      }}
                      maxLength={18}
                      autoComplete="off"
                    />
                  </div>
                  <button type="button" onClick={simulate}>Test alert</button>
                </div>
                <p role="status">{preview}</p>
                <small>Number saved locally on this device for alert previews.</small>
              </div>
              <p>Enabled channels update your Notifications inbox and unread badge immediately.</p>
            </>
          )}
          {tab === 1 && (
            <>
              <h3>Color mode</h3>
              <ModePicker dark={draft.dark} change={(dark) => set({ ...draft, dark })} />
              <h3>Interface style</h3>
              <div className="style-picker" role="group" aria-label="Interface style">
                {[Layers, Droplets].map((Icon, i) => (
                  <button
                    key={i}
                    aria-pressed={draft.glass === !!i}
                    onClick={() => set({ ...draft, glass: !!i })}
                  >
                    <span className="style-sample" aria-hidden="true">
                      <span>
                        <Icon size={19} />
                        <i />
                        <i />
                      </span>
                      <span>
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                    </span>
                    <span className="style-name">
                      {i ? "Liquid Glass" : "Classic"}
                      <i>
                        <Check size={12} strokeWidth={3} />
                      </i>
                    </span>
                  </button>
                ))}
              </div>
              {draft.glass && (
                <div className="frost-control">
                  <label htmlFor="frost" className="between">
                    Frost level <output>{draft.frost}%</output>
                  </label>
                  <input
                    id="frost"
                    type="range"
                    min={36}
                    max={84}
                    step={2}
                    value={draft.frost}
                    onChange={(e) => set({ ...draft, frost: e.currentTarget.valueAsNumber })}
                  />
                  <div className="between">
                    <small>Clearer</small>
                    <small>More opaque</small>
                  </div>
                </div>
              )}
              <h3>Accent color</h3>
              <div className="theme-demo">
                <div className="between">
                  <strong>GitFit</strong>
                  <span>{draft.accent}</span>
                </div>
                <p>Today’s goal</p>
                <div>
                  <i />
                </div>
              </div>
              <div className="swatches">
                {(Object.keys(accents) as Array<keyof typeof accents>).map((c) => (
                  <button
                    aria-pressed={draft.accent === c}
                    key={c}
                    onClick={() => set({ ...draft, accent: c })}
                  >
                    <span style={{ background: accents[c] }}>
                      {draft.accent === c && <Check size={20} />}
                    </span>
                    {c}
                  </button>
                ))}
              </div>
              {toggle(
                "motion",
                "Animations",
                "Animate charts, medals and screen transitions when your device allows motion.",
              )}
            </>
          )}
          {tab === 2 && (
            <>
              <section className="pref-summary">
                <div>
                  <strong aria-live="polite">
                    {draft.publicProfile ? "Visitor preview enabled" : "Private profile active"}
                  </strong>
                  <p>
                    {[
                      draft.includeStats && "Stats",
                      draft.includeLinks && "Handles",
                      draft.heatmap && "Heatmap",
                      draft.includeLocation && (location || "Location"),
                    ]
                      .filter(Boolean)
                      .join(" · ") || "All profile details hidden"}
                  </p>
                </div>
                <div className="setting-art" />
              </section>
              <h3>Visibility</h3>
              <div className="setting-group">
                {toggle(
                  "publicProfile",
                  "Public profile preview",
                  "Enable visitor preview on your Profile screen",
                )}
              </div>
              <h3>Shared profile details</h3>
              <div className="setting-group">
                {toggle("includeLinks", "Platform handles", "Include LeetCode, Codeforces & GitHub links")}
                {toggle("heatmap", "Activity heatmap", "Include your 7-day coding cadence")}
                {toggle("includeStats", "Coding stats", "Include solves, streaks and earned badges")}
                {toggle(
                  "includeLocation",
                  "Auto-detect location",
                  location
                    ? `Current: ${location}`
                    : "Turn on to detect your city & country automatically",
                )}
              </div>
              {(draft.includeLocation || locStatus !== "idle") && (
                <div className="pref-loc-status" role="status">
                  <span>
                    <MapPin size={14} />
                    {locMessage || (location ? `Detected location: ${location}` : "Location sharing enabled")}
                  </span>
                  <button
                    type="button"
                    className="link"
                    disabled={locStatus === "detecting"}
                    onClick={runLocationDetect}
                  >
                    <RefreshCw size={13} className={locStatus === "detecting" ? "animate-spin" : ""} />
                    {locStatus === "detecting" ? "Detecting…" : "Detect now"}
                  </button>
                </div>
              )}
              <p>Live status applies directly to your Profile bio, Visitor preview, and Share text.</p>
              <h3>Data &amp; privacy</h3>
              <div className="setting-group">
                {toggle(
                  "analytics",
                  "Diagnostic usage metrics",
                  draft.analytics ? "Enabled for local performance diagnostics" : "Opted out — zero tracking",
                )}
              </div>
              <details
                className="danger-box"
                onToggle={(e) => {
                  if (!e.currentTarget.open) ask(false);
                }}
              >
                <summary>
                  <Trash2 size={16} />
                  <b>Delete demo account</b>
                  <ChevronDown size={16} />
                </summary>
                <p>
                  This clears your demo profile and all session changes. Your linked accounts are
                  not affected.
                </p>
                {confirm ? (
                  <>
                    <p>This cannot be undone.</p>
                    <div className="flex gap-3 mt-2">
                      <button className="secondary" onClick={() => ask(false)}>
                        Cancel
                      </button>
                      <button className="danger-action" onClick={remove}>
                        Delete session
                      </button>
                    </div>
                  </>
                ) : (
                  <button className="danger-action" onClick={() => ask(true)}>
                    <Trash2 size={14} />
                    Continue
                  </button>
                )}
              </details>
            </>
          )}
        </div>
        <div className="pref-foot">
          <button
            onClick={() => {
              previous.current = null;
              set(defaults);
              ask(false);
              enter("");
              test("");
            }}
          >
            Reset defaults
          </button>
          <button className="secondary" onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={!changed} onClick={() => save(draft)}>
            <Check size={15} />
            Save changes
          </button>
        </div>
      </div>
    </dialog>
  );
}
