import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/admin-auth";
import { orders, type OrderFilter, type StoredOrder } from "@/lib/orders";
import { formatPrice } from "@/lib/format";
import { formatShortDate, shipDeadline } from "@/lib/tracking";
import { getOrderProducts } from "@/lib/catalog";
import { findProduct, type Product } from "@/lib/products";
import { AdminHeader } from "@/components/AdminHeader";
import { OrderBadge, STAGE_LABELS } from "@/components/OrderBadge";
import { Pager, parsePage } from "@/components/Pager";
import { pickTab, StatusTabs, type StatusTab } from "@/components/StatusTabs";
import { parseSearch, StudioSearch } from "@/components/StudioSearch";

export const metadata: Metadata = { title: "Orders" };
export const dynamic = "force-dynamic";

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

interface Row {
  order: StoredOrder;
  deadline: ReturnType<typeof shipDeadline>;
  /** "Granny Square Pouch +2 more" */
  items: string;
}

function toRow(catalog: Product[], order: StoredOrder): Row {
  const first = order.lines[0];
  const more = order.lines.reduce((n, l) => n + l.quantity, 0) - 1;
  const name = first ? (findProduct(catalog, first.productId)?.name ?? first.name) : "No items";
  return { order, deadline: shipDeadline(catalog, order), items: more > 0 ? `${name} +${more} more` : name };
}

type Param = string | string[] | undefined;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: Param; page?: Param; q?: Param }> }) {
  await requireStaff("orders", "/admin/orders");
  const q = await searchParams;
  // Searching looks through every order, whichever tab was open.
  const search = parseSearch(q.q);
  const tab = pickTab(TABS, q.status);
  const [list, counts] = await Promise.all([
    orders().pageOrders(search ? "all" : tab.id, parsePage(q.page), PAGE_SIZE, search),
    orders().countOrders(),
  ]);
  const catalog = await getOrderProducts(...list.orders);
  // Tabs with work or money still outstanding show how many.
  const tabs = TABS.map((t) => ({ ...t, count: (counts as Partial<Record<OrderFilter, number>> | null)?.[t.id] }));
  const late = !search && tab.id === "open" ? (counts?.late ?? 0) : 0;

  return (
    <div>
      <AdminHeader title="Orders">
        <StudioSearch action="/admin/orders" label="Name, email or order no." value={search} />
      </AdminHeader>
      <StatusTabs label="Order status" base="/admin/orders" tabs={tabs} current={search ? null : tab.id} />
      {search && (
        <p role="status" className="mt-4 text-sm text-ink-soft">
          {list.total} {list.total === 1 ? "order matches" : "orders match"} “{search}”
        </p>
      )}
      {late > 0 && (
        <p className="mt-4 text-sm font-medium text-magenta-deep">
          {late} {late === 1 ? "order is" : "orders are"} past the ship-by date
        </p>
      )}
      <OrderTable rows={list.orders.map((o) => toRow(catalog, o))} empty={search ? "Try part of a name, an email address, or the 8-character order number." : tab.empty} />
      <Pager
        label="Orders"
        page={list.page}
        total={list.total}
        size={PAGE_SIZE}
        href={(p) => `/admin/orders?${new URLSearchParams({ ...(search ? { q: search } : { status: tab.id }), page: String(p) })}`}
      />
    </div>
  );
}

function OrderTable({ rows, empty }: { rows: Row[]; empty: string }) {
  if (rows.length === 0) {
    return <p className="mt-4 rounded-2xl border border-oat bg-white px-4 py-12 text-center text-sm text-ink-soft">{empty}</p>;
  }
  return (
    <>
      {/* Phones: one card per order, so stage and ship-by are visible without scrolling sideways. */}
      <ul className="mt-4 divide-y divide-oat overflow-hidden rounded-2xl border border-oat bg-white text-sm md:hidden">
        {rows.map(({ order: o, deadline, items }) => (
          <li key={o.sessionId}>
            <Link href={`/admin/orders/${o.sessionId}`} className="block px-4 py-3.5 hover:bg-linen">
              <span className="flex justify-between gap-4">
                <span className="min-w-0 break-words font-medium">{o.customerName ?? o.email ?? "-"}</span>
                <span className="shrink-0 tabular-nums">{formatPrice(o.amountTotalCents)}</span>
              </span>
              <span className="mt-0.5 block text-xs text-ink-soft">
                {o.sessionId.slice(-8).toUpperCase()} · {formatShortDate(o.createdAt)}
              </span>
              <span className="mt-1 block break-words text-ink-soft">
                {items}
              </span>
              <span className="mt-2 flex items-center justify-between gap-4">
                <OrderBadge order={o} />
                {deadline && (
                  <span className={deadline.late ? "font-semibold text-magenta-deep" : "text-ink-soft"}>
                    {deadline.late ? "Late, due" : "Ship by"} {formatShortDate(deadline.date)}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4 hidden overflow-hidden rounded-2xl border border-oat bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-oat text-xs text-ink-soft">
            <tr>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Items</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
              <th className="py-3 pl-8 pr-4 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Ship by</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-oat">
            {rows.map(({ order: o, deadline, items }) => (
              // The link in the first cell is stretched over the row, so a click anywhere opens the order.
              <tr key={o.sessionId} className="relative transition hover:bg-linen has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-accent">
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${o.sessionId}`} className="font-medium outline-none after:absolute after:inset-0">
                    {o.sessionId.slice(-8).toUpperCase()}
                  </Link>
                  <span className="block text-xs text-ink-soft">{formatShortDate(o.createdAt)}</span>
                </td>
                <td className="break-words px-4 py-3">{o.customerName ?? o.email ?? "-"}</td>
                <td className="break-words px-4 py-3 text-ink-soft">{items}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatPrice(o.amountTotalCents)}</td>
                <td className="py-3 pl-8 pr-4"><OrderBadge order={o} /></td>
                <td className={`whitespace-nowrap px-4 py-3 ${deadline?.late ? "font-semibold text-magenta-deep" : ""}`}>
                  {deadline ? `${formatShortDate(deadline.date)}${deadline.late ? " (late)" : ""}` : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
