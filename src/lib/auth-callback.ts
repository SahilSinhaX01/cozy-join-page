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
): Promise<{ signedIn: boolean; errorMessage?: string }> {
  if (params.error || params.errorDescription) {
    return {
      signedIn: false,
      errorMessage: params.errorDescription || params.error || "Authentication failed.",
    };
  }

  if (params.code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) {
      if (isRefreshTokenError(error)) await clearLocalAuthSession();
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
      if (isRefreshTokenError(error)) await clearLocalAuthSession();
      return { signedIn: false, errorMessage: error.message };
    }
    return { signedIn: Boolean(data.session) };
  }

  return { signedIn: false };
}

export async function signInWithOAuthProvider(provider: "google" | "github") {
  await getSafeClientSession();
  const isCapacitor = typeof window !== "undefined" && Boolean((window as { Capacitor?: unknown }).Capacitor);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: getAuthRedirectUrl(),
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
