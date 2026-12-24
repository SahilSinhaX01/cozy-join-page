import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Github, Loader2, X, Zap } from "lucide-react";

type BrandHeaderProps = {
  dark?: boolean;
  rightAction?: {
    label: string;
    icon?: "back";
    onClick: () => void;
  };
};

export function BrandHeader({ dark = false, rightAction }: BrandHeaderProps) {
  return (
    <header
      className="auth-enter-3d flex items-center justify-between"
      style={{ "--auth-delay": "0ms" } as CSSProperties}
    >
      <div className="group flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#D6F85A] text-[#060B18] shadow-[0_4px_0_#A3C433,0_10px_20px_-6px_rgba(214,248,90,0.45)] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:rotate-[-6deg]">
          <Zap className="h-[18px] w-[18px] fill-current transition-transform duration-300 group-hover:scale-110" />
        </span>
        <span
          className={`font-display text-[21px] font-extrabold tracking-tight ${
            dark ? "text-white" : "text-[#0F172A]"
          }`}
        >
          GitFit
        </span>
      </div>
      {rightAction && (
        <button
          type="button"
          onClick={rightAction.onClick}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-all hover:-translate-x-0.5 ${
            dark
              ? "text-[#8B98B1] hover:bg-white/5 hover:text-white"
              : "text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          }`}
        >
          {rightAction.icon === "back" && <ArrowLeft className="h-3.5 w-3.5" />}
          {rightAction.label}
        </button>
      )}
    </header>
  );
}

/**
 * Interactive 3D tilt & pointer-spotlight container preserving clean card styling.
 */
function TiltCard3D({
  children,
  className = "",
  spotlightColor = "rgba(37, 99, 235, 0.08)",
  maxTilt = 4.5,
  style,
}: {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  maxTilt?: number;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, x: 50, y: 50, active: false });

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * (maxTilt * 2),
      ry: (px - 0.5) * (maxTilt * 2),
      x: px * 100,
      y: py * 100,
      active: true,
    });
  }

  function handlePointerLeave() {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  }

  return (
    <section
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative overflow-hidden transition-transform duration-300 ease-out will-change-transform ${className}`}
      style={{
        ...style,
        transform: `perspective(1100px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
        transformStyle: "preserve-3d",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${tilt.x}% ${tilt.y}%, ${spotlightColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </section>
  );
}

const SLIDES = [
  {
    step: "01",
    eyebrow: "01 / 03  ·  THE DAILY COMMIT",
    badgeTitle: "FIRST COMMIT",
    badgeSub: "Start here",
    titleLine1: "Small commits.",
    titleLine2: "Big gains.",
    subtitle: "Turn daily coding practice into a habit you can see. One commit at a time.",
    cta: "Next",
    activeCells: new Set(["0-10", "1-10", "2-6", "3-9", "4-8", "4-11"]),
    softCells: new Set(["5-6"]),
  },
  {
    step: "02",
    eyebrow: "02 / 03  ·  UNIFIED PLATFORMS",
    badgeTitle: "LIVE SYNC",
    badgeSub: "3 platforms",
    titleLine1: "All platforms.",
    titleLine2: "One feed.",
    subtitle: "Connect LeetCode, Codeforces, and GitHub to track every solve and commit live.",
    cta: "Next",
    activeCells: new Set(["1-3", "1-10", "2-6", "2-10", "3-5", "3-9", "4-8", "4-11", "5-7"]),
    softCells: new Set(["0-10", "5-6"]),
  },
  {
    step: "03",
    eyebrow: "03 / 03  ·  STREAKS & BADGES",
    badgeTitle: "STREAK ACTIVE",
    badgeSub: "Keep going",
    titleLine1: "Build streaks.",
    titleLine2: "Earn badges.",
    subtitle: "Hit daily quests, keep your streak alive, and unlock milestone badges.",
    cta: "Get started",
    activeCells: new Set(["0-8", "0-10", "1-7", "1-10", "2-6", "2-9", "3-6", "3-9", "4-8", "4-10", "4-11", "5-9"]),
    softCells: new Set(["5-6", "5-11"]),
  },
];

export function OnboardingIntro({ onContinue }: { onContinue: () => void }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [boostedCell, setBoostedCell] = useState<string | null>(null);
  const slide = SLIDES[slideIdx];

  function handleNext() {
    if (slideIdx < SLIDES.length - 1) {
      setSlideIdx((prev) => prev + 1);
      return;
    }
    onContinue();
  }

  return (
    <main className="relative min-h-dvh w-full overflow-hidden bg-[#060B18] text-white font-body flex flex-col">
      {/* Ambient 3D aura */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="auth-orb-drift absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#2563EB]/20 blur-[90px]" />
        <div
          className="auth-orb-drift absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#D6F85A]/10 blur-[100px]"
          style={{ animationDelay: "-5s" }}
        />
      </div>

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-between px-6 py-7">
        <BrandHeader
          dark
          rightAction={{
            label: "Skip",
            onClick: onContinue,
          }}
        />

        {/* Interactive 3D activity preview card */}
        <TiltCard3D
          spotlightColor="rgba(214, 248, 90, 0.1)"
          maxTilt={5.5}
          className="auth-enter-3d my-6 rounded-[24px] border border-[#1E293B] bg-[#0D1426]/95 p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]"
          style={{ "--auth-delay": "70ms" } as CSSProperties}
        >
          <div className="mb-4 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#D6F85A] animate-pulse" />
            <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#7C8BA5] uppercase">
              GITFIT / ACTIVITY
            </span>
          </div>

          <div className="relative py-2">
            <div className="grid grid-cols-12 gap-1.5">
              {Array.from({ length: 6 }).map((_, row) =>
                Array.from({ length: 12 }).map((__, col) => {
                  const key = `${row}-${col}`;
                  const isActive = slide.activeCells.has(key) || boostedCell === key;
                  const isSoft = slide.softCells.has(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      tabIndex={-1}
                      aria-label={`Activity cell ${row + 1}-${col + 1}`}
                      onClick={() => setBoostedCell((cur) => (cur === key ? null : key))}
                      style={{
                        animationDelay: isActive ? `${((row + col) % 6) * 220}ms` : undefined,
                      }}
                      className={`aspect-square rounded-[4px] transition-all duration-300 hover:scale-110 active:scale-90 ${
                        isActive
                          ? "auth-cell-pulse bg-[#2563EB] shadow-[0_0_12px_rgba(37,99,235,0.65)]"
                          : isSoft
                            ? "bg-[#93C5FD] shadow-[0_0_10px_rgba(147,197,253,0.45)]"
                            : "bg-[#17223B] hover:bg-[#223357]"
                      }`}
                    />
                  );
                }),
              )}
            </div>

            {/* Floating 3D badge overlay */}
            <div className="auth-float-3d pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 rounded-2xl border border-[#2A3958] bg-[#10192D]/95 px-3.5 py-2.5 shadow-[0_22px_45px_-12px_rgba(0,0,0,0.85)] backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B8D4FE] font-display text-sm font-extrabold text-[#060B18] shadow-inner">
                  {slide.step}
                </span>
                <div>
                  <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#93B4E8] uppercase">
                    {slide.badgeTitle}
                  </p>
                  <p className="text-sm font-bold text-white leading-tight mt-0.5">
                    {slide.badgeSub}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-5 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#64748B] uppercase">
            YOUR CODING PRACTICE
          </p>
        </TiltCard3D>

        {/* Bottom hero copy + pagination + primary 3D lime CTA */}
        <section
          className="auth-enter-3d space-y-5"
          style={{ "--auth-delay": "140ms" } as CSSProperties}
        >
          <div key={slide.step} className="auth-enter-3d">
            <p className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#D6F85A] uppercase">
              {slide.eyebrow}
            </p>
            <h1 className="mt-2.5 font-display text-[38px] font-extrabold leading-[1.06] tracking-tight text-white">
              {slide.titleLine1}
              <br />
              {slide.titleLine2}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#8B98B1]">{slide.subtitle}</p>
          </div>

          <div className="flex items-center gap-1.5 pt-1" role="tablist" aria-label="Onboarding slides">
            {SLIDES.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                role="tab"
                aria-selected={idx === slideIdx}
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === slideIdx ? "w-6 bg-[#D6F85A]" : "w-1.5 bg-[#2A364F] hover:bg-[#475569]"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="auth-sheen-btn group flex h-[54px] w-full items-center justify-center gap-2 rounded-[16px] bg-[#D6F85A] font-display text-[15px] font-extrabold text-[#060B18] shadow-[0_5px_0_#A3C433,0_14px_28px_-10px_rgba(214,248,90,0.45)] transition-all hover:-translate-y-0.5 hover:bg-[#DCF96E] active:translate-y-[3px] active:shadow-[0_2px_0_#A3C433]"
          >
            <span>{slide.cta}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </section>
      </div>
    </main>
  );
}

type AuthCardShellProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  backAction: { label: string; onClick: () => void };
  githubLoading: boolean;
  googleLoading: boolean;
  disabled: boolean;
  onGithub: () => void;
  onGoogle: () => void;
  formError: string | null;
  children: ReactNode;
  cardFooter?: ReactNode;
  bottomSwitch: ReactNode;
  tagline: string;
};

export function AuthCardShell({
  eyebrow,
  title,
  subtitle,
  backAction,
  githubLoading,
  googleLoading,
  disabled,
  onGithub,
  onGoogle,
  formError,
  children,
  cardFooter,
  bottomSwitch,
  tagline,
}: AuthCardShellProps) {
  return (
    <main className="relative min-h-dvh w-full overflow-hidden bg-white text-[#0F172A] font-body">
      {/* Subtle 3D ambient aura behind white canvas */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="auth-orb-drift absolute -top-28 -right-24 h-72 w-72 rounded-full bg-[#2563EB]/[0.06] blur-[80px]" />
        <div
          className="auth-orb-drift absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#D6F85A]/[0.18] blur-[90px]"
          style={{ animationDelay: "-4s" }}
        />
      </div>

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-between px-5 py-6 sm:py-8">
        <div>
          <BrandHeader
            rightAction={{
              label: backAction.label,
              icon: "back",
              onClick: backAction.onClick,
            }}
          />

          <div
            className="auth-enter-3d mt-8 mb-6"
            style={{ "--auth-delay": "60ms" } as CSSProperties}
          >
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.14em] text-[#2563EB] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] animate-pulse" />
              {eyebrow}
            </p>
            <h1 className="mt-2 font-display text-[36px] font-extrabold leading-[1.08] tracking-tight text-[#0F172A]">
              {title}
            </h1>
            <p className="mt-2 text-[15px] text-[#64748B]">{subtitle}</p>
          </div>

          <TiltCard3D
            spotlightColor="rgba(37, 99, 235, 0.07)"
            maxTilt={3.5}
            className="auth-enter-3d rounded-[24px] border border-[#E2E8F0] bg-white/95 p-5 shadow-[0_18px_45px_-20px_rgba(15,23,42,0.12),0_4px_12px_-6px_rgba(37,99,235,0.08)] backdrop-blur-sm sm:p-6"
            style={{ "--auth-delay": "130ms" } as CSSProperties}
          >
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onGithub}
                disabled={disabled}
                className="group flex h-[48px] items-center justify-center gap-2 rounded-[14px] border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-[#0F172A] shadow-[0_3px_0_#E2E8F0] transition-all hover:-translate-y-0.5 hover:border-[#CBD5E1] hover:bg-[#F8FAFC] active:translate-y-[2px] active:shadow-[0_1px_0_#E2E8F0] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {githubLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Connecting…</span>
                  </>
                ) : (
                  <>
                    <Github className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                    <span>GitHub</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onGoogle}
                disabled={disabled}
                className="group flex h-[48px] items-center justify-center gap-2 rounded-[14px] border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-[#0F172A] shadow-[0_3px_0_#E2E8F0] transition-all hover:-translate-y-0.5 hover:border-[#CBD5E1] hover:bg-[#F8FAFC] active:translate-y-[2px] active:shadow-[0_1px_0_#E2E8F0] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {googleLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Connecting…</span>
                  </>
                ) : (
                  <>
                    <GoogleIcon className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                    <span>Google</span>
                  </>
                )}
              </button>
            </div>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-grow bg-[#E2E8F0]" />
              <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#94A3B8] uppercase">
                OR CONTINUE WITH EMAIL
              </span>
              <div className="h-px flex-grow bg-[#E2E8F0]" />
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {children}

            {cardFooter && <div className="mt-4">{cardFooter}</div>}
          </TiltCard3D>
        </div>

        <footer
          className="auth-enter-3d mt-7 text-center"
          style={{ "--auth-delay": "200ms" } as CSSProperties}
        >
          <div className="text-sm text-[#64748B]">{bottomSwitch}</div>
          <p className="mt-3 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#94A3B8] uppercase">
            {tagline}
          </p>
        </footer>
      </div>
    </main>
  );
}

