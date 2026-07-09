import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// Mock TanStack Router's Link as a plain anchor so we don't need router context.
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    ...rest
  }: {
    to: string;
    children: React.ReactNode;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));

import { BottomNav } from "./BottomNav";

function getTab(name: string) {
  // Home & Insights are links; others are buttons. Both expose accessible name via label text.
  return (
    screen.queryByRole("link", { name: new RegExp(name, "i") }) ??
    screen.getByRole("button", { name: new RegExp(name, "i") })
  );
}

describe("BottomNav", () => {
  it("routes Home to /dashboard and Insights to /insights", () => {
    render(<BottomNav active="home" />);
    expect(screen.getByRole("link", { name: /home/i })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: /insights/i })).toHaveAttribute("href", "/insights");
  });

  it("highlights Home tab (active pill + aria-current) on /dashboard", () => {
    render(<BottomNav active="home" />);
    const home = getTab("home");
    const insights = getTab("insights");
    expect(home).toHaveAttribute("aria-current", "page");
    expect(insights).not.toHaveAttribute("aria-current");
    expect(within(home).getByTestId("active-pill")).toBeInTheDocument();
    expect(within(insights).queryByTestId("active-pill")).toBeNull();
  });

  it("highlights Insights tab (active pill + aria-current) on /insights", () => {
    render(<BottomNav active="insights" />);
    const home = getTab("home");
    const insights = getTab("insights");
    expect(insights).toHaveAttribute("aria-current", "page");
    expect(home).not.toHaveAttribute("aria-current");
    expect(within(insights).getByTestId("active-pill")).toBeInTheDocument();
    expect(within(home).queryByTestId("active-pill")).toBeNull();
  });

  it("renders exactly one active pill at a time", () => {
    const { rerender } = render(<BottomNav active="home" />);
    expect(screen.getAllByTestId("active-pill")).toHaveLength(1);
    rerender(<BottomNav active="insights" />);
    expect(screen.getAllByTestId("active-pill")).toHaveLength(1);
  });
});
