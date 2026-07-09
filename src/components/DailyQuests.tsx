import { useState } from "react";
import { CheckCheck, ChevronRight, RefreshCw } from "lucide-react";

export type Quest = {
  id: string;
  title: string;
  status: "done" | "todo";
  difficulty: "EASY" | "MEDIUM" | "HARD";
  xp: number;
  tag: string;
};

export const DEFAULT_QUESTS: Quest[] = [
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

export function DailyQuests({
  initialQuests = DEFAULT_QUESTS,
  onCountChange,
}: {
  initialQuests?: Quest[];
  onCountChange?: (completed: number, total: number) => void;
}) {
  const [quests, setQuests] = useState<Quest[]>(initialQuests);

  function toggle(id: string) {
    setQuests((prev) => {
      const next = prev.map((q) =>
        q.id === id ? { ...q, status: q.status === "done" ? "todo" : "done" } : q,
      ) as Quest[];
      onCountChange?.(next.filter((q) => q.status === "done").length, next.length);
      return next;
    });
  }

  return (
    <section
      data-testid="daily-quests"
      className="rounded-3xl border border-slate-200/70 bg-gradient-to-b from-white to-slate-50/60 p-5 ring-1 ring-slate-900/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,23,42,0.25)]"
    >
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
        {quests.map((q) => (
          <QuestRow key={q.id} quest={q} onToggle={() => toggle(q.id)} />
        ))}
      </ul>
    </section>
  );
}

export function QuestRow({
  quest,
  onToggle,
}: {
  quest: Quest;
  onToggle: () => void;
}) {
  const done = quest.status === "done";
  const diffStyle =
    quest.difficulty === "HARD"
      ? "bg-rose-50 text-rose-700 ring-rose-200/70"
      : quest.difficulty === "MEDIUM"
      ? "bg-amber-50 text-amber-700 ring-amber-200/70"
      : "bg-emerald-50 text-emerald-700 ring-emerald-200/70";

  return (
    <li
      data-testid={`quest-${quest.id}`}
      data-status={quest.status}
      className={`group flex items-center gap-3 rounded-2xl border p-3.5 transition ${
        done
          ? "border-slate-200/70 bg-white/60"
          : "border-slate-200/70 bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.03)] hover:border-indigo-300"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={done}
        aria-label={done ? `Mark "${quest.title}" as not done` : `Mark "${quest.title}" as done`}
        className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl border ${
          done
            ? "border-transparent bg-[#0b1220] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]"
            : "border-slate-300 bg-white text-transparent group-hover:text-indigo-600"
        }`}
      >
        <CheckCheck className="h-5 w-5" />
      </button>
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
            data-testid="quest-tag"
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
