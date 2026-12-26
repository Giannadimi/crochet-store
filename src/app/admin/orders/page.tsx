import Link from "next/link";
import { requireStaff } from "@/lib/admin-auth";
import { OPEN_STAGES, orders, type OrderFilter, type StoredOrder } from "@/lib/orders";
import { formatPrice } from "@/lib/format";
import { expectedShipBy, formatDate } from "@/lib/tracking";
import { getAllProducts } from "@/lib/catalog";
import type { Product } from "@/lib/products";
import { AdminHeader } from "@/components/AdminHeader";
import { OrderBadge, STAGE_LABELS } from "@/components/OrderBadge";
import { Pager, parsePage } from "@/components/Pager";
import { pickTab, StatusTabs, type StatusTab } from "@/components/StatusTabs";

export const dynamic = "force-dynamic";

const isOpen = (o: StoredOrder) => o.status === "paid" && OPEN_STAGES.includes(o.stage);

function shipByLabel(catalog: Product[], o: StoredOrder): { text: string; late: boolean } | null {
  const shipBy = isOpen(o) ? expectedShipBy(catalog, o) : null;
  if (!shipBy) return null;
  // The whole ship-by day still counts as on time.
  const late = new Date(shipBy).setHours(23, 59, 59, 999) < Date.now();
  return { text: `${formatDate(shipBy)}${late ? " (late)" : ""}`, late };
}

const PAGE_SIZE = 20;

const TABS: (StatusTab & { id: OrderFilter; empty: string })[] = [
  { id: "open", label: "To do", empty: "Nothing to make or ship right now." },
  { id: "received", label: STAGE_LABELS.received, empty: "No new orders." },
  { id: "making", label: STAGE_LABELS.making, empty: "Nothing is being made." },
  { id: "packing", label: STAGE_LABELS.packing, empty: "Nothing to pack." },
  { id: "shipped", label: STAGE_LABELS.shipped, empty: "No parcels on their way." },
  { id: "delivered", label: STAGE_LABELS.delivered, empty: "No delivered orders yet." },
  { id: "unpaid", label: "Unpaid", empty: "No orders are waiting for payment." },
  { id: "all", label: "All", empty: "No orders yet." },
];

type Search = Promise<{ status?: string | string[]; page?: string | string[] }>;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Search }) {
  await requireStaff("orders");
  const q = await searchParams;
  const tab = pickTab(TABS, q.status);
  const [list, catalog] = await Promise.all([orders().pageOrders(tab.id, parsePage(q.page), PAGE_SIZE), getAllProducts()]);

  return (
    <div>
      <AdminHeader title="Orders" />
      <StatusTabs label="Order status" base="/admin/orders" tabs={TABS} current={tab.id} />
      <OrderTable rows={list.orders} catalog={catalog} empty={tab.empty} />
      <Pager label="Orders" page={list.page} total={list.total} size={PAGE_SIZE} href={(p) => `/admin/orders?status=${tab.id}&page=${p}`} />
    </div>
  );
}

const itemCount = (o: StoredOrder) => o.lines.reduce((n, l) => n + l.quantity, 0);

function OrderTable({ rows, catalog, empty }: { catalog: Product[]; rows: StoredOrder[]; empty: string }) {
  return (
    <section>
      {rows.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-oat bg-white px-4 py-12 text-center text-sm text-ink-soft">{empty}</p>
      ) : (
        <>
        {/* Phones: one card per order, so stage and ship-by are visible without scrolling sideways. */}
        <ul className="mt-4 divide-y divide-oat overflow-hidden rounded-2xl border border-oat bg-white text-sm md:hidden">
          {rows.map((o) => {
            const shipBy = shipByLabel(catalog, o);
            return (
              <li key={o.sessionId}>
                <Link href={`/admin/orders/${o.sessionId}`} className="block px-4 py-4 hover:bg-linen">
                  <span className="flex justify-between gap-4">
                    <span className="min-w-0 break-words font-medium">{o.customerName ?? o.email ?? "-"}</span>
                    <span className="shrink-0">{formatPrice(o.amountTotalCents)}</span>
                  </span>
                  <span className="mt-1 block text-xs text-ink-soft">
                    <span className="font-medium text-ink">{o.sessionId.slice(-8).toUpperCase()}</span> · {formatDate(o.createdAt)} ·{" "}
                    {itemCount(o)} {itemCount(o) === 1 ? "item" : "items"}
                  </span>
                  <span className="mt-2 block"><OrderBadge order={o} /></span>
                  {shipBy && (
                    <span className={`mt-1 block ${shipBy.late ? "font-semibold text-magenta-deep" : "text-ink-soft"}`}>Ship by {shipBy.text}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 hidden overflow-x-auto rounded-2xl border border-oat bg-white md:block">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-oat text-xs text-ink-soft">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Items</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Ship by</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-oat">
              {rows.map((o) => {
                const shipBy = shipByLabel(catalog, o);
                return (
                  <tr key={o.sessionId} className="hover:bg-linen">
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${o.sessionId}`} className="font-medium hover:underline">
                        {o.sessionId.slice(-8).toUpperCase()}
                      </Link>
                      <span className="block text-xs text-ink-soft">{formatDate(o.createdAt)}</span>
                    </td>
                    <td className="px-4 py-3">{o.customerName ?? o.email ?? "-"}</td>
                    <td className="px-4 py-3">{itemCount(o)}</td>
                    <td className="px-4 py-3">{formatPrice(o.amountTotalCents)}</td>
                    <td className="px-4 py-3">
                      <OrderBadge order={o} />
                    </td>
                    <td className={`px-4 py-3 ${shipBy?.late ? "font-semibold text-magenta-deep" : ""}`}>
                      {shipBy?.text ?? "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </section>
  );
}
