import type { Metadata } from "next";
import Link from "next/link";
import { orders } from "@/lib/orders";
import { getOrderProducts } from "@/lib/catalog";
import { Rich } from "@/components/Rich";
import { fmt } from "@/lib/i18n";
import { localizeProduct, pageI18n } from "@/lib/messages";
import { findProduct } from "@/lib/products";
import { INSTAGRAM_URL } from "@/lib/brand";
import { expectedShipBy, formatDate, stagesFor } from "@/lib/tracking";

type Params = Promise<{ lang: string; token: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { title: (await pageI18n(params)).m.order.metaTitle, robots: { index: false, follow: false } };
}
export const dynamic = "force-dynamic";

/**
 * Private order tracker. The URL itself is the key (an HMAC of the Stripe
 * session id, see lib/tracking.ts), so it is only shared with the customer.
 */
export default async function OrderTrackerPage({ params }: { params: Params }) {
  const { lang, m, href, price } = await pageI18n(params);
  const { token } = await params;
  const order = /^[A-Za-z0-9_-]{20,64}$/.test(token) ? await orders().getOrderByToken(token) : null;

  if (!order || order.status === "payment_failed") {
    return (
      <div className="mx-auto max-w-lg px-5 py-16 md:py-20 text-center">
        <h1 className="title">{m.order.pendingTitle}</h1>
        <p className="mt-4 text-ink-soft">
          {m.order.pendingText}
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href={href(`/orders/${token}`)} className="btn-primary">{m.order.refresh}</Link>
          <Link href={href("/")} className="btn-secondary">{m.notFound.back}</Link>
        </div>
      </div>
    );
  }

  const catalog = (await getOrderProducts(order)).map((p) => localizeProduct(p, lang));
  const stages = stagesFor(catalog, order, lang);
  // Ready-to-ship orders don't show "making"; if one is set to it, treat it as packing.
  const found = stages.findIndex((s) => s.id === order.stage);
  const currentIndex = found >= 0 ? found : Math.max(0, stages.findIndex((s) => s.id === "packing"));
  const shipBy = expectedShipBy(catalog, order);
  const firstName = order.customerName?.split(" ")[0];
  const reachedAt = (id: string) => order.stageHistory.find((e) => e.stage === id)?.at;
  const notesFor = (id: string) => order.stageHistory.filter((e) => e.stage === id && e.note);
  const awaitingPayment = order.status === "pending_payment";

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:py-14">
      <p className="eyebrow text-magenta-deep">{fmt(m.order.label, { ref: order.sessionId.slice(-8).toUpperCase() })}</p>
      <h1 className="mt-3 title">
        <Rich
          text={firstName ? m.order.headingName : m.order.heading}
          vars={{ name: firstName, status: <em className="text-accent">{awaitingPayment ? m.order.awaitingPayment : stages[currentIndex].headline}</em> }}
        />
      </h1>

      {awaitingPayment ? (
        <p className="mt-5 rounded-2xl border border-butter bg-butter/30 p-4 text-sm">
          {m.order.awaitingText}
        </p>
      ) : (
        shipBy &&
        order.stage !== "shipped" &&
        order.stage !== "delivered" && (
          <p className="mt-3 text-ink-soft">
            <Rich text={m.order.shipBy} vars={{ date: <strong className="text-ink">{formatDate(shipBy, lang)}</strong> }} />
          </p>
        )
      )}

      {/* Timeline */}
      <ol className="mt-10">
        {stages.map((s, i) => {
          const done = !awaitingPayment && i < currentIndex;
          const current = !awaitingPayment && i === currentIndex;
          const at = reachedAt(s.id);
          return (
            <li key={s.id} className="relative flex gap-5 pb-8 last:pb-0">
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
                <p className={`font-semibold ${!done && !current ? "text-ink-soft" : ""}`}>
                  {s.title}
                  {current && <span className="ml-2 align-middle text-xs font-semibold text-magenta-deep">{m.order.now}</span>}
                </p>
                {(done || current) && (
                  <p className="mt-1 text-sm text-ink-soft">
                    {s.detail}
                    {at && <span className="block text-xs">{formatDate(at, lang)}</span>}
                  </p>
                )}
                {notesFor(s.id).map((n) => (
                  <blockquote key={n.at} className="mt-3 rounded-2xl border border-pink/60 bg-pink/15 px-4 py-3 text-sm">
                    “{n.note}”
                    <span className="mt-1 block text-xs text-ink-soft">{fmt(m.order.fromMaker, { date: formatDate(n.at, lang) })}</span>
                  </blockquote>
                ))}
                {s.id === "shipped" && (done || current) && order.trackingUrl && (
                  <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4 px-5 py-2 text-sm">
                    {m.order.trackParcel}
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {/* Items */}
      <section className="mt-10 rounded-3xl border border-oat bg-white p-6">
        <h2 className="eyebrow text-ink-soft">{m.order.items}</h2>
        <ul className="mt-3 divide-y divide-oat">
          {order.lines.map((l, i) => (
            <li key={i} className="flex justify-between gap-4 py-3 text-sm">
              <span>{l.quantity} × {(lang !== "en" && findProduct(catalog, l.productId)?.name) || l.name}</span>
              <span className="shrink-0">{price(l.unitAmountCents * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex justify-between border-t border-oat pt-3 font-medium">
          <span>{m.order.total}</span>
          <span>{price(order.amountTotalCents)}</span>
        </div>
        <p className="mt-4 text-xs text-ink-soft">{fmt(m.order.ordered, { date: formatDate(order.createdAt, lang) })}</p>
      </section>

      <p className="mt-10 text-center text-sm text-ink-soft">
        <Rich
          text={m.order.questions}
          vars={{ instagram: <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-accent">@jasmine.crochet.gr</a> }}
        />
      </p>
    </div>
  );
}
