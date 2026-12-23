import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { orders, type StoredOrder } from "@/lib/orders";
import { formatPrice } from "@/lib/format";
import { expectedShipBy, formatDate, stageInfo } from "@/lib/tracking";
import { logoutAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

const OPEN: StoredOrder["stage"][] = ["received", "making", "packing"];

export default async function AdminOrdersPage() {
  await requireAdmin();
  const all = await orders().listOrders(200);
  const open = all.filter((o) => o.status === "paid" && OPEN.includes(o.stage));
  const rest = all.filter((o) => !open.includes(o));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-magenta-deep">Studio</p>
          <h1 className="mt-2 font-display text-4xl">Orders</h1>
        </div>
        <form action={logoutAction}>
          <button className="btn-secondary px-4 py-2 text-sm">Sign out</button>
        </form>
      </div>

      <OrderTable title={`To make & ship (${open.length})`} rows={open} empty="Nothing in the queue. Time for a coffee ☕" />
      <OrderTable title="Shipped, delivered & awaiting payment" rows={rest} empty="No other orders yet." />
    </div>
  );
}

function OrderTable({ title, rows, empty }: { title: string; rows: StoredOrder[]; empty: string }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">{empty}</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-oat bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-oat text-xs uppercase tracking-wider text-ink-soft">
              <tr>
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Items</th>
                <th className="px-4 py-3 font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Stage</th>
                <th className="px-4 py-3 font-semibold">Ship by</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-oat">
              {rows.map((o) => {
                const shipBy = expectedShipBy(o);
                const late = shipBy && OPEN.includes(o.stage) && shipBy < new Date();
                return (
                  <tr key={o.sessionId} className="hover:bg-linen">
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${o.sessionId}`} className="font-medium text-accent hover:underline">
                        {o.sessionId.slice(-8).toUpperCase()}
                      </Link>
                      <span className="block text-xs text-ink-soft">{formatDate(o.createdAt)}</span>
                    </td>
                    <td className="px-4 py-3">{o.customerName ?? o.email ?? "-"}</td>
                    <td className="px-4 py-3">{o.lines.reduce((n, l) => n + l.quantity, 0)}</td>
                    <td className="px-4 py-3">{formatPrice(o.amountTotalCents)}</td>
                    <td className="px-4 py-3">
                      {o.status === "paid" ? stageInfo(o.stage).title : <span className="text-ink-soft">Awaiting payment</span>}
                    </td>
                    <td className={`px-4 py-3 ${late ? "font-semibold text-magenta-deep" : ""}`}>
                      {shipBy && OPEN.includes(o.stage) ? `${formatDate(shipBy)}${late ? " (late)" : ""}` : "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
