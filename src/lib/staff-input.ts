import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/roles";

/** Checks for names, emails and new passwords. Each returns what's wrong, or null if it's fine. */

export function checkPerson({ name, email }: { name: string; email: string }): string | null {
  if (!name || name.length > 80) return "Enter a name (up to 80 characters).";
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address.";
  return null;
}

export function checkNewPassword(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters for the password.`;
  if (password.length > MAX_PASSWORD) return `Use at most ${MAX_PASSWORD} characters for the password.`;
  if (password !== confirm) return "The two passwords don't match.";
  return null;
}
