import { supabase } from "@/integrations/supabase/client";

export function isRefreshTokenError(err: unknown): boolean {
  const msg =
    typeof err === "string"
      ? err
      : err && typeof err === "object" && "message" in err
        ? String((err as { message?: unknown }).message ?? "")
        : "";
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code?: unknown }).code ?? "")
      : "";
  const lower = `${msg} ${code}`.toLowerCase();
  return (
    lower.includes("invalid refresh token") ||
    lower.includes("refresh token not found") ||
    lower.includes("refresh_token_not_found") ||
    lower.includes("invalid_grant")
  );
}

/**
 * Clears corrupted/stale Supabase auth tokens locally without requiring a valid server refresh token.
 */
export async function clearLocalAuthSession(): Promise<void> {
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Ignore errors when clearing an already-invalid local session
  }
  if (typeof window !== "undefined") {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && /^sb-.*-auth-token/.test(key)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage access errors
    }
  }
}

/**
 * Reads the current browser session and automatically clears stale/revoked refresh tokens.
 */
export async function getSafeClientSession() {
  if (typeof window === "undefined") return null;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      if (isRefreshTokenError(error)) {
        await clearLocalAuthSession();
      }
      return null;
    }
    return data.session ?? null;
  } catch (err) {
    if (isRefreshTokenError(err)) {
      await clearLocalAuthSession();
    }
    return null;
  }
}

/**
 * Verifies the active session against Supabase Auth and purges broken tokens on failure.
 */
export async function verifySafeAuthenticatedUser() {
  const session = await getSafeClientSession();
  if (!session) return null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      await clearLocalAuthSession();
      return null;
    }
    return data.user;
  } catch {
    await clearLocalAuthSession();
    return null;
  }
}

/**
 * Returns the active GitHub OAuth provider token when the session is linked to GitHub.
 */
export async function getGitHubOAuthToken(): Promise<string | undefined> {
  const session = await getSafeClientSession();
  if (!session?.provider_token) return undefined;
  const provider = session.user?.app_metadata?.provider;
  const providers = Array.isArray(session.user?.app_metadata?.providers)
    ? (session.user.app_metadata.providers as string[])
    : [];
  const hasGithub =
    provider === "github" ||
    providers.includes("github") ||
    Boolean(session.user?.identities?.some((id) => id.provider === "github"));
  return hasGithub ? session.provider_token : undefined;
}
