import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Flame,
  Github,
  Lock,
  LogIn,
  User,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";

export const Route = createFileRoute("/signin")({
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
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Enter your email and password.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Welcome back!");
    navigate({ to: "/dashboard" });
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

  async function handleForgot() {
    if (!email) {
      toast.error("Enter your email above first.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password reset email sent.");
  }


  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background font-body text-on-surface">
      {/* Floating ambient background */}
      <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <div className="animate-float absolute -top-[10%] -left-[5%] h-[45%] w-[45%] rounded-full bg-primary-container/15 blur-[110px]" />
        <div
          className="animate-float absolute -bottom-[10%] -right-[5%] h-[40%] w-[40%] rounded-full bg-tertiary-fixed/25 blur-[90px]"
          style={{ animationDelay: "-2s" }}
        />
      </div>

      <div className="relative z-10 flex h-full w-full items-center justify-center overflow-y-auto p-4">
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
            <form className="space-y-4" onSubmit={handleSignIn}>
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="ml-1 block font-body text-sm font-semibold text-on-surface-variant"
                >
                  Email or Username
                </label>
                <div className="group relative">
                  <User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-outline transition-colors group-focus-within:text-primary" />
                  <input
                    id="email"
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="coder_streak_99"
                    className="w-full rounded-xl border-2 border-surface-container bg-surface py-3 pl-12 pr-4 font-body text-base outline-none transition-all placeholder:text-outline-variant focus:border-primary"
                  />
                </div>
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
                    className="font-body text-sm font-semibold text-primary transition-colors hover:text-primary-container"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="group relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-outline transition-colors group-focus-within:text-primary" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border-2 border-surface-container bg-surface py-3 pl-12 pr-12 font-body text-base outline-none transition-all placeholder:text-outline-variant focus:border-primary"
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
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 font-display text-lg font-bold text-on-primary transition-transform hover:bg-primary-container active:btn-3d-active disabled:opacity-70"
                >
                  {loading ? "Signing in…" : "Sign In"}
                  <LogIn className="h-5 w-5" />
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
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => toast.info("GitHub sign-in is coming soon.")}
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-surface-container bg-surface py-3 font-body text-sm font-semibold text-on-surface transition-all hover:border-outline-variant hover:bg-surface-container"
              >
                <Github className="h-5 w-5" />
                GitHub
              </button>
              <button
                type="button"
                onClick={handleGoogle}
                className="flex items-center justify-center gap-2 rounded-xl border border-surface-dim bg-surface-container-lowest py-3 font-body text-sm font-semibold text-on-surface shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
              >
                <GoogleIcon />
                Google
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
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.75-6-6.15S8.7 5.9 12 5.9c1.9 0 3.15.8 3.88 1.5l2.65-2.55C16.9 3.35 14.7 2.4 12 2.4 6.85 2.4 2.7 6.55 2.7 11.7S6.85 21 12 21c6.9 0 9.2-4.85 9.2-7.35 0-.5-.05-.85-.15-1.45z"
      />
    </svg>
  );
}

export { ArrowRight };
