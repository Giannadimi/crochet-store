import type { Metadata } from "next";
import Link from "next/link";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { formatPrice } from "@/lib/format";
import { ClearCartOnMount } from "@/components/ClearCartOnMount";
import { trackingToken } from "@/lib/tracking";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };
export const dynamic = "force-dynamic";

type Search = Promise<{ session_id?: string | string[] }>;

/**
 * Display-only confirmation. This page is NOT where orders are recorded —
 * customers can close the tab before the redirect lands. Fulfilment happens in
 * /api/webhooks/stripe on `checkout.session.completed`.
 */
export default async function SuccessPage({ searchParams }: { searchParams: Search }) {
  const raw = (await searchParams).session_id;
  const sessionId = typeof raw === "string" && raw.startsWith("cs_") ? raw : null;

  let session: Stripe.Checkout.Session | null = null;
  if (sessionId) {
    try {
      session = await getStripe().checkout.sessions.retrieve(sessionId, { expand: ["line_items"] });
    } catch {
      session = null;
    }
  }

  if (!session || session.status !== "complete") {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <h1 className="font-display text-4xl">We couldn&apos;t find that order</h1>
        <p className="mt-4 text-ink-soft">
          If you completed payment, don&apos;t worry — your order is safe and a confirmation email is on its way.
        </p>
        <Link href="/" className="btn-primary mt-8">Back to the shop</Link>
      </div>
    );
  }

  const paid = session.payment_status !== "unpaid";
  const firstName = session.customer_details?.name?.split(" ")[0];

  return (
    <div className="mx-auto max-w-xl px-5 py-20">
      <ClearCartOnMount />
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">Order confirmed</p>
      <h1 className="mt-3 font-display text-4xl leading-tight md:text-5xl">
        Thank you{firstName ? `, ${firstName}` : ""}!
      </h1>
      <p className="mt-4 text-ink-soft">
        {paid
          ? "Your payment went through and your order is in the maker's queue."
          : "Your order is placed — we'll start as soon as your bank transfer clears."}{" "}
        {session.customer_details?.email && (
          <>A confirmation is on its way to <strong className="text-ink">{session.customer_details.email}</strong>.</>
        )}
      </p>

      <div className="mt-10 rounded-2xl border border-oat bg-cream/60 p-6">
        <ul className="divide-y divide-oat">
          {session.line_items?.data.map((li) => (
            <li key={li.id} className="flex justify-between gap-4 py-3 text-sm">
              <span>
                {li.quantity} × {li.description}
              </span>
              <span className="shrink-0">{formatPrice(li.amount_total)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-oat pt-3 text-sm text-ink-soft">
          <span>Shipping</span>
          <span>{formatPrice(session.total_details?.amount_shipping ?? 0)}</span>
        </div>
        <div className="mt-2 flex justify-between text-lg font-medium">
          <span>Total</span>
          <span>{formatPrice(session.amount_total ?? 0)}</span>
        </div>
      </div>

      <p className="mt-6 text-sm text-ink-soft">
        Made-to-order pieces ship once they&apos;re finished. Your order page shows each step, and we&apos;ll email you as it moves along.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        {/* Same HMAC token the webhook stores, so the link works as soon as the order is recorded. */}
        <Link href={`/orders/${trackingToken(session.id)}`} className="btn-primary">Track your order</Link>
        <Link href="/" className="btn-secondary">Continue shopping</Link>
      </div>
    </div>
  );
}
