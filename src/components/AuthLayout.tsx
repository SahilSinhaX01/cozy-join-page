import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Code2,
  Flame,
  Github,
  Loader2,
  Sparkles,
  Terminal,
  Trophy,
  X,
} from "lucide-react";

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
      <div className="group flex items-center gap-2 sm:gap-2.5">
        <img
          src="/gitfit-logo.png"
          alt="GitFit"
          className="h-8 w-8 sm:h-9 sm:w-9 rounded-[10px] sm:rounded-[11px] object-cover shadow-[0_6px_16px_-6px_rgba(6,11,24,0.35)] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:rotate-[-4deg]"
        />
        <span
          className={`font-display text-[19px] sm:text-[21px] font-extrabold tracking-tight ${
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

const INTRO_BEAT_MS = [1450, 1700, 1800, 1250] as const;

export function OnboardingIntro({ onContinue }: { onContinue: () => void }) {
  const [beat, setBeat] = useState(0);
  const [exiting, setExiting] = useState(false);
  const onContinueRef = useRef(onContinue);
  onContinueRef.current = onContinue;

  useEffect(() => {
    const timers: number[] = [];
    let elapsed = 0;

    for (let i = 0; i < INTRO_BEAT_MS.length - 1; i++) {
      elapsed += INTRO_BEAT_MS[i];
      const nextBeat = i + 1;
      timers.push(window.setTimeout(() => setBeat(nextBeat), elapsed));
    }

    const totalMs = INTRO_BEAT_MS.reduce((sum, ms) => sum + ms, 0);
    timers.push(
      window.setTimeout(() => {
        setExiting(true);
      }, totalMs - 260),
    );
    timers.push(
      window.setTimeout(() => {
        onContinueRef.current();
      }, totalMs),
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const isLimeCanvas = beat === 0 || beat === 3;

  return (
    <main
      className={`relative min-h-dvh w-full overflow-hidden font-body transition-colors duration-300 ${
        isLimeCanvas ? "bg-[#D6F85A] text-[#060B18]" : "bg-white text-[#0F172A]"
      } ${exiting ? "opacity-0 scale-[1.02] transition-all duration-300" : "opacity-100"}`}
      aria-label="GitFit intro animation"
    >
      {/* Top Skip / Replay controls */}
      <div className="relative z-20 mx-auto flex w-full max-w-[430px] items-center justify-between px-6 pt-6">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-8 w-8 items-center justify-center overflow-hidden rounded-[10px] shadow-xs ${
              isLimeCanvas ? "bg-[#060B18] p-[2px]" : ""
            }`}
          >
            <img src="/gitfit-logo.png" alt="GitFit" className="h-full w-full rounded-[8px] object-cover" />
          </span>
          <span className="font-display text-base font-extrabold tracking-tight">GitFit</span>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all hover:scale-105 active:scale-95 ${
            isLimeCanvas
              ? "bg-[#060B18]/10 text-[#060B18] hover:bg-[#060B18]/20"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <span>Skip</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 4-beat Kinetic Showcase Container */}
      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-76px)] w-full max-w-[430px] flex-col items-center justify-center px-6 pb-10">
        {beat === 0 && (
          <div key="beat-0" className="relative flex w-full flex-col items-center text-center">
            <div className="relative mb-7 flex items-center justify-center">
              <div className="intro-pop-spring flex h-24 w-24 items-center justify-center rounded-[28px] bg-[#060B18] p-1.5 shadow-[0_18px_40px_-10px_rgba(6,11,24,0.45)]">
                <img
                  src="/gitfit-logo.png"
                  alt="GitFit"
                  className="h-full w-full rounded-[22px] object-cover"
                />
              </div>

              {/* Floating 3D platform sticker chips */}
              <span
                className="intro-sticker-bob absolute -left-16 -top-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#0F172A] shadow-lg"
                style={{ animationDelay: "0ms" }}
              >
                <Terminal className="h-3.5 w-3.5 text-amber-500" />
                LeetCode
              </span>
              <span
                className="intro-sticker-bob absolute -right-20 top-2 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#0F172A] shadow-lg"
                style={{ animationDelay: "280ms" }}
              >
                <Code2 className="h-3.5 w-3.5 text-[#2563EB]" />
                Codeforces
              </span>
              <span
                className="intro-sticker-bob absolute -bottom-4 -right-12 inline-flex items-center gap-1 rounded-full bg-[#060B18] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-lg"
                style={{ animationDelay: "520ms" }}
              >
                <Github className="h-3.5 w-3.5" />
                GitHub
              </span>
            </div>

            <p
              className="intro-pop-spring font-mono text-[11px] font-bold tracking-[0.22em] uppercase text-[#060B18]/70"
              style={{ "--intro-delay": "90ms" } as CSSProperties}
            >
              INTRODUCING GITFIT
            </p>
            <h1
              className="intro-pop-spring mt-2 font-display text-[44px] font-black leading-[0.98] tracking-tight text-[#060B18]"
              style={{ "--intro-delay": "170ms" } as CSSProperties}
            >
              TRACK EVERY
              <br />
              COMMIT.
            </h1>
          </div>
        )}

        {beat === 1 && (
          <div key="beat-1" className="relative flex w-full flex-col items-center text-center py-10">
            {/* Floating 3D achievement stickers */}
            <div
              className="intro-sticker-bob absolute right-2 top-0 flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 shadow-[0_12px_28px_-10px_rgba(245,158,11,0.45)]"
              style={{ animationDelay: "0ms" }}
            >
              <Flame className="h-5 w-5 fill-amber-500 text-amber-500" />
              <span className="text-xs font-extrabold text-amber-950">7-Day Streak</span>
            </div>

            <div
              className="intro-sticker-bob absolute bottom-0 left-1 flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-3.5 py-2 shadow-[0_12px_28px_-10px_rgba(37,99,235,0.4)]"
              style={{ animationDelay: "260ms" }}
            >
              <Trophy className="h-5 w-5 text-[#2563EB]" />
              <span className="text-xs font-extrabold text-slate-900">Contest Rank</span>
            </div>

            <div
              className="intro-sticker-bob absolute -bottom-2 right-3 flex items-center gap-1.5 rounded-2xl border border-lime-300 bg-[#D6F85A] px-3 py-1.5 shadow-md"
              style={{ animationDelay: "460ms" }}
            >
              <Sparkles className="h-4 w-4 text-[#060B18]" />
              <span className="text-xs font-black text-[#060B18]">+140 XP</span>
            </div>

            <p
              className="intro-pop-spring font-mono text-[11px] font-bold tracking-[0.2em] uppercase text-[#2563EB]"
              style={{ "--intro-delay": "40ms" } as CSSProperties}
            >
              BUILD THE HABIT
            </p>
            <h1
              className="intro-pop-spring mt-2 font-display text-[42px] font-black leading-[1.0] tracking-tight text-[#0F172A]"
              style={{ "--intro-delay": "120ms" } as CSSProperties}
            >
              SMALL COMMITS.
              <br />
              BIG GAINS.
            </h1>
            <p
              className="intro-pop-spring mt-3 max-w-[280px] text-sm font-medium text-[#64748B]"
              style={{ "--intro-delay": "220ms" } as CSSProperties}
            >
              Every solve, contest, and contribution synced into one daily streak.
            </p>
          </div>
        )}

        {beat === 2 && (
          <div key="beat-2" className="w-full space-y-5">
            <div className="relative text-center">
              <span className="intro-sticker-bob inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 shadow-md">
                <Trophy className="h-6 w-6" />
              </span>
              <h1
                className="intro-pop-spring mt-3 font-display text-[32px] font-black leading-[1.02] tracking-tight text-[#0F172A]"
                style={{ "--intro-delay": "60ms" } as CSSProperties}
              >
                ALL PLATFORMS.
                <br />
                ONE FEED.
              </h1>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  rank: "01",
                  name: "LeetCode",
                  desc: "Live solves & difficulty breakdown",
                  badge: "Synced",
                  tone: "bg-amber-50 text-amber-600 border-amber-200",
                },
                {
                  rank: "02",
                  name: "Codeforces",
                  desc: "Contest rating & climb history",
                  badge: "Live",
                  tone: "bg-blue-50 text-[#2563EB] border-blue-200",
                },
                {
                  rank: "03",
                  name: "GitHub",
                  desc: "Daily commits & contribution heatmaps",
                  badge: "Active",
                  tone: "bg-slate-100 text-slate-900 border-slate-200",
                },
              ].map((item, idx) => (
                <div
                  key={item.name}
                  className="intro-row-rise flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-[0_10px_24px_-14px_rgba(15,23,42,0.18)]"
                  style={{ "--intro-delay": `${140 + idx * 120}ms` } as CSSProperties}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-extrabold ${item.tone}`}
                  >
                    {item.rank}
                  </span>
                  <div className="min-w-0 flex-1 text-left">
                    <p className="font-display text-sm font-extrabold text-[#0F172A]">{item.name}</p>
                    <p className="truncate text-xs text-[#64748B]">{item.desc}</p>
                  </div>
                  <span className="rounded-full bg-[#D6F85A] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#060B18]">
                    {item.badge}
                  </span>
                </div>
              ))}
            </div>

            <div
              className="intro-pop-spring mx-auto flex w-fit items-center gap-2 rounded-full bg-[#060B18] px-4 py-2 text-xs font-bold text-white shadow-lg"
              style={{ "--intro-delay": "520ms" } as CSSProperties}
            >
              <span className="h-2 w-2 rounded-full bg-[#D6F85A] animate-pulse" />
              <span>Ready in seconds</span>
            </div>
          </div>
        )}

        {beat === 3 && (
          <div key="beat-3" className="flex flex-col items-center text-center">
            <div className="intro-pop-spring flex items-center gap-3.5">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#060B18] p-1 shadow-[0_14px_30px_-8px_rgba(6,11,24,0.45)]">
                <img
                  src="/gitfit-logo.png"
                  alt="GitFit"
                  className="h-full w-full rounded-[12px] object-cover"
                />
              </span>
              <span className="font-display text-[48px] font-black tracking-tight text-[#060B18]">
                GitFit
              </span>
            </div>
            <p
              className="intro-pop-spring mt-4 font-mono text-xs font-bold tracking-[0.2em] uppercase text-[#060B18]/75"
              style={{ "--intro-delay": "160ms" } as CSSProperties}
            >
              YOUR NEXT COMMIT STARTS HERE
            </p>
          </div>
        )}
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
  const bgCells = [
    "bg-[#2563EB]/25",
    "bg-slate-200/55",
    "bg-[#D6F85A]/55",
    "bg-slate-200/40",
    "bg-[#2563EB]/18",
    "bg-slate-200/50",
    "bg-slate-200/40",
    "bg-[#D6F85A]/45",
    "bg-[#2563EB]/30",
    "bg-slate-200/50",
    "bg-slate-200/40",
    "bg-[#93C5FD]/45",
  ];

  return (
    <main className="relative min-h-dvh w-full overflow-x-hidden overflow-y-auto bg-[radial-gradient(circle_at_12%_8%,rgba(214,248,90,0.34),transparent_42%),radial-gradient(circle_at_88%_22%,rgba(37,99,235,0.16),transparent_46%),radial-gradient(circle_at_50%_96%,rgba(147,197,253,0.28),transparent_48%),linear-gradient(160deg,#F7FEE7_0%,#F8FAFC_46%,#EFF6FF_100%)] text-[#0F172A] font-body">
      {/* Dynamic 3D ambient lighting + animated commit grids + floating intro stickers */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="auth-orb-drift absolute -top-24 -left-20 h-80 w-80 rounded-full bg-[#D6F85A]/45 blur-[85px]" />
        <div
          className="auth-orb-drift absolute top-1/4 -right-24 h-80 w-80 rounded-full bg-[#2563EB]/20 blur-[95px]"
          style={{ animationDelay: "-4s" }}
        />
        <div
          className="auth-orb-drift absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-[#93C5FD]/38 blur-[90px]"
          style={{ animationDelay: "-7s" }}
        />

        {/* Animated GitFit commit heatmap matrix across upper backdrop */}
        <div className="absolute inset-x-0 top-0 mx-auto grid max-w-[540px] grid-cols-12 gap-2 px-4 pt-3 opacity-70 [mask-image:linear-gradient(to_bottom,black_14%,transparent_95%)]">
          {Array.from({ length: 48 }).map((_, idx) => {
            const cls = bgCells[idx % bgCells.length];
            const isColored = cls.includes("2563EB") || cls.includes("D6F85A") || cls.includes("93C5FD");
            return (
              <span
                key={`top-${idx}`}
                className={`aspect-square rounded-[4px] ${cls} ${isColored ? "auth-cell-pulse" : ""}`}
                style={isColored ? { animationDelay: `${(idx % 6) * 280}ms` } : undefined}
              />
            );
          })}
        </div>

        {/* Soft mirrored commit matrix glow across bottom backdrop */}
        <div className="absolute inset-x-0 bottom-0 mx-auto grid max-w-[540px] grid-cols-12 gap-2 px-4 pb-3 opacity-55 [mask-image:linear-gradient(to_top,black_12%,transparent_95%)]">
          {Array.from({ length: 24 }).map((_, idx) => {
            const cls = bgCells[(idx + 5) % bgCells.length];
            const isColored = cls.includes("2563EB") || cls.includes("D6F85A") || cls.includes("93C5FD");
            return (
              <span
                key={`bot-${idx}`}
                className={`aspect-square rounded-[4px] ${cls} ${isColored ? "auth-cell-pulse" : ""}`}
                style={isColored ? { animationDelay: `${((idx + 2) % 6) * 320}ms` } : undefined}
              />
            );
          })}
        </div>

        {/* Floating 3D intro sticker elements framing the auth card cleanly */}
        <div className="mx-auto relative h-full max-w-[560px]">
          <div
            className="intro-sticker-bob absolute right-4 top-12 sm:top-20 flex items-center gap-1.5 rounded-2xl border border-amber-200/95 bg-white/95 px-2.5 py-1 sm:px-3 sm:py-1.5 shadow-[0_14px_30px_-10px_rgba(245,158,11,0.38)] backdrop-blur-md"
            style={{ animationDelay: "0ms" }}
          >
            <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-amber-500 text-amber-500" />
            <span className="text-[10px] sm:text-[11px] font-extrabold text-slate-800">7-Day Streak</span>
          </div>

          <div
            className="intro-sticker-bob absolute left-4 bottom-[74px] sm:bottom-20 flex items-center gap-1.5 rounded-2xl border border-lime-300/95 bg-[#D6F85A]/95 px-2.5 py-1 sm:px-3 sm:py-1.5 shadow-[0_14px_30px_-10px_rgba(163,196,51,0.48)]"
            style={{ animationDelay: "320ms" }}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#060B18]" />
            <span className="text-[10px] sm:text-[11px] font-black text-[#060B18]">+140 XP</span>
          </div>

          <div
            className="intro-sticker-bob absolute right-4 bottom-[74px] sm:bottom-20 flex items-center gap-1.5 rounded-2xl border border-blue-200/95 bg-white/95 px-2.5 py-1 sm:px-3 sm:py-1.5 shadow-[0_14px_30px_-10px_rgba(37,99,235,0.38)] backdrop-blur-md"
            style={{ animationDelay: "640ms" }}
          >
            <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#2563EB]" />
            <span className="text-[10px] sm:text-[11px] font-extrabold text-slate-800">Synced Live</span>
          </div>

          {/* Floating dark mini platform cluster on wide desktop margins */}
          <div
            className="auth-float-3d hidden md:flex absolute -left-24 top-1/2 -translate-y-1/2 items-center gap-2 rounded-2xl border border-[#2A3958] bg-[#0D1426]/95 px-3 py-2 text-white shadow-[0_18px_38px_-12px_rgba(6,11,24,0.65)]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D6F85A] text-[#060B18]">
              <Terminal className="h-3.5 w-3.5" />
            </span>
            <div className="text-left leading-tight">
              <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#93C5FD]">3 PLATFORMS</p>
              <p className="text-[11px] font-bold text-white">LC · CF · GH</p>
            </div>
          </div>

          <div
            className="auth-float-3d hidden md:flex absolute -right-24 top-[42%] items-center gap-2 rounded-2xl border border-white/90 bg-white/95 px-3 py-2 shadow-[0_18px_38px_-12px_rgba(37,99,235,0.28)] backdrop-blur-md"
            style={{ animationDelay: "-2.2s" }}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <Code2 className="h-4 w-4" />
            </span>
            <div className="text-left leading-tight">
              <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#2563EB]">STREAK</p>
              <p className="text-[11px] font-extrabold text-[#0F172A]">Auto-tracked</p>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-between px-4 py-3 sm:px-5 sm:py-7">
        <div>
          <BrandHeader
            rightAction={{
              label: backAction.label,
              icon: "back",
              onClick: backAction.onClick,
            }}
          />

          <div
            className="auth-enter-3d mt-3 mb-2.5 sm:mt-7 sm:mb-5"
            style={{ "--auth-delay": "60ms" } as CSSProperties}
          >
            <p className="inline-flex items-center gap-2 font-mono text-[10px] sm:text-[11px] font-bold tracking-[0.14em] text-[#2563EB] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] animate-pulse" />
              {eyebrow}
            </p>
            <h1 className="mt-1 sm:mt-2 font-display text-[27px] sm:text-[34px] font-extrabold leading-[1.08] tracking-tight text-[#0F172A]">
              {title}
            </h1>
            <p className="mt-1 sm:mt-1.5 text-[13px] sm:text-[15px] leading-snug text-[#64748B]">{subtitle}</p>
          </div>

          <TiltCard3D
            spotlightColor="rgba(214, 248, 90, 0.16)"
            maxTilt={4}
            className="auth-enter-3d rounded-[24px] border border-white/75 bg-[linear-gradient(155deg,rgba(255,255,255,0.68)_0%,rgba(247,254,231,0.48)_48%,rgba(239,246,255,0.64)_100%)] p-3.5 sm:p-6 shadow-[0_24px_60px_-22px_rgba(37,99,235,0.22),0_8px_24px_-12px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.92)] ring-1 ring-[#2563EB]/[0.08] backdrop-blur-2xl"
            style={{ "--auth-delay": "130ms" } as CSSProperties}
          >
            {/* Soft internal lime & cobalt glass glow matching the page backdrop */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px]">
              <div className="absolute -left-10 -top-10 h-32 w-32 rounded-full bg-[#D6F85A]/22 blur-2xl" />
              <div className="absolute -bottom-12 -right-10 h-36 w-36 rounded-full bg-[#2563EB]/12 blur-2xl" />
            </div>
            <div className="relative grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onGithub}
                disabled={disabled}
                className="group flex h-[40px] sm:h-[46px] items-center justify-center gap-2 rounded-[12px] sm:rounded-[14px] border border-white/85 bg-white/72 px-3 text-[13px] sm:text-sm font-semibold text-[#0F172A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#CBD5E1] hover:bg-white/95 active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-60"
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
                className="group flex h-[40px] sm:h-[46px] items-center justify-center gap-2 rounded-[12px] sm:rounded-[14px] border border-white/85 bg-white/72 px-3 text-[13px] sm:text-sm font-semibold text-[#0F172A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#CBD5E1] hover:bg-white/95 active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-60"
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

            <div className="relative my-3 sm:my-4 flex items-center gap-3">
              <div className="h-px flex-grow bg-slate-900/[0.08]" />
              <span className="font-mono text-[9.5px] sm:text-[10px] font-semibold tracking-[0.14em] text-[#64748B] uppercase">
                OR CONTINUE WITH EMAIL
              </span>
              <div className="h-px flex-grow bg-slate-900/[0.08]" />
            </div>

            {formError && (
              <div
                role="alert"
                className="relative mb-2.5 sm:mb-4 flex items-start gap-2 rounded-xl border border-red-200/90 bg-red-50/90 px-3 py-2 text-xs sm:text-sm text-red-700 backdrop-blur-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="relative">{children}</div>

            {cardFooter && <div className="relative mt-2.5 sm:mt-4">{cardFooter}</div>}
          </TiltCard3D>
        </div>

        <footer
          className="auth-enter-3d mt-2.5 sm:mt-6 text-center"
          style={{ "--auth-delay": "200ms" } as CSSProperties}
        >
          <div className="text-[13px] sm:text-sm text-[#64748B]">{bottomSwitch}</div>
          <p className="mt-1 sm:mt-2.5 font-mono text-[9.5px] sm:text-[10px] font-semibold tracking-[0.16em] text-[#94A3B8] uppercase">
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
    <div className="space-y-1 sm:space-y-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="block text-[12px] sm:text-[13px] font-semibold text-[#1E293B]">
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
          className={`h-[41px] sm:h-[46px] w-full rounded-[12px] sm:rounded-[14px] border bg-white/62 pl-10 sm:pl-11 backdrop-blur-md ${
            trailing || valid ? "pr-10 sm:pr-11" : "pr-3.5"
          } text-[14px] sm:text-[15px] text-[#0F172A] placeholder:text-[#64748B]/75 outline-none transition-all duration-200 focus:bg-white/95 focus:shadow-[0_0_0_4px_rgba(37,99,235,0.1)] ${
            error
              ? "border-red-400 focus:border-red-500"
              : valid
                ? "border-emerald-300 focus:border-emerald-500"
                : "border-white/80 ring-1 ring-slate-900/[0.06] focus:border-[#2563EB]"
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
          <img
            src="/gitfit-logo.png"
            alt="GitFit"
            className="auth-float-3d h-14 w-14 rounded-2xl object-cover shadow-[0_14px_28px_-10px_rgba(6,11,24,0.35)]"
          />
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
