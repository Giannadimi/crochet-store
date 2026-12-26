import type { Metadata } from "next";
import { Rich } from "@/components/Rich";
import { INSTAGRAM_URL } from "@/lib/brand";
import { alternates, pageI18n } from "@/lib/messages";
import { FLAT_SHIPPING_CENTS, FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/products";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, m } = await pageI18n(params);
  return { title: m.help.title, description: m.meta.helpDescription, alternates: alternates(lang, "/help") };
}

/** The footer links to these ids. Keep the facts in step with src/app/api/checkout/route.ts. */
const TOPICS = ["shipping", "making-times", "tracking", "payment", "care", "contact"] as const;

export default async function HelpPage({ params }: { params: Params }) {
  const { m, price } = await pageI18n(params);
  const vars = {
    shipping: price(FLAT_SHIPPING_CENTS),
    free: price(FREE_SHIPPING_THRESHOLD_CENTS),
    instagram: (
      <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">@jasmine.crochet.gr</a>
    ),
  };
  return (
    <div className="mx-auto max-w-3xl px-5 pt-6">
      <h1 className="title">{m.help.title}</h1>
      <div className="mt-8 divide-y divide-oat-dark border-y border-oat-dark">
        {TOPICS.map((id) => (
          <section key={id} id={id} className="scroll-mt-28 py-6 md:grid md:grid-cols-[12rem_1fr] md:gap-8">
            <h2 className="font-semibold">{m.help[id].title}</h2>
            <div className="mt-2 space-y-3 leading-relaxed md:mt-0">
              {m.help[id].text.map((p) => <p key={p}><Rich text={p} vars={vars} /></p>)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
