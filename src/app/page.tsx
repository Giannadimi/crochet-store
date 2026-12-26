import { Suspense } from "react";
import { Catalog } from "@/components/Catalog";
import { Hero } from "@/components/Hero";
import { HoursChart } from "@/components/HoursChart";
import { Marquee } from "@/components/Marquee";
import { getShopProducts } from "@/lib/catalog";
import { maxQuantity, type Product, type ProductKind } from "@/lib/products";

const HERO_KINDS: ProductKind[] = ["cardigan", "keychain", "bucket-hat"];

/** One big piece and two small ones for the first screen, topped up if a kind is missing. */
function heroPicks(products: Product[]): Product[] {
  const inStock = products.filter((p) => maxQuantity(p) > 0);
  const picks = HERO_KINDS.flatMap((kind) => inStock.find((p) => p.kind === kind) ?? []);
  return [...new Set([...picks, ...inStock])].slice(0, 3);
}

const STEPS = [
  ["Pick yours", "Choose the size and colour on the piece you like."],
  ["We hook it", "It's crocheted after you order. The making time is shown on every piece, usually one to four weeks."],
  ["It's on its way", "We email you at every step, with tracking when it ships."],
];

export default async function HomePage() {
  const products = await getShopProducts();
  return (
    <>
      <Hero products={heroPicks(products)} />
      <Marquee />

      <section id="shop" className="wrap section scroll-mt-16">
        <Suspense fallback={<div className="h-96" />}>
          <Catalog products={products} />
        </Suspense>
      </section>

      <section id="craft" className="scroll-mt-16 bg-green text-white">
        <div className="wrap section grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <div>
            <h2 className="title text-pink">Slow on purpose</h2>
            <p className="mt-4 max-w-sm leading-relaxed">
              Crochet can&apos;t be rushed, and it&apos;s all done by hand here. This is roughly how long one of each piece takes.
            </p>
          </div>
          <HoursChart products={products} />
        </div>
      </section>

      <section className="bg-lilac" data-flush>
        <div className="wrap section">
          <h2 className="title">Made for you</h2>
          <ol className="mt-8 grid gap-7 md:grid-cols-3 md:gap-8">
            {STEPS.map(([title, body]) => (
              <li key={title} className="border-t border-ink pt-4">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 max-w-xs leading-relaxed">{body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-sm">In a hurry? Pieces marked <strong>Ready to ship</strong> leave within a few days.</p>
        </div>
      </section>
    </>
  );
}
