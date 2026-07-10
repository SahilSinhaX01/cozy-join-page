import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Flame,
  Github,
  Loader2,
  Lock,
  LogIn,
  User,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { authErrorInfo, validateEmail, friendlyAuthError, type AuthErrorInfo } from "@/lib/auth-errors";
import { getAuthRedirectUrl } from "@/lib/auth-redirect";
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
    const { data } = await supabase.auth.getSession();
    if (data.session) {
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
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    // Fast session recovery on mount
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) {
        navigate({ to: "/dashboard", replace: true });
      }
    });

    const code = search.code;
    const errorParam = search.error;
    const errorDescParam = search.error_description;
    const hash = typeof window !== "undefined" ? window.location.hash : "";

    if (errorParam || errorDescParam) {
      const displayMessage = errorDescParam || errorParam || "Server error";
      console.error("Supabase OAuth callback returned error:", {
        error: errorParam,
        error_description: errorDescParam,
      });
      navigate({ search: {}, replace: true });
      setFormError(displayMessage);
      toast.error("Authentication failed", {
        description: displayMessage,
      });
    } else if (code) {
      setIsProcessingOAuth(true);
      navigate({ search: {}, replace: true });

      supabase.auth.exchangeCodeForSession(code).then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error("OAuth code exchange API error:", {
            message: error.message,
            status: error.status,
            name: error.name,
            error: error,
          });
          setIsProcessingOAuth(false);
          setFormError(error.message);
          toast.error("Authentication failed", {
            description: error.message,
          });
        } else if (data.session) {
          toast.success("Signed in successfully!");
          navigate({ to: "/dashboard", replace: true });
        } else {
          setIsProcessingOAuth(false);
        }
      });
    } else if (hash) {
      const params = new URLSearchParams(hash.substring(1));
      const access_token = params.get("access_token");
      const refresh_token = params.get("refresh_token");
      const hashError = params.get("error");
      const hashErrorDesc = params.get("error_description");

      if (hashError || hashErrorDesc) {
        window.history.replaceState(null, "", window.location.pathname);
        const displayMessage = hashErrorDesc || hashError || "Server error";
        console.error("Supabase OAuth hash callback returned error:", {
          error: hashError,
          error_description: hashErrorDesc,
        });
        setFormError(displayMessage);
        toast.error("Authentication failed", {
          description: displayMessage,
        });
      } else if (access_token && refresh_token) {
        setIsProcessingOAuth(true);
        window.history.replaceState(null, "", window.location.pathname);

        supabase.auth.setSession({ access_token, refresh_token }).then(({ data, error }) => {
          if (!active) return;
          if (error) {
            console.error("OAuth hash session API error:", {
              message: error.message,
              status: error.status,
              name: error.name,
              error: error,
            });
            setIsProcessingOAuth(false);
            setFormError(error.message);
            toast.error("Authentication failed", {
              description: error.message,
            });
          } else if (data.session) {
            toast.success("Signed in successfully!");
            navigate({ to: "/dashboard", replace: true });
          } else {
            setIsProcessingOAuth(false);
          }
        });
      }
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
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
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
    navigate({ to: "/dashboard" });
  }

  async function handleGoogle() {
    setFormError(null);
    setGoogleLoading(true);
    const isCapacitor = typeof window !== "undefined" && (window as any).Capacitor;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getAuthRedirectUrl(),
        flowType: isCapacitor ? "implicit" : "pkce",
      },
    });
    if (error) {
      setGoogleLoading(false);
      const info = authErrorInfo(error.message);
      setFormError(info.description);
      showAuthErrorToast(info, {
        onReset: handleForgot,
        navigate: (to) => navigate({ to }),
      });
      return;
    }
  }

  async function handleGithub() {
    setFormError(null);
    setGithubLoading(true);
    const isCapacitor = typeof window !== "undefined" && (window as any).Capacitor;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: getAuthRedirectUrl(),
        flowType: isCapacitor ? "implicit" : "pkce",
      },
    });
    if (error) {
      setGithubLoading(false);
      const info = authErrorInfo(error.message);
      setFormError(info.description);
      showAuthErrorToast(info, {
        onReset: handleForgot,
        navigate: (to) => navigate({ to }),
      });
      return;
    }
  }

  async function handleForgot() {
    setFormError(null);
    const emailErr = validateEmail(email);
    if (emailErr) {
      setTouched((t) => ({ ...t, email: true }));
      setErrors((e) => ({ ...e, email: emailErr }));
      toast.error("Enter your email first", {
        id: SIGNIN_TOAST_ID,
        description: "We need to know where to send the reset link.",
      });
      return;
    }
    setForgotLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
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
      description: `We sent a password reset link to ${email.trim()}.`,
      duration: 6000,
    });
  }  if (isProcessingOAuth) {
    return (
      <main className="relative min-h-dvh w-full overflow-hidden bg-background font-body text-on-surface flex items-center justify-center p-4">
        {/* Floating ambient background */}
        <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
          <div className="animate-float absolute -top-[10%] -left-[5%] h-[45%] w-[45%] rounded-full bg-primary-container/15 blur-[110px]" />
          <div
            className="animate-float absolute -bottom-[10%] -right-[5%] h-[40%] w-[40%] rounded-full bg-tertiary-fixed/25 blur-[90px]"
            style={{ animationDelay: "-2s" }}
          />
        </div>

        <div className="relative z-10 text-center space-y-4">
          <div className="flex justify-center">
            <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-2xl bg-primary shadow-lg">
              <Zap className="h-8 w-8 text-on-primary animate-spin" style={{ animationDuration: "3s" }} />
            </div>
          </div>
          <h2 className="font-display text-2xl font-extrabold text-on-background">
            Completing sign in...
          </h2>
          <p className="font-body text-sm font-semibold text-primary max-w-xs mx-auto animate-pulse">
            Establishing secure connection to GitFit. Please wait.
          </p>
          <div className="flex justify-center pt-2">
            <Loader2 className="h-6 w-6 animate-spin text-outline" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-dvh w-full overflow-y-auto bg-background font-body text-on-surface">
      {/* Floating ambient background */}
      <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <div className="animate-float absolute -top-[10%] -left-[5%] h-[45%] w-[45%] rounded-full bg-primary-container/15 blur-[110px]" />
        <div
          className="animate-float absolute -bottom-[10%] -right-[5%] h-[40%] w-[40%] rounded-full bg-tertiary-fixed/25 blur-[90px]"
          style={{ animationDelay: "-2s" }}
        />
      </div>

      <div className="relative z-10 flex min-h-dvh w-full items-center justify-center p-4 py-8">
        <div className="w-full max-w-md">
          {/* Header */}
          <div className="mb-6 text-center">
            <div className="mb-3 flex justify-center">
              <div className="flex h-14 w-14 rotate-3 items-center justify-center rounded-xl bg-primary shadow-lg">
                <Zap className="h-7 w-7 fill-on-primary text-on-primary" />
              </div>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-on-background">
              Welcome Back!
            </h1>
            <p className="mt-1 font-body text-sm font-semibold tracking-wide text-primary">
              Ready to level up your coding skills today?
            </p>
          </div>

          {/* Form card */}
          <div className="rounded-xl border border-surface-container bg-white/95 p-5 shadow-tonal backdrop-blur-md sm:p-6">
            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-lg border border-error/40 bg-error-container/60 px-3 py-2.5 text-sm text-on-error-container"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <form className="space-y-4" onSubmit={handleSignIn} noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="ml-1 block font-body text-sm font-semibold text-on-surface-variant"
                >
                  Email or Username
                </label>
                <div className="group relative">
                  <User
                    className={`pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 transition-colors ${
                      touched.email && errors.email
                        ? "text-error"
                        : "text-outline group-focus-within:text-primary"
                    }`}
                  />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (touched.email)
                        setErrors((er) => ({
                          ...er,
                          email: validateEmail(e.target.value) ?? undefined,
                        }));
                    }}
                    onBlur={() => {
                      setTouched((t) => ({ ...t, email: true }));
                      setErrors((er) => ({
                        ...er,
                        email: validateEmail(email) ?? undefined,
                      }));
                    }}
                    aria-invalid={touched.email && !!errors.email}
                    aria-describedby={touched.email && errors.email ? "email-error" : undefined}
                    placeholder="dev@gitfit.app"
                    className={`w-full rounded-xl border-2 bg-surface py-3 pl-12 pr-4 font-body text-base outline-none transition-all placeholder:text-outline-variant ${
                      touched.email && errors.email
                        ? "border-error focus:border-error"
                        : "border-surface-container focus:border-primary"
                    }`}
                  />
                </div>
                {touched.email && errors.email && (
                  <p
                    id="email-error"
                    role="alert"
                    className="flex items-center gap-1 pl-1 font-body text-xs font-medium text-error"
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <label
                    htmlFor="password"
                    className="font-body text-sm font-semibold text-on-surface-variant"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleForgot}
                    disabled={forgotLoading}
                    className="font-body text-sm font-semibold text-primary transition-colors hover:text-primary-container disabled:opacity-60"
                  >
                    {forgotLoading ? "Sending…" : "Forgot Password?"}
                  </button>
                </div>
                <div className="group relative">
                  <Lock
                    className={`pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 transition-colors ${
                      touched.password && errors.password
                        ? "text-error"
                        : "text-outline group-focus-within:text-primary"
                    }`}
                  />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (touched.password)
                        setErrors((er) => ({
                          ...er,
                          password: !e.target.value ? "Password is required." : undefined,
                        }));
                    }}
                    onBlur={() => {
                      setTouched((t) => ({ ...t, password: true }));
                      setErrors((er) => ({
                        ...er,
                        password: !password ? "Password is required." : undefined,
                      }));
                    }}
                    aria-invalid={touched.password && !!errors.password}
                    aria-describedby={
                      touched.password && errors.password ? "password-error" : undefined
                    }
                    placeholder="••••••••"
                    className={`w-full rounded-xl border-2 bg-surface py-3 pl-12 pr-12 font-body text-base outline-none transition-all placeholder:text-outline-variant ${
                      touched.password && errors.password
                        ? "border-error focus:border-error"
                        : "border-surface-container focus:border-primary"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface-variant"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {touched.password && errors.password && (
                  <p
                    id="password-error"
                    role="alert"
                    className="flex items-center gap-1 pl-1 font-body text-xs font-medium text-error"
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.password}
                  </p>
                )}
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading || googleLoading || githubLoading}
                  className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 font-display text-lg font-bold text-on-primary transition-transform hover:bg-primary-container active:btn-3d-active disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Signing in…
                    </>
                  ) : (
                    <>
                      Sign In
                      <LogIn className="h-5 w-5" />
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-surface-container-high" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-4 font-body text-sm font-semibold text-on-surface-variant">
                  Or continue with
                </span>
              </div>
            </div>

            {/* Socials */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleGithub}
                disabled={loading || googleLoading || githubLoading}
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-surface-container bg-surface py-3 font-body text-sm font-semibold text-on-surface transition-all hover:border-outline-variant hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-60"
              >
                {githubLoading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Connecting…
                  </>
                ) : (
                  <>
                    <Github className="h-5 w-5" />
                    GitHub
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={loading || googleLoading || githubLoading}
                className="flex items-center justify-center gap-2 rounded-xl border border-surface-dim bg-surface-container-lowest py-3 font-body text-sm font-semibold text-on-surface shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {googleLoading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Connecting…
                  </>
                ) : (
                  <>
                    <GoogleIcon />
                    Google
                  </>
                )}
              </button>
            </div>

          </div>


          {/* Footer */}
          <div className="mt-6 text-center">
            <p className="font-body text-sm text-on-surface-variant">
              Don't have an account?{" "}
              <Link to="/" className="ml-1 font-bold text-primary hover:underline">
                Sign Up
              </Link>
            </p>
          </div>

          <div className="mt-8 flex items-center justify-center gap-2 opacity-60">
            <Flame className="h-4 w-4 fill-secondary-container text-secondary-container" />
            <span className="font-body text-xs italic text-on-surface-variant">
              42,000+ developers committed code today
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571.001-.001.002-.001.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
    </svg>
  );
}

export { ArrowRight };
