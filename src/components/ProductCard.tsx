"use client";

import Link from "next/link";
import { useState } from "react";
import { Flower } from "@/components/Flower";
import { ProductPicture } from "@/components/ProductPicture";
import { hoursLabel, lowestPriceCents, maxQuantity, type Product } from "@/lib/products";
import { formatPrice } from "@/lib/format";
import { boldestColor, type Tone } from "@/lib/tones";

export function ProductCard({ product, tone }: { product: Product; tone: Tone }) {
  const [color, setColor] = useState(() => boldestColor(product));
  const varies = product.sizes.some((s) => s.priceDeltaCents);
  const soldOut = maxQuantity(product) === 0;
  const href = `/products/${product.slug}?color=${color.id}`;

  return (
    <article className="group flex flex-col">
      <Link href={href} className="relative block aspect-[4/5] overflow-hidden rounded-[1.75rem] md:rounded-[2.5rem]" style={{ backgroundColor: tone.bg }}>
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
        <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink md:left-5 md:top-5 md:text-sm">
          {soldOut ? "Sold out" : product.availability.type === "ready-to-ship" ? "Ready to ship" : "Made to order"}
        </span>
      </Link>

      <div className="mt-4 flex flex-col gap-x-4 px-1 md:flex-row md:justify-between">
        <h3 className="text-base font-semibold leading-tight md:text-lg">
          <Link href={href} className="hover:underline">{product.name}</Link>
        </h3>
        <p className="shrink-0 text-base font-semibold leading-tight md:text-lg">
          {varies && <span className="text-sm font-normal">from </span>}
          {formatPrice(lowestPriceCents(product))}
        </p>
      </div>
      <p className="mt-1 px-1 text-sm text-ink-soft">{hoursLabel(product.hoursToMake).replace(/^./, (c) => c.toUpperCase())} by hand</p>

      <div className="mt-1 flex flex-wrap" role="radiogroup" aria-label={`${product.name} colours`}>
        {product.colors.map((c) => (
          <button key={c.id} role="radio" aria-checked={c.id === color.id} aria-label={c.name} title={c.name} onClick={() => setColor(c)} className="grid h-9 w-8 place-items-center">
            <span
              className={`h-5 w-5 rounded-full border border-ink/25 ring-offset-2 ring-offset-linen transition ${c.id === color.id ? "ring-2 ring-ink" : "hover:scale-125"}`}
              style={{ backgroundColor: c.hex }}
            />
          </button>
        ))}
      </div>
    </article>
  );
}
