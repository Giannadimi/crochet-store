import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin-auth";
import { FULFILLMENT_STAGES, OPEN_STAGES, orders } from "@/lib/orders";
import { formatPrice } from "@/lib/format";
import { getOrderProducts } from "@/lib/catalog";
import { findProduct, getColor, getSize } from "@/lib/products";
import { expectedShipBy, formatDate, stageInfo, stagesFor } from "@/lib/tracking";
import { CopyButton } from "@/components/CopyButton";
import { OrderBadge, STAGE_LABELS } from "@/components/OrderBadge";
import { ProductPicture } from "@/components/ProductPicture";
import { UpdateOrderForm } from "./UpdateOrderForm";

export const metadata: Metadata = { title: "Order" };
export const dynamic = "force-dynamic";

const countryNames = new Intl.DisplayNames("en", { type: "region" });
/** "GR" → "Greece". Anything that isn't a country code is shown as it is. */
function countryName(code: string): string {
  try {
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
}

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

  const catalog = await getOrderProducts(order);
  // The current stage is always offered, even if the products have since changed to skip it.
  const steps = new Set([...stagesFor(catalog, order).map((s) => s.id), order.stage]);
  const stages = FULFILLMENT_STAGES.filter((id) => steps.has(id)).map((id) => stageInfo(id));
  const paid = order.status === "paid";
  const shipBy = paid && OPEN_STAGES.includes(order.stage) ? expectedShipBy(catalog, order) : null;
  const a = order.shippingAddress;
  const address = a
    ? [order.customerName, a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(" "), a.state, a.country && countryName(a.country)]
        .filter(Boolean)
        .join("\n")
    : "";

  return (
    <div>
      <Link href="/admin/orders" className="text-sm text-ink-soft hover:text-ink">← Orders</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-soft">Order {order.sessionId.slice(-8).toUpperCase()}</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="min-w-0 break-words font-display text-4xl">{order.customerName ?? order.email ?? "Customer"}</h1>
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

      <div className="mt-6 grid items-start gap-6 md:grid-cols-[1.2fr_1fr]">
        {/* Update form */}
        <section className="studio-card">
          <h2 className="font-display text-2xl">Update progress</h2>
          {!paid ? (
            <p className="mt-3 text-sm text-ink-soft">{order.status === "payment_failed"
                ? "The payment didn't go through, so there's nothing to make or ship."
                : "This order is awaiting payment. You can update it once it's paid."}</p>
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
          <div className="studio-card">
            <h2 className="font-display text-2xl">Items</h2>
            <ul className="mt-2 divide-y divide-oat text-sm">
              {order.lines.map((l, i) => {
                const p = findProduct(catalog, l.productId);
                const color = p && getColor(p, l.colorId);
                const size = p && getSize(p, l.sizeId);
                const options = [color?.name ?? l.colorId, size ? (size.id !== "one-size" ? size.label : null) : l.sizeId !== "one-size" && l.sizeId]
                  .filter((v) => v && v !== "unknown")
                  .join(" · ");
                return (
                  <li key={i} className="flex gap-3 py-3">
                    {p && (
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cream">
                        <ProductPicture product={p} color={color ?? p.colors[0]} artClassName="p-1.5" decorative />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-medium">{l.quantity} × {p?.name ?? l.name}</span>
                      {options && (
                        <span className="flex items-center gap-1.5 text-ink-soft">
                          {color && <span aria-hidden className="h-3 w-3 shrink-0 rounded-full border border-black/10" style={{ background: color.hex }} />}
                          {options}
                        </span>
                      )}
                      {p?.availability.type === "made-to-order" && (
                        <span className="block text-ink-soft">Made to order, {p.availability.minDays}–{p.availability.maxDays} days</span>
                      )}
                    </span>
                    <span className="shrink-0 tabular-nums">{formatPrice(l.unitAmountCents * l.quantity)}</span>
                  </li>
                );
              })}
            </ul>
            <dl className="space-y-1 border-t border-oat pt-3 text-sm tabular-nums">
              <div className="flex justify-between text-ink-soft">
                <dt>Shipping</dt>
                <dd>{order.amountShippingCents ? formatPrice(order.amountShippingCents) : "Free"}</dd>
              </div>
              <div className="flex justify-between font-medium">
                <dt>Total</dt>
                <dd>{formatPrice(order.amountTotalCents)}</dd>
              </div>
            </dl>
          </div>
          <div className="studio-card text-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl">Ship to</h2>
              {address && <CopyButton text={address} label="Copy address" />}
            </div>
            <p className="mt-3 whitespace-pre-line break-words leading-relaxed">{address || "No address was collected."}</p>
            {order.email && (
              <a href={`mailto:${order.email}`} className="mt-3 inline-block break-all font-medium text-accent hover:underline">{order.email}</a>
            )}
          </div>
          <div className="studio-card text-sm">
            <h2 className="font-display text-2xl">History</h2>
            <ol className="mt-3 space-y-3">
              {order.stageHistory.length === 0 && <li className="text-ink-soft">No updates yet.</li>}
              {[...order.stageHistory].reverse().map((e, i) => (
                <li key={`${e.at}-${i}`}>
                  <span className="flex justify-between gap-3">
                    <span className="font-medium">{STAGE_LABELS[e.stage]}</span>
                    <span className="text-ink-soft">{formatDate(e.at)}</span>
                  </span>
                  {e.note && <span className="block break-words text-ink-soft">“{e.note}”</span>}
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}
