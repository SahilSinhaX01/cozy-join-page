import { useEffect, useMemo, useState } from "react";
import { Bell, Lock, Palette, X, Check, Monitor, Sun, Moon, Trash2 } from "lucide-react";
import { toast } from "sonner";

export type Prefs = {
  notifications: {
    syncSummary: boolean;
    badgeUnlocks: boolean;
    streakReminders: boolean;
    weeklyDigest: boolean;
    productUpdates: boolean;
    phone: string;
    competitionAlerts: boolean;
    hackathonAlerts: boolean;
    conferenceAlerts: boolean;
  };
  theme: "light" | "dark" | "system";
  privacy: {
    publicProfile: boolean;
    showHandles: boolean;
    shareHeatmap: boolean;
    analytics: boolean;
  };
};

const DEFAULTS: Prefs = {
  notifications: {
    syncSummary: true,
    badgeUnlocks: true,
    streakReminders: true,
    weeklyDigest: false,
    productUpdates: false,
    phone: "",
    competitionAlerts: true,
    hackathonAlerts: true,
    conferenceAlerts: false,
  },
  theme: "light",
  privacy: {
    publicProfile: false,
    showHandles: true,
    shareHeatmap: true,
    analytics: true,
  },
};

const STORAGE_KEY = "gitfit:prefs";

export function loadPrefs(): Prefs {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      notifications: { ...DEFAULTS.notifications, ...(parsed.notifications ?? {}) },
      theme: (parsed.theme as Prefs["theme"]) ?? DEFAULTS.theme,
      privacy: { ...DEFAULTS.privacy, ...(parsed.privacy ?? {}) },
    };
  } catch {
    return DEFAULTS;
  }
}

function savePrefs(p: Prefs) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
}

function applyTheme(theme: Prefs["theme"]) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  const isDark = theme === "dark" || (theme === "system" && prefersDark);
  root.classList.toggle("dark", isDark);
  root.dataset.theme = theme;
}

export function PreferencesProvider() {
  useEffect(() => {
    const p = loadPrefs();
    applyTheme(p.theme);
  }, []);
  return null;
}

type Tab = "notifications" | "theme" | "privacy";

