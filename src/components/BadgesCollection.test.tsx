import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { Trophy } from "lucide-react";

import {
  BadgesCollection,
  type BadgeItem,
} from "./BadgesCollection";

const sample: BadgeItem[] = [
  {
    name: "Array Master",
    icon: Trophy,
    tone: "indigo",
    progress: 100,
    status: "Completed",
    description: "desc",
    reward: "+250 XP",
    category: "DS",
    requirements: [{ label: "Solve 50", done: true }],
  },
  {
    name: "Night Owl",
    icon: Trophy,
    tone: "slate",
    progress: 40,
    status: "2 / 5 Nights",
    description: "desc",
    reward: "+120 XP",
    category: "Consistency",
    requirements: [{ label: "Commit late", done: false }],
  },
];

describe("BadgesCollection", () => {
  it("renders skeleton placeholders while loading and hides real cards + empty state", () => {
    render(<BadgesCollection badges={[]} loading skeletonCount={6} />);

    const grid = screen.getByTestId("badges-grid");
    expect(grid).toHaveAttribute("aria-busy", "true");

    const skeletons = screen.getAllByTestId("badge-skeleton");
    expect(skeletons).toHaveLength(6);
    skeletons.forEach((s) => expect(s).toHaveAttribute("aria-label", "Loading badge"));

    expect(screen.queryByTestId("badge-card")).not.toBeInTheDocument();
    expect(screen.queryByTestId("badge-empty")).not.toBeInTheDocument();
  });

  it("respects a custom skeleton count", () => {
    render(<BadgesCollection badges={[]} loading skeletonCount={3} />);
    expect(screen.getAllByTestId("badge-skeleton")).toHaveLength(3);
  });

  it("shows the empty state when not loading and no badges exist", () => {
    render(<BadgesCollection badges={[]} />);

    const grid = screen.getByTestId("badges-grid");
    expect(grid).toHaveAttribute("aria-busy", "false");
    expect(screen.queryByTestId("badge-skeleton")).not.toBeInTheDocument();
    expect(screen.queryByTestId("badge-card")).not.toBeInTheDocument();

    const empty = screen.getByTestId("badge-empty");
    expect(empty).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /no badges yet/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /browse quests/i })).toBeInTheDocument();
  });

  it("renders badge cards (and no empty state or skeletons) when badges are provided", async () => {
    const onOpen = vi.fn();
    render(<BadgesCollection badges={sample} onOpen={onOpen} />);

    const cards = screen.getAllByTestId("badge-card");
    expect(cards).toHaveLength(2);
    expect(screen.queryByTestId("badge-empty")).not.toBeInTheDocument();
    expect(screen.queryByTestId("badge-skeleton")).not.toBeInTheDocument();

    await userEvent.click(cards[0]);
    expect(onOpen).toHaveBeenCalledWith(sample[0]);
  });
});
