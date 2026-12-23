import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { OrderStore } from "@/lib/orders";

/**
 * Supabase-backed order store. Uses the service-role key, so it must only ever
 * run on the server. Tables have RLS enabled with no policies, which means the
 * public anon key cannot read or write them.
 * Schema: supabase/migrations/0001_orders.sql
 */
export function supabaseStore(): OrderStore {
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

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
      // `status` is deliberately omitted: new rows get the column default
      // ('pending_payment'); existing rows keep their status.
      const { error } = await db.from("orders").upsert(
        {
          session_id: d.sessionId,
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
      // Single conditional UPDATE = atomic; only one concurrent caller gets a row back.
      const { data, error } = await db
        .from("orders")
        .update({ status: to, updated_at: new Date().toISOString() })
        .eq("session_id", sessionId)
        .neq("status", to)
        .neq("status", "paid")
        .select("session_id");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
  };
}
