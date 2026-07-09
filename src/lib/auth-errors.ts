// Convert raw Supabase auth error messages into friendlier copy.
export function friendlyAuthError(message?: string | null): string {
  if (!message) return "Something went wrong. Please try again.";
  const m = message.toLowerCase();
  if (m.includes("invalid login") || m.includes("invalid credentials"))
    return "That email and password don't match. Double-check and try again.";
  if (m.includes("email not confirmed"))
    return "Please verify your email first — check your inbox for the link.";
  if (m.includes("user already registered") || m.includes("already been registered"))
    return "An account with this email already exists. Try signing in instead.";
  if (m.includes("password should be at least"))
    return "Password is too short. Use at least 6 characters.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many attempts. Please wait a moment and try again.";
  if (m.includes("network") || m.includes("fetch"))
    return "Network problem. Check your connection and try again.";
  if (m.includes("unable to validate email") || m.includes("invalid email"))
    return "That email address doesn't look right.";
  if (m.includes("user not found"))
    return "We couldn't find an account with that email.";
  return message;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return "Email is required.";
  if (!EMAIL_RE.test(v)) return "Enter a valid email address.";
  return null;
}

export function validatePassword(value: string, { min = 6 } = {}): string | null {
  if (!value) return "Password is required.";
  if (value.length < min) return `Password must be at least ${min} characters.`;
  return null;
}

export function validateFullName(value: string): string | null {
  const v = value.trim();
  if (!v) return "Please enter your name.";
  if (v.length < 2) return "Name must be at least 2 characters.";
  return null;
}
