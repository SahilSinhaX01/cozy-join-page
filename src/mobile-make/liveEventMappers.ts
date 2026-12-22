import type { DevpostHackathon } from "@/lib/devpost.functions";
import type { InsideKampusCompetition } from "@/lib/insidekampus.functions";
import type { UnstopOpportunity } from "@/lib/unstop.functions";
import type { Platform } from "@/components/PlatformsGrid";
import type { Listing } from "./eventCatalog";

export type LiveSourceKey = "unstop" | "devpost" | "insidekampus" | "platform";

export type LiveListing = Listing & {
  sourceKey?: LiveSourceKey;
  thumbnail?: string;
  prize?: string;
  registrations?: number;
  organization?: string;
  statusTag?: string;
  tags?: string[];
  featured?: boolean;
};

function cleanCurrency(value: string): string {
  return value
    .replace(/â‚¹/g, "₹")
    .replace(/fa-rupee\s*/gi, "₹")
    .replace(/fa-dollar\s*/gi, "$")
    .trim();
}

function formatDeadline(iso: string | null): string {
  if (!iso) return "Open registration";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "Open registration";
  return `Ends ${dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
}

export function normalizeMode(raw: string | undefined): string {
  const value = (raw ?? "").toLowerCase();
  if (!value || value.includes("online") || value.includes("virtual")) return "Online";
  if (value.includes("hybrid")) return "Hybrid";
  return "In person";
}

export function unstopToListing(
  o: UnstopOpportunity,
  subTab: "hackathons" | "competitions",
): LiveListing {
  const isHackathon = subTab === "hackathons" || o.type.toLowerCase().includes("hack");
  const mode = normalizeMode(o.region);
  const prize = cleanCurrency(o.prizeText);
  const org = o.organization || "Unstop";
  const teamLabel =
    o.maxTeam > 1 ? `${o.minTeam}–${o.maxTeam} members` : o.minTeam === 1 ? "Solo" : "Teams";
  const when = o.daysLeftText
    ? o.daysLeftText
    : o.endDate
      ? formatDeadline(o.endDate)
      : "Live on Unstop";

  const details: string[] = [];
  if (org && org !== "Unstop") details.push(`Hosted by ${org} on Unstop.`);
  if (o.subtype) details.push(`Track: ${o.subtype}.`);
  if (prize) details.push(`Prize pool: ${prize}.`);
  if (o.registrations > 0) {
    details.push(`${o.registrations.toLocaleString("en-IN")} participants registered.`);
  }

  return {
    id: `unstop-${o.id}`,
    title: o.title,
    host: "Unstop",
    category: isHackathon ? "Hackathons" : "Contests",
    mode,
    format: o.maxTeam > 1 ? "Teams" : "Solo",
    level: "All levels",
    when,
    about:
      details.join(" ") ||
      `Live ${isHackathon ? "hackathon" : "competition"} hosted on Unstop.`,
    eligibility: `Team size: ${teamLabel}. ${o.registrationOpen ? "Registrations are currently open on Unstop." : "Check registration status on Unstop."}`,
    url: o.url,
    sourceKey: "unstop",
    thumbnail: o.thumbnail || o.organizationLogo || undefined,
    prize: prize || undefined,
    registrations: o.registrations > 0 ? o.registrations : undefined,
    organization: org,
    statusTag: o.registrationOpen ? "Live on Unstop" : o.status || "Unstop",
    tags: [o.subtype, o.region].filter(Boolean) as string[],
  };
}

export function devpostToListing(h: DevpostHackathon): LiveListing {
  const mode = normalizeMode(h.location);
  const prize = cleanCurrency(h.prizeAmount);
  const org = h.organization || "Devpost";
  const when = h.timeLeft || h.submissionPeriod || "Open on Devpost";
  const themes = h.themes.slice(0, 3);

  const summaryParts: string[] = [];
  if (org && org !== "Devpost") summaryParts.push(`Organized by ${org}.`);
  if (themes.length > 0) summaryParts.push(`Themes: ${themes.join(", ")}.`);
  if (prize) summaryParts.push(`Total prizes: ${prize}.`);
  if (h.submissionPeriod) summaryParts.push(`Submission window: ${h.submissionPeriod}.`);

  return {
    id: `devpost-${h.id}`,
    title: h.title,
    host: "Devpost",
    category: "Hackathons",
    mode,
    format: "Teams",
    level: "All levels",
    when,
    about:
      summaryParts.join(" ") ||
      "Global software hackathon on Devpost. Build a working prototype and submit before the deadline.",
    eligibility: h.inviteOnly
      ? "Invite-only challenge. Review host rules and country eligibility on Devpost before joining."
      : `Location: ${h.location || "Online"}. Review official Devpost submission rules and team guidelines.`,
    url: h.url,
    sourceKey: "devpost",
    thumbnail: h.thumbnailUrl || undefined,
    prize: prize || undefined,
    registrations: h.registrations > 0 ? h.registrations : undefined,
    organization: org,
    statusTag: h.featured ? "Featured · Devpost" : h.openState === "upcoming" ? "Upcoming" : "Open now",
    tags: themes,
    featured: h.featured,
  };
}

export function insideKampusToListing(c: InsideKampusCompetition): LiveListing {
  const org = c.organization || "InsideKampus";
  const when = formatDeadline(c.registrationEnd);
  const plainDesc = c.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const category: Listing["category"] = c.categories.some((cat) =>
    /hack/i.test(cat),
  )
    ? "Hackathons"
    : "Contests";

  return {
    id: `ik-${c.id}`,
    title: c.title,
    host: "InsideKampus",
    category,
    mode: "Online",
    format: "Multiple",
    level: "All levels",
    when,
    about:
      plainDesc ||
      `Student competition hosted by ${org} on InsideKampus.${c.categories.length ? ` Tracks: ${c.categories.join(", ")}.` : ""}`,
    eligibility: `${c.noOfParticipants > 0 ? `${c.noOfParticipants.toLocaleString("en-IN")} students participating. ` : ""}Check registration window and campus rules on InsideKampus.`,
    url: c.url,
    sourceKey: "insidekampus",
    thumbnail: c.thumbnail || c.organizationLogo || undefined,
    registrations: c.noOfParticipants > 0 ? c.noOfParticipants : undefined,
    organization: org,
    statusTag: "Live on InsideKampus",
    tags: c.categories.slice(0, 3),
  };
}

const PLATFORM_CATEGORY: Record<string, Listing["category"]> = {
  "Smart India Hackathon": "Hackathons",
  "Internshala Competitions": "Contests",
  "MLH Events": "Hackathons",
  "HackerEarth Challenges": "Hackathons",
  "HackerRank Contests": "Contests",
  "Kaggle Competitions": "Contests",
  "Codeforces Rounds": "Contests",
  AtCoder: "Contests",
  TopCoder: "Contests",
  CodeChef: "Contests",
  LeetCode: "Contests",
  Devfolio: "Hackathons",
};

const PLATFORM_BRAND: Record<string, string> = {
  "Smart India Hackathon": "SIH",
  "Internshala Competitions": "Internshala",
  "MLH Events": "MLH",
  "HackerEarth Challenges": "HackerEarth",
  "HackerRank Contests": "HackerRank",
  "Kaggle Competitions": "Kaggle",
  "Codeforces Rounds": "Codeforces",
  AtCoder: "AtCoder",
  TopCoder: "TopCoder",
  CodeChef: "CodeChef",
  LeetCode: "LeetCode",
  Devfolio: "Devfolio",
};

export function platformToListing(p: Platform): LiveListing {
  const category = PLATFORM_CATEGORY[p.name] ?? "Contests";
  const host = PLATFORM_BRAND[p.name] ?? p.name;
  return {
    id: `platform-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    title: p.name,
    host,
    category,
    mode: p.tag.includes("Govt") ? "Hybrid" : "Online",
    format: category === "Hackathons" ? "Teams" : "Solo",
    level: "All levels",
    when: p.tag,
    about: p.desc,
    eligibility: `Official ${p.name} portal (${p.tag}). Open the platform directly for live schedules and registration.`,
    url: p.url,
    sourceKey: "platform",
    organization: p.tag,
    statusTag: p.tag,
    tags: p.tag.split("·").map((part) => part.trim()),
  };
}
