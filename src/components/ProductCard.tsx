"use client";

import Link from "next/link";
import { useState } from "react";
import { Flower } from "@/components/Flower";
import { useI18n } from "@/components/I18nProvider";
import { ProductPicture } from "@/components/ProductPicture";
import { lowestPriceCents, maxQuantity, type Product } from "@/lib/products";
import { fmt } from "@/lib/i18n";
import { boldestColor, type Tone } from "@/lib/tones";

export function ProductCard({ product, tone }: { product: Product; tone: Tone }) {
  const { m, href: link, price, hoursStart } = useI18n();
  const [color, setColor] = useState(() => boldestColor(product));
  const varies = product.sizes.some((s) => s.priceDeltaCents);
  const soldOut = maxQuantity(product) === 0;
  const href = link(`/products/${product.slug}?color=${color.id}`);

  return (
    <article className="group flex flex-col">
      <Link href={href} className="relative block aspect-[4/5] overflow-hidden rounded-3xl" style={{ backgroundColor: tone.bg }}>
        {!product.images?.length && (
          <span className="absolute -inset-[22%] block" style={{ color: tone.soft }}>
            <Flower className="h-full w-full transition-transform duration-1000 ease-out motion-safe:group-hover:rotate-[72deg]" />
          </span>
        )}
        <ProductPicture
          product={product}
          color={color}
          className="transition duration-300 ease-out motion-safe:group-hover:scale-105"
          artClassName="p-[9%] motion-safe:group-hover:-rotate-6"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-ink">
          {soldOut ? m.product.soldOut : product.availability.type === "ready-to-ship" ? m.product.readyToShip : m.product.madeToOrder}
        </span>
      </Link>

      <div className="mt-3 flex flex-col gap-x-3 gap-y-0.5 md:flex-row md:justify-between">
        <h3 className="text-[0.9375rem] font-medium leading-snug md:text-base">
          <Link href={href} className="hover:underline">{product.name}</Link>
        </h3>
        <p className="shrink-0 text-[0.9375rem] font-medium leading-snug md:text-base">
          {varies && <span className="text-sm font-normal">{m.product.from} </span>}
          {price(lowestPriceCents(product))}
        </p>
      </div>
      <p className="mt-0.5 text-sm text-ink-soft">{fmt(m.product.byHand, { hours: hoursStart(product.hoursToMake) })}</p>

      <div className="-ml-1.5 mt-1 flex flex-wrap" role="radiogroup" aria-label={fmt(m.product.coloursOf, { name: product.name })}>
        {product.colors.map((c) => (
          <button key={c.id} role="radio" aria-checked={c.id === color.id} aria-label={c.name} title={c.name} onClick={() => setColor(c)} className="grid h-9 w-8 place-items-center">
            <span
              className={`h-4 w-4 rounded-full border border-ink/25 ring-offset-2 ring-offset-linen transition ${c.id === color.id ? "ring-2 ring-ink" : "hover:scale-125"}`}
              style={{ backgroundColor: c.hex }}
            />
          </button>
        ))}
      </div>
    </article>
  );
}
