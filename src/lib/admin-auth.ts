import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Minimal single-user admin login for the maker.
 * Set ADMIN_PASSWORD (long and random) to enable /admin; it is disabled otherwise.
 * The session cookie is an HMAC derived from the password, so changing the
 * password signs everyone out.
 */
const COOKIE = "jc_admin";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days

export const adminEnabled = () => (process.env.ADMIN_PASSWORD ?? "").length >= 8;

function sessionValue(): string {
  return createHmac("sha256", process.env.ADMIN_PASSWORD!).update("jasmine-crochet-admin-session").digest("base64url");
}

/** Constant-time string comparison (hash first so lengths always match). */
function safeEqual(a: string, b: string): boolean {
  const h = (s: string) => createHmac("sha256", "compare").update(s).digest();
  return timingSafeEqual(h(a), h(b));
}

export async function isAdmin(): Promise<boolean> {
  if (!adminEnabled()) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  return !!value && safeEqual(value, sessionValue());
}

/** Use at the top of every admin page and action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function checkPasswordAndSignIn(password: string): Promise<boolean> {
  if (!adminEnabled() || !safeEqual(password, process.env.ADMIN_PASSWORD!)) return false;
  (await cookies()).set(COOKIE, sessionValue(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: MAX_AGE,
  });
  return true;
}

export async function signOut(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
