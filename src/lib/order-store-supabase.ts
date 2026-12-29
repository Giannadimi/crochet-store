import "server-only";
import { createClient } from "@supabase/supabase-js";
import { applyFulfillment, OPEN_STAGES, byShipDate, clampPage, type OrderCounts, type OrderFilter, type OrderStore, type StoredOrder } from "@/lib/orders";

/**
 * Supabase-backed order store. Uses the service-role key, so it must only ever
 * run on the server. Tables have RLS enabled with no policies, which means the
 * public anon key cannot read or write them.
 * Schema: supabase/migrations/0001_orders.sql, 0002_order_tracking.sql, 0007_orders_at_scale.sql
 */

interface OrderRow {
  session_id: string;
  tracking_token: string | null;
  status: StoredOrder["status"];
  stage: StoredOrder["stage"];
  stage_history: StoredOrder["stageHistory"] | null;
  tracking_url: string | null;
  paid_at: string | null;
  /** Missing until migration 0007 has been run. */
  ship_by?: string | null;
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
    shipBy: r.ship_by ?? null,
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

/** A PostgREST filter for "contains this text", with LIKE wildcards and quotes in the text taken literally. */
export function searchFilter(search: string): string {
  const like = search.replace(/[\\%_]/g, "\\$&");
  const quoted = `"%${like.replace(/[\\"]/g, "\\$&")}%"`;
  return ["customer_name", "email", "session_id"].map((c) => `${c}.ilike.${quoted}`).join(",");
}

/** The database doesn't have ship_by or order_counts() yet. Orders keep working without them. */
function needsMigration(error: { code?: string } | null): boolean {
  const missing = ["42703", "PGRST204", "PGRST202"].includes(error?.code ?? "");
  if (missing) console.warn("[orders] The database is out of date. Run supabase/migrations/0007_orders_at_scale.sql.");
  return missing;
}

export function supabaseStore(): OrderStore {
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const select = (filter: OrderFilter, head: boolean) => {
    const q = db.from("orders").select("*", { count: "exact", head });
    if (filter === "all") return q.neq("status", "payment_failed");
    if (filter === "unpaid") return q.eq("status", "pending_payment");
    return q.eq("status", "paid").in("stage", filter === "open" ? OPEN_STAGES : [filter]);
  };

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

    async transitionStatus(sessionId, to, shipBy = null) {
      const now = new Date().toISOString();
      const patch: Record<string, unknown> = { status: to, updated_at: now };
      if (to === "paid") {
        patch.paid_at = now;
        patch.stage = "received";
        patch.stage_history = [{ stage: "received", at: now }];
      }
      // Single conditional UPDATE = atomic; only one concurrent caller gets a row back.
      const move = (values: Record<string, unknown>) =>
        db.from("orders").update(values).eq("session_id", sessionId).neq("status", to).neq("status", "paid").select("session_id");
      let { data, error } = await move(to === "paid" ? { ...patch, ship_by: shipBy?.toISOString() ?? null } : patch);
      if (needsMigration(error)) ({ data, error } = await move(patch));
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

    async countOrders() {
      const { data, error } = await db.rpc("order_counts");
      if (needsMigration(error)) return null;
      if (error) throw error;
      return data as OrderCounts;
    },

    async pageOrders(filter, page, size, search = "") {
      const query = (head: boolean) => (search ? select(filter, head).or(searchFilter(search)) : select(filter, head));
      const fetchPage = async (p: number) => {
        const range = [(p - 1) * size, p * size - 1] as const;
        const newest = () => query(false).order("created_at", { ascending: byShipDate(filter) }).order("session_id").range(...range);
        if (!byShipDate(filter)) return newest();
        const urgent = await query(false).order("ship_by", { nullsFirst: true }).order("session_id").range(...range);
        return needsMigration(urgent.error) ? newest() : urgent;
      };

      let p = page;
      let result = await fetchPage(p);
      if (result.error?.code === "PGRST103") {
        // Past the end, e.g. an old link: find out which page is the last one.
        const { count, error } = await query(true);
        if (error) throw error;
        p = clampPage(page, count ?? 0, size);
        result = await fetchPage(p);
      }
      if (result.error) throw result.error;
      return { orders: (result.data as OrderRow[]).map(fromRow), page: p, total: result.count ?? 0 };
    },

    async updateFulfillment(sessionId, update) {
      // Only written if nobody changed the order since it was read. If two people save the same
      // order at once, the second is applied on top of the first instead of erasing it.
      for (let attempt = 0; attempt < 5; attempt++) {
        const order = await getOrder(sessionId);
        if (!order || order.status !== "paid") return null;
        const result = applyFulfillment(order, update);
        const { data, error } = await db
          .from("orders")
          .update({
            stage: result.order.stage,
            stage_history: result.order.stageHistory,
            tracking_url: result.order.trackingUrl,
            updated_at: result.order.updatedAt,
          })
          .eq("session_id", sessionId)
          .eq("updated_at", order.updatedAt)
          .select("session_id");
        if (error) throw error;
        if (data.length > 0) return result;
      }
      throw new Error(`Order ${sessionId} kept changing while it was being saved`);
    },
  };
}
