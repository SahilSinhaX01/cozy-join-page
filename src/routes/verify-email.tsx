import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, MailCheck, RefreshCw, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { completeAuthFromCallback, extractAuthCallbackParams } from "@/lib/auth-callback";
import { clearLocalAuthSession, getSafeClientSession, isRefreshTokenError } from "@/lib/auth-session";
import { toast } from "sonner";

type Search = { email?: string };

export const Route = createFileRoute("/verify-email")({
  head: () => ({
    meta: [
      { title: "Check your inbox — GitFit" },
      {
        name: "description",
        content: "Confirm your email address to activate your GitFit account.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): Search => ({
    email: typeof search.email === "string" ? search.email : undefined,
  }),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  const { email } = Route.useSearch();
  const navigate = useNavigate();
  const [resending, setResending] = useState(false);
  const RESEND_COOLDOWN = 30;
  // Start with a cooldown so users can't hammer resend right after signup.
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);

  // If the user arrives here already signed in (e.g. clicked the link in
  // the same browser), forward them to the dashboard. Also poll periodically
  // so that confirming the email in another tab/device unlocks this screen
  // without a manual refresh.
  useEffect(() => {
    let cancelled = false;

    async function check() {
      if (typeof window !== "undefined") {
        const params = extractAuthCallbackParams(window.location.href);
        if (params.code || (params.accessToken && params.refreshToken)) {
          window.history.replaceState(null, "", window.location.pathname + window.location.search.replace(/[?&](code|state)=[^&]*/g, ""));
          const res = await completeAuthFromCallback(params);
          if (!cancelled && res.signedIn) {
            navigate({ to: "/dashboard", replace: true });
            return;
          }
        }
      }
      // refreshSession picks up a newly-confirmed email only when a valid session exists.
      const existingSession = await getSafeClientSession();
      if (existingSession?.refresh_token) {
        const { error: refreshErr } = await supabase.auth.refreshSession().catch((err) => ({
          error: err,
        }));
        if (refreshErr && isRefreshTokenError(refreshErr)) {
          await clearLocalAuthSession();
          return;
        }
      }
      const { data } = await supabase.auth.getUser();
      if (cancelled) return;
      if (data.user?.email_confirmed_at) {
        navigate({ to: "/dashboard", replace: true });
      }
    }

    check();
    const interval = setInterval(check, 4000);

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "TOKEN_REFRESHED") &&
        session?.user.email_confirmed_at
      ) {
        navigate({ to: "/dashboard" });
      }
    });

    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      cancelled = true;
      clearInterval(interval);
      sub.subscription.unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function resend() {
    if (!email) {
      toast.error("We don't have an email to resend to. Sign up again.");
      return;
    }
    setResending(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/verify-email`,
      },
    });
    setResending(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Verification email sent.");
    setCooldown(RESEND_COOLDOWN);
  }

  const disabled = resending || cooldown > 0;
  const progress = cooldown > 0 ? ((RESEND_COOLDOWN - cooldown) / RESEND_COOLDOWN) * 100 : 100;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background font-body text-on-surface">
      <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <div className="animate-float absolute -top-[10%] -left-[5%] h-[45%] w-[45%] rounded-full bg-primary-container/15 blur-[110px]" />
        <div
          className="animate-float absolute -bottom-[10%] -right-[5%] h-[40%] w-[40%] rounded-full bg-tertiary-fixed/25 blur-[90px]"
          style={{ animationDelay: "-2s" }}
        />
      </div>

      <div className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden p-4">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="mb-3 flex justify-center">
              <div className="flex h-14 w-14 rotate-3 items-center justify-center rounded-xl bg-primary shadow-lg">
                <Zap className="h-7 w-7 fill-on-primary text-on-primary" />
              </div>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-on-background">
              Check your inbox
            </h1>
          </div>

          <div className="rounded-xl border border-surface-container bg-white/95 p-6 text-center shadow-tonal">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-container/40">
              <MailCheck className="h-7 w-7 text-primary" />
            </div>
            <p className="font-body text-base text-on-surface">
              We sent a verification link to
            </p>
            <p className="mt-1 break-all font-display text-lg font-bold text-primary">
              {email ?? "your email"}
            </p>
            <p className="mt-3 font-body text-sm text-on-surface-variant">
              Click the link in that email to activate your account. This page
              will unlock automatically once you're verified.
            </p>

            <button
              type="button"
              onClick={resend}
              disabled={disabled}
              aria-disabled={disabled}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-surface-container bg-surface py-3 font-body text-sm font-semibold text-on-surface transition-all hover:border-outline-variant hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-surface-container disabled:hover:bg-surface"
            >
              <RefreshCw
                className={`h-4 w-4 ${resending ? "animate-spin" : ""}`}
              />
              {resending
                ? "Sending…"
                : cooldown > 0
                  ? `Resend available in ${cooldown}s`
                  : "Resend verification email"}
            </button>

            <div
              className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-container"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={RESEND_COOLDOWN}
              aria-valuenow={RESEND_COOLDOWN - cooldown}
              aria-label="Time until you can resend"
            >
              <div
                className="h-full bg-primary transition-[width] duration-1000 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p
              className="mt-3 font-body text-xs text-on-surface-variant"
              aria-live="polite"
            >
              {cooldown > 0
                ? `You can request another email in ${cooldown} second${cooldown === 1 ? "" : "s"}.`
                : "Didn't get it? Check your spam folder or try resending."}
            </p>
          </div>


          <div className="mt-6 text-center">
            <Link
              to="/signin"
              className="inline-flex items-center gap-1.5 font-body text-sm font-semibold text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
