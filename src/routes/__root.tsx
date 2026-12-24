import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "sonner";
import { EventReminderScheduler } from "@/components/EventReminderScheduler";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "GitFit — Start Your Journey" },
      { name: "description", content: "Join thousands of coders gamifying their daily practice with GitFit." },
      { name: "author", content: "GitFit" },
      { property: "og:title", content: "GitFit — Start Your Journey" },
      { property: "og:description", content: "Join thousands of coders gamifying their daily practice with GitFit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "GitFit — Start Your Journey" },
      { name: "twitter:description", content: "Join thousands of coders gamifying their daily practice with GitFit." },
      { property: "og:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/eW655PIlMfc8sxsZzMPBM8NDEZr1/social-images/social-1783624246127-unnamed_(1).webp" },
      { name: "twitter:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/eW655PIlMfc8sxsZzMPBM8NDEZr1/social-images/social-1783624246127-unnamed_(1).webp" },
    ],
    links: [
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", type: "image/png", href: "/gitfit-logo.png?v=2" },
      { rel: "apple-touch-icon", href: "/gitfit-logo.png?v=2" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800;900&family=Inter:wght@400;500;600;700&display=swap",
      },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    let removeCapacitorListener: (() => void) | undefined;
    (async () => {
      const [{ supabase }, { completeAuthFromCallback, extractAuthCallbackParams }, { getSafeClientSession }] =
        await Promise.all([
          import("@/integrations/supabase/client"),
          import("@/lib/auth-callback"),
          import("@/lib/auth-session"),
        ]);
      if (cancelled) return;
      void getSafeClientSession();
      const { data: sub } = supabase.auth.onAuthStateChange((event) => {
        if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
        if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
          queryClient.clear();
        } else {
          queryClient.invalidateQueries();
        }
        router.invalidate();
      });
      (window as unknown as { __supaSub?: { unsubscribe: () => void } }).__supaSub = sub.subscription;

      const isCapacitor = Boolean((window as { Capacitor?: unknown }).Capacitor);
      if (isCapacitor) {
        try {
          const { App } = await import("@capacitor/app");
          if (cancelled) return;
          const listener = await App.addListener("appUrlOpen", async ({ url }) => {
            if (!url) return;
            const params = extractAuthCallbackParams(url);
            if (params.code || params.accessToken || params.error) {
              const result = await completeAuthFromCallback(params);
              if (result.signedIn) {
                queryClient.clear();
                void router.navigate({ to: "/dashboard", replace: true });
              }
            }
          });
          removeCapacitorListener = () => {
            void listener.remove();
          };
        } catch {
          // Ignore if Capacitor App bridge is unavailable
        }
      }
    })();
    return () => {
      cancelled = true;
      removeCapacitorListener?.();
      const w = window as unknown as { __supaSub?: { unsubscribe: () => void } };
      w.__supaSub?.unsubscribe();
      w.__supaSub = undefined;
    };
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <EventReminderScheduler />
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}

