import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { authErrorInfo, validateEmail, type AuthErrorInfo } from "@/lib/auth-errors";
import { clearLocalAuthSession, getSafeClientSession, isRefreshTokenError } from "@/lib/auth-session";
import {
  completeAuthFromCallback,
  extractAuthCallbackParams,
  signInWithOAuthProvider,
} from "@/lib/auth-callback";
import { AuthCardShell, AuthField, AuthProcessingScreen } from "@/components/AuthLayout";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";

const SIGNIN_TOAST_ID = "signin-error";

function showAuthErrorToast(
  info: AuthErrorInfo,
  handlers: { onReset?: () => void; navigate: (to: string) => void },
) {
  let action: { label: string; onClick: () => void } | undefined;
  if (info.hint === "reset" && handlers.onReset) {
    action = { label: "Reset password", onClick: handlers.onReset };
  } else if (info.hint === "verify") {
    action = { label: "Resend email", onClick: () => handlers.navigate("/verify-email") };
  } else if (info.hint === "signup") {
    action = { label: "Sign up", onClick: () => handlers.navigate("/") };
  }
  toast.error(info.title, {
    id: SIGNIN_TOAST_ID,
    description: info.description,
    duration: 6000,
    action,
    closeButton: true,
  });
}

const signinSearchSchema = z.object({
  code: z.string().optional(),
  state: z.string().optional(),
  error: z.string().optional(),
  error_description: z.string().optional(),
});

export const Route = createFileRoute("/signin")({
  validateSearch: zodValidator(signinSearchSchema),
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const session = await getSafeClientSession();
    if (session) {
      throw redirect({ to: "/dashboard" });
    }
  },
  head: () => ({
    meta: [
      { title: "GitFit — Sign In" },
      { name: "description", content: "Welcome back — sign in to keep your GitFit streak alive." },
      { property: "og:title", content: "GitFit — Sign In" },
      { property: "og:description", content: "Welcome back — sign in to keep your GitFit streak alive." },
    ],
  }),
  component: SignInPage,
});

function SignInPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isProcessingOAuth, setIsProcessingOAuth] = useState(false);

  useEffect(() => {
    let active = true;

    const urlParams =
      typeof window !== "undefined"
        ? extractAuthCallbackParams(window.location.href)
        : { code: null, error: null, errorDescription: null, accessToken: null, refreshToken: null };

    const params = {
      ...urlParams,
      code: search.code || urlParams.code,
      error: search.error || urlParams.error,
      errorDescription: search.error_description || urlParams.errorDescription,
    };

    const hasCallback =
      Boolean(params.error) ||
      Boolean(params.errorDescription) ||
      Boolean(params.code) ||
      Boolean(params.accessToken && params.refreshToken);

    if (hasCallback) {
      if (params.code || (params.accessToken && params.refreshToken)) {
        setIsProcessingOAuth(true);
      }
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", window.location.pathname);
      }
      void completeAuthFromCallback(params).then((res) => {
        if (!active) return;
        if (res.signedIn) {
          toast.success("Signed in successfully!");
          navigate({ to: "/dashboard", replace: true });
          return;
        }
        setIsProcessingOAuth(false);
        if (res.silentExpired) {
          toast.info("Please sign in to continue.");
          return;
        }
        if (res.errorMessage) {
          const info = authErrorInfo(res.errorMessage);
          setFormError(info.description);
          showAuthErrorToast(info, {
            onReset: handleForgot,
            navigate: (to) => navigate({ to }),
          });
        }
      });
    } else {
      getSafeClientSession().then((session) => {
        if (active && session) {
          navigate({ to: "/dashboard", replace: true });
        }
      });
    }

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && (event === "SIGNED_IN" || session)) {
        navigate({ to: "/dashboard", replace: true });
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [search.code, search.error, search.error_description, navigate]);

  function validate() {
    const next = {
      email: validateEmail(email) ?? undefined,
      password: !password ? "Password is required." : undefined,
    };
    setErrors(next);
    return !next.email && !next.password;
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setTouched({ email: true, password: true });
    if (!validate()) return;

    setLoading(true);
    await getSafeClientSession();
    let { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error && isRefreshTokenError(error)) {
      await clearLocalAuthSession();
      ({ error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      }));
    }
    setLoading(false);

    if (error) {
      const info = authErrorInfo(error.message);
      setFormError(info.description);
      showAuthErrorToast(info, {
        onReset: handleForgot,
        navigate: (to) => navigate({ to }),
      });
      return;
    }

    toast.success("Welcome back!", {
      description: "Redirecting you to your dashboard…",
    });
    navigate({ to: "/dashboard", replace: true });
  }

  async function handleOAuth(provider: "google" | "github") {
    setFormError(null);
    if (provider === "google") setGoogleLoading(true);
    else setGithubLoading(true);

    const { error } = await signInWithOAuthProvider(provider);
    if (error) {
      if (provider === "google") setGoogleLoading(false);
      else setGithubLoading(false);
      const info = authErrorInfo(error.message);
      setFormError(info.description);
      showAuthErrorToast(info, {
        onReset: handleForgot,
        navigate: (to) => navigate({ to }),
      });
    }
  }

  async function handleForgot() {
    const err = validateEmail(email);
    setTouched((t) => ({ ...t, email: true }));
    if (err) {
      setErrors((er) => ({ ...er, email: "Enter your email first, then click Forgot password?" }));
      document.getElementById("email")?.focus();
      return;
    }

    setForgotLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setForgotLoading(false);

    if (error) {
      const info = authErrorInfo(error.message);
      setFormError(info.description);
      showAuthErrorToast(info, { navigate: (to) => navigate({ to }) });
      return;
    }

    toast.success("Check your inbox", {
      description: `We sent a password reset link to ${email.trim().toLowerCase()}.`,
      duration: 6000,
    });
  }

  if (isProcessingOAuth) {
    return <AuthProcessingScreen />;
  }

  return (
    <AuthCardShell
      eyebrow="ACCOUNT / SIGN IN"
      title="Welcome back."
      subtitle="Ready to level up your coding skills today?"
      backAction={{
        label: "Intro",
        onClick: () => navigate({ to: "/", search: { view: "intro" } }),
      }}
      githubLoading={githubLoading}
      googleLoading={googleLoading}
      disabled={loading || googleLoading || githubLoading}
      onGithub={() => void handleOAuth("github")}
      onGoogle={() => void handleOAuth("google")}
      formError={formError}
      bottomSwitch={
        <>
          New to GitFit?{" "}
          <Link to="/" search={{ view: "signup" }} className="font-bold text-[#2563EB] hover:underline">
            Create an account
          </Link>
        </>
      }
      tagline="YOUR NEXT COMMIT STARTS HERE"
    >
      <form className="space-y-3 sm:space-y-4" onSubmit={handleSignIn} noValidate>
        <AuthField
          id="email"
          label="Email address"
          icon={<Mail className="h-[18px] w-[18px]" />}
          type="email"
          placeholder="dev@gitfit.app"
          value={email}
          onChange={(v) => {
            setEmail(v);
            if (touched.email) {
              setErrors((er) => ({ ...er, email: validateEmail(v) ?? undefined }));
            }
          }}
          onBlur={() => {
            setTouched((t) => ({ ...t, email: true }));
            setErrors((er) => ({ ...er, email: validateEmail(email) ?? undefined }));
          }}
          error={touched.email ? errors.email : undefined}
          autoComplete="email"
        />

        <AuthField
          id="password"
          label="Password"
          labelRight={
            <button
              type="button"
              onClick={handleForgot}
              disabled={forgotLoading}
              className="text-[13px] font-semibold text-[#2563EB] hover:underline disabled:opacity-60"
            >
              {forgotLoading ? "Sending…" : "Forgot password?"}
            </button>
          }
          icon={<Lock className="h-[18px] w-[18px]" />}
          type={showPassword ? "text" : "password"}
          placeholder="••••••••"
          value={password}
          onChange={(v) => {
            setPassword(v);
            if (touched.password) {
              setErrors((er) => ({
                ...er,
                password: !v ? "Password is required." : undefined,
              }));
            }
          }}
          onBlur={() => {
            setTouched((t) => ({ ...t, password: true }));
            setErrors((er) => ({
              ...er,
              password: !password ? "Password is required." : undefined,
            }));
          }}
          error={touched.password ? errors.password : undefined}
          autoComplete="current-password"
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="text-[#94A3B8] transition-colors hover:text-[#2563EB]"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          }
        />

        <div className="pt-0.5 sm:pt-1">
          <button
            type="submit"
            disabled={loading || googleLoading || githubLoading}
            className="auth-sheen-btn group flex h-[44px] sm:h-[50px] w-full items-center justify-center gap-2 rounded-[12px] sm:rounded-[14px] bg-[#1D4ED8] font-display text-[14px] sm:text-[15px] font-bold text-white shadow-[0_5px_0_#1E3A8A,0_14px_28px_-10px_rgba(29,78,216,0.55)] transition-all hover:-translate-y-0.5 hover:bg-[#1E40AF] active:translate-y-[3px] active:shadow-[0_2px_0_#1E3A8A] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing in…</span>
              </>
            ) : (
              <>
                <span>Sign in</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </>
            )}
          </button>
        </div>
      </form>
    </AuthCardShell>
  );
}
