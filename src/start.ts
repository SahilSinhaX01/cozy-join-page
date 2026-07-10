function getSafeRedirectUrl(path: string) {
  if (typeof window !== "undefined") {
    const origin = window.location.origin;
    if (origin.startsWith("http://") || origin.startsWith("https://")) {
      return origin + path;
    }
  }
  return "http://localhost" + path;
}

if (typeof window !== "undefined") {
  // Listen to deep links inside Capacitor
  if ((window as any).Capacitor) {
    import("@capacitor/app").then(({ App }) => {
      App.addListener("appUrlOpen", (data) => {
        console.log("App opened with URL:", data.url);
        try {
          let urlStr = data.url;
          if (urlStr.startsWith("gitfits://")) {
            urlStr = urlStr.replace("gitfits://", "http://localhost/");
          }
          const parsedUrl = new URL(urlStr);
          const code = parsedUrl.searchParams.get("code");
          const hash = parsedUrl.hash;

          if (code) {
            import("@/integrations/supabase/client").then(async ({ supabase }) => {
              try {
                const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
                if (!exchangeError) {
                  window.location.replace(getSafeRedirectUrl("/dashboard"));
                }
              } catch (err) {
                console.error("Error exchanging deep-link OAuth code:", err);
              }
            });
          } else if (hash) {
            const params = new URLSearchParams(hash.substring(1));
            const access_token = params.get("access_token");
            const refresh_token = params.get("refresh_token");
            if (access_token && refresh_token) {
              import("@/integrations/supabase/client").then(async ({ supabase }) => {
                const { error } = await supabase.auth.setSession({ access_token, refresh_token });
                if (!error) {
                  window.location.replace(getSafeRedirectUrl("/dashboard"));
                }
              });
            }
          }
        } catch (e) {
          console.error("Error parsed deep link URL:", e);
        }
      });
    });
  }
}

import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [errorMiddleware],
}));
