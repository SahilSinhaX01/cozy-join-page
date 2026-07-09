import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

import { DailyQuests, DEFAULT_QUESTS, type Quest } from "./DailyQuests";

const seed: Quest[] = [
  { id: "a", title: "Alpha task", status: "done", difficulty: "MEDIUM", xp: 100, tag: "Warm-up" },
  { id: "b", title: "Beta task", status: "todo", difficulty: "HARD", xp: 200, tag: "Ritual" },
  { id: "c", title: "Gamma task", status: "todo", difficulty: "EASY", xp: 50, tag: "Craft" },
];

describe("DailyQuests", () => {
  it("renders each quest with its completion state and difficulty tag", () => {
    render(<DailyQuests initialQuests={seed} />);

    const done = screen.getByTestId("quest-a");
    const todo = screen.getByTestId("quest-b");

    expect(done).toHaveAttribute("data-status", "done");
    expect(within(done).getByTestId("quest-tag")).toHaveTextContent(/completed/i);
    expect(within(done).getByText("Alpha task")).toHaveClass("line-through");
    expect(within(done).getByRole("button", { name: /mark "alpha task" as not done/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    expect(todo).toHaveAttribute("data-status", "todo");
    expect(within(todo).getByTestId("quest-tag")).toHaveTextContent("HARD");
    expect(within(todo).getByText("Beta task")).not.toHaveClass("line-through");
    expect(within(todo).getByRole("button", { name: /mark "beta task" as done/i })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("toggles a todo quest to done when its checkbox is clicked", async () => {
    const user = userEvent.setup();
    render(<DailyQuests initialQuests={seed} />);

    const row = screen.getByTestId("quest-b");
    await user.click(within(row).getByRole("button", { name: /mark "beta task" as done/i }));

    const updated = screen.getByTestId("quest-b");
    expect(updated).toHaveAttribute("data-status", "done");
    expect(within(updated).getByTestId("quest-tag")).toHaveTextContent(/completed/i);
    expect(within(updated).getByText("Beta task")).toHaveClass("line-through");
    expect(within(updated).getByRole("button", { name: /mark "beta task" as not done/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("toggles a done quest back to todo", async () => {
    const user = userEvent.setup();
    render(<DailyQuests initialQuests={seed} />);

    const row = screen.getByTestId("quest-a");
    await user.click(within(row).getByRole("button", { name: /mark "alpha task" as not done/i }));

    const updated = screen.getByTestId("quest-a");
    expect(updated).toHaveAttribute("data-status", "todo");
    expect(within(updated).getByTestId("quest-tag")).toHaveTextContent("MEDIUM");
    expect(within(updated).getByText("Alpha task")).not.toHaveClass("line-through");
  });

  it("reports the updated completed count via onCountChange", async () => {
    const user = userEvent.setup();
    const events: Array<[number, number]> = [];
    render(
      <DailyQuests
        initialQuests={seed}
        onCountChange={(c, t) => events.push([c, t])}
      />,
    );

    // Complete Beta → 2/3
    await user.click(
      within(screen.getByTestId("quest-b")).getByRole("button", { name: /as done/i }),
    );
    // Un-complete Alpha → 1/3
    await user.click(
      within(screen.getByTestId("quest-a")).getByRole("button", { name: /as not done/i }),
    );

    expect(events).toEqual([
      [2, 3],
      [1, 3],
    ]);
  });

  it("uses DEFAULT_QUESTS when no initialQuests is provided", () => {
    render(<DailyQuests />);
    for (const q of DEFAULT_QUESTS) {
      expect(screen.getByTestId(`quest-${q.id}`)).toHaveAttribute("data-status", q.status);
    }
  });
});
