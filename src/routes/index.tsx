import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  friendlyAuthError,
  validateEmail,
  validateFullName,
  validatePassword,
} from "@/lib/auth-errors";
import { getAuthRedirectUrl } from "@/lib/auth-redirect";
import { clearLocalAuthSession, getSafeClientSession, isRefreshTokenError } from "@/lib/auth-session";
import {
  completeAuthFromCallback,
  extractAuthCallbackParams,
  signInWithOAuthProvider,
} from "@/lib/auth-callback";
import {
  AuthCardShell,
  AuthField,
  AuthProcessingScreen,
  LegalDialog,
  OnboardingIntro,
  PasswordStrengthMeter,
} from "@/components/AuthLayout";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";

const INTRO_SEEN_KEY = "gitfit_intro_seen_v1";

const signupSearchSchema = z.object({
  view: z.enum(["intro", "signup"]).optional(),
  intro: z.union([z.string(), z.number()]).optional(),
  code: z.string().optional(),
  state: z.string().optional(),
  error: z.string().optional(),
  error_description: z.string().optional(),
});

export const Route = createFileRoute("/")({
  validateSearch: zodValidator(signupSearchSchema),
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const session = await getSafeClientSession();
    if (session) {
      throw redirect({ to: "/dashboard" });
    }
  },
  head: () => ({
    meta: [
      { title: "GitFit — Start Your Journey" },
      { name: "description", content: "Build a daily coding habit, one commit at a time." },
    ],
  }),
  component: SignUpPage,
});

function SignUpPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (search.view === "signup") return false;
    if (search.view === "intro" || search.intro !== undefined) return true;
    if (search.code || search.error) return false;
    return true;
  });

  useEffect(() => {
    if (search.view === "signup") {
      setShowIntro(false);
    } else if (search.view === "intro" || search.intro !== undefined) {
      setShowIntro(true);
    } else if (!search.code && !search.error) {
      try {
        if (localStorage.getItem(INTRO_SEEN_KEY) === "1") {
          setShowIntro(false);
        }
      } catch {
        // ignore storage errors
      }
    }
  }, [search.view, search.intro, search.code, search.error]);

  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [isProcessingOAuth, setIsProcessingOAuth] = useState(false);
  const [legalTopic, setLegalTopic] = useState<"terms" | "privacy" | null>(null);
  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
  }>({});
  const [touched, setTouched] = useState<{
    fullName?: boolean;
    email?: boolean;
    password?: boolean;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const params =
      typeof window !== "undefined"
        ? extractAuthCallbackParams(window.location.href)
        : { code: null, error: null, errorDescription: null, accessToken: null, refreshToken: null };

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
        setShowIntro(false);
        if (res.silentExpired) {
          toast.info("Please sign in to continue.");
          return;
        }
        if (res.errorMessage) {
          const msg = friendlyAuthError(res.errorMessage);
          setFormError(msg);
          toast.error("Authentication failed", { description: msg });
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
  }, [navigate]);

  function finishIntro() {
    try {
      localStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // ignore storage errors
    }
    setShowIntro(false);
  }

  function runValidation() {
    const next = {
      fullName: validateFullName(fullName) ?? undefined,
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
    };
    setErrors(next);
    return !next.fullName && !next.email && !next.password;
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setTouched({ fullName: true, email: true, password: true });
    if (!runValidation()) return;

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    setLoading(true);
    await getSafeClientSession();
    let { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl().replace("/signin", "/verify-email"),
        data: { full_name: cleanName },
      },
    });
    if (error && isRefreshTokenError(error)) {
      await clearLocalAuthSession();
      ({ data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: getAuthRedirectUrl().replace("/signin", "/verify-email"),
          data: { full_name: cleanName },
        },
      }));
    }
    setLoading(false);

    if (error) {
      const msg = friendlyAuthError(error.message);
      setFormError(msg);
      toast.error(msg);
      return;
    }

    if (data.session) {
      toast.success("Account created!");
      navigate({ to: "/dashboard", replace: true });
    } else {
      navigate({
        to: "/verify-email",
        search: { email: cleanEmail },
      });
    }
  }

  async function handleOAuth(provider: "google" | "github") {
    setFormError(null);
    if (provider === "google") setGoogleLoading(true);
    else setGithubLoading(true);

    const { error } = await signInWithOAuthProvider(provider);
    if (error) {
      if (provider === "google") setGoogleLoading(false);
      else setGithubLoading(false);
      const msg = friendlyAuthError(error.message);
      setFormError(msg);
      toast.error(msg);
    }
  }

  if (isProcessingOAuth) {
    return <AuthProcessingScreen />;
  }

  if (showIntro) {
    return <OnboardingIntro onContinue={finishIntro} />;
  }

  return (
    <>
      <AuthCardShell
        eyebrow="01 / CREATE YOUR ACCOUNT"
        title="Start your journey."
        subtitle="Build a daily coding habit, one commit at a time."
        backAction={{
          label: "Back",
          onClick: () => setShowIntro(true),
        }}
        githubLoading={githubLoading}
        googleLoading={googleLoading}
        disabled={loading || googleLoading || githubLoading}
        onGithub={() => void handleOAuth("github")}
        onGoogle={() => void handleOAuth("google")}
        formError={formError}
        cardFooter={
          <p className="text-center text-[11px] sm:text-xs leading-snug text-[#64748B]">
            By signing up, you agree to the{" "}
            <button
              type="button"
              onClick={() => setLegalTopic("terms")}
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Terms
            </button>{" "}
            and{" "}
            <button
              type="button"
              onClick={() => setLegalTopic("privacy")}
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Privacy Policy
            </button>
            .
          </p>
        }
        bottomSwitch={
          <>
            Already have an account?{" "}
            <Link to="/signin" className="font-bold text-[#2563EB] hover:underline">
              Sign in
            </Link>
          </>
        }
        tagline="SMALL COMMITS. BIG GAINS."
      >
        <form className="space-y-2.5 sm:space-y-3.5" onSubmit={handleSignUp} noValidate>
          <AuthField
            id="full_name"
            label="Full name"
            icon={<User className="h-[18px] w-[18px]" />}
            type="text"
            placeholder="Linus Torvalds"
            value={fullName}
            onChange={(v) => {
              setFullName(v);
              if (touched.fullName) {
                setErrors((e) => ({ ...e, fullName: validateFullName(v) ?? undefined }));
              }
            }}
            onBlur={() => {
              setTouched((t) => ({ ...t, fullName: true }));
              setErrors((e) => ({ ...e, fullName: validateFullName(fullName) ?? undefined }));
            }}
            error={touched.fullName ? errors.fullName : undefined}
            valid={Boolean(fullName.trim()) && !validateFullName(fullName)}
            autoComplete="name"
          />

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
                setErrors((e) => ({ ...e, email: validateEmail(v) ?? undefined }));
              }
            }}
            onBlur={() => {
              setTouched((t) => ({ ...t, email: true }));
              setErrors((e) => ({ ...e, email: validateEmail(email) ?? undefined }));
            }}
            error={touched.email ? errors.email : undefined}
            valid={Boolean(email.trim()) && !validateEmail(email)}
            autoComplete="email"
          />

          <AuthField
            id="password"
            label="Password"
            icon={<Lock className="h-[18px] w-[18px]" />}
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            value={password}
            onChange={(v) => {
              setPassword(v);
              if (touched.password) {
                setErrors((e) => ({ ...e, password: validatePassword(v) ?? undefined }));
              }
            }}
            onBlur={() => {
              setTouched((t) => ({ ...t, password: true }));
              setErrors((e) => ({ ...e, password: validatePassword(password) ?? undefined }));
            }}
            error={touched.password ? errors.password : undefined}
            hintSlot={<PasswordStrengthMeter password={password} />}
            autoComplete="new-password"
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
                  <span>Creating account…</span>
                </>
              ) : (
                <>
                  <span>Create account</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </>
              )}
            </button>
          </div>
        </form>
      </AuthCardShell>

      <LegalDialog topic={legalTopic} onClose={() => setLegalTopic(null)} />
    </>
  );
}
