export const accents = { Violet: "#5945e9", Blue: "#245ed8", Rose: "#bf376c", Teal: "#087d78" };
export const darkAccents = { Violet: "#b9aaff", Blue: "#83caff", Rose: "#ff99ba", Teal: "#55e6cd" };
export const defaults = {
  dark: false,
  accent: "Violet" as keyof typeof accents,
  glass: false,
  frost: 58,
  motion: true,
  reminders: true,
  awards: true,
  activity: true,
  reports: true,
  competitions: true,
  streaks: true,
  updates: false,
  hackathons: true,
  conferences: false,
  publicProfile: false,
  includeLinks: true,
  includeStats: true,
  includeLocation: false,
  heatmap: true,
  analytics: false,
};
export type Preferences = typeof defaults;
