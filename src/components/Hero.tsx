"use client";

import Link from "next/link";
import { useState } from "react";
import { Flower } from "@/components/Flower";
import { ProductPicture } from "@/components/ProductPicture";
import { formatPrice } from "@/lib/format";
import { lowestPriceCents, type Product } from "@/lib/products";
import { boldestColor, TONES } from "@/lib/tones";

const SPOTS = [
  "left-[16%] top-[17%] w-[56%] -rotate-6 z-10",
  "right-[2%] top-[4%] w-[33%] rotate-12",
  "right-[3%] bottom-[5%] w-[39%] rotate-6 z-20",
];

/** First screen: the giant flower with a few pieces stuck on it. Visitors can repaint it. */
export function Hero({ products }: { products: Product[] }) {
  const [tone, setTone] = useState<(typeof TONES)[number]>(TONES[0]);
  return (
    <section className="relative -mt-28 overflow-hidden" style={{ backgroundColor: tone.bg, color: tone.text }}>
      <div className="mx-auto grid max-w-[90rem] items-center gap-4 px-5 pb-10 pt-28 md:min-h-[min(100svh,56rem)] md:grid-cols-[1.05fr_1fr] md:px-10 md:pt-24">
        <div className="relative z-10">
          <h1 className="font-display whitespace-nowrap text-[clamp(4.25rem,9.3vw,9.25rem)] leading-[0.88]">
            Hooked
            <br />
            by hand
          </h1>
          <p className="mt-6 max-w-md text-lg font-medium leading-snug md:text-xl">
            Crochet tops, hats, cardigans and little things. Made one stitch at a time, never by machine.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="#shop" className="rounded-full px-7 py-4 text-lg font-semibold transition hover:opacity-85" style={{ backgroundColor: tone.text, color: tone.id === "green" ? tone.bg : "#ffffff" }}>Shop everything</Link>
            <Link href="/?category=made-to-order#shop" className="rounded-full border-2 border-current px-6 py-3.5 text-lg font-semibold hover:underline">
              Made to order
            </Link>
          </div>
          <div className="mt-8 flex items-center gap-3">
            <span className="text-sm font-semibold" id="paint">Paint it</span>
            <div role="group" aria-labelledby="paint" className="flex">
              {TONES.map((t) => (
                <button key={t.id} onClick={() => setTone(t)} aria-pressed={t.id === tone.id} aria-label={t.name} className="group grid h-11 w-11 place-items-center">
                  <span
                    className="h-7 w-7 rounded-full border-[3px] border-white outline-2 outline-transparent transition group-hover:scale-110 group-aria-pressed:scale-110 group-aria-pressed:outline-current"
                    style={{ backgroundColor: t.bg }}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[44rem]">
          <span className="absolute -inset-[16%] block md:-inset-[20%]" style={{ color: tone.petals }}>
            <Flower outline={tone.outline} className="h-full w-full motion-safe:animate-[spin_70s_linear_infinite]" />
          </span>
          {products.slice(0, 3).map((p, i) => (
            <Link key={p.id} href={`/products/${p.slug}?color=${boldestColor(p).id}`} className={`group absolute ${SPOTS[i]}`} aria-label={`${p.name}, ${formatPrice(lowestPriceCents(p))}`}>
              <span className={`relative block aspect-square transition duration-300 group-hover:scale-105 group-hover:rotate-3 ${p.images?.length ? "overflow-hidden rounded-[18%] border-8 border-white" : ""}`}>
                <ProductPicture product={p} color={boldestColor(p)} decorative priority />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
