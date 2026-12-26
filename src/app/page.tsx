import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Catalog } from "@/components/Catalog";
import { getShopProducts } from "@/lib/catalog";
import { LOGOS } from "@/lib/brand";

export default async function HomePage() {
  const products = await getShopProducts();
  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-12 md:grid-cols-[1.15fr_1fr] md:pt-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-oat bg-white px-3 py-1 text-xs font-semibold text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-magenta" aria-hidden />
            Handmade crochet wearables
          </p>
          <h1 className="mt-6 font-display text-5xl leading-[1.02] md:text-7xl">
            Handmade pieces, <em className="text-magenta-deep">made to be loved</em>.
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft">
            From scrunchies to cardigans, every piece is crocheted by hand in soft, natural yarns. Ready-to-ship
            accessories and made-to-order wearables in your size and colour.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="#shop" className="btn-primary">Shop the collection</Link>
            <Link href="/?category=made-to-order#shop" className="btn-secondary">Made to order</Link>
          </div>
        </div>
        <div className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-4" aria-hidden>
          <Image {...LOGOS.flowerOnLavender} alt="" sizes="(min-width: 768px) 224px, 45vw" priority className="aspect-square w-full rounded-3xl object-cover shadow-sm" />
          <div className="mt-10 grid aspect-square place-items-center overflow-hidden rounded-3xl bg-cream shadow-sm">
            <Image {...LOGOS.wordmarkPinkGreen} alt="" sizes="(min-width: 768px) 224px, 45vw" className="h-full w-full object-contain p-1" />
          </div>
          <Image {...LOGOS.flowerOnCream} alt="" sizes="(min-width: 768px) 224px, 45vw" className="-mt-10 aspect-square w-full rounded-3xl object-cover shadow-sm" />
          <Image {...LOGOS.flowerOnPink} alt="" sizes="(min-width: 768px) 224px, 45vw" className="aspect-square w-full rounded-3xl object-cover shadow-sm" />
          {/* Stamp art fills ~48% of its canvas, so it is scaled up inside a round frame. */}
          <div className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-linen shadow-lg">
            <Image {...LOGOS.stampGreen} alt="" sizes="240px" className="h-full w-full scale-[1.95] object-contain motion-safe:animate-[spin_24s_linear_infinite]" />
          </div>
        </div>
      </section>

      {/* Values strip */}
      <section className="border-y border-oat bg-white">
        <ul className="mx-auto grid max-w-6xl gap-6 px-5 py-8 text-sm sm:grid-cols-3">
          {[
            ["Made by hand", "No machines, ever — each piece is unique.", "bg-pink"],
            ["Natural fibres", "Organic cotton, merino and linen blends.", "bg-lavender"],
            ["Free shipping over €60", "Tracked delivery across the EU & UK.", "bg-butter"],
          ].map(([title, body, dot]) => (
            <li key={title} className="flex gap-3">
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} aria-hidden />
              <span>
                <strong className="font-semibold">{title}</strong>
                <span className="block text-ink-soft">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Catalog */}
      <section id="shop" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-16">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-display text-4xl">The collection</h2>
        </div>
        <Suspense fallback={<div className="h-96" />}>
          <Catalog products={products} />
        </Suspense>
      </section>

      {/* Craft */}
      <section id="craft" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
        <div className="grid gap-10 rounded-3xl bg-lavender/15 px-8 py-14 md:grid-cols-2 md:px-14">
          <h2 className="font-display text-4xl leading-tight">
            Made to order means made <em className="text-accent">for you</em>.
          </h2>
          <div className="space-y-4 text-ink-soft">
            <p>
              Our wearables are crocheted after you order, in your size and colour. Lead times are shown on every
              product — usually one to four weeks — and we&apos;ll email you when your piece is on its way.
            </p>
            <p>Accessories marked <strong className="text-ink">Ready to ship</strong> leave our studio within a few days.</p>
          </div>
        </div>
      </section>
    </>
  );
}
