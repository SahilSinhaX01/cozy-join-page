import { useState } from "react";
import { CalendarDays, Clock3, SlidersHorizontal } from "lucide-react";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const initialPlan = { daily: 3, weekly: 25, days: days.map(() => true), minutes: 20 };
type Plan = typeof initialPlan;
function duration(minutes: number) {
  const hours = Math.floor(minutes / 60),
    rest = minutes % 60;
  return [hours && `${hours}h`, rest && `${rest}m`].filter(Boolean).join(" ") || "0m";
}

export function PlanEditor({ value, save }: { value: Plan; save: (value: Plan) => void }) {
  const [draft, setDraft] = useState(value);
  const active = draft.days.filter(Boolean).length;
  const suggested = active * draft.daily;
  return (
    <form
      className="plan-editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (active) save(draft);
      }}
    >
      <fieldset>
        <legend>Practice days</legend>
        <div className="plan-days">
          {days.map((day, i) => (
            <button
              key={day}
              type="button"
              aria-pressed={draft.days[i]}
              onClick={() =>
                setDraft({ ...draft, days: draft.days.map((on, j) => (j === i ? !on : on)) })
              }
            >
              {day}
            </button>
          ))}
        </div>
        <p>
          {active
            ? "Used for pacing only. Solves on rest days still count."
            : "Choose at least one practice day."}
        </p>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        {(["daily", "weekly"] as const).map((key) => (
          <label key={key}>
            {key === "daily" ? "Solves per day" : "Solves per week"}
            <input
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={key === "daily" ? 99 : 693}
              value={draft[key] || ""}
              onChange={(e) => setDraft({ ...draft, [key]: Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
      {active > 0 && draft.daily > 0 && draft.daily <= 99 && (
        <button
          type="button"
          className="plan-match"
          disabled={draft.weekly === suggested}
          onClick={() => setDraft({ ...draft, weekly: suggested })}
        >
          {draft.daily} × {active} days = {suggested} solves{" "}
          <b>{draft.weekly === suggested ? "Matched" : "Use weekly"}</b>
        </button>
      )}
      <label>
        Estimated minutes per solve
        <input
          type="number"
          inputMode="numeric"
          required
          min={1}
          max={600}
          value={draft.minutes || ""}
          onChange={(e) => setDraft({ ...draft, minutes: Number(e.target.value) })}
        />
      </label>
      <div className="plan-estimate" aria-live="polite">
        <Clock3 size={18} />
        <div>
          <b>Estimated practice time</b>
          <p>
            {duration(draft.minutes * draft.daily)} per day ·{" "}
            {duration(draft.minutes * draft.weekly)} per week
          </p>
        </div>
      </div>
      <button className="primary" disabled={!active}>
        Save plan
      </button>
    </form>
  );
}

export default function WeeklyPace({
  value,
  series,
  today,
  edit,
}: {
  value: Plan;
  series: number[];
  today: number;
  edit: () => void;
}) {
  const counts = series.slice(-(today + 1));
  const solved = counts.reduce((a, b) => a + b, 0);
  const left = Math.max(0, value.weekly - solved);
  const slots = value.days.slice(today).filter(Boolean).length;
  const pace = slots ? Math.ceil(left / slots) : 0;
  return (
    <section className="panel weekly-pace">
      <div className="between">
        <h2>Weekly pace</h2>
        <button className="link" onClick={edit}>
          <SlidersHorizontal size={15} />
          Edit plan
        </button>
      </div>
      <div className="pace-days">
        {days.map((name, i) => (
          <div
            key={name}
            aria-current={i === today ? "date" : undefined}
            data-rest={!value.days[i]}
          >
            <small>{name}</small>
            <b>
              {i <= today ? (
                counts[i]
              ) : value.days[i] ? (
                <CalendarDays aria-label="Planned practice" size={15} />
              ) : (
                <span aria-label="Rest day">–</span>
              )}
            </b>
          </div>
        ))}
      </div>
      <div className="between pace-status">
        <b>
          {solved} of {value.weekly} solves
        </b>
        <small>{left ? `${left} left` : "Target reached"}</small>
      </div>
      <div className="meter">
        <div style={{ width: `${Math.min(100, (solved / value.weekly) * 100)}%` }} />
      </div>
      <p>
        {!left
          ? "Weekly target met. Extra solves still count."
          : slots
            ? `${pace} more per practice day to finish · about ${duration(pace * value.minutes)} per day. ${value.days[today] ? "Includes today." : "Today is a rest day."}`
            : "No practice days left this week. Add a day or adjust your target."}
      </p>
    </section>
  );
}
