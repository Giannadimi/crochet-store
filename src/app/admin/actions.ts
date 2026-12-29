"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  checkPasswordAndSignIn,
  isSetupPassword,
  needsOwner,
  normaliseEmail,
  hasAccess,
  safeReturnPath,
  signOut,
  startSession,
} from "@/lib/admin-auth";
import { startLoginTry, TOO_MANY_TRIES } from "@/lib/login-limit";
import { EmailTakenError, hashPassword, staffStore, type StaffRow } from "@/lib/staff-store";
import { checkNewPassword, checkPerson } from "@/lib/staff-input";
import { FULFILLMENT_STAGES, orders, type FulfillmentStage } from "@/lib/orders";
import { sendStageUpdate, type StageEmailResult } from "@/lib/email";

/** Small fixed delay slows down password guessing. */
const pause = () => new Promise((r) => setTimeout(r, 600));

export interface LoginState {
  error: string;
  email: string;
}

export async function loginAction(_prev: LoginState | undefined, form: FormData): Promise<LoginState> {
  await pause();
  const email = normaliseEmail(form.get("email"));
  const attempt = await startLoginTry(email);
  if (!attempt.allowed) return { error: TOO_MANY_TRIES, email };
  const ok = await checkPasswordAndSignIn(email, String(form.get("password") ?? "").slice(0, 1000));
  if (!ok) return { error: "That email and password don't match an account.", email };
  await attempt.clear();
  redirect(safeReturnPath(form.get("next")));
}

export interface SetupState {
  error: string;
  name: string;
  email: string;
}

/** Creates the owner account. Only works with ADMIN_PASSWORD, and only while there is no owner. */
export async function setupAction(_prev: SetupState | undefined, form: FormData): Promise<SetupState> {
  await pause();
  const person = { name: String(form.get("name") ?? "").trim(), email: normaliseEmail(form.get("email")) };
  const password = String(form.get("password") ?? "");
  const fail = (error: string): SetupState => ({ error, ...person });

  const attempt = await startLoginTry("setup");
  if (!attempt.allowed) return fail(TOO_MANY_TRIES);
  if (!isSetupPassword(String(form.get("setupPassword") ?? ""))) return fail("The setup password isn't right.");
  await attempt.clear();
  if (!(await needsOwner())) return fail("The studio already has an owner. Go to the sign-in page.");
  const problem = checkPerson(person) ?? checkNewPassword(password, String(form.get("confirm") ?? ""));
  if (problem) return fail(problem);

  let owner: StaffRow;
  try {
    owner = await staffStore().add({
      ...person,
      role: "owner",
      password_hash: await hashPassword(password),
      must_change_password: false,
    });
  } catch (err) {
    if (err instanceof EmailTakenError) return fail("That email already has an account.");
    console.error("[admin] owner setup failed", err);
    return fail("The account couldn't be created. Please try again.");
  }
  await startSession(owner);
  redirect("/admin");
}

export async function logoutAction() {
  await signOut();
  redirect("/admin/login");
}

export interface UpdateOrderState {
  error: string;
  /** Changes on every failed attempt so the form can remount its fields. */
  attempt: number;
  /** What was typed, so a failed save never loses it. */
  values: { stage: FulfillmentStage; note: string; trackingUrl: string; notify: boolean };
}

export async function updateOrderAction(
  prev: UpdateOrderState | undefined,
  form: FormData,
): Promise<UpdateOrderState | undefined> {
  const sessionId = String(form.get("sessionId") ?? "");
  const orderPath = `/admin/orders/${encodeURIComponent(sessionId)}`;
  const stage = String(form.get("stage") ?? "") as FulfillmentStage;
  const note = String(form.get("note") ?? "").slice(0, 600);
  const rawUrl = String(form.get("trackingUrl") ?? "").trim();
  const notify = form.get("notify") === "on";
  const fail = (error: string): UpdateOrderState => ({
    error,
    attempt: (prev?.attempt ?? 0) + 1,
    values: { stage, note, trackingUrl: rawUrl, notify },
  });

  // An error rather than a redirect, so an expired login doesn't throw away a typed note.
  if (!(await hasAccess("orders"))) {
    return fail("You've been signed out, or your role no longer includes orders. Sign in again in another tab, then come back here and retry.");
  }
  if (!sessionId.startsWith("cs_") || !FULFILLMENT_STAGES.includes(stage)) {
    return fail("Something was wrong with that update. Please try again.");
  }
  // Only allow real web links for carrier tracking.
  let trackingUrl: string | null = null;
  if (rawUrl) {
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
      trackingUrl = u.toString();
    } catch {
      return fail("The tracking link must be a full web address starting with https://");
    }
  }

  let result: Awaited<ReturnType<ReturnType<typeof orders>["updateFulfillment"]>>;
  try {
    result = await orders().updateFulfillment(sessionId, { stage, note, trackingUrl });
  } catch (err) {
    console.error(`[admin] update failed for ${sessionId}`, err);
    return fail("The update couldn't be saved. Please try again.");
  }
  if (!result) return fail("Only paid orders can be updated.");

  let email: StageEmailResult | "failed" | "same-stage" | "off" = "off";
  if (notify && !result.stageChanged) email = "same-stage";
  else if (notify) {
    try {
      email = await sendStageUpdate(result.order);
    } catch (err) {
      console.error(`[admin] stage email failed for ${sessionId}`, err);
      email = "failed";
    }
  }

  revalidatePath("/admin/orders");
  redirect(`${orderPath}?saved=${email}`);
}
