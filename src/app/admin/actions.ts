"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPasswordAndSignIn, requireAdmin, safeReturnPath, signOut } from "@/lib/admin-auth";
import { FULFILLMENT_STAGES, orders, type FulfillmentStage } from "@/lib/orders";
import { sendStageUpdate, type StageEmailResult } from "@/lib/email";

export async function loginAction(_prev: { error?: string } | undefined, form: FormData) {
  // Small fixed delay slows down password guessing.
  await new Promise((r) => setTimeout(r, 600));
  const ok = await checkPasswordAndSignIn(String(form.get("password") ?? ""));
  if (!ok) return { error: "That password isn't right." };
  redirect(safeReturnPath(form.get("next")));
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
  await requireAdmin(orderPath);

  const stage = String(form.get("stage") ?? "") as FulfillmentStage;
  const note = String(form.get("note") ?? "").slice(0, 600);
  const rawUrl = String(form.get("trackingUrl") ?? "").trim();
  const notify = form.get("notify") === "on";
  const fail = (error: string): UpdateOrderState => ({
    error,
    attempt: (prev?.attempt ?? 0) + 1,
    values: { stage, note, trackingUrl: rawUrl, notify },
  });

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
