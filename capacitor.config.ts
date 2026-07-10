import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.gitfits",
  appName: "GitFit",
  webDir: ".output/public",
  server: {
    // TanStack Start is SSR - must load from a hosted server.
    url: "https://gitfits.app",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
