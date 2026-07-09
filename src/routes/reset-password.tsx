import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  XCircle,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { friendlyAuthError, validateEmail } from "@/lib/auth-errors";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset Password — GitFit" },
      { name: "description", content: "Set a new password for your GitFit account." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

type Status =
  | { kind: "idle" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

const RESEND_COOLDOWN = 30;

function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [resendLoading, setResendLoading] = useState(false);
  const [resendStatus, setResendStatus] = useState<Status>({ kind: "idle" });
  const [cooldown, setCooldown] = useState(0);

  const navigate = useNavigate();

  // Prefill email from current session (user just clicked their reset link).
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setEmail(data.user.email);
    });
  }, []);

  // Cooldown ticker for resend button.
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setStatus({ kind: "error", message: "Password must be at least 8 characters." });
      return;
    }
    setLoading(true);
    setStatus({ kind: "idle" });
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setStatus({ kind: "error", message: friendlyAuthError(error.message) });
      return;
    }
    setStatus({
      kind: "success",
      message: "Password updated. Redirecting you to your dashboard…",
    });
    toast.success("Password updated.");
    setTimeout(() => navigate({ to: "/dashboard" }), 1200);
  }

  async function handleResend() {
    setResendStatus({ kind: "idle" });
    const err = validateEmail(email);
    if (err) {
      setEmailError(err);
      setResendStatus({ kind: "error", message: err });
      return;
    }
    setEmailError(undefined);
    setResendLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setResendLoading(false);
    if (error) {
      const msg = friendlyAuthError(error.message);
      setResendStatus({ kind: "error", message: msg });
      toast.error(msg);
      return;
    }
    setResendStatus({
      kind: "success",
      message: `Reset link sent to ${email.trim()}. Check your inbox and spam folder.`,
    });
    toast.success("Reset email sent.");
    setCooldown(RESEND_COOLDOWN);
  }

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background">
      <div className="relative z-10 flex h-full w-full items-center justify-center overflow-y-auto p-4">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="mb-3 flex justify-center">
              <div className="flex h-14 w-14 rotate-3 items-center justify-center rounded-xl bg-primary shadow-lg">
                <Zap className="h-7 w-7 fill-on-primary text-on-primary" />
              </div>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-on-background">
              Set a new password
            </h1>
            <p className="mt-1 font-body text-sm text-on-surface-variant">
              Choose a strong password to secure your GitFit account.
            </p>
          </div>

          <form
            onSubmit={onSubmit}
            className="space-y-4 rounded-xl border border-surface-container bg-white/95 p-6 shadow-tonal"
          >
            <div className="space-y-1.5">
              <label htmlFor="password" className="ml-1 block font-body text-sm font-semibold text-on-surface-variant">
                New password
              </label>
              <div className="group relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-outline group-focus-within:text-primary" />
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border-2 border-surface-container bg-surface py-3 pl-12 pr-4 font-body text-base outline-none transition-all placeholder:text-outline-variant focus:border-primary"
                />
              </div>
              <p className="pl-1 font-body text-xs text-on-surface-variant">
                At least 8 characters.
              </p>
            </div>

            {status.kind === "success" && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{status.message}</span>
              </div>
            )}
            {status.kind === "error" && (
              <div
                role="alert"
                aria-live="assertive"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{status.message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 font-display text-lg font-bold text-on-primary transition-transform hover:bg-primary-container active:btn-3d-active disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Updating…
                </>
              ) : (
                "Update password"
              )}
            </button>
          </form>

          {/* Resend reset email */}
          <div className="mt-4 rounded-xl border border-surface-container bg-white/95 p-5 shadow-tonal">
            <div className="mb-3">
              <h2 className="font-display text-base font-bold text-on-surface">
                Link expired or didn't arrive?
              </h2>
              <p className="mt-0.5 font-body text-xs text-on-surface-variant">
                Send yourself a fresh password reset link.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="resend-email"
                className="ml-1 block font-body text-xs font-semibold text-on-surface-variant"
              >
                Email address
              </label>
              <div className="group relative">
                <Mail
                  className={`pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 transition-colors ${
                    emailError ? "text-error" : "text-outline group-focus-within:text-primary"
                  }`}
                />
                <input
                  id="resend-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError(validateEmail(e.target.value) ?? undefined);
                  }}
                  onBlur={() => setEmailError(validateEmail(email) ?? undefined)}
                  aria-invalid={!!emailError}
                  aria-describedby={emailError ? "resend-email-error" : undefined}
                  placeholder="you@example.com"
                  className={`w-full rounded-xl border-2 bg-surface py-2.5 pl-12 pr-4 font-body text-sm outline-none transition-all placeholder:text-outline-variant ${
                    emailError
                      ? "border-error focus:border-error"
                      : "border-surface-container focus:border-primary"
                  }`}
                />
              </div>
              {emailError && (
                <p
                  id="resend-email-error"
                  role="alert"
                  className="flex items-center gap-1 pl-1 font-body text-xs font-medium text-error"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  {emailError}
                </p>
              )}
            </div>

            {resendStatus.kind === "success" && (
              <div
                role="status"
                aria-live="polite"
                className="mt-3 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{resendStatus.message}</span>
              </div>
            )}
            {resendStatus.kind === "error" && (
              <div
                role="alert"
                aria-live="assertive"
                className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{resendStatus.message}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleResend}
              disabled={resendLoading || cooldown > 0}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-primary bg-surface py-2.5 font-body text-sm font-semibold text-primary transition-colors hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {resendLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending…
                </>
              ) : cooldown > 0 ? (
                `Resend available in ${cooldown}s`
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Resend reset email
                </>
              )}
            </button>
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
