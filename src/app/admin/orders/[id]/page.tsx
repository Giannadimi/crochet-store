import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { orders } from "@/lib/orders";
import { formatPrice } from "@/lib/format";
import { getColor, getProductById, getSize } from "@/lib/products";
import { expectedShipBy, formatDate, stageInfo, stagesFor } from "@/lib/tracking";
import { updateOrderAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;
type Search = Promise<{ saved?: string; emailed?: string; error?: string }>;

const ERRORS: Record<string, string> = {
  invalid: "Something was wrong with that update. Please try again.",
  url: "The tracking link must be a full web address starting with https://",
  notpaid: "Only paid orders can be updated.",
};

export default async function AdminOrderPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  await requireAdmin();
  const { id } = await params;
  const q = await searchParams;
  const order = await orders().getOrder(decodeURIComponent(id));
  if (!order) notFound();

  const stages = stagesFor(order);
  const shipBy = expectedShipBy(order);
  const address = order.shippingAddress;
  const paid = order.status === "paid";

  return (
    <div>
      <Link href="/admin/orders" className="text-sm text-ink-soft hover:text-ink">← All orders</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-magenta-deep">Order {order.sessionId.slice(-8).toUpperCase()}</p>
          <h1 className="mt-2 font-display text-4xl">{order.customerName ?? "Customer"}</h1>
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

      {q.saved && (
        <p role="status" className="mt-6 rounded-2xl border border-green/30 bg-green/10 p-4 text-sm text-green-dark">
          Saved.{q.emailed ? " The customer has been emailed." : ""}
        </p>
      )}
      {q.error && ERRORS[q.error] && (
        <p role="alert" className="mt-6 rounded-2xl border border-pink bg-pink/20 p-4 text-sm">{ERRORS[q.error]}</p>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-[1.2fr_1fr]">
        {/* Update form */}
        <section className="rounded-3xl border border-oat bg-white p-6">
          <h2 className="font-display text-2xl">Update progress</h2>
          {!paid ? (
            <p className="mt-3 text-sm text-ink-soft">This order is awaiting payment. You can update it once it&apos;s paid.</p>
          ) : (
            <form action={updateOrderAction} className="mt-5 space-y-5">
              <input type="hidden" name="sessionId" value={order.sessionId} />
              <fieldset>
                <legend className="text-sm font-medium">Stage</legend>
                <div className="mt-2 grid gap-2">
                  {stages.map((s) => (
                    <label key={s.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-oat p-3 has-[:checked]:border-accent has-[:checked]:bg-lavender/10">
                      <input type="radio" name="stage" value={s.id} defaultChecked={s.id === order.stage} className="mt-1 accent-[#7a4ff0]" />
                      <span>
                        <span className="block font-medium">{s.title}</span>
                        <span className="block text-xs text-ink-soft">{s.detail}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block">
                <span className="text-sm font-medium">Note to the customer <span className="font-normal text-ink-soft">(optional)</span></span>
                <textarea
                  name="note"
                  rows={3}
                  maxLength={600}
                  placeholder="e.g. Back panel done, starting the sleeves this weekend!"
                  className="mt-1 w-full rounded-xl border border-oat-dark px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium">Carrier tracking link <span className="font-normal text-ink-soft">(when shipped)</span></span>
                <input
                  name="trackingUrl"
                  type="url"
                  defaultValue={order.trackingUrl ?? ""}
                  placeholder="https://"
                  className="mt-1 w-full rounded-xl border border-oat-dark px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="notify" defaultChecked className="accent-[#7a4ff0]" />
                Email the customer when the stage changes
              </label>
              <button className="btn-primary w-full">Save update</button>
            </form>
          )}
        </section>

        {/* Details */}
        <section className="space-y-6">
          <div className="rounded-3xl border border-oat bg-white p-6">
            <h2 className="eyebrow text-ink-soft">To make</h2>
            <ul className="mt-3 divide-y divide-oat text-sm">
              {order.lines.map((l, i) => {
                const p = getProductById(l.productId);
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
            <h2 className="eyebrow text-ink-soft">Ship to</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed">
              {[order.customerName, address?.line1, address?.line2, [address?.postal_code, address?.city].filter(Boolean).join(" "), address?.state, address?.country]
                .filter(Boolean)
                .join("\n")}
            </p>
            {order.email && <p className="mt-3 text-ink-soft">{order.email}</p>}
          </div>
          <div className="rounded-3xl border border-oat bg-white p-6 text-sm">
            <h2 className="eyebrow text-ink-soft">History</h2>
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
