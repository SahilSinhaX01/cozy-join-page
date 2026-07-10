import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Github,
  Loader2,
  Lock,
  Mail,
  User,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  friendlyAuthError,
  validateEmail,
  validateFullName,
  validatePassword,
} from "@/lib/auth-errors";
import { getAuthRedirectUrl } from "@/lib/auth-redirect";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";

const signupSearchSchema = z.object({
  code: z.string().optional(),
  state: z.string().optional(),
  error: z.string().optional(),
  error_description: z.string().optional(),
});

export const Route = createFileRoute("/")({
  validateSearch: zodValidator(signupSearchSchema),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: SignUpPage,
});

function SignUpPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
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
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) {
        navigate({ to: "/dashboard", replace: true });
      }
    });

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

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl().replace("/signin", "/verify-email"),
        data: { full_name: fullName.trim() },
      },
    });
    setLoading(false);
    if (error) {
      const msg = friendlyAuthError(error.message);
      setFormError(msg);
      toast.error(msg);
      return;
    }
    if (data.session) {
      toast.success("Account created!");
      navigate({ to: "/dashboard" });
    } else {
      navigate({
        to: "/verify-email",
        search: { email: email.trim() },
      });
    }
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
      const msg = friendlyAuthError(error.message);
      setFormError(msg);
      toast.error(msg);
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
      const msg = friendlyAuthError(error.message);
      setFormError(msg);
      toast.error(msg);
      return;
    }
  }



  return (
    <main className="relative min-h-dvh w-full overflow-y-auto bg-surface font-body text-on-surface py-4 sm:py-0">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -top-[20%] -left-[10%] h-[55%] w-[55%] rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute -bottom-[15%] -right-[10%] h-[45%] w-[45%] rounded-full bg-secondary-container/15 blur-[110px]" />
      </div>

      <div className="relative z-10 flex min-h-dvh w-full items-center justify-center p-4 lg:p-8">
        <div className="grid w-full max-w-[1100px] grid-cols-1 rounded-xl border border-outline-variant/40 bg-surface-container-lowest shadow-tonal lg:h-auto lg:max-h-[860px] lg:grid-cols-2 lg:overflow-hidden">
          {/* Left: brand panel */}
          <aside className="relative hidden overflow-hidden bg-primary-container p-10 lg:flex lg:flex-col lg:justify-between">
            <div className="pointer-events-none absolute inset-0 opacity-20">
              <div className="absolute top-10 -right-24 h-80 w-80 rounded-full border-[40px] border-white/25" />
              <div className="absolute bottom-16 -left-12 h-44 w-44 rounded-full border-[20px] border-white/15" />
            </div>

            <div className="relative z-10">
              <div className="mb-8 flex items-center gap-2">
                <Zap className="h-8 w-8 fill-on-primary-container text-on-primary-container" />
                <span className="font-display text-2xl font-black tracking-tight text-on-primary-container">
                  GitFit
                </span>
              </div>
              <h2 className="mb-6 font-display text-5xl font-extrabold leading-[1.05] tracking-tight text-on-primary-container">
                Level up your
                <br />
                <span className="text-tertiary-fixed">code health.</span>
              </h2>
              <p className="max-w-[340px] font-body text-lg text-on-primary-container/80">
                Turn daily commits into daily gains. Compete with teammates,
                track streaks, and earn epic badges.
              </p>
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-3">
              <StatCard
                accent="text-secondary-fixed"
                icon="🔥"
                value="12"
                label="DAY STREAK"
              />
              <StatCard
                accent="text-tertiary-fixed"
                icon="⭐"
                value="4.2k"
                label="TOTAL XP"
              />
            </div>
          </aside>

          {/* Right: form */}
          <section className="flex flex-col overflow-y-auto p-6 sm:p-10">
            <div className="mb-6 flex items-center gap-2 lg:hidden">
              <Zap className="h-6 w-6 fill-primary text-primary" />
              <span className="font-display text-xl font-black tracking-tight text-primary">
                GitFit
              </span>
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-on-surface sm:text-4xl">
              Start Your Journey
            </h1>
            <p className="mt-2 font-body text-base text-on-surface-variant">
              Join thousands of coders gamifying their daily practice.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SocialButton
                icon={githubLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Github className="h-5 w-5" />}
                label={githubLoading ? "Connecting…" : "GitHub"}
                onClick={handleGithub}
                disabled={loading || googleLoading || githubLoading}
              />
              <SocialButton
                icon={googleLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleIcon />}
                label={googleLoading ? "Connecting…" : "Google"}
                onClick={handleGoogle}
                disabled={loading || googleLoading || githubLoading}
              />
            </div>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-grow bg-outline-variant/60" />
              <span className="font-body text-xs font-semibold tracking-widest text-outline">
                OR CONTINUE WITH EMAIL
              </span>
              <div className="h-px flex-grow bg-outline-variant/60" />
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-lg border border-error/40 bg-error-container/60 px-3 py-2.5 text-sm text-on-error-container"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleSignUp} noValidate>
              <Field
                id="full_name"
                label="Full Name"
                icon={<User className="h-5 w-5" />}
                type="text"
                placeholder="Linus Torvalds"
                value={fullName}
                onChange={(v) => {
                  setFullName(v);
                  if (touched.fullName)
                    setErrors((e) => ({ ...e, fullName: validateFullName(v) ?? undefined }));
                }}
                onBlur={() => {
                  setTouched((t) => ({ ...t, fullName: true }));
                  setErrors((e) => ({ ...e, fullName: validateFullName(fullName) ?? undefined }));
                }}
                error={touched.fullName ? errors.fullName : undefined}
                autoComplete="name"
              />
              <Field
                id="email"
                label="Email Address"
                icon={<Mail className="h-5 w-5" />}
                type="email"
                placeholder="dev@gitfit.app"
                value={email}
                onChange={(v) => {
                  setEmail(v);
                  if (touched.email)
                    setErrors((e) => ({ ...e, email: validateEmail(v) ?? undefined }));
                }}
                onBlur={() => {
                  setTouched((t) => ({ ...t, email: true }));
                  setErrors((e) => ({ ...e, email: validateEmail(email) ?? undefined }));
                }}
                error={touched.email ? errors.email : undefined}
                autoComplete="email"
              />
              <Field
                id="password"
                label="Password"
                icon={<Lock className="h-5 w-5" />}
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(v) => {
                  setPassword(v);
                  if (touched.password)
                    setErrors((e) => ({ ...e, password: validatePassword(v) ?? undefined }));
                }}
                onBlur={() => {
                  setTouched((t) => ({ ...t, password: true }));
                  setErrors((e) => ({ ...e, password: validatePassword(password) ?? undefined }));
                }}
                error={touched.password ? errors.password : undefined}
                autoComplete="new-password"
                hint={!errors.password ? "At least 6 characters." : undefined}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-outline transition-colors hover:text-primary"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                }
              />

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading || googleLoading || githubLoading}
                  className="btn-3d flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-4 font-display text-lg font-bold text-on-primary hover:bg-primary-container active:btn-3d-active disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Creating account…
                    </>
                  ) : (
                    <>
                      Create Account
                      <ArrowRight className="h-5 w-5" />
                    </>
                  )}
                </button>
              </div>




              <p className="px-4 text-center text-xs text-outline">
                By signing up, you agree to our{" "}
                <a href="#" className="font-semibold text-primary hover:underline">
                  Terms
                </a>{" "}
                &{" "}
                <a href="#" className="font-semibold text-primary hover:underline">
                  Privacy Policy
                </a>
                .
              </p>
            </form>

            <div className="mt-6 border-t border-outline-variant/40 pt-4 text-center">
              <p className="font-body text-sm text-on-surface-variant">
                Already have an account?{" "}
                <Link to="/signin" className="font-bold text-primary hover:underline">
                  Sign In
                </Link>
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function Field({
  id,
  label,
  icon,
  type,
  placeholder,
  trailing,
  value,
  onChange,
  onBlur,
  error,
  hint,
  autoComplete,
}: {
  id: string;
  label: string;
  icon: React.ReactNode;
  type: string;
  placeholder: string;
  trailing?: React.ReactNode;
  value?: string;
  onChange?: (v: string) => void;
  onBlur?: () => void;
  error?: string;
  hint?: string;
  autoComplete?: string;
}) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block font-body text-sm font-semibold text-on-surface"
      >
        {label}
      </label>
      <div className="group relative">
        <span
          className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${
            error ? "text-error" : "text-outline group-focus-within:text-primary"
          }`}
        >
          {icon}
        </span>
        <input
          id={id}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          onBlur={onBlur}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`w-full rounded-lg border-2 bg-surface py-3 pl-12 pr-12 font-body text-base text-on-surface placeholder:text-outline/70 focus:outline-none focus:ring-0 ${
            error
              ? "border-error focus:border-error"
              : "border-outline-variant focus:border-primary"
          }`}
        />
        {trailing && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2">
            {trailing}
          </span>
        )}
      </div>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-center gap-1 pl-1 font-body text-xs font-medium text-error"
        >
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="pl-1 font-body text-xs text-on-surface-variant">
          {hint}
        </p>
      ) : null}
    </div>
  );
}


function SocialButton({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex items-center justify-center gap-2 rounded-lg border-2 border-outline-variant bg-surface-container-lowest px-3 py-3 font-body text-sm font-semibold text-on-surface transition-all hover:bg-surface-container active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {icon}
      {label}
    </button>
  );
}


function StatCard({
  icon,
  value,
  label,
  accent,
}: {
  icon: string;
  value: string;
  label: string;
  accent: string;
}) {
  return (
    <div className="rounded-lg border border-white/15 bg-white/10 p-4 backdrop-blur-md">
      <div className={`mb-1 text-2xl ${accent}`}>{icon}</div>
      <div className="font-display text-4xl font-black leading-none text-white">
        {value}
      </div>
      <div className="mt-1 font-body text-xs font-semibold tracking-widest text-white/70">
        {label}
      </div>
    </div>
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
