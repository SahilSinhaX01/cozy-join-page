import { useNavigate } from "@tanstack/react-router";

export const RANGE_OPTIONS = ["7D", "30D", "90D"] as const;
export type RangeValue = (typeof RANGE_OPTIONS)[number];

export function normalizeRange(value: string | undefined): RangeValue {
  return (RANGE_OPTIONS as readonly string[]).includes(value ?? "")
    ? (value as RangeValue)
    : "7D";
}

export function RangeTabs({ value }: { value: RangeValue }) {
  const navigate = useNavigate();
  return (
    <div
      role="tablist"
      aria-label="Timeframe"
      className="inline-flex items-center gap-1 rounded-full border border-slate-200/70 bg-white p-1 shadow-xs"
    >
      {RANGE_OPTIONS.map((opt) => {
        const active = opt === value;
        return (
          <button
            key={opt}
            role="tab"
            aria-selected={active}
            data-active={active ? "true" : undefined}
            onClick={() =>
              navigate({
                to: ".",
                search: (prev: Record<string, unknown>) => ({ ...prev, range: opt }),
                replace: true,
              })
            }
            className={
              active
                ? "rounded-full bg-slate-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white"
                : "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 hover:text-[#0b1220]"
            }
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