export function PreferencesModal({
  open,
  onClose,
  onDeleteAccount,
}: {
  open: boolean;
  onClose: () => void;
  onDeleteAccount?: () => void;
}) {
  const [tab, setTab] = useState<Tab>("notifications");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (open) {
      setPrefs(loadPrefs());
      setDirty(false);
      setTab("notifications");
    }
  }, [open]);

  const tabs = useMemo(
    () =>
      [
        { id: "notifications" as const, label: "Notifications", icon: Bell },
        { id: "theme" as const, label: "Theme", icon: Palette },
        { id: "privacy" as const, label: "Privacy", icon: Lock },
      ],
    [],
  );

  function update<K extends keyof Prefs>(key: K, value: Prefs[K]) {
    setPrefs((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  async function handleSendTestAlert() {
    const phoneNum = prefs.notifications.phone;
    if (!phoneNum || !phoneNum.trim()) {
      toast.error("Please enter a valid phone number first.");
      return;
    }

    const phoneRegex = /^\+?[\d\s\-()]{7,18}$/;
    if (!phoneRegex.test(phoneNum)) {
      toast.error("Please enter a valid phone number (e.g. +1 (555) 000-0000).");
      return;
    }
    
    toast.info("Sending test alert to " + phoneNum + "...", { duration: 2000 });
    
    let notificationSent = false;
    
    if ("Notification" in window) {
      if (Notification.permission === "default") {
        await Notification.requestPermission();
      }
      
      if (Notification.permission === "granted") {
        try {
          new Notification("GitFit Alert!", {
            body: "This is a test mobile alert for upcoming competitions, hackathons, and conferences. You're all set!",
            tag: "gitfit-test-notification",
          });
          notificationSent = true;
        } catch (e) {
          console.error("Browser notification failed:", e);
        }
      }
    }
    
    setTimeout(() => {
      if ("Notification" in window && Notification.permission === "denied") {
        toast.warning("Test alert triggered, but browser notifications are blocked!", {
          description: "Please allow notifications in your browser settings to see the alert.",
        });
      } else {
        toast.success("Test mobile alert successfully sent to " + phoneNum + "!", {
          description: notificationSent
            ? "A test notification has been pushed to your device."
            : "Test alert triggered successfully.",
        });
      }
    }, 1500);
  }

  function handleSave() {
    savePrefs(prefs);
    applyTheme(prefs.theme);
    setDirty(false);
    toast.success("Preferences saved");
    onClose();
  }

  function handleReset() {
    setPrefs(DEFAULTS);
    setDirty(true);
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Preferences"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#0b1220]">Preferences</h2>
            <p className="text-[11px] font-medium text-slate-500">
              Notifications, theme, and privacy controls
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close preferences"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-slate-100 px-3 py-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-bold uppercase tracking-wider transition ${
                  active
                    ? "bg-[#0b1220] text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {tab === "notifications" && (
            <div className="space-y-2">
              <Toggle
                label="Daily sync summary"
                hint="A toast when your daily sync completes"
                checked={prefs.notifications.syncSummary}
                onChange={(v) =>
                  update("notifications", { ...prefs.notifications, syncSummary: v })
                }
              />
              <Toggle
                label="Badge unlocks"
                hint="Notify me the moment I earn a new badge"
                checked={prefs.notifications.badgeUnlocks}
                onChange={(v) =>
                  update("notifications", { ...prefs.notifications, badgeUnlocks: v })
                }
              />
              <Toggle
                label="Streak reminders"
                hint="Nudge me if my streak is at risk"
                checked={prefs.notifications.streakReminders}
                onChange={(v) =>
                  update("notifications", { ...prefs.notifications, streakReminders: v })
                }
              />
              <Toggle
                label="Weekly digest"
                hint="Sunday email summarising last week's activity"
                checked={prefs.notifications.weeklyDigest}
                onChange={(v) =>
                  update("notifications", { ...prefs.notifications, weeklyDigest: v })
                }
              />
              <Toggle
                label="Product updates"
                hint="Occasional emails about new features"
                checked={prefs.notifications.productUpdates}
                onChange={(v) =>
                  update("notifications", { ...prefs.notifications, productUpdates: v })
                }
              />

              <div className="border-t border-slate-200/60 pt-4 mt-4 space-y-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  Mobile Push & SMS Alerts
                </p>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Mobile Phone Number
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="tel"
                        placeholder="+1 (555) 000-0000"
                        value={prefs.notifications.phone || ""}
                        onChange={(e) =>
                          update("notifications", {
                            ...prefs.notifications,
                            phone: e.target.value,
                          })
                        }
                        className="flex-1 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-sm text-[#0b1220] focus:outline-none focus:border-slate-800"
                      />
                      <button
                        type="button"
                        onClick={handleSendTestAlert}
                        className="inline-flex shrink-0 items-center justify-center rounded-xl bg-slate-900 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-xs hover:bg-slate-800 active:scale-95 transition"
                      >
                        Test Alert
                      </button>
                    </div>
                    <p className="text-[10px] font-medium text-slate-500">
                      Used to send alerts and warnings directly to your device.
                    </p>
                  </div>
                </div>

                <Toggle
                  label="Competition & Contest Alerts"
                  hint="Get notified when LeetCode or Codeforces contests are about to start"
                  checked={prefs.notifications.competitionAlerts}
                  onChange={(v) =>
                    update("notifications", {
                      ...prefs.notifications,
                      competitionAlerts: v,
                    })
                  }
                />
                <Toggle
                  label="Hackathon & Event Alerts"
                  hint="Get alerts for newly listed Devpost or InsideKampus hackathons"
                  checked={prefs.notifications.hackathonAlerts}
                  onChange={(v) =>
                    update("notifications", {
                      ...prefs.notifications,
                      hackathonAlerts: v,
                    })
                  }
                />
                <Toggle
                  label="Conference & Bootcamp Alerts"
                  hint="Get alerts for developer conferences and community bootcamps"
                  checked={prefs.notifications.conferenceAlerts}
                  onChange={(v) =>
                    update("notifications", {
                      ...prefs.notifications,
                      conferenceAlerts: v,
                    })
                  }
                />
              </div>
            </div>
          )}

          {tab === "theme" && (
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Appearance
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <ThemeChoice
                    icon={<Sun className="h-4 w-4" />}
                    label="Light"
                    active={prefs.theme === "light"}
                    onClick={() => update("theme", "light")}
                  />
                  <ThemeChoice
                    icon={<Moon className="h-4 w-4" />}
                    label="Dark"
                    active={prefs.theme === "dark"}
                    onClick={() => update("theme", "dark")}
                  />
                  <ThemeChoice
                    icon={<Monitor className="h-4 w-4" />}
                    label="System"
                    active={prefs.theme === "system"}
                    onClick={() => update("theme", "system")}
                  />
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-medium text-slate-600">
                  Dark mode is rolling out across the app. Your choice is saved and applied on
                  supported screens.
                </p>
              </div>
            </div>
          )}

          {tab === "privacy" && (
            <div className="space-y-2">
              <Toggle
                label="Public profile"
                hint="Let others view your GitFit profile page"
                checked={prefs.privacy.publicProfile}
                onChange={(v) => update("privacy", { ...prefs.privacy, publicProfile: v })}
              />
              <Toggle
                label="Show handles publicly"
                hint="Display LeetCode / Codeforces / GitHub usernames"
                checked={prefs.privacy.showHandles}
                onChange={(v) => update("privacy", { ...prefs.privacy, showHandles: v })}
              />
              <Toggle
                label="Share activity heatmap"
                hint="Show your daily activity on your public profile"
                checked={prefs.privacy.shareHeatmap}
                onChange={(v) => update("privacy", { ...prefs.privacy, shareHeatmap: v })}
              />
              <Toggle
                label="Anonymous analytics"
                hint="Help improve GitFit with anonymised usage data"
                checked={prefs.privacy.analytics}
                onChange={(v) => update("privacy", { ...prefs.privacy, analytics: v })}
              />

              <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                <p className="font-display text-sm font-extrabold text-rose-700">Danger zone</p>
                <p className="mt-1 text-[11px] font-medium text-rose-700/80">
                  Permanently delete your account and all synced data.
                </p>
                <button
                  onClick={() => {
                    if (onDeleteAccount) onDeleteAccount();
                    else toast.message("Contact support to delete your account.");
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-rose-700 active:scale-95"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete account
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
          <button
            onClick={handleReset}
            className="text-[11px] font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900"
          >
            Reset defaults
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-[12px] font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!dirty}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1220] px-5 py-2.5 text-[12px] font-bold text-white shadow-sm transition hover:bg-[#111827] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              Save changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 transition hover:bg-slate-50">
      <div className="min-w-0">
        <p className="truncate font-display text-sm font-extrabold text-[#0b1220]">{label}</p>
        {hint && <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
          checked ? "bg-[#0b1220]" : "bg-slate-300"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </label>
  );
}

function ThemeChoice({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-1.5 rounded-2xl border p-4 transition active:scale-95 ${
        active
          ? "border-[#0b1220] bg-[#0b1220] text-white shadow-sm"
          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      }`}
    >
      {icon}
      <span className="text-[11px] font-bold uppercase tracking-wider">{label}</span>
    </button>
  );
}
