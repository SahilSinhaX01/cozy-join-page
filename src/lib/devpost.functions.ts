import { createServerFn } from "@tanstack/react-start";

export type DevpostHackathon = {
  id: number;
  title: string;
  url: string;
  location: string;
  locationIcon: string;
  openState: string;
  thumbnailUrl: string;
  timeLeft: string;
  submissionPeriod: string;
  themes: string[];
  prizeAmount: string;
  registrations: number;
  featured: boolean;
  organization: string;
  inviteOnly: boolean;
};

type RawHackathon = {
  id: number;
  title: string;
  url: string;
  displayed_location?: { icon?: string; location?: string };
  open_state?: string;
  thumbnail_url?: string;
  time_left_to_submission?: string;
  submission_period_dates?: string;
  themes?: { name: string }[];
  prize_amount?: string;
  registrations_count?: number;
  featured?: boolean;
  organization_name?: string;
  invite_only?: boolean;
};

function stripHtml(s: string | undefined): string {
  if (!s) return "";
  return s.replace(/<[^>]*>/g, "").trim();
}

function absoluteUrl(u: string | undefined): string {
  if (!u) return "";
  if (u.startsWith("//")) return "https:" + u;
  return u;
}

export const fetchDevpostHackathons = createServerFn({ method: "GET" })
  .inputValidator((data: { status?: "open" | "upcoming" | "all"; perPage?: number } | undefined) => data ?? {})
  .handler(async ({ data }): Promise<DevpostHackathon[]> => {
    const status = data.status ?? "open";
    const perPage = Math.min(data.perPage ?? 24, 50);
    const params = new URLSearchParams({
      per_page: String(perPage),
      order_by: "recently-added",
    });
    if (status !== "all") params.set("status[]", status);

    const url = `https://devpost.com/api/hackathons?${params.toString()}`;
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; GitFit/1.0)",
          Accept: "application/json",
        },
      });
      if (!res.ok) {
        console.error(`Devpost fetch failed [${res.status}]: ${await res.text()}`);
        return [];
      }
      const json = (await res.json()) as { hackathons?: RawHackathon[] };
      return (json.hackathons ?? []).map((h) => ({
        id: h.id,
        title: h.title,
        url: h.url,
        location: h.displayed_location?.location ?? "Online",
        locationIcon: h.displayed_location?.icon ?? "globe",
        openState: h.open_state ?? "open",
        thumbnailUrl: absoluteUrl(h.thumbnail_url),
        timeLeft: h.time_left_to_submission ?? "",
        submissionPeriod: h.submission_period_dates ?? "",
        themes: (h.themes ?? []).map((t) => t.name),
        prizeAmount: stripHtml(h.prize_amount),
        registrations: h.registrations_count ?? 0,
        featured: !!h.featured,
        organization: h.organization_name ?? "",
        inviteOnly: !!h.invite_only,
      }));
    } catch (err) {
      console.error("Devpost fetch error:", err);
      return [];
    }
  });
