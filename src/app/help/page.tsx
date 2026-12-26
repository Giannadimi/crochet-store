import type { Metadata } from "next";
import { INSTAGRAM_URL } from "@/lib/brand";
import { formatPrice } from "@/lib/format";
import { FLAT_SHIPPING_CENTS, FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/products";

export const metadata: Metadata = {
  title: "Help",
  description: "Shipping, making times, order tracking, payment and yarn care.",
  alternates: { canonical: "/help" },
};

/** The footer links to these ids. Keep the facts in step with src/app/api/checkout/route.ts. */
const TOPICS: { id: string; title: string; body: string[] }[] = [
  {
    id: "shipping",
    title: "Shipping",
    body: [
      `Tracked shipping costs ${formatPrice(FLAT_SHIPPING_CENTS)}, and it's free on orders of ${formatPrice(FREE_SHIPPING_THRESHOLD_CENTS)} or more.`,
      "We ship to the EU, the UK, Switzerland and Norway. Once your order leaves us, delivery takes about 2 to 7 business days.",
    ],
  },
  {
    id: "making-times",
    title: "Making times",
    body: [
      "Ready to ship pieces are already made and leave within a few days.",
      "Made to order pieces are crocheted after you order, in your size and colour. The number of days is shown on each product page.",
      "If you order both together, they ship together when the last piece is finished.",
    ],
  },
  {
    id: "tracking",
    title: "Track your order",
    body: [
      "Your confirmation email has a link to your own order page. It shows how your piece is coming along, and the parcel tracking once it ships.",
    ],
  },
  {
    id: "payment",
    title: "Payment",
    body: ["You pay securely through Stripe. We never see or store your card details."],
  },
  {
    id: "care",
    title: "Yarn care",
    body: [
      "Hand wash gently in cool water, press the water out in a towel and dry flat. Don't wring it or tumble dry it.",
      "Each product page has the care instructions for that yarn.",
    ],
  },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-6">
      <h1 className="font-display text-4xl md:text-5xl">Help</h1>
      <div className="mt-8 divide-y divide-oat-dark border-y border-oat-dark">
        {TOPICS.map((t) => (
          <section key={t.id} id={t.id} className="scroll-mt-28 py-7 md:grid md:grid-cols-[12rem_1fr] md:gap-8">
            <h2 className="text-lg font-semibold">{t.title}</h2>
            <div className="mt-2 space-y-3 leading-relaxed md:mt-0">
              {t.body.map((p) => <p key={p}>{p}</p>)}
            </div>
          </section>
        ))}
        <section id="contact" className="scroll-mt-28 py-7 md:grid md:grid-cols-[12rem_1fr] md:gap-8">
          <h2 className="text-lg font-semibold">Contact</h2>
          <p className="mt-2 leading-relaxed md:mt-0">
            Message us on Instagram at{" "}
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">@jasmine.crochet.gr</a>.
            If it&apos;s about an order, include your order number.
          </p>
        </section>
      </div>
    </div>
  );
}
