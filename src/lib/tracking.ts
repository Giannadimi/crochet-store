import "server-only";
import { createHmac } from "node:crypto";
import { findProduct, type Product } from "@/lib/products";
import { siteUrl } from "@/lib/format";
import type { FulfillmentStage, OrderLine, StoredOrder } from "@/lib/orders";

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

export function trackingUrl(token: string): string {
  return `${siteUrl()}/orders/${token}`;
}

export interface StageInfo {
  id: FulfillmentStage;
  title: string;
  /** Completes "Your order is …". */
  headline: string;
  /** Shown under the title once the order reaches this stage. */
  detail: string;
}

const ALL: Record<FulfillmentStage, StageInfo> = {
  received: { id: "received", title: "Order received", headline: "in the queue", detail: "Payment confirmed. Your order is in the queue." },
  making: { id: "making", title: "On the hook", headline: "on the hook", detail: "Your piece is being crocheted by hand, stitch by stitch." },
  packing: { id: "packing", title: "Finishing & packing", headline: "being finished and packed", detail: "Final checks, a gentle steam, then wrapped with care." },
  shipped: { id: "shipped", title: "Shipped", headline: "on its way", detail: "On its way to you by tracked post." },
  delivered: { id: "delivered", title: "Delivered", headline: "delivered", detail: "Enjoy it, and tag @jasmine.crochet.gr when you wear it!" },
};

export function hasMadeToOrder(catalog: Product[], lines: OrderLine[]): boolean {
  return lines.some((l) => findProduct(catalog, l.productId)?.availability.type === "made-to-order");
}

/** The steps this order goes through: ready-to-ship orders skip "On the hook". */
export function stagesFor(catalog: Product[], order: Pick<StoredOrder, "lines">): StageInfo[] {
  const ids: FulfillmentStage[] = hasMadeToOrder(catalog, order.lines)
    ? ["received", "making", "packing", "shipped", "delivered"]
    : ["received", "packing", "shipped", "delivered"];
  return ids.map((id) => ALL[id]);
}

export function stageInfo(stage: FulfillmentStage): StageInfo {
  return ALL[stage];
}

/** Latest expected ship date: payment date + the longest lead time in the order. */
export function expectedShipBy(catalog: Product[], order: Pick<StoredOrder, "paidAt" | "lines">): Date | null {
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

export const formatDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
