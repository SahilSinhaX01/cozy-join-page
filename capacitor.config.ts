import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.lovable.gitfit",
  appName: "GitFit",
  webDir: ".output/public",
  server: {
    // Points the Android shell at your published Lovable web app so you don't
    // have to rebuild the APK for every code change. Remove `url` and ship a
    // static bundle inside `webDir` if you want a fully offline APK later.
    url: "https://cozy-join-page.lovable.app",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
