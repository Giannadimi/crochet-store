import type { Metadata } from "next";
import Link from "next/link";
import { orders } from "@/lib/orders";
import { getAllProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { INSTAGRAM_URL } from "@/lib/brand";
import { expectedShipBy, formatDate, stagesFor } from "@/lib/tracking";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Params = Promise<{ token: string }>;

/**
 * Private order tracker. The URL itself is the key (an HMAC of the Stripe
 * session id, see lib/tracking.ts), so it is only shared with the customer.
 */
export default async function OrderTrackerPage({ params }: { params: Params }) {
  const { token } = await params;
  const order = /^[A-Za-z0-9_-]{20,64}$/.test(token) ? await orders().getOrderByToken(token) : null;

  if (!order || order.status === "payment_failed") {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <h1 className="font-display text-4xl">We&apos;re still confirming this order</h1>
        <p className="mt-4 text-ink-soft">
          If you&apos;ve just paid, give it a minute and refresh. Your order page appears as soon as your payment is
          confirmed. If this keeps happening, reply to your confirmation email and we&apos;ll help.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href={`/orders/${token}`} className="btn-primary">Refresh</Link>
          <Link href="/" className="btn-secondary">Back to the shop</Link>
        </div>
      </div>
    );
  }

  const catalog = await getAllProducts();
  const stages = stagesFor(catalog, order);
  // Ready-to-ship orders don't show "making"; if one is set to it, treat it as packing.
  const found = stages.findIndex((s) => s.id === order.stage);
  const currentIndex = found >= 0 ? found : Math.max(0, stages.findIndex((s) => s.id === "packing"));
  const shipBy = expectedShipBy(catalog, order);
  const firstName = order.customerName?.split(" ")[0];
  const reachedAt = (id: string) => order.stageHistory.find((e) => e.stage === id)?.at;
  const notesFor = (id: string) => order.stageHistory.filter((e) => e.stage === id && e.note);
  const awaitingPayment = order.status === "pending_payment";

  return (
    <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">
      <p className="eyebrow text-magenta-deep">Order {order.sessionId.slice(-8).toUpperCase()}</p>
      <h1 className="mt-3 font-display text-4xl leading-tight md:text-4xl md:text-5xl">
        {firstName ? `${firstName}, your` : "Your"} order is <em className="text-accent">{awaitingPayment ? "awaiting payment" : stages[currentIndex].headline}</em>
      </h1>

      {awaitingPayment ? (
        <p className="mt-5 rounded-2xl border border-butter bg-butter/30 p-4 text-sm">
          We&apos;re waiting for your bank transfer to clear. We&apos;ll start as soon as it does.
        </p>
      ) : (
        shipBy &&
        order.stage !== "shipped" &&
        order.stage !== "delivered" && (
          <p className="mt-4 text-lg text-ink-soft">
            Expected to ship by <strong className="text-ink">{formatDate(shipBy)}</strong>
          </p>
        )
      )}

      {/* Timeline */}
      <ol className="mt-12">
        {stages.map((s, i) => {
          const done = !awaitingPayment && i < currentIndex;
          const current = !awaitingPayment && i === currentIndex;
          const at = reachedAt(s.id);
          return (
            <li key={s.id} className="relative flex gap-5 pb-10 last:pb-0">
              {i < stages.length - 1 && (
                <span
                  aria-hidden
                  className={`absolute left-[15px] top-9 h-[calc(100%-2.25rem)] w-0.5 ${done ? "bg-accent" : "bg-oat-dark"}`}
                />
              )}
              <span
                className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-sm font-semibold ${
                  done
                    ? "border-accent bg-accent text-white"
                    : current
                      ? "border-accent bg-white text-accent ring-4 ring-lavender/25"
                      : "border-oat-dark bg-white text-ink-soft"
                }`}
              >
                {done ? "✓" : i + 1}
              </span>
              <div className="pt-0.5">
                <p className={`font-display text-xl ${!done && !current ? "text-ink-soft" : ""}`}>
                  {s.title}
                  {current && <span className="ml-2 align-middle text-xs font-sans font-semibold uppercase tracking-wider text-magenta-deep">Now</span>}
                </p>
                {(done || current) && (
                  <p className="mt-1 text-sm text-ink-soft">
                    {s.detail}
                    {at && <span className="block text-xs">{formatDate(at)}</span>}
                  </p>
                )}
                {notesFor(s.id).map((n) => (
                  <blockquote key={n.at} className="mt-3 rounded-2xl border border-pink/60 bg-pink/15 px-4 py-3 text-sm">
                    “{n.note}”
                    <span className="mt-1 block text-xs text-ink-soft">From the maker · {formatDate(n.at)}</span>
                  </blockquote>
                ))}
                {s.id === "shipped" && (done || current) && order.trackingUrl && (
                  <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4 px-5 py-2 text-sm">
                    Track the parcel
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {/* Items */}
      <section className="mt-14 rounded-3xl border border-oat bg-white p-6">
        <h2 className="eyebrow text-ink-soft">What you ordered</h2>
        <ul className="mt-3 divide-y divide-oat">
          {order.lines.map((l, i) => (
            <li key={i} className="flex justify-between gap-4 py-3 text-sm">
              <span>{l.quantity} × {l.name}</span>
              <span className="shrink-0">{formatPrice(l.unitAmountCents * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex justify-between border-t border-oat pt-3 font-medium">
          <span>Total</span>
          <span>{formatPrice(order.amountTotalCents)}</span>
        </div>
        <p className="mt-4 text-xs text-ink-soft">Ordered {formatDate(order.createdAt)}. Bookmark this page to check back any time.</p>
      </section>

      <p className="mt-10 text-center text-sm text-ink-soft">
        Questions? Reply to your confirmation email, or say hi on{" "}
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-accent">@jasmine.crochet.gr</a>.
      </p>
    </div>
  );
}
