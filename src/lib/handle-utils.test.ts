import { describe, expect, it } from "vitest";
import { isValidPlatformHandle, normalizePlatformHandle } from "./handle-utils";

describe("normalizePlatformHandle", () => {
  it("strips leading @ and whitespace", () => {
    expect(normalizePlatformHandle("  @alice_01  ", "leetcode")).toBe("alice_01");
    expect(normalizePlatformHandle("@john.doe", "codeforces")).toBe("john.doe");
    expect(normalizePlatformHandle(" @octocat ", "github")).toBe("octocat");
  });

  it("extracts handles from pasted profile URLs", () => {
    expect(normalizePlatformHandle("https://leetcode.com/u/alice_99/", "leetcode")).toBe("alice_99");
    expect(normalizePlatformHandle("https://leetcode.com/alice_99", "leetcode")).toBe("alice_99");
    expect(normalizePlatformHandle("https://codeforces.com/profile/john.doe?tab=sub", "codeforces")).toBe("john.doe");
    expect(normalizePlatformHandle("https://github.com/octo-cat/", "github")).toBe("octo-cat");
    expect(normalizePlatformHandle("github.com/octo-cat", "github")).toBe("octo-cat");
  });

  it("returns empty string for blank inputs", () => {
    expect(normalizePlatformHandle("   ", "leetcode")).toBe("");
    expect(normalizePlatformHandle("@", "github")).toBe("");
  });
});

describe("isValidPlatformHandle", () => {
  it("allows letters, numbers, underscores, hyphens, and dots", () => {
    expect(isValidPlatformHandle("alice_99")).toBe(true);
    expect(isValidPlatformHandle("john.doe")).toBe(true);
    expect(isValidPlatformHandle("octo-cat")).toBe(true);
  });

  it("rejects empty strings and invalid characters", () => {
    expect(isValidPlatformHandle("")).toBe(false);
    expect(isValidPlatformHandle("bad handle")).toBe(false);
    expect(isValidPlatformHandle("bad/handle")).toBe(false);
  });
});
