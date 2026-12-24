export type CodingPlatformKey = "leetcode" | "codeforces" | "github";

const HANDLE_REGEX = /^[A-Za-z0-9_.-]{1,40}$/;

/**
 * Normalizes a coding platform handle from a raw username, @mention, or profile URL.
 */
export function normalizePlatformHandle(raw: string, platform?: CodingPlatformKey): string {
  let value = raw.trim().replace(/^@+/, "");
  if (!value) return "";

  const looksLikeUrl =
    /^https?:\/\//i.test(value) ||
    /(?:leetcode\.com|codeforces\.com|github\.com)\//i.test(value);

  if (looksLikeUrl) {
    const withProto = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    try {
      const url = new URL(withProto);
      const segments = url.pathname
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean);

      if (platform === "leetcode" || url.hostname.includes("leetcode")) {
        const uIdx = segments.findIndex((s) => s.toLowerCase() === "u" || s.toLowerCase() === "profile");
        value = (uIdx >= 0 ? segments[uIdx + 1] : segments[0]) ?? "";
      } else if (platform === "codeforces" || url.hostname.includes("codeforces")) {
        const pIdx = segments.findIndex((s) => s.toLowerCase() === "profile");
        value = (pIdx >= 0 ? segments[pIdx + 1] : segments[segments.length - 1]) ?? "";
      } else if (platform === "github" || url.hostname.includes("github")) {
        value = segments[0] ?? "";
      } else {
        value = segments[segments.length - 1] ?? "";
      }
      value = decodeURIComponent(value).replace(/^@+/, "").trim();
    } catch {
      // Fallback to raw trimmed text if URL parsing fails
    }
  }

  return value.replace(/^@+/, "").trim();
}

export function isValidPlatformHandle(handle: string): boolean {
  return HANDLE_REGEX.test(handle);
}
