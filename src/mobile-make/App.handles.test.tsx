import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

vi.stubGlobal(
  "matchMedia",
  vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
);

import App from "./App";

describe("Mobile App unlinked handles & account integration", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("never shows hardcoded Sahil handles for a new user with empty handles", () => {
    render(
      <App
        initialPage={5}
        displayName="Alex Verma"
        handles={{ leetcode: "", codeforces: "", github: "" }}
      />,
    );

    expect(screen.getByText("Alex Verma")).toBeInTheDocument();
    expect(screen.queryByText(/SAHILSINHA_01/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/SahilSinhaX01/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Sahil Sinha/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/Not linked · Tap to connect/i).length).toBeGreaterThanOrEqual(3);
  });

  it("lets a user link a subset of platforms and strips URLs/@ from handles", async () => {
    const onSaveHandles = vi.fn().mockResolvedValue(undefined);

    render(
      <App
        initialPage={0}
        displayName="Alex Verma"
        handles={{ leetcode: "", codeforces: "", github: "" }}
        onSaveHandles={onSaveHandles}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /^Connect$/i }));

    const lcInput = screen.getByLabelText("LeetCode") as HTMLInputElement;
    const cfInput = screen.getByLabelText("Codeforces") as HTMLInputElement;
    const ghInput = screen.getByLabelText("GitHub") as HTMLInputElement;

    expect(lcInput.required).toBe(false);
    expect(cfInput.required).toBe(false);
    expect(ghInput.required).toBe(false);

    fireEvent.change(lcInput, { target: { value: "https://leetcode.com/u/alex_dev/" } });
    fireEvent.change(ghInput, { target: { value: "@alex-gh" } });

    fireEvent.click(screen.getByRole("button", { name: /Save & sync handles/i }));

    await waitFor(() => {
      expect(onSaveHandles).toHaveBeenCalledWith({
        leetcode: "alex_dev",
        codeforces: "",
        github: "alex-gh",
      });
    });
  });
});
