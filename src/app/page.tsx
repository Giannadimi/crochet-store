import { Suspense } from "react";
import Link from "next/link";
import { Catalog } from "@/components/Catalog";
import { ProductArt } from "@/components/ProductArt";

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-12 md:grid-cols-[1.1fr_1fr] md:pt-20">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-terracotta">Handmade crochet · Small batch</p>
          <h1 className="mt-4 font-serif text-5xl leading-[1.05] tracking-tight md:text-7xl">
            Slow-made pieces, <em className="text-terracotta">one loop</em> at a time.
          </h1>
          <p className="mt-6 max-w-md text-lg text-ink-soft">
            Scrunchies to cardigans, hooked by hand in natural fibers. Ready-to-ship treats and made-to-order wearables sized just for you.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="#shop" className="btn-primary">Shop the collection</Link>
            <Link href="/?category=wearables#shop" className="btn-secondary">Made-to-order wearables</Link>
          </div>
        </div>
        <div className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-4" aria-hidden>
          <div className="aspect-[3/4] rounded-[2rem] bg-cream p-6"><ProductArt kind="cardigan" color="#A3B18A" className="h-full w-full" /></div>
          <div className="mt-10 aspect-[3/4] rounded-[2rem] bg-oat p-6"><ProductArt kind="bucket-hat" color="#EFD48A" className="h-full w-full" /></div>
          <div className="-mt-10 aspect-square rounded-[2rem] bg-oat p-6"><ProductArt kind="scrunchie" color="#DDA49A" className="h-full w-full" /></div>
          <div className="aspect-square rounded-[2rem] bg-cream p-6"><ProductArt kind="coaster" color="#C2704C" className="h-full w-full" /></div>
        </div>
      </section>

      {/* Values strip */}
      <section className="border-y border-oat bg-cream/50">
        <ul className="mx-auto grid max-w-6xl gap-6 px-5 py-6 text-sm sm:grid-cols-3">
          <li><strong className="font-medium">Made by hand</strong><span className="block text-ink-soft">No machines, ever — each piece is unique.</span></li>
          <li><strong className="font-medium">Natural fibers</strong><span className="block text-ink-soft">Organic cotton, merino, linen blends.</span></li>
          <li><strong className="font-medium">Free shipping over €60</strong><span className="block text-ink-soft">Tracked delivery across the EU & UK.</span></li>
        </ul>
      </section>

      {/* Catalog */}
      <section id="shop" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-16">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-serif text-4xl">The collection</h2>
        </div>
        <Suspense fallback={<div className="h-96" />}>
          <Catalog />
        </Suspense>
      </section>

      {/* Craft */}
      <section id="craft" className="mx-auto mt-24 max-w-6xl scroll-mt-20 px-5">
        <div className="grid gap-10 rounded-[2rem] bg-ink px-8 py-14 text-linen md:grid-cols-2 md:px-14">
          <h2 className="font-serif text-4xl leading-tight">
            Made to order means made <em className="text-butter">for you</em>.
          </h2>
          <div className="space-y-4 text-linen/80">
            <p>
              Our wearables are crocheted after you order, in your size and colour. Lead times are shown on every
              product — usually one to four weeks — and we&apos;ll email you when your piece is on its way.
            </p>
            <p>Accessories marked <strong className="text-linen">Ready to ship</strong> leave our studio within a few days.</p>
          </div>
        </div>
      </section>
    </>
  );
}
