"use server";

import { redirect } from "next/navigation";
import { requireSignedIn, startSession } from "@/lib/admin-auth";
import { checkNewPassword } from "@/lib/staff-input";
import { hashPassword, staffStore, verifyPassword } from "@/lib/staff-store";

export async function changePasswordAction(_prev: { error: string } | undefined, form: FormData): Promise<{ error: string }> {
  const staff = await requireSignedIn("/admin/account");
  const current = String(form.get("current") ?? "").slice(0, 1000);
  const password = String(form.get("password") ?? "");

  const row = await staffStore().get(staff.id);
  if (!row || !(await verifyPassword(current, row.password_hash))) return { error: "Your current password isn't right." };
  const problem = checkNewPassword(password, String(form.get("confirm") ?? ""));
  if (problem) return { error: problem };
  if (password === current) return { error: "Choose a password that's different from the current one." };

  try {
    const updated = await staffStore().update(staff.id, {
      password_hash: await hashPassword(password),
      must_change_password: false,
    });
    if (!updated) return { error: "This account no longer exists." };
    // The old session stopped working with the old password, so start a new one here.
    await startSession(updated);
  } catch (err) {
    console.error("[admin] password change failed", err);
    return { error: "The password couldn't be changed. Please try again." };
  }
  redirect("/admin/account?saved=1");
}
