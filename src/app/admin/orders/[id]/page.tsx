import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin-auth";
import { orders } from "@/lib/orders";
import { formatPrice } from "@/lib/format";
import { getAllProducts } from "@/lib/catalog";
import { findProduct, getColor, getSize } from "@/lib/products";
import { expectedShipBy, formatDate, stageInfo, stagesFor } from "@/lib/tracking";
import { OrderBadge } from "@/components/OrderBadge";
import { UpdateOrderForm } from "./UpdateOrderForm";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;
type Search = Promise<{ saved?: string }>;

const SAVED: Record<string, { text: string; warning: boolean }> = {
  sent: { text: "Saved. The customer has been emailed.", warning: false },
  off: { text: "Saved. No email was sent.", warning: false },
  "same-stage": { text: "Saved. No email was sent because the stage didn't change.", warning: false },
  "no-template": { text: "Saved. No email was sent: there isn't one for this stage.", warning: false },
  "no-address": { text: "Saved, but the customer was not emailed: this order has no email address.", warning: true },
  "not-configured": { text: "Saved, but the customer was not emailed: email isn't set up yet.", warning: true },
  failed: { text: "Saved, but the email to the customer failed. You may want to write to them yourself.", warning: true },
};

export default async function AdminOrderPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { id } = await params;
  await requireStaff("orders", `/admin/orders/${encodeURIComponent(decodeURIComponent(id))}`);
  const { saved } = await searchParams;
  const order = await orders().getOrder(decodeURIComponent(id));
  if (!order) notFound();

  const catalog = await getAllProducts();
  const stages = stagesFor(catalog, order);
  const shipBy = expectedShipBy(catalog, order);
  const address = order.shippingAddress;
  const paid = order.status === "paid";

  return (
    <div>
      <Link href="/admin/orders" className="text-sm text-ink-soft hover:text-ink">← All orders</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-soft">Order {order.sessionId.slice(-8).toUpperCase()}</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-4xl">{order.customerName ?? "Customer"}</h1>
            <OrderBadge order={order} />
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            {formatDate(order.createdAt)} · {formatPrice(order.amountTotalCents)}
            {shipBy && ` · ship by ${formatDate(shipBy)}`}
          </p>
        </div>
        {order.trackingToken && (
          <Link href={`/orders/${order.trackingToken}`} target="_blank" className="btn-secondary px-4 py-2 text-sm">
            View customer page ↗
          </Link>
        )}
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-[1.2fr_1fr]">
        {/* Update form */}
        <section className="rounded-3xl border border-oat bg-white p-6">
          <h2 className="font-display text-2xl">Update progress</h2>
          {!paid ? (
            <p className="mt-3 text-sm text-ink-soft">This order is awaiting payment. You can update it once it&apos;s paid.</p>
          ) : (
            <UpdateOrderForm
              key={order.updatedAt}
              sessionId={order.sessionId}
              stage={order.stage}
              trackingUrl={order.trackingUrl ?? ""}
              stages={stages}
              notice={(saved && SAVED[saved]) || null}
            />
          )}
        </section>

        {/* Details */}
        <section className="space-y-6">
          <div className="rounded-3xl border border-oat bg-white p-6">
            <h2 className="eyebrow">To make</h2>
            <ul className="mt-3 divide-y divide-oat text-sm">
              {order.lines.map((l, i) => {
                const p = findProduct(catalog, l.productId);
                const color = p && getColor(p, l.colorId);
                const size = p && getSize(p, l.sizeId);
                return (
                  <li key={i} className="py-3">
                    <p className="font-medium">{l.quantity} × {p?.name ?? l.name}</p>
                    <p className="text-ink-soft">
                      {[color?.name ?? l.colorId, size && size.id !== "one-size" ? size.label : null].filter(Boolean).join(" · ")}
                      {p?.availability.type === "made-to-order" && ` · made to order (${p.availability.minDays}–${p.availability.maxDays} days)`}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="rounded-3xl border border-oat bg-white p-6 text-sm">
            <h2 className="eyebrow">Ship to</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed">
              {[order.customerName, address?.line1, address?.line2, [address?.postal_code, address?.city].filter(Boolean).join(" "), address?.state, address?.country]
                .filter(Boolean)
                .join("\n")}
            </p>
            {order.email && <p className="mt-3 text-ink-soft">{order.email}</p>}
          </div>
          <div className="rounded-3xl border border-oat bg-white p-6 text-sm">
            <h2 className="eyebrow">History</h2>
            <ol className="mt-3 space-y-2">
              {order.stageHistory.length === 0 && <li className="text-ink-soft">No updates yet.</li>}
              {order.stageHistory.map((e) => (
                <li key={e.at}>
                  <span className="font-medium">{stageInfo(e.stage).title}</span>{" "}
                  <span className="text-ink-soft">· {formatDate(e.at)}</span>
                  {e.note && <span className="block text-ink-soft">“{e.note}”</span>}
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}
