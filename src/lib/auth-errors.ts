// Convert raw Supabase auth error messages into friendlier copy.
export type AuthErrorHint = "reset" | "verify" | "signup" | "retry" | "wait" | "network";

export interface AuthErrorInfo {
  title: string;
  description: string;
  hint?: AuthErrorHint;
}

export function authErrorInfo(message?: string | null): AuthErrorInfo {
  if (!message)
    return {
      title: "Something went wrong",
      description: "We couldn't complete that request. Please try again.",
      hint: "retry",
    };
  const m = message.toLowerCase();

  if (m.includes("invalid login") || m.includes("invalid credentials"))
    return {
      title: "Incorrect email or password",
      description: "Double-check your details, or reset your password if you've forgotten it.",
      hint: "reset",
    };
  if (
    m.includes("invalid refresh token") ||
    m.includes("refresh token not found") ||
    m.includes("refresh_token_not_found")
  )
    return {
      title: "Session expired",
      description: "Your saved session expired. Please sign in again.",
      hint: "retry",
    };
  if (m.includes("email not confirmed"))
    return {
      title: "Verify your email first",
      description: "We sent a confirmation link when you signed up. Check your inbox to finish setting up your account.",
      hint: "verify",
    };
  if (m.includes("user already registered") || m.includes("already been registered"))
    return {
      title: "You already have an account",
      description: "An account with this email exists. Try signing in instead.",
      hint: "signup",
    };
  if (m.includes("password should be at least"))
    return {
      title: "Password is too short",
      description: "Use at least 6 characters.",
    };
  if (m.includes("rate limit") || m.includes("too many"))
    return {
      title: "Too many attempts",
      description: "Please wait a minute before trying again.",
      hint: "wait",
    };
  if (m.includes("network") || m.includes("failed to fetch") || m.includes("fetch"))
    return {
      title: "Connection problem",
      description: "Check your internet connection and try again.",
      hint: "network",
    };
  if (m.includes("unable to validate email") || m.includes("invalid email"))
    return {
      title: "That email doesn't look right",
      description: "Enter a valid email address to continue.",
    };
  if (m.includes("user not found"))
    return {
      title: "No account found",
      description: "We couldn't find an account with that email. Try signing up instead.",
      hint: "signup",
    };
  if (m.includes("cancel") || m.includes("popup closed") || m.includes("access_denied"))
    return {
      title: "Sign-in cancelled",
      description: "You closed the sign-in window before finishing. Try again when you're ready.",
      hint: "retry",
    };
  return {
    title: "Sign-in failed",
    description: message,
    hint: "retry",
  };
}

// Backwards-compatible one-liner for legacy callers.
export function friendlyAuthError(message?: string | null): string {
  return authErrorInfo(message).description;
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
