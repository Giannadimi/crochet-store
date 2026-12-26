import "server-only";
import { createClient } from "@supabase/supabase-js";
import { applyFulfillment, OPEN_STAGES, clampPage, type OrderStore, type StoredOrder } from "@/lib/orders";

/**
 * Supabase-backed order store. Uses the service-role key, so it must only ever
 * run on the server. Tables have RLS enabled with no policies, which means the
 * public anon key cannot read or write them.
 * Schema: supabase/migrations/0001_orders.sql + 0002_order_tracking.sql
 */

interface OrderRow {
  session_id: string;
  tracking_token: string | null;
  status: StoredOrder["status"];
  stage: StoredOrder["stage"];
  stage_history: StoredOrder["stageHistory"] | null;
  tracking_url: string | null;
  paid_at: string | null;
  email: string | null;
  customer_name: string | null;
  amount_total_cents: number;
  amount_shipping_cents: number;
  currency: string;
  shipping_address: StoredOrder["shippingAddress"];
  lines: StoredOrder["lines"];
  created_at: string;
  updated_at: string;
}

function fromRow(r: OrderRow): StoredOrder {
  return {
    sessionId: r.session_id,
    trackingToken: r.tracking_token ?? "",
    status: r.status,
    stage: r.stage ?? "received",
    stageHistory: r.stage_history ?? [],
    trackingUrl: r.tracking_url,
    paidAt: r.paid_at,
    email: r.email,
    customerName: r.customer_name,
    amountTotalCents: r.amount_total_cents,
    amountShippingCents: r.amount_shipping_cents,
    currency: r.currency,
    shippingAddress: r.shipping_address,
    lines: r.lines,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function supabaseStore(): OrderStore {
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  async function getOrder(sessionId: string) {
    const { data, error } = await db.from("orders").select("*").eq("session_id", sessionId).maybeSingle();
    if (error) throw error;
    return data ? fromRow(data as OrderRow) : null;
  }

  return {
    async claimEvent(id, type) {
      const { error } = await db.from("stripe_events").insert({ id, type });
      if (!error) return true;
      if (error.code === "23505") return false; // unique_violation → already processed
      throw error;
    },

    async releaseEvent(id) {
      const { error } = await db.from("stripe_events").delete().eq("id", id);
      if (error) throw error;
    },

    async saveOrder(d) {
      // status / stage are deliberately omitted: new rows get the column defaults,
      // existing rows keep theirs.
      const { error } = await db.from("orders").upsert(
        {
          session_id: d.sessionId,
          tracking_token: d.trackingToken,
          email: d.email,
          customer_name: d.customerName,
          amount_total_cents: d.amountTotalCents,
          amount_shipping_cents: d.amountShippingCents,
          currency: d.currency,
          shipping_address: d.shippingAddress,
          lines: d.lines,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "session_id" },
      );
      if (error) throw error;
    },

    async transitionStatus(sessionId, to) {
      const now = new Date().toISOString();
      const patch: Record<string, unknown> = { status: to, updated_at: now };
      if (to === "paid") {
        patch.paid_at = now;
        patch.stage = "received";
        patch.stage_history = [{ stage: "received", at: now }];
      }
      // Single conditional UPDATE = atomic; only one concurrent caller gets a row back.
      const { data, error } = await db
        .from("orders")
        .update(patch)
        .eq("session_id", sessionId)
        .neq("status", to)
        .neq("status", "paid")
        .select("session_id");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },

    getOrder,

    async getOrderByToken(token) {
      if (!token) return null;
      const { data, error } = await db.from("orders").select("*").eq("tracking_token", token).maybeSingle();
      if (error) throw error;
      return data ? fromRow(data as OrderRow) : null;
    },

    async pageOrders(group, page, size) {
      const query = (head: boolean) => {
        const q = db.from("orders").select("*", { count: "exact", head });
        return group === "open"
          ? q.eq("status", "paid").in("stage", OPEN_STAGES)
          : // Only paid orders ever leave "received", so a finished stage implies paid.
            q.or("status.eq.pending_payment,and(status.eq.paid,stage.in.(shipped,delivered))");
      };
      // Count first: asking for a page past the end is an error in PostgREST.
      const { count, error: countError } = await query(true);
      if (countError) throw countError;
      const total = count ?? 0;
      const p = clampPage(page, total, size);
      const { data, error } = await query(false)
        .order("created_at", { ascending: group === "open" })
        .order("session_id")
        .range((p - 1) * size, p * size - 1);
      if (error) throw error;
      return { orders: (data as OrderRow[]).map(fromRow), page: p, total };
    },

    async updateFulfillment(sessionId, update) {
      // Read-modify-write is fine here: only the maker edits fulfilment, one order at a time.
      const order = await getOrder(sessionId);
      if (!order || order.status !== "paid") return null;
      const result = applyFulfillment(order, update);
      const { error } = await db
        .from("orders")
        .update({
          stage: result.order.stage,
          stage_history: result.order.stageHistory,
          tracking_url: result.order.trackingUrl,
          updated_at: result.order.updatedAt,
        })
        .eq("session_id", sessionId);
      if (error) throw error;
      return result;
    },
  };
}
