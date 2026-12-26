"use client";

import Link from "next/link";
import { useState } from "react";
import { Flower } from "@/components/Flower";
import { useI18n } from "@/components/I18nProvider";
import { ProductPicture } from "@/components/ProductPicture";
import { lowestPriceCents, type Product } from "@/lib/products";
import { boldestColor, TONES } from "@/lib/tones";

const SPOTS = [
  "left-[16%] top-[17%] w-[56%] -rotate-6 z-10",
  "right-[2%] top-[4%] w-[33%] rotate-12",
  "right-[3%] bottom-[5%] w-[39%] rotate-6 z-20",
];

/** First screen: the giant flower with a few pieces stuck on it. Visitors can repaint it. */
export function Hero({ products }: { products: Product[] }) {
  const { m, href, price } = useI18n();
  const [tone, setTone] = useState<(typeof TONES)[number]>(TONES[0]);
  return (
    <section className="relative -mt-28 overflow-hidden" style={{ backgroundColor: tone.bg, color: tone.text }}>
      <div className="wrap grid items-center gap-4 pb-10 pt-28 md:min-h-[min(88svh,42rem)] md:grid-cols-2 md:pt-28">
        <div className="relative z-10">
          <h1 className="title-hero whitespace-nowrap">
            {m.hero.line1}
            <br />
            {m.hero.line2}
          </h1>
          <p className="mt-5 max-w-md text-lg leading-normal">
            {m.hero.intro}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="#shop" className="rounded-full px-6 py-3 text-[0.9375rem] font-semibold transition hover:opacity-85" style={{ backgroundColor: tone.text, color: tone.id === "green" ? tone.bg : "#ffffff" }}>{m.hero.shop}</Link>
            <Link href={href("/?category=made-to-order#shop")} className="rounded-full border-[1.5px] border-current px-6 py-3 text-[0.9375rem] font-semibold hover:underline">
              {m.hero.madeToOrder}
            </Link>
          </div>
          <div className="mt-8 flex items-center gap-3">
            <span className="text-sm font-medium" id="paint">{m.hero.paint}</span>
            <div role="group" aria-labelledby="paint" className="flex">
              {TONES.map((t) => (
                <button key={t.id} onClick={() => setTone(t)} aria-pressed={t.id === tone.id} aria-label={m.hero[t.id]} className="group grid h-11 w-11 place-items-center">
                  <span
                    className="h-6 w-6 rounded-full border-2 border-white outline-2 outline-transparent transition group-hover:scale-110 group-aria-pressed:scale-110 group-aria-pressed:outline-current"
                    style={{ backgroundColor: t.bg }}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[32rem]">
          <span className="absolute -inset-[16%] block md:-inset-[20%]" style={{ color: tone.petals }}>
            <Flower outline={tone.outline} className="h-full w-full motion-safe:animate-[spin_70s_linear_infinite]" />
          </span>
          {products.slice(0, 3).map((p, i) => (
            <Link key={p.id} href={href(`/products/${p.slug}?color=${boldestColor(p).id}`)} className={`group absolute ${SPOTS[i]}`} aria-label={`${p.name}, ${price(lowestPriceCents(p))}`}>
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