export function AuthField({
  id,
  label,
  labelRight,
  icon,
  type = "text",
  placeholder,
  value,
  onChange,
  onBlur,
  error,
  valid = false,
  hint,
  hintSlot,
  trailing,
  autoComplete,
}: {
  id: string;
  label: string;
  labelRight?: ReactNode;
  icon: ReactNode;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  valid?: boolean;
  hint?: string;
  hintSlot?: ReactNode;
  trailing?: ReactNode;
  autoComplete?: string;
}) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="block text-[13px] font-semibold text-[#1E293B]">
          {label}
        </label>
        {labelRight}
      </div>
      <div className="group relative">
        <span
          className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-all duration-200 group-focus-within:scale-110 ${
            error
              ? "text-red-500"
              : valid
                ? "text-emerald-600"
                : "text-[#94A3B8] group-focus-within:text-[#2563EB]"
          }`}
        >
          {icon}
        </span>
        <input
          id={id}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          autoComplete={autoComplete}
          autoCapitalize={type === "email" ? "none" : undefined}
          spellCheck={type === "email" || type === "password" ? false : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`h-[48px] w-full rounded-[14px] border bg-[#F1F5F9] pl-11 ${
            trailing || valid ? "pr-11" : "pr-3.5"
          } text-[15px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:bg-white focus:shadow-[0_0_0_4px_rgba(37,99,235,0.08)] ${
            error
              ? "border-red-400 focus:border-red-500"
              : valid
                ? "border-emerald-300 focus:border-emerald-500"
                : "border-[#E2E8F0] focus:border-[#2563EB]"
          }`}
        />
        {trailing ? (
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2">{trailing}</span>
        ) : valid ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-500 transition-transform duration-200"
          >
            <CheckCircle2 className="h-4 w-4" />
          </span>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="flex items-center gap-1 text-xs font-medium text-red-600">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </p>
      ) : hintSlot ? (
        hintSlot
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-[#64748B]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Interactive 4-bar password strength meter for Sign Up.
 */
export function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) {
    return (
      <p id="password-hint" className="text-xs text-[#64748B]">
        Use at least 6 characters.
      </p>
    );
  }

  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score++;

  const levels = [
    { label: "Too short", color: "bg-red-500", text: "text-red-600" },
    { label: "Fair", color: "bg-amber-500", text: "text-amber-600" },
    { label: "Good", color: "bg-sky-500", text: "text-sky-600" },
    { label: "Strong", color: "bg-emerald-500", text: "text-emerald-600" },
  ];
  const level = levels[Math.max(0, Math.min(3, score - (password.length < 6 ? 1 : 0)))];

  return (
    <div id="password-hint" className="flex items-center gap-2 pt-0.5">
      <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-1 rounded-full transition-all duration-300 ${
              i < Math.max(1, score) ? level.color : "bg-[#E2E8F0]"
            }`}
          />
        ))}
      </div>
      <span className={`font-mono text-[10px] font-bold uppercase tracking-wider ${level.text}`}>
        {level.label}
      </span>
    </div>
  );
}

