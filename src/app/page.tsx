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

      <section id="shop" className="mx-auto max-w-[90rem] scroll-mt-20 px-4 pt-20 md:px-10 md:pt-28">
        <Suspense fallback={<div className="h-96" />}>
          <Catalog products={products} />
        </Suspense>
      </section>

      <section id="craft" className="mt-24 scroll-mt-20 bg-green text-white md:mt-32">
        <div className="mx-auto grid max-w-[90rem] gap-12 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
          <div>
            <h2 className="font-display text-6xl leading-[0.9] text-pink md:text-8xl">Slow on purpose</h2>
            <p className="mt-6 max-w-sm text-lg">
              Crochet can&apos;t be rushed, and it&apos;s all done by hand here. This is roughly how long one of each piece takes.
            </p>
          </div>
          <HoursChart products={products} />
        </div>
      </section>

      <section className="bg-lilac" data-flush>
        <div className="mx-auto max-w-[90rem] px-5 py-20 md:px-10 md:py-28">
          <h2 className="font-display text-6xl leading-[0.9] md:text-8xl">Made for you</h2>
          <ol className="mt-12 grid gap-8 md:grid-cols-3 md:gap-10">
            {STEPS.map(([title, body]) => (
              <li key={title} className="border-t-4 border-ink pt-5">
                <h3 className="text-2xl font-semibold">{title}</h3>
                <p className="mt-2 max-w-xs text-lg leading-snug">{body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 text-lg">In a hurry? Pieces marked <strong>Ready to ship</strong> leave within a few days.</p>
        </div>
      </section>
    </>
  );
}
