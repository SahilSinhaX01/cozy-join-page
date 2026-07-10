export function getAuthRedirectUrl() {
  if (typeof window !== "undefined" && (window as any).Capacitor) {
    return "app.lovable.gitfit://signin";
  }
  return `${window.location.origin}/signin`;
}
