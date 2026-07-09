import type { CodingEvent } from "./events-data";

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

function toICSDate(d: Date) {
  return (
    d.getUTCFullYear().toString() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    "T" +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    "Z"
  );
}

/**
 * Best-effort parse of the human-readable `starts` string on CodingEvent.
 * Falls back to "one week from now at noon UTC" if it cannot be parsed.
 */
export function parseEventStart(starts: string): { date: Date; recurring: boolean } {
  // Direct ISO / RFC date attempt first.
  const direct = Date.parse(starts);
  if (!Number.isNaN(direct)) {
    return { date: new Date(direct), recurring: false };
  }

  // Try "Every {Weekday} · HH:MM UTC" / "Alt. {Weekday}s · HH:MM UTC" style.
  const lower = starts.toLowerCase();
  const timeMatch = lower.match(/(\d{1,2}):(\d{2})\s*utc/);
  const weekdayIdx = WEEKDAYS.findIndex((w) => lower.includes(w));
  if (weekdayIdx >= 0 && timeMatch) {
    const hh = Number(timeMatch[1]);
    const mm = Number(timeMatch[2]);
    const now = new Date();
    const result = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hh, mm, 0),
    );
    let delta = (weekdayIdx - result.getUTCDay() + 7) % 7;
    if (delta === 0 && result.getTime() <= now.getTime()) delta = 7;
    result.setUTCDate(result.getUTCDate() + delta);
    return { date: result, recurring: true };
  }

  // Fallback: one week out at noon UTC.
  const fallback = new Date();
  fallback.setUTCDate(fallback.getUTCDate() + 7);
  fallback.setUTCHours(12, 0, 0, 0);
  return { date: fallback, recurring: false };
}

function escapeICS(text: string) {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export function buildEventICS(event: CodingEvent): string {
  const { date: start, recurring } = parseEventStart(event.starts);
  // Default duration: contests ~2h, everything else 3h.
  const durationHours = event.category === "Contest" ? 2 : 3;
  const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);
  const dtstamp = toICSDate(new Date());
  const uid = `${event.id}-${start.getTime()}@gitfit`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GitFit//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART:${toICSDate(start)}`,
    `DTEND:${toICSDate(end)}`,
    `SUMMARY:${escapeICS(event.title)}`,
    `DESCRIPTION:${escapeICS(
      `${event.description}\n\nHost: ${event.host}\nMore info: ${event.url}`,
    )}`,
    `LOCATION:${escapeICS(event.location || event.mode)}`,
    `URL:${event.url}`,
  ];
  if (recurring) {
    const byday = WEEKDAYS[start.getUTCDay()].slice(0, 2).toUpperCase();
    const interval = event.starts.toLowerCase().startsWith("alt") ? 2 : 1;
    lines.push(`RRULE:FREQ=WEEKLY;INTERVAL=${interval};BYDAY=${byday}`);
  }
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadEventICS(event: CodingEvent) {
  const ics = buildEventICS(event);
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${event.id}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
