import { supabase } from "@/integrations/supabase/client";
import { getAuthRedirectUrl } from "@/lib/auth-redirect";
import { clearLocalAuthSession, getSafeClientSession, isRefreshTokenError } from "@/lib/auth-session";

export type AuthCallbackParams = {
  code: string | null;
  error: string | null;
  errorDescription: string | null;
  accessToken: string | null;
  refreshToken: string | null;
};

const inFlightCallbacks = new Map<string, Promise<{ signedIn: boolean; errorMessage?: string }>>();

/**
 * Extracts Supabase OAuth or email verification tokens/errors from a URL string.
 */
export function extractAuthCallbackParams(rawUrl: string): AuthCallbackParams {
  try {
    const normalized = rawUrl.startsWith("gitfits://")
      ? rawUrl.replace("gitfits://", "https://gitfits.app/")
      : rawUrl;
    const url = new URL(normalized, "https://gitfits.app");
    const hashParams = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : "");

    return {
      code: url.searchParams.get("code"),
      error: url.searchParams.get("error") || hashParams.get("error"),
      errorDescription:
        url.searchParams.get("error_description") || hashParams.get("error_description"),
      accessToken: hashParams.get("access_token"),
      refreshToken: hashParams.get("refresh_token"),
    };
  } catch {
    return {
      code: null,
      error: null,
      errorDescription: null,
      accessToken: null,
      refreshToken: null,
    };
  }
}

export async function completeAuthFromCallback(
  params: AuthCallbackParams,
): Promise<{ signedIn: boolean; errorMessage?: string; silentExpired?: boolean }> {
  if (params.error || params.errorDescription) {
    return {
      signedIn: false,
      errorMessage: params.errorDescription || params.error || "Authentication failed.",
    };
  }

  // Supabase's built-in detectSessionInUrl may have already exchanged the code/hash on startup.
  const alreadySignedIn = await getSafeClientSession();
  if (alreadySignedIn) {
    return { signedIn: true };
  }

  const key = params.code
    ? `code:${params.code}`
    : params.accessToken && params.refreshToken
      ? `tok:${params.refreshToken}`
      : "";

  if (!key) {
    return { signedIn: false };
  }

  const pending = inFlightCallbacks.get(key);
  if (pending) {
    return pending;
  }

  const task = (async (): Promise<{ signedIn: boolean; errorMessage?: string; silentExpired?: boolean }> => {
    // Re-check session inside lock in case detectSessionInUrl just finished.
    const existing = await getSafeClientSession();
    if (existing) return { signedIn: true };

    if (params.code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(params.code);
      if (error) {
        const recovered = await getSafeClientSession();
        if (recovered) return { signedIn: true };
        if (isRefreshTokenError(error)) {
          await clearLocalAuthSession();
          return { signedIn: false, silentExpired: true };
        }
        return { signedIn: false, errorMessage: error.message };
      }
      return { signedIn: Boolean(data.session) };
    }

    if (params.accessToken && params.refreshToken) {
      const { data, error } = await supabase.auth.setSession({
        access_token: params.accessToken,
        refresh_token: params.refreshToken,
      });
      if (error) {
        const recovered = await getSafeClientSession();
        if (recovered) return { signedIn: true };
        if (isRefreshTokenError(error)) {
          await clearLocalAuthSession();
          return { signedIn: false, silentExpired: true };
        }
        return { signedIn: false, errorMessage: error.message };
      }
      return { signedIn: Boolean(data.session) };
    }

    return { signedIn: false };
  })().finally(() => {
    inFlightCallbacks.delete(key);
  });

  inFlightCallbacks.set(key, task);
  return task;
}

export async function signInWithOAuthProvider(provider: "google" | "github") {
  await getSafeClientSession();
  const isCapacitor = typeof window !== "undefined" && Boolean((window as { Capacitor?: unknown }).Capacitor);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: getAuthRedirectUrl(),
      ...(provider === "github" ? { scopes: "read:user" } : {}),
      ...(isCapacitor ? { skipBrowserRedirect: true } : {}),
    },
  });

  if (error) {
    return { error };
  }

  if (isCapacitor && data?.url && typeof window !== "undefined") {
    const opened = window.open(data.url, "_blank", "noopener,noreferrer");
    if (!opened) {
      window.location.assign(data.url);
    }
  }

  return { error: null };
}
