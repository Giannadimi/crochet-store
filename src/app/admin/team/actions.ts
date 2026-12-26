"use server";

import { revalidatePath } from "next/cache";
import { normaliseEmail, requireStaff } from "@/lib/admin-auth";
import { isRole, ROLES } from "@/lib/roles";
import { checkPerson } from "@/lib/staff-input";
import { EmailTakenError, hashPassword, staffStore, temporaryPassword } from "@/lib/staff-store";

export interface TeamState {
  /** Changes every time so the forms can remount their fields. */
  attempt: number;
  error?: string;
  notice?: string;
  /** Shown once: only its hash is stored. */
  temporary?: { name: string; email: string; password: string };
  /** What was typed in the add form, so a failed attempt doesn't lose it. */
  values?: { name: string; email: string; role: string };
}

/** Everything the owner can do on the Team page. The pressed button's `intent` says which. */
export async function teamAction(prev: TeamState | undefined, form: FormData): Promise<TeamState> {
  const owner = await requireStaff("team", "/admin/team");
  const attempt = (prev?.attempt ?? 0) + 1;
  try {
    const result = await run(owner.id, form);
    revalidatePath("/admin/team");
    return { attempt, ...result };
  } catch (err) {
    console.error("[admin] team change failed", err);
    return { attempt, error: "That couldn't be saved. Please try again." };
  }
}

async function run(ownerId: string, form: FormData): Promise<Omit<TeamState, "attempt">> {
  const intent = form.get("intent");
  const role = form.get("role");

  if (intent === "add") {
    const person = { name: String(form.get("name") ?? "").trim(), email: normaliseEmail(form.get("email")) };
    const values = { ...person, role: String(role ?? "") };
    const problem = checkPerson(person) ?? (isRole(role) ? null : "Choose a role.");
    if (problem || !isRole(role)) return { error: problem ?? "Choose a role.", values };
    const password = temporaryPassword();
    try {
      await staffStore().add({ ...person, role, password_hash: await hashPassword(password), must_change_password: true });
    } catch (err) {
      if (err instanceof EmailTakenError) return { error: "That email already has an account.", values };
      throw err;
    }
    return { notice: `${person.name} was added.`, temporary: { ...person, password } };
  }

  const id = String(form.get("id") ?? "");
  // Owners can't demote or remove themselves, so the studio always keeps one.
  if (id === ownerId) return { error: "You can't change your own role or remove yourself. Another owner can." };
  const member = (await staffStore().list()).find((s) => s.id === id);
  if (!member) return { error: "That person is no longer on the team." };

  switch (intent) {
    case "role":
      if (!isRole(role)) return { error: "Choose a role." };
      await staffStore().update(id, { role });
      return { notice: `${member.name} now has the ${ROLES[role].label} role.` };
    case "reset": {
      const password = temporaryPassword();
      await staffStore().update(id, { password_hash: await hashPassword(password), must_change_password: true });
      return {
        notice: `${member.name}'s password was reset and they've been signed out.`,
        temporary: { name: member.name, email: member.email, password },
      };
    }
    case "remove":
      await staffStore().remove(id);
      return { notice: `${member.name} was removed and can no longer sign in.` };
    default:
      return { error: "Something was wrong with that change. Please try again." };
  }
}
