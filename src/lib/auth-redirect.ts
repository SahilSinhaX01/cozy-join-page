export function getAuthRedirectUrl() {
  if (typeof window !== "undefined" && (window as any).Capacitor) {
    return "gitfits://signin";
  }
  return `${window.location.origin}/signin`;
}
