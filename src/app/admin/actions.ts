"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPasswordAndSignIn, requireAdmin, signOut } from "@/lib/admin-auth";
import { FULFILLMENT_STAGES, orders, type FulfillmentStage } from "@/lib/orders";
import { sendStageUpdate } from "@/lib/email";

export async function loginAction(_prev: { error?: string } | undefined, form: FormData) {
  // Small fixed delay slows down password guessing.
  await new Promise((r) => setTimeout(r, 600));
  const ok = await checkPasswordAndSignIn(String(form.get("password") ?? ""));
  if (!ok) return { error: "That password isn't right." };
  redirect("/admin/orders");
}

export async function logoutAction() {
  await signOut();
  redirect("/admin/login");
}

export async function updateOrderAction(form: FormData) {
  await requireAdmin();

  const sessionId = String(form.get("sessionId") ?? "");
  const stage = String(form.get("stage") ?? "") as FulfillmentStage;
  const note = String(form.get("note") ?? "").slice(0, 600);
  const rawUrl = String(form.get("trackingUrl") ?? "").trim();
  const notify = form.get("notify") === "on";

  if (!sessionId.startsWith("cs_") || !FULFILLMENT_STAGES.includes(stage)) {
    redirect(`/admin/orders/${encodeURIComponent(sessionId)}?error=invalid`);
  }
  // Only allow real web links for carrier tracking.
  let trackingUrl: string | null = null;
  if (rawUrl) {
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
      trackingUrl = u.toString();
    } catch {
      redirect(`/admin/orders/${encodeURIComponent(sessionId)}?error=url`);
    }
  }

  const result = await orders().updateFulfillment(sessionId, { stage, note, trackingUrl });
  if (!result) redirect(`/admin/orders/${encodeURIComponent(sessionId)}?error=notpaid`);

  let emailed = false;
  if (notify && result.stageChanged) {
    try {
      emailed = await sendStageUpdate(result.order);
    } catch (err) {
      console.error(`[admin] stage email failed for ${sessionId}`, err);
    }
  }

  revalidatePath("/admin/orders");
  redirect(`/admin/orders/${encodeURIComponent(sessionId)}?saved=1${emailed ? "&emailed=1" : ""}`);
}
