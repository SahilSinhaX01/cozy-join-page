import { CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import type { CodingEvent } from "@/lib/events-data";
import { downloadEventICS } from "@/lib/event-ics";

export function AddToCalendarButton({
  event,
  variant = "light",
  label = false,
}: {
  event: CodingEvent;
  variant?: "light" | "dark";
  label?: boolean;
}) {
  const base =
    "inline-flex items-center justify-center gap-1.5 rounded-full border shadow-xs transition";
  const size = label ? "h-9 px-3 text-xs font-semibold" : "h-9 w-9";
  const skin =
    variant === "dark"
      ? "border-white/15 bg-white/5 text-slate-200 hover:text-white"
      : "border-slate-200/70 bg-white text-slate-700 hover:text-[#0b1220]";

  return (
    <button
      type="button"
      aria-label="Add to calendar (.ics)"
      title="Add to calendar (.ics)"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          downloadEventICS(event);
          toast.success("Calendar file downloaded", {
            description: "Open the .ics file to add it to your calendar.",
          });
        } catch {
          toast.error("Could not create calendar file");
        }
      }}
      className={`${base} ${size} ${skin}`}
    >
      <CalendarPlus className="h-4 w-4" />
      {label ? <span>Add to calendar</span> : null}
    </button>
  );
}
