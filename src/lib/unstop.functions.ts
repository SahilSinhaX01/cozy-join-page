import { createServerFn } from "@tanstack/react-start";

export type UnstopOpportunity = {
  id: number;
  title: string;
  url: string;
  organization: string;
  organizationLogo: string;
  thumbnail: string;
  region: string;
  status: string;
  type: string;
  subtype: string;
  registrationOpen: boolean;
  endDate: string | null;
  daysLeftText: string;
  minTeam: number;
  maxTeam: number;
  views: number;
  registrations: number;
  prizeText: string;
};

type RawItem = {
  id: number;
  title: string;
  seo_url?: string;
  public_url?: string;
  region?: string;
  status?: string;
  type?: string;
  subtype?: string;
  regn_open?: number;
  end_date?: string | null;
  logoUrl2?: string | null;
  thumb?: string | null;
  organisation?: { name?: string; logoUrl2?: string; logoUrl?: string };
  regnRequirements?: {
    end_regn_dt?: string;
    min_team_size?: number;
    max_team_size?: number;
    remain_days?: string;
  };
  viewsCount?: number;
  registerCount?: number;
  prizes?: { cash?: string | number; currency?: string; rank?: number }[];
};

function formatPrize(prizes: RawItem["prizes"]): string {
  if (!prizes || prizes.length === 0) return "";
  const total = prizes.reduce((sum, p) => {
    const v = typeof p.cash === "number" ? p.cash : parseFloat(String(p.cash ?? "0"));
    return sum + (Number.isFinite(v) ? v : 0);
  }, 0);
  if (total <= 0) return "";
  const currency = prizes[0]?.currency || "INR";
  const symbol =
    currency === "USD" || /dollar/i.test(currency)
      ? "$"
      : currency === "INR" || /rupee/i.test(currency)
        ? "₹"
        : currency + " ";
  if (total >= 100000) return `${symbol}${(total / 100000).toFixed(1)}L`;
  if (total >= 1000) return `${symbol}${(total / 1000).toFixed(0)}k`;
  return `${symbol}${total}`;
}

export const fetchUnstopOpportunities = createServerFn({ method: "GET" })
  .validator(
    (data: { type?: "hackathons" | "competitions"; perPage?: number } | undefined) => data ?? {},
  )
  .handler(async ({ data }): Promise<UnstopOpportunity[]> => {
    const type = data.type ?? "hackathons";
    const perPage = Math.min(data.perPage ?? 20, 40);
    const url = `https://unstop.com/api/public/opportunity/search-result?opportunity=${type}&per_page=${perPage}&oppstatus=open`;
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; GitFit/1.0)",
          Accept: "application/json",
        },
      });
      if (!res.ok) {
        console.error(`Unstop fetch failed [${res.status}]: ${await res.text()}`);
        return [];
      }
      const json = (await res.json()) as { data?: { data?: RawItem[] } };
      const items = json.data?.data ?? [];
      return items.map((it) => ({
        id: it.id,
        title: it.title,
        url:
          it.seo_url ??
          (it.public_url ? `https://unstop.com/${it.public_url}` : "https://unstop.com"),
        organization: it.organisation?.name ?? "",
        organizationLogo: it.organisation?.logoUrl2 ?? it.organisation?.logoUrl ?? "",
        thumbnail: it.logoUrl2 ?? it.thumb ?? "",
        region: it.region ?? "online",
        status: it.status ?? "LIVE",
        type: it.type ?? type,
        subtype: it.subtype ?? "",
        registrationOpen: it.regn_open === 1,
        endDate: it.end_date ?? it.regnRequirements?.end_regn_dt ?? null,
        daysLeftText: it.regnRequirements?.remain_days ?? "",
        minTeam: it.regnRequirements?.min_team_size ?? 1,
        maxTeam: it.regnRequirements?.max_team_size ?? 1,
        views: it.viewsCount ?? 0,
        registrations: it.registerCount ?? 0,
        prizeText: formatPrize(it.prizes),
      }));
    } catch (err) {
      console.error("Unstop fetch error:", err);
      return [];
    }
  });
