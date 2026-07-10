import { createServerFn } from "@tanstack/react-start";

export type InsideKampusCompetition = {
  id: string;
  title: string;
  slug: string;
  url: string;
  description: string;
  organization: string;
  organizationLogo: string;
  thumbnail: string;
  registrationStart: string | null;
  registrationEnd: string | null;
  noOfParticipants: number;
  externalLink: string;
  categories: string[];
};

const query = `
query GetFilteredCompetitions($input: CompetitionMasterPaginatedListInput!) {
    getFilteredCompetitions(CompetitionMasterPaginatedListInput: $input) {
        data {
            _id
            slug
            title
            description
            registrationStart
            registrationEnd
            noOfParticipants
            externalLink
            featuredImage {
                url
            }
            cardImage {
                url
            }
            organization {
                name
                featuredImage
            }
            categories {
                name
            }
        }
    }
}`;

export const fetchInsideKampusCompetitions = createServerFn({ method: "GET" })
  .inputValidator(
    (data: { perPage?: number } | undefined) => data ?? {},
  )
  .handler(async ({ data }): Promise<InsideKampusCompetition[]> => {
    const perPage = Math.min(data.perPage ?? 20, 40);
    const url = "https://api.insidekampus.com/graphql";
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
        body: JSON.stringify({
          query,
          variables: {
            input: {
              page: 1,
              limit: perPage,
              filters: {},
            },
          },
        }),
      });
      if (!res.ok) {
        console.error(`InsideKampus fetch failed [${res.status}]: ${await res.text()}`);
        return [];
      }
      const json = await res.json();
      if (json.errors) {
        console.error("InsideKampus GraphQL errors:", json.errors);
        return [];
      }
      const items = json.data?.getFilteredCompetitions?.data || [];
      return items.map((it: any) => ({
        id: it._id,
        title: it.title,
        slug: it.slug,
        url: it.externalLink || `https://insidekampus.com/competition/${it.slug}`,
        description: it.description ?? "",
        organization: it.organization?.name ?? "",
        organizationLogo: it.organization?.featuredImage ?? "",
        thumbnail: it.cardImage?.url ?? it.featuredImage?.url ?? "",
        registrationStart: it.registrationStart ?? null,
        registrationEnd: it.registrationEnd ?? null,
        noOfParticipants: it.noOfParticipants ?? 0,
        externalLink: it.externalLink ?? "",
        categories: (it.categories || []).map((c: any) => c.name),
      }));
    } catch (err) {
      console.error("InsideKampus fetch error:", err);
      return [];
    }
  });
