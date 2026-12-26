import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalog } from "@/components/Catalog";
import { Hero } from "@/components/Hero";
import { HoursChart } from "@/components/HoursChart";
import { Marquee } from "@/components/Marquee";
import { Rich } from "@/components/Rich";
import { getShopProducts } from "@/lib/catalog";
import { formatWholePrice } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import { alternates, pageI18n } from "@/lib/messages";
import { FREE_SHIPPING_THRESHOLD_CENTS, maxQuantity, type Product, type ProductKind } from "@/lib/products";

const HERO_KINDS: ProductKind[] = ["cardigan", "keychain", "bucket-hat"];

/** One big piece and two small ones for the first screen, topped up if a kind is missing. */
function heroPicks(products: Product[]): Product[] {
  const inStock = products.filter((p) => maxQuantity(p) > 0);
  const picks = HERO_KINDS.flatMap((kind) => inStock.find((p) => p.kind === kind) ?? []);
  return [...new Set([...picks, ...inStock])].slice(0, 3);
}

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { alternates: alternates((await pageI18n(params)).lang, "/") };
}

export default async function HomePage({ params }: { params: Params }) {
  const { lang, m } = await pageI18n(params);
  const products = await getShopProducts(lang);
  const facts = m.facts.list.map((f) => fmt(f, { price: formatWholePrice(FREE_SHIPPING_THRESHOLD_CENTS, lang) }));
  return (
    <>
      <Hero products={heroPicks(products)} />
      <Marquee label={m.facts.label} facts={facts} />

      <section id="shop" className="wrap section scroll-mt-16">
        <Suspense fallback={<div className="h-96" />}>
          <Catalog products={products} />
        </Suspense>
      </section>

      <section id="craft" className="scroll-mt-16 bg-green text-white">
        <div className="wrap section grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <div>
            <h2 className="title text-pink">{m.craft.title}</h2>
            <p className="mt-4 max-w-sm leading-relaxed">
              {m.craft.text}
            </p>
          </div>
          <HoursChart products={products} />
        </div>
      </section>

      <section className="bg-lilac" data-flush>
        <div className="wrap section">
          <h2 className="title">{m.steps.title}</h2>
          <ol className="mt-8 grid gap-7 md:grid-cols-3 md:gap-8">
            {m.steps.list.map(({ title, text }) => (
              <li key={title} className="border-t border-ink pt-4">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 max-w-xs leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-sm"><Rich text={m.steps.hurry} vars={{ label: <strong>{m.product.readyToShip}</strong> }} /></p>
        </div>
      </section>
    </>
  );
}
