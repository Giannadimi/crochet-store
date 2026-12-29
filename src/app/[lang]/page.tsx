import type { Metadata } from "next";
import Link from "next/link";
import { Hero } from "@/components/Hero";
import { JsonLd } from "@/components/JsonLd";
import { HoursChart } from "@/components/HoursChart";
import { Marquee } from "@/components/Marquee";
import { ProductGrid } from "@/components/ProductGrid";
import { Rich } from "@/components/Rich";
import { getShopProducts } from "@/lib/catalog";
import { formatWholePrice } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import { alternates, pageI18n } from "@/lib/messages";
import { shopJsonLd } from "@/lib/seo";
import { byCategory, shopPath } from "@/lib/shop";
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
  const { lang, m, href } = await pageI18n(params);
  const products = await getShopProducts(lang);
  const facts = m.facts.list.map((f) => fmt(f, { price: formatWholePrice(FREE_SHIPPING_THRESHOLD_CENTS, lang) }));
  const groups = byCategory(products);
  return (
    <>
      <JsonLd data={shopJsonLd(lang)} />
      <Hero products={heroPicks(products)} />
      <Marquee label={m.facts.label} facts={facts} />

      {/* One row per category. */}
      <div id="shop" className="wrap section scroll-mt-16 space-y-14 md:space-y-20">
        {groups.length === 0 && <p className="text-ink-soft">{m.catalog.empty}</p>}
        {groups.map(({ category, products: all }) => (
          <section key={category} aria-labelledby={category}>
            <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
              <div>
                <h2 id={category} className="title">{m.nav[category]}</h2>
                <p className="mt-1.5 text-ink-soft">{m.catalog[`${category}Intro`]}</p>
              </div>
              <Link
                href={href(shopPath(category))}
                aria-describedby={category}
                className="shrink-0 rounded-full border-[1.5px] border-ink px-4 py-2.5 text-sm font-semibold transition hover:bg-ink hover:text-white"
              >
                {fmt(m.catalog.seeAll, { n: all.length })}
              </Link>
            </div>
            <ProductGrid products={all.slice(0, 4)} />
          </section>
        ))}
      </div>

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
