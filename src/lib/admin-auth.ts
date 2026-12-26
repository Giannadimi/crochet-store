import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { can, homePath, type Area, type Role } from "@/lib/roles";
import { staffStore, verifyPassword, type StaffRow } from "@/lib/staff-store";

/**
 * Studio sign-in: each person has their own email, password and role (lib/roles.ts).
 *
 * ADMIN_PASSWORD (long and random) enables /admin. It creates the first owner account and is part
 * of the key that signs sessions; it can't be used to sign in. Changing it signs everyone out.
 */
const COOKIE = "jc_admin";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days

export const adminEnabled = () => (process.env.ADMIN_PASSWORD ?? "").length >= 8;

/** What pages may know about the signed-in person. Leaves out the password hash. */
export interface Staff {
  id: string;
  email: string;
  name: string;
  role: Role;
  mustChangePassword: boolean;
}

/** Constant-time string comparison (hash first so lengths always match). */
function safeEqual(a: string, b: string): boolean {
  const h = (s: string) => createHmac("sha256", "compare").update(s).digest();
  return timingSafeEqual(h(a), h(b));
}

/** Signed with the password hash too, so changing someone's password signs them out everywhere. */
const signature = (staff: StaffRow, expires: string) =>
  createHmac("sha256", `${process.env.ADMIN_PASSWORD}\n${staff.password_hash}`)
    .update(`jasmine-crochet-staff\n${staff.id}\n${expires}`)
    .digest("base64url");

/** The signed-in person, looked up on every request so role changes and removals apply at once. */
export const currentStaff = cache(async (): Promise<Staff | null> => {
  if (!adminEnabled()) return null;
  const match = /^([0-9a-f-]{36})\.(\d{1,12})\.([\w-]+)$/.exec((await cookies()).get(COOKIE)?.value ?? "");
  if (!match) return null;
  const [, id, expires, sig] = match;
  if (Number(expires) * 1000 < Date.now()) return null;
  const row = await staffStore().get(id);
  if (!row || !safeEqual(sig, signature(row, expires))) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role, mustChangePassword: row.must_change_password };
});

/** Where to go after signing in. Only studio pages are allowed, never an outside address. */
export function safeReturnPath(next: unknown): string {
  return typeof next === "string" && /^\/admin\/(?:(?:orders|products)(\/[\w%-]+)?|team|account)$/.test(next) ? next : "/admin";
}

/** Any signed-in person. `returnTo` is opened after signing in. */
export async function requireSignedIn(returnTo?: string): Promise<Staff> {
  return (await currentStaff()) ?? redirect(returnTo ? `/admin/login?next=${encodeURIComponent(returnTo)}` : "/admin/login");
}

/** Use at the top of every studio page and action. People without access go to a page they can use. */
export async function requireStaff(area: Area, returnTo?: string): Promise<Staff> {
  const staff = await requireSignedIn(returnTo);
  if (staff.mustChangePassword) redirect("/admin/account");
  if (!can(staff.role, area)) redirect(homePath(staff.role));
  return staff;
}

/** Like requireStaff, for actions that report a problem instead of leaving the page. */
export async function hasAccess(area: Area): Promise<boolean> {
  const staff = await currentStaff();
  return !!staff && !staff.mustChangePassword && can(staff.role, area);
}

/** True until there is an owner, which opens the "create the owner account" form. */
export const needsOwner = async () => !(await staffStore().list()).some((s) => s.role === "owner");

export const isSetupPassword = (password: string) => adminEnabled() && safeEqual(password, process.env.ADMIN_PASSWORD!);

export const normaliseEmail = (value: unknown) => String(value ?? "").trim().toLowerCase();

export async function checkPasswordAndSignIn(email: string, password: string): Promise<boolean> {
  if (!adminEnabled()) return false;
  const row = await staffStore().getByEmail(email);
  if (!(await verifyPassword(password, row?.password_hash ?? null)) || !row) return false;
  await startSession(row);
  return true;
}

export async function startSession(row: StaffRow): Promise<void> {
  const expires = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  (await cookies()).set(COOKIE, `${row.id}.${expires}.${signature(row, expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // "lax" so links from the new-order email open signed in; cross-site POSTs still don't get the cookie.
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function signOut(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
