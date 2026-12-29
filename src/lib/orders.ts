import "server-only";
import { fileStore } from "@/lib/order-store-file";
import { supabaseStore } from "@/lib/order-store-supabase";

/**
 * Order persistence used by the Stripe webhook, the customer tracker and the admin page.
 *
 * - Production: Supabase (set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY and run the SQL
 *   files in supabase/migrations/ in order).
 * - Local dev fallback: a JSON file in .data/. NOT suitable for serverless
 *   hosting like Vercel, whose filesystem is ephemeral and per-instance.
 */

/** Payment state, driven only by Stripe webhooks. */
export type OrderStatus = "pending_payment" | "paid" | "payment_failed";

/**
 * Making/delivery progress, moved by the maker from /admin.
 * Orders with no made-to-order pieces skip "making".
 */
export type FulfillmentStage = "received" | "making" | "packing" | "shipped" | "delivered";
export const FULFILLMENT_STAGES: FulfillmentStage[] = ["received", "making", "packing", "shipped", "delivered"];
/** Stages where the maker still has something to do. */
export const OPEN_STAGES: FulfillmentStage[] = ["received", "making", "packing"];

export interface StageEvent {
  stage: FulfillmentStage;
  at: string; // ISO timestamp
  /** Optional message to the customer, e.g. "Second sleeve done!" */
  note?: string;
}

export interface OrderLine {
  productId: string;
  colorId: string;
  sizeId: string;
  name: string;
  quantity: number;
  unitAmountCents: number;
}

export interface OrderDetails {
  sessionId: string;
  /** Unguessable id used in the customer's private tracking link (see lib/tracking.ts). */
  trackingToken: string;
  email: string | null;
  customerName: string | null;
  amountTotalCents: number;
  amountShippingCents: number;
  currency: string;
  shippingAddress: Record<string, string | null> | null;
  lines: OrderLine[];
}

export interface StoredOrder extends OrderDetails {
  status: OrderStatus;
  stage: FulfillmentStage;
  stageHistory: StageEvent[];
  /** Carrier tracking link, added when the parcel ships. */
  trackingUrl: string | null;
  paidAt: string | null;
  /** The ship date promised when they paid. Null on orders from before it was stored. */
  shipBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FulfillmentUpdate {
  stage: FulfillmentStage;
  note?: string;
  trackingUrl?: string | null;
}

/**
 * Which orders to list. "open": paid and still to be made or shipped. "unpaid": awaiting payment.
 * A stage: paid orders at that stage. "all": everything except failed payments.
 */
export type OrderFilter = "open" | "unpaid" | "all" | FulfillmentStage;

/** Work still to do is listed by ship-by date, everything else newest first. */
export const byShipDate = (filter: OrderFilter) =>
  filter === "open" || (OPEN_STAGES as OrderFilter[]).includes(filter);

export interface OrderPage {
  orders: StoredOrder[];
  /** The page actually returned, starting at 1. */
  page: number;
  total: number;
}

/** `late`: still to do and past the ship-by date. */
export type OrderCounts = Record<"open" | "received" | "making" | "packing" | "unpaid" | "late", number>;

/** Keep a requested page inside 1..last. */
export const clampPage = (page: number, total: number, size: number) =>
  Math.min(Math.max(1, page), Math.max(1, Math.ceil(total / size)));

export interface OrderStore {
  /** Atomic insert-if-absent. Returns true if this caller claimed the event. */
  claimEvent(eventId: string, type: string): Promise<boolean>;
  /** Undo a claim after a processing failure so Stripe's retry is processed. */
  releaseEvent(eventId: string): Promise<void>;
  /** Create the order (status pending_payment) or refresh its details. Never changes status or stage. */
  saveOrder(details: OrderDetails): Promise<void>;
  /**
   * Atomically move an order to `to`. Returns true only for the caller that
   * performed the transition, so use it to gate one-time side effects.
   * A paid order is never moved back to another status. Moving to "paid" sets
   * paidAt and shipBy, and records the first "received" stage event.
   */
  transitionStatus(sessionId: string, to: OrderStatus, shipBy?: Date | null): Promise<boolean>;

  getOrder(sessionId: string): Promise<StoredOrder | null>;
  getOrderByToken(token: string): Promise<StoredOrder | null>;
  /**
   * One page of the orders matching `filter`, in the order given by byShipDate.
   * A page past the end returns the last page. `search` narrows it to orders whose customer
   * name, email or order number contains that text.
   */
  pageOrders(filter: OrderFilter, page: number, size: number, search?: string): Promise<OrderPage>;
  /** How many orders still need something, for the tabs. Null if the database can't say yet. */
  countOrders(): Promise<OrderCounts | null>;
  /**
   * Set the stage (and optional note / tracking link) of a paid order.
   * Appends a history event when the stage changes or a note is given.
   * Returns the updated order and whether the stage actually changed.
   */
  updateFulfillment(
    sessionId: string,
    update: FulfillmentUpdate,
  ): Promise<{ order: StoredOrder; stageChanged: boolean } | null>;
}

/** Shared logic for applying a fulfilment update to an order in memory. */
export function applyFulfillment(order: StoredOrder, update: FulfillmentUpdate, now = new Date().toISOString()) {
  const stageChanged = order.stage !== update.stage;
  const note = update.note?.trim() || undefined;
  const history = [...order.stageHistory];
  if (stageChanged || note) history.push({ stage: update.stage, at: now, ...(note ? { note } : {}) });
  const next: StoredOrder = {
    ...order,
    stage: update.stage,
    stageHistory: history,
    trackingUrl: update.trackingUrl === undefined ? order.trackingUrl : update.trackingUrl || null,
    updatedAt: now,
  };
  return { order: next, stageChanged };
}

function pickStore(): OrderStore {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return supabaseStore();
  if (process.env.VERCEL) {
    console.warn("[orders] Using the JSON file store on Vercel. Orders will not persist. Configure Supabase.");
  }
  return fileStore();
}

let store: OrderStore | null = null;
export function orders(): OrderStore {
  return (store ??= pickStore());
}
