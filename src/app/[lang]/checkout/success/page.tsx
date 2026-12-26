import type { Metadata } from "next";
import Link from "next/link";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { Rich } from "@/components/Rich";
import { fmt } from "@/lib/i18n";
import { pageI18n } from "@/lib/messages";
import { ClearCartOnMount } from "@/components/ClearCartOnMount";
import { trackingToken } from "@/lib/tracking";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { title: (await pageI18n(params)).m.success.metaTitle, robots: { index: false } };
}
export const dynamic = "force-dynamic";

type Search = Promise<{ session_id?: string | string[] }>;

/**
 * Display-only confirmation. This page is NOT where orders are recorded —
 * customers can close the tab before the redirect lands. Fulfilment happens in
 * /api/webhooks/stripe on `checkout.session.completed`.
 */
export default async function SuccessPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { m, href, price } = await pageI18n(params);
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
      <div className="mx-auto max-w-lg px-5 py-16 md:py-20 text-center">
        <h1 className="title">{m.success.notFoundTitle}</h1>
        <p className="mt-4 text-ink-soft">
          {m.success.notFoundText}
        </p>
        <Link href={href("/")} className="btn-primary mt-8">{m.notFound.back}</Link>
      </div>
    );
  }

  const paid = session.payment_status !== "unpaid";
  const firstName = session.customer_details?.name?.split(" ")[0];

  return (
    <div className="mx-auto max-w-xl px-5 py-10 md:py-14">
      <ClearCartOnMount />
      <p className="eyebrow text-accent">{m.success.label}</p>
      <h1 className="mt-3 title">
        {firstName ? fmt(m.success.titleName, { name: firstName }) : m.success.title}
      </h1>
      <p className="mt-4 text-ink-soft">
        {paid ? m.success.paid : m.success.unpaid}{" "}
        {session.customer_details?.email && (
          <Rich text={m.success.email} vars={{ email: <strong className="text-ink">{session.customer_details.email}</strong> }} />
        )}
      </p>

      <div className="mt-8 rounded-2xl border border-oat bg-cream/60 p-6">
        <ul className="divide-y divide-oat">
          {session.line_items?.data.map((li) => (
            <li key={li.id} className="flex justify-between gap-4 py-3 text-sm">
              <span>
                {li.quantity} × {li.description}
              </span>
              <span className="shrink-0">{price(li.amount_total)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-oat pt-3 text-sm text-ink-soft">
          <span>{m.success.shipping}</span>
          <span>{price(session.total_details?.amount_shipping ?? 0)}</span>
        </div>
        <div className="mt-2 flex justify-between font-semibold">
          <span>{m.success.total}</span>
          <span>{price(session.amount_total ?? 0)}</span>
        </div>
      </div>

      <p className="mt-6 text-sm text-ink-soft">
        {m.success.note}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        {/* Same HMAC token the webhook stores, so the link works as soon as the order is recorded. */}
        <Link href={href(`/orders/${trackingToken(session.id)}`)} className="btn-primary">{m.success.track}</Link>
        <Link href={href("/")} className="btn-secondary">{m.success.continue}</Link>
      </div>
    </div>
  );
}
