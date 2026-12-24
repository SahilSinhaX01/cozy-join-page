import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { extractAuthCallbackParams } from "@/lib/auth-callback";
import { AuthCardShell, AuthField, OnboardingIntro, PasswordStrengthMeter } from "./AuthLayout";

describe("OnboardingIntro", () => {
  it("renders slide 1 matching Figma copy and advances through slides to continue", () => {
    const onContinue = vi.fn();
    render(<OnboardingIntro onContinue={onContinue} />);

    expect(screen.getByText(/01 \/ 03/i)).toBeInTheDocument();
    expect(screen.getByText(/Small commits\./i)).toBeInTheDocument();
    expect(screen.getByText(/Big gains\./i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Next$/i }));
    expect(screen.getByText(/02 \/ 03/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Next$/i }));
    expect(screen.getByText(/03 \/ 03/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Get started/i }));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("lets the user skip directly", () => {
    const onContinue = vi.fn();
    render(<OnboardingIntro onContinue={onContinue} />);

    fireEvent.click(screen.getByRole("button", { name: /^Skip$/i }));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});

describe("AuthCardShell", () => {
  it("renders GitHub, Google, and email divider cleanly", () => {
    render(
      <AuthCardShell
        eyebrow="ACCOUNT / SIGN IN"
        title="Welcome back."
        subtitle="Ready to level up your coding skills today?"
        backAction={{ label: "Intro", onClick: vi.fn() }}
        githubLoading={false}
        googleLoading={false}
        disabled={false}
        onGithub={vi.fn()}
        onGoogle={vi.fn()}
        formError={null}
        bottomSwitch={<span>New to GitFit?</span>}
        tagline="YOUR NEXT COMMIT STARTS HERE"
      >
        <AuthField
          id="test-email"
          label="Email address"
          icon={<span>@</span>}
          placeholder="dev@gitfit.app"
          value=""
          onChange={vi.fn()}
        />
      </AuthCardShell>,
    );

    expect(screen.getByText("Welcome back.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /GitHub/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Google/i })).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
  });
});

describe("extractAuthCallbackParams", () => {
  it("extracts PKCE code and implicit tokens from Capacitor deep links", () => {
    const pkce = extractAuthCallbackParams("gitfits://signin?code=abc123&state=xyz");
    expect(pkce.code).toBe("abc123");
    expect(pkce.error).toBeNull();

    const implicit = extractAuthCallbackParams(
      "gitfits://signin#access_token=tok1&refresh_token=ref1",
    );
    expect(implicit.accessToken).toBe("tok1");
    expect(implicit.refreshToken).toBe("ref1");
  });
});

describe("PasswordStrengthMeter", () => {
  it("shows helper copy when empty and strength labels as password grows", () => {
    const { rerender } = render(<PasswordStrengthMeter password="" />);
    expect(screen.getByText(/Use at least 6 characters/i)).toBeInTheDocument();

    rerender(<PasswordStrengthMeter password="abc" />);
    expect(screen.getByText(/Too short/i)).toBeInTheDocument();

    rerender(<PasswordStrengthMeter password="GitFitRocks1!" />);
    expect(screen.getByText(/Strong/i)).toBeInTheDocument();
  });
});
