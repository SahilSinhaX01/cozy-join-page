import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSessionMock, getUserMock, signOutMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  getUserMock: vi.fn(),
  signOutMock: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: getSessionMock,
      getUser: getUserMock,
      signOut: signOutMock,
    },
  },
}));

import {
  clearLocalAuthSession,
  getSafeClientSession,
  isRefreshTokenError,
  verifySafeAuthenticatedUser,
} from "./auth-session";
import { authErrorInfo } from "./auth-errors";

describe("auth-session refresh token protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("identifies Supabase invalid refresh token errors", () => {
    expect(isRefreshTokenError(new Error("Invalid Refresh Token: Refresh Token Not Found"))).toBe(true);
    expect(isRefreshTokenError({ message: "refresh_token_not_found" })).toBe(true);
    expect(isRefreshTokenError(new Error("Invalid login credentials"))).toBe(false);
  });

  it("clears stale sb-*-auth-token localStorage keys when getSession reports a refresh token error", async () => {
    localStorage.setItem("sb-demo-auth-token", JSON.stringify({ refresh_token: "dead" }));
    localStorage.setItem("gitfit_intro_seen_v1", "1");
    signOutMock.mockResolvedValue({ error: null });
    getSessionMock.mockResolvedValue({
      data: { session: null },
      error: { message: "Invalid Refresh Token: Refresh Token Not Found" },
    });

    const session = await getSafeClientSession();
    expect(session).toBeNull();
    expect(signOutMock).toHaveBeenCalledWith({ scope: "local" });
    expect(localStorage.getItem("sb-demo-auth-token")).toBeNull();
    expect(localStorage.getItem("gitfit_intro_seen_v1")).toBe("1");
  });

  it("clears corrupt session when verifySafeAuthenticatedUser fails getUser", async () => {
    localStorage.setItem("sb-demo-auth-token", JSON.stringify({ access_token: "bad" }));
    signOutMock.mockResolvedValue({ error: null });
    getSessionMock.mockResolvedValue({
      data: { session: { access_token: "bad" } },
      error: null,
    });
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: { message: "Invalid Refresh Token: Refresh Token Not Found" },
    });

    const user = await verifySafeAuthenticatedUser();
    expect(user).toBeNull();
    expect(signOutMock).toHaveBeenCalledWith({ scope: "local" });
    expect(localStorage.getItem("sb-demo-auth-token")).toBeNull();
  });

  it("maps refresh token errors to friendly Session expired copy", () => {
    const info = authErrorInfo("Invalid Refresh Token: Refresh Token Not Found");
    expect(info.title).toBe("Session expired");
    expect(info.description).toMatch(/sign in again/i);
  });

  it("clearLocalAuthSession handles signOut rejection cleanly", async () => {
    localStorage.setItem("sb-xyz-auth-token", "junk");
    signOutMock.mockRejectedValue(new Error("network"));
    await clearLocalAuthSession();
    expect(localStorage.getItem("sb-xyz-auth-token")).toBeNull();
  });
});
