import Link from "next/link";
import { requireStaff } from "@/lib/admin-auth";
import { OPEN_STAGES, orders, type StoredOrder } from "@/lib/orders";
import { formatPrice } from "@/lib/format";
import { expectedShipBy, formatDate, stageInfo } from "@/lib/tracking";
import { getAllProducts } from "@/lib/catalog";
import type { Product } from "@/lib/products";
import { AdminHeader } from "@/components/AdminHeader";
import { Pager, parsePage } from "@/components/Pager";

export const dynamic = "force-dynamic";

const isOpen = (o: StoredOrder) => o.status === "paid" && OPEN_STAGES.includes(o.stage);

function shipByLabel(catalog: Product[], o: StoredOrder): { text: string; late: boolean } | null {
  const shipBy = isOpen(o) ? expectedShipBy(catalog, o) : null;
  if (!shipBy) return null;
  const late = shipBy < new Date();
  return { text: `${formatDate(shipBy)}${late ? " (late)" : ""}`, late };
}

const PAGE_SIZE = 20;

type Search = Promise<{ queue?: string | string[]; other?: string | string[] }>;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Search }) {
  const staff = await requireStaff("orders");
  const q = await searchParams;
  const [open, other, catalog] = await Promise.all([
    orders().pageOrders("open", parsePage(q.queue), PAGE_SIZE),
    orders().pageOrders("other", parsePage(q.other), PAGE_SIZE),
    getAllProducts(),
  ]);
  // Each list has its own page number; moving through one keeps the other where it is.
  const href = (queue: number, rest: number, anchor: string) => `/admin/orders?queue=${queue}&other=${rest}#${anchor}`;

  return (
    <div>
      <AdminHeader staff={staff} title="Orders" current="orders" />

      <OrderTable id="queue" title={`To make & ship (${open.total})`} rows={open.orders} catalog={catalog} empty="Nothing in the queue. Time for a coffee ☕" />
      <Pager label="Orders to make and ship" page={open.page} total={open.total} size={PAGE_SIZE} href={(p) => href(p, other.page, "queue")} />

      <OrderTable id="other" title={`Shipped, delivered & awaiting payment (${other.total})`} rows={other.orders} catalog={catalog} empty="No other orders yet." />
      <Pager label="Other orders" page={other.page} total={other.total} size={PAGE_SIZE} href={(p) => href(open.page, p, "other")} />
    </div>
  );
}

const itemCount = (o: StoredOrder) => o.lines.reduce((n, l) => n + l.quantity, 0);

function OrderTable({ id, title, rows, catalog, empty }: { id: string; title: string; catalog: Product[]; rows: StoredOrder[]; empty: string }) {
  return (
    <section id={id} className="mt-10 scroll-mt-24">
      <h2 className="font-display text-2xl">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">{empty}</p>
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
                    <span className="font-medium text-accent">{o.sessionId.slice(-8).toUpperCase()}</span> · {formatDate(o.createdAt)} ·{" "}
                    {itemCount(o)} {itemCount(o) === 1 ? "item" : "items"}
                  </span>
                  <span className="mt-2 block font-medium">{o.status === "paid" ? stageInfo(o.stage).title : "Awaiting payment"}</span>
                  {shipBy && (
                    <span className={`block ${shipBy.late ? "font-semibold text-magenta-deep" : "text-ink-soft"}`}>Ship by {shipBy.text}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 hidden overflow-x-auto rounded-2xl border border-oat bg-white md:block">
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
                const shipBy = shipByLabel(catalog, o);
                return (
                  <tr key={o.sessionId} className="hover:bg-linen">
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${o.sessionId}`} className="font-medium text-accent hover:underline">
                        {o.sessionId.slice(-8).toUpperCase()}
                      </Link>
                      <span className="block text-xs text-ink-soft">{formatDate(o.createdAt)}</span>
                    </td>
                    <td className="px-4 py-3">{o.customerName ?? o.email ?? "-"}</td>
                    <td className="px-4 py-3">{itemCount(o)}</td>
                    <td className="px-4 py-3">{formatPrice(o.amountTotalCents)}</td>
                    <td className="px-4 py-3">
                      {o.status === "paid" ? stageInfo(o.stage).title : <span className="text-ink-soft">Awaiting payment</span>}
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
