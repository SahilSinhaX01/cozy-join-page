import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.lovable.gitfit",
  appName: "GitFit",
  webDir: ".output/public",
  server: {
    // TanStack Start is SSR - must load from a hosted server.
    // All auth now goes through Supabase directly (no Lovable auth SDK).
    url: "https://cozy-join-page.lovable.app",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
