import "server-only";
import { fileStore } from "@/lib/order-store-file";
import { supabaseStore } from "@/lib/order-store-supabase";

/**
 * Order persistence used by the Stripe webhook.
 *
 * - Production: Supabase (set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY and run
 *   supabase/migrations/0001_orders.sql).
 * - Local dev fallback: a JSON file in .data/ — NOT suitable for serverless
 *   hosting like Vercel, whose filesystem is ephemeral and per-instance.
 */

export type OrderStatus = "pending_payment" | "paid" | "payment_failed";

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
  email: string | null;
  customerName: string | null;
  amountTotalCents: number;
  amountShippingCents: number;
  currency: string;
  shippingAddress: Record<string, string | null> | null;
  lines: OrderLine[];
}

export interface OrderStore {
  /** Atomic insert-if-absent. Returns true if this caller claimed the event. */
  claimEvent(eventId: string, type: string): Promise<boolean>;
  /** Undo a claim after a processing failure so Stripe's retry is processed. */
  releaseEvent(eventId: string): Promise<void>;
  /** Create the order (status pending_payment) or refresh its details. Never changes status. */
  saveOrder(details: OrderDetails): Promise<void>;
  /**
   * Atomically move an order to `to`. Returns true only for the caller that
   * performed the transition — use it to gate one-time side effects.
   * A paid order is never moved back to another status.
   */
  transitionStatus(sessionId: string, to: OrderStatus): Promise<boolean>;
}

function pickStore(): OrderStore {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return supabaseStore();
  if (process.env.VERCEL) {
    console.warn("[orders] Using the JSON file store on Vercel — orders will not persist. Configure Supabase.");
  }
  return fileStore();
}

let store: OrderStore | null = null;
export function orders(): OrderStore {
  return (store ??= pickStore());
}
