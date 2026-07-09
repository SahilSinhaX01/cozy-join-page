import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  Bolt,
  ChevronRight,
  CheckCheck,
  Flame,
  LogOut,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  User,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/BottomNav";

export const Route = createFileRoute("/_authenticated/goals")({
  head: () => ({
    meta: [
      { title: "GitFit — Today's Quests" },
      {
        name: "description",
        content:
          "Track daily quests, streak milestones, and 90-day contribution consistency on GitFit.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: GoalsPage,
});

type Quest = {
  id: string;
  title: string;
  status: "done" | "todo";
  difficulty: "EASY" | "MEDIUM" | "HARD";
  xp: number;
  tag: string;
};

const QUESTS: Quest[] = [
  {
    id: "q1",
    title: "Solve a Medium Array problem",
    status: "done",
    difficulty: "MEDIUM",
    xp: 250,
    tag: "Warm-up",
  },
  {
    id: "q2",
    title: "Complete a Daily Challenge",
    status: "todo",
    difficulty: "HARD",
    xp: 500,
    tag: "Daily Ritual",
  },
  {
    id: "q3",
    title: "Review 2 Pull Requests",
    status: "todo",
    difficulty: "MEDIUM",
    xp: 150,
    tag: "Teamwork",
  },
  {
    id: "q4",
    title: "Refactor one legacy function",
    status: "todo",
    difficulty: "EASY",
    xp: 80,
    tag: "Craftsmanship",
  },
];

function GoalsPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/signin", replace: true });
  }

  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  const streak = 14;
  const streakGoal = 30;
  const streakPct = Math.round((streak / streakGoal) * 100);

  // Deterministic heatmap intensities (0-4) for 90 cells
  const heatmap = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < 91; i++) {
      // pseudo-random but stable
      const v = Math.floor(Math.abs(Math.sin(i * 12.9898) * 4.7)) % 5;
      arr.push(v);
    }
    return arr;
  }, []);
  const total = heatmap.reduce((sum, v) => sum + v, 0);

  const heatColor = [
    "bg-slate-100",
    "bg-indigo-200",
    "bg-indigo-400",
    "bg-indigo-600",
    "bg-[#0b1220]",
  ];

  const completed = QUESTS.filter((q) => q.status === "done").length;

  return (
    <div className="min-h-dvh bg-[#fafaf9] pb-32 font-body text-[#0b1220]">
      {/* Top App Bar */}
      <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 text-white">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Your avatar" className="h-full w-full object-cover" />
              ) : (
                <User className="h-6 w-6" />
              )}
            </div>
            <div className="flex flex-col leading-tight">
              <h1 className="font-display text-xl font-black tracking-tight text-[#0b1220]">
                GitFit
              </h1>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                Goals
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex h-11 items-center gap-1.5 rounded-2xl border border-slate-200/70 bg-white px-3 text-slate-700 shadow-xs">
              <Bolt className="h-4 w-4 text-indigo-600" />
              <span className="font-display text-sm font-black tabular-nums">1,240</span>
            </div>
            <button
              onClick={handleSignOut}
              aria-label="Sign out"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-slate-600 shadow-xs transition hover:text-[#0b1220]"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-[1200px] space-y-4 px-5 pt-5">
        {/* Header */}
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[26px] font-black leading-tight tracking-tight text-[#0b1220]">
              Today's Quests
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              <span className="font-semibold text-[#0b1220]">{completed}</span> of{" "}
              <span className="font-semibold text-[#0b1220]">{QUESTS.length}</span> completed —
              keep the streak alive.
            </p>
          </div>
          <div className="flex h-11 items-center gap-1.5 rounded-2xl border border-slate-200/70 bg-white px-3 text-slate-700 shadow-xs">
            <Target className="h-4 w-4 text-indigo-600" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Daily</span>
          </div>
        </header>

        {/* Streak Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1220] via-[#111b3a] to-[#1e2a5c] p-6 text-white shadow-[0_24px_60px_-30px_rgba(15,23,42,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/5 blur-3xl" />

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-white/60">
                Active Mastery Streak
              </span>
              <h3 className="mt-1 font-display text-5xl font-black leading-none tracking-tight">
                {streak}
                <span className="ml-1 text-2xl font-black text-white/60">days</span>
              </h3>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 py-1 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />
                <span className="text-[11px] font-semibold uppercase tracking-widest">
                  Silver commit unlocked
                </span>
              </div>
            </div>
            <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-500 to-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_20px_40px_-18px_rgba(79,70,229,0.7)]">
              <Flame className="h-9 w-9 text-white" />
            </div>
          </div>

          <div className="relative z-10 mt-6">
            <div className="flex items-end justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-white/60">
                Progress to Gold Streak
              </span>
              <span className="font-display text-sm font-black tabular-nums">
                {streak} / {streakGoal}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15 backdrop-blur">
              <div
                className="h-full rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.5)]"
                style={{ width: `${streakPct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-2 gap-4">
          <StatCard
            label="Daily Target"
            value="3"
            suffix="/ 5"
            caption="Quests completed"
            trend="+20%"
          />
          <StatCard
            label="Total Solved"
            value="842"
            caption="Verified milestones"
            tone="dark"
          />
        </section>

        {/* Daily Quests */}
        <section className="rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-indigo-700">
                Rituals
              </span>
              <h3 className="mt-1 font-display text-lg font-extrabold text-[#0b1220]">
                Daily Quests
              </h3>
            </div>
            <button className="inline-flex items-center gap-1 rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:text-[#0b1220]">
              Refresh <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <ul className="mt-4 space-y-3">
            {QUESTS.map((q) => (
              <QuestRow key={q.id} quest={q} />
            ))}
          </ul>
        </section>

        {/* Consistency Heatmap */}
        <section className="rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-indigo-700">
                Consistency
              </span>
              <h3 className="mt-1 font-display text-lg font-extrabold text-[#0b1220]">
                Last 90 days
              </h3>
            </div>
            <div className="text-right">
              <div className="flex items-baseline justify-end gap-1.5">
                <span className="font-display text-2xl font-black tabular-nums text-[#0b1220]">
                  {total}
                </span>
                <span className="inline-flex items-center gap-0.5 text-xs font-bold text-emerald-700">
                  <TrendingUp className="h-3 w-3" /> +8%
                </span>
              </div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                Contributions
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(15,23,42,0.04)]">
            <div className="hide-scrollbar overflow-x-auto pb-1">
              <div
                className="grid min-w-[420px] grid-flow-col grid-rows-7 gap-1.5"
                role="img"
                aria-label="Contribution heatmap for last 90 days"
              >
                {heatmap.map((v, i) => (
                  <div
                    key={i}
                    className={`aspect-square w-3.5 rounded-[3px] ${heatColor[v]}`}
                  />
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                  Intensity
                </span>
                <div className="flex items-center gap-1">
                  {heatColor.map((c, i) => (
                    <div key={i} className={`h-2.5 w-2.5 rounded-[2px] ${c}`} />
                  ))}
                </div>
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                Less → More
              </span>
            </div>
          </div>
        </section>
      </main>

      <BottomNav active="goals" />
    </div>
  );
}

function StatCard({
  label,
  value,
  suffix,
  caption,
  trend,
  tone = "light",
}: {
  label: string;
  value: string;
  suffix?: string;
  caption: string;
  trend?: string;
  tone?: "light" | "dark";
}) {
  if (tone === "dark") {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-slate-900/10 bg-gradient-to-br from-[#0b1220] to-[#1a234a] p-5 text-white shadow-[0_20px_40px_-24px_rgba(15,23,42,0.6),inset_0_1px_0_rgba(255,255,255,0.08)]">
        <div className="pointer-events-none absolute -right-8 -bottom-8 h-24 w-24 rounded-full bg-indigo-500/25 blur-2xl" />
        <div className="relative z-10">
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/60">
            {label}
          </span>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-display text-4xl font-black leading-none tabular-nums">
              {value}
            </span>
            {suffix && <span className="text-lg font-black text-white/50">{suffix}</span>}
          </div>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-white/60">
            {caption}
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]">
      <div className="flex items-start justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-indigo-700">
          {label}
        </span>
        {trend && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/60">
            <TrendingUp className="h-3 w-3" /> {trend}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-display text-4xl font-black leading-none tabular-nums text-[#0b1220]">
          {value}
        </span>
        {suffix && <span className="text-lg font-black text-slate-400">{suffix}</span>}
      </div>
      <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
        {caption}
      </p>
    </div>
  );
}

function QuestRow({ quest }: { quest: Quest }) {
  const done = quest.status === "done";
  const diffStyle =
    quest.difficulty === "HARD"
      ? "bg-rose-50 text-rose-700 ring-rose-200/70"
      : quest.difficulty === "MEDIUM"
      ? "bg-amber-50 text-amber-700 ring-amber-200/70"
      : "bg-emerald-50 text-emerald-700 ring-emerald-200/70";

  return (
    <li
      className={`group flex items-center gap-3 rounded-2xl border p-3.5 transition ${
        done
          ? "border-slate-200/70 bg-white/60"
          : "border-slate-200/70 bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.03)] hover:border-indigo-300"
      }`}
    >
      <div
        className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl border ${
          done
            ? "border-transparent bg-[#0b1220] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]"
            : "border-slate-300 bg-white text-transparent group-hover:text-indigo-600"
        }`}
      >
        <CheckCheck className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm font-semibold ${
            done ? "text-slate-400 line-through" : "text-[#0b1220]"
          }`}
        >
          {quest.title}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <span
            className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest ring-1 ${
              done ? "bg-slate-100 text-slate-500 ring-slate-200" : diffStyle
            }`}
          >
            {done ? "Completed" : quest.difficulty}
          </span>
          <span className="text-[11px] font-semibold text-slate-500">
            +{quest.xp} XP · {quest.tag}
          </span>
        </div>
      </div>
      {!done && <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-400" />}
    </li>
  );
}
