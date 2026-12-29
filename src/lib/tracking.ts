import "server-only";
import { createHmac } from "node:crypto";
import { findProduct, type Product } from "@/lib/products";
import { siteUrl } from "@/lib/format";
import { localPath, type Lang } from "@/lib/i18n";
import { MESSAGES } from "@/lib/messages";
import { isLate, SHOP_TIME_ZONE } from "@/lib/ship-date";
import { OPEN_STAGES, type FulfillmentStage, type OrderLine, type StoredOrder } from "@/lib/orders";

/**
 * The tracking token is an HMAC of the Stripe session id. That makes it:
 *  - unguessable (customers can't enumerate other people's orders), and
 *  - computable anywhere on the server, so the success page can show the link
 *    even if the webhook that saves the order hasn't arrived yet.
 * Changing ORDER_LINK_SECRET invalidates every link already sent, so set it once.
 */
function secret(): string {
  const s = process.env.ORDER_LINK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
  if (!s) throw new Error("Set ORDER_LINK_SECRET to generate order tracking links");
  return s;
}

export function trackingToken(sessionId: string): string {
  return createHmac("sha256", secret()).update(`order:${sessionId}`).digest("base64url").slice(0, 32);
}

export function trackingUrl(token: string, lang: Lang): string {
  return `${siteUrl()}${localPath(lang, `/orders/${token}`)}`;
}

export interface StageInfo {
  id: FulfillmentStage;
  title: string;
  /** Completes "Your order is …". */
  headline: string;
  /** Shown under the title once the order reaches this stage. */
  detail: string;
}

export function hasMadeToOrder(catalog: Product[], lines: OrderLine[]): boolean {
  return lines.some((l) => findProduct(catalog, l.productId)?.availability.type === "made-to-order");
}

/** The steps this order goes through: ready-to-ship orders skip "On the hook". */
export function stagesFor(catalog: Product[], order: Pick<StoredOrder, "lines">, lang: Lang = "en"): StageInfo[] {
  const ids: FulfillmentStage[] = hasMadeToOrder(catalog, order.lines)
    ? ["received", "making", "packing", "shipped", "delivered"]
    : ["received", "packing", "shipped", "delivered"];
  return ids.map((id) => stageInfo(id, lang));
}

export function stageInfo(stage: FulfillmentStage, lang: Lang = "en"): StageInfo {
  return { id: stage, ...MESSAGES[lang].stages[stage] };
}

/** The promised ship date. Orders without a stored one: payment date + the longest lead time in the order. */
export function expectedShipBy(catalog: Product[], order: Pick<StoredOrder, "paidAt" | "lines"> & { shipBy?: string | null }): Date | null {
  if (order.shipBy) return new Date(order.shipBy);
  if (!order.paidAt) return null;
  const days = Math.max(
    0,
    ...order.lines.map((l) => {
      const a = findProduct(catalog, l.productId)?.availability;
      if (!a) return 0;
      return a.type === "made-to-order" ? a.maxDays : a.shipsWithinDays;
    }),
  );
  const d = new Date(order.paidAt);
  d.setDate(d.getDate() + days);
  return d;
}

/** When an order has to ship, or null once there's nothing left to make or ship. */
export function shipDeadline(catalog: Product[], order: StoredOrder): { date: Date; late: boolean } | null {
  const date = order.status === "paid" && OPEN_STAGES.includes(order.stage) ? expectedShipBy(catalog, order) : null;
  return date && { date, late: isLate(date) };
}

/** For studio lists: "4 Dec", with the year only when it isn't this one. */
export function formatShortDate(d: Date | string): string {
  const date = new Date(d);
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : "numeric";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year, timeZone: SHOP_TIME_ZONE });
}

export const formatDate = (d: Date | string, lang: Lang = "en") =>
  new Date(d).toLocaleDateString(lang === "el" ? "el-GR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: SHOP_TIME_ZONE });
