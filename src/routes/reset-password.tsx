import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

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

function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated. Redirecting…");
    navigate({ to: "/dashboard" });
  }

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background">
      <div className="relative z-10 flex h-full w-full items-center justify-center p-4">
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border-2 border-surface-container bg-surface py-3 pl-12 pr-4 font-body text-base outline-none transition-all placeholder:text-outline-variant focus:border-primary"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 font-display text-lg font-bold text-on-primary transition-transform hover:bg-primary-container active:btn-3d-active disabled:opacity-70"
            >
              {loading ? "Updating…" : "Update password"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