export function AuthProcessingScreen() {
  return (
    <main className="min-h-dvh w-full bg-white text-[#0F172A] flex items-center justify-center p-4">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <span className="auth-float-3d flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D6F85A] text-[#060B18] shadow-[0_6px_0_#A3C433,0_16px_30px_-10px_rgba(214,248,90,0.6)]">
            <Zap className="h-7 w-7 fill-current animate-pulse" />
          </span>
        </div>
        <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
          Completing sign in…
        </h2>
        <p className="mx-auto max-w-xs text-sm text-[#64748B]">
          Establishing your GitFit session. Please wait.
        </p>
        <div className="flex justify-center pt-1">
          <Loader2 className="h-6 w-6 animate-spin text-[#2563EB]" />
        </div>
      </div>
    </main>
  );
}

export function LegalDialog({
  topic,
  onClose,
}: {
  topic: "terms" | "privacy" | null;
  onClose: () => void;
}) {
  if (!topic) return null;
  const isTerms = topic === "terms";
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-xs sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-dialog-title"
    >
      <div className="auth-enter-3d w-full max-w-md rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 id="legal-dialog-title" className="font-display text-lg font-extrabold text-[#0F172A]">
            {isTerms ? "Terms of Service" : "Privacy Policy"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#475569]">
          {isTerms
            ? "GitFit helps developers track their public coding practice across LeetCode, Codeforces, and GitHub. You remain the owner of your handles and activity records and may update or unlink any handle at any time."
            : "GitFit stores your account email and the public platform handles you explicitly link in order to sync your solves, contests, and GitHub activity. We never request your LeetCode, Codeforces, or GitHub passwords."}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 h-11 w-full rounded-xl bg-[#1D4ED8] text-sm font-bold text-white shadow-[0_4px_0_#1E3A8A] transition hover:bg-[#1E40AF] active:translate-y-[2px]"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

function GoogleIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571.001-.001.002-.001.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}
