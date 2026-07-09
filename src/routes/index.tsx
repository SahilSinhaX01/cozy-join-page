import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Github,
  Lock,
  Mail,
  User,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  component: SignUpPage,
});

function SignUpPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Email and password are required.");
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: fullName },
      },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      toast.success("Account created!");
      navigate({ to: "/dashboard" });
    } else {
      toast.success("Check your email to confirm your account.");
    }
  }

  async function handleGoogle() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error(result.error.message ?? "Google sign-in failed.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/dashboard" });
  }



  return (
    <main className="relative h-dvh w-full overflow-hidden bg-surface font-body text-on-surface">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -top-[20%] -left-[10%] h-[55%] w-[55%] rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute -bottom-[15%] -right-[10%] h-[45%] w-[45%] rounded-full bg-secondary-container/15 blur-[110px]" />
      </div>

      <div className="relative z-10 flex h-full w-full items-center justify-center p-4 lg:p-8">
        <div className="grid h-full max-h-[860px] w-full max-w-[1100px] grid-cols-1 overflow-hidden rounded-xl border border-outline-variant/40 bg-surface-container-lowest shadow-tonal lg:h-auto lg:grid-cols-2">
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
          <section className="flex flex-col justify-center overflow-y-auto p-6 sm:p-10">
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

            <div className="mt-6 grid grid-cols-2 gap-3">
              <SocialButton icon={<Github className="h-5 w-5" />} label="GitHub" onClick={() => toast.info("GitHub sign-in is coming soon.")} />
              <SocialButton icon={<GoogleIcon />} label="Google" onClick={handleGoogle} />
            </div>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-grow bg-outline-variant/60" />
              <span className="font-body text-xs font-semibold tracking-widest text-outline">
                OR CONTINUE WITH EMAIL
              </span>
              <div className="h-px flex-grow bg-outline-variant/60" />
            </div>

            <form className="space-y-4" onSubmit={handleSignUp}>
              <Field
                id="full_name"
                label="Full Name"
                icon={<User className="h-5 w-5" />}
                type="text"
                placeholder="Linus Torvalds"
                value={fullName}
                onChange={setFullName}
              />
              <Field
                id="email"
                label="Email Address"
                icon={<Mail className="h-5 w-5" />}
                type="email"
                placeholder="dev@gitfit.app"
                value={email}
                onChange={setEmail}
              />
              <Field
                id="password"
                label="Password"
                icon={<Lock className="h-5 w-5" />}
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={setPassword}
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
                  disabled={loading}
                  className="btn-3d flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-4 font-display text-lg font-bold text-on-primary hover:bg-primary-container active:btn-3d-active disabled:opacity-70"
                >
                  {loading ? "Creating…" : "Create Account"}
                  <ArrowRight className="h-5 w-5" />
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
}: {
  id: string;
  label: string;
  icon: React.ReactNode;
  type: string;
  placeholder: string;
  trailing?: React.ReactNode;
  value?: string;
  onChange?: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block font-body text-sm font-semibold text-on-surface"
      >
        {label}
      </label>
      <div className="group relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-outline transition-colors group-focus-within:text-primary">
          {icon}
        </span>
        <input
          id={id}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          className="w-full rounded-lg border-2 border-outline-variant bg-surface py-3 pl-12 pr-12 font-body text-base text-on-surface placeholder:text-outline/70 focus:border-primary focus:outline-none focus:ring-0"
        />
        {trailing && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2">
            {trailing}
          </span>
        )}
      </div>
    </div>
  );
}


function SocialButton({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-center gap-2 rounded-lg border-2 border-outline-variant bg-surface-container-lowest px-3 py-3 font-body text-sm font-semibold text-on-surface transition-all hover:bg-surface-container active:scale-[0.98]"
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
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.75-6-6.15S8.7 5.9 12 5.9c1.9 0 3.15.8 3.88 1.5l2.65-2.55C16.9 3.35 14.7 2.4 12 2.4 6.85 2.4 2.7 6.55 2.7 11.7S6.85 21 12 21c6.9 0 9.2-4.85 9.2-7.35 0-.5-.05-.85-.15-1.45z"
      />
    </svg>
  );
}
