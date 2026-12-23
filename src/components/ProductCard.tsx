"use client";

import Link from "next/link";
import { useState } from "react";
import { ProductArt } from "@/components/ProductArt";
import { AvailabilityBadge } from "@/components/AvailabilityBadge";
import { lowestPriceCents, maxQuantity, type Product } from "@/lib/products";
import { ClockIcon } from "@/components/ClockIcon";
import { formatPrice } from "@/lib/format";

export function ProductCard({ product }: { product: Product }) {
  const [color, setColor] = useState(product.colors[0]);
  const from = lowestPriceCents(product);
  const varies = product.sizes.some((s) => s.priceDeltaCents);
  const soldOut = maxQuantity(product) === 0;
  const href = `/products/${product.slug}?color=${color.id}`;

  return (
    <article className="group flex flex-col">
      <Link
        href={href}
        className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-cream transition group-hover:shadow-[0_12px_30px_-12px_rgba(90,60,40,.35)]"
      >
        <ProductArt
          kind={product.kind}
          color={color.hex}
          label={`${product.name} in ${color.name}`}
          className="absolute inset-0 m-auto h-[78%] w-[78%] transition duration-500 group-hover:scale-[1.04]"
        />
        <AvailabilityBadge product={product} className="absolute left-3 top-3 bg-linen/90!" />
        {!soldOut && (
          <span
            className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-linen/90 px-2.5 py-1 text-[11px] font-medium text-ink"
            title={`About ${product.hoursToMake} hours of hand-crocheting`}
          >
            <ClockIcon className="h-3.5 w-3.5 text-magenta-deep" />
            {product.hoursToMake < 1 ? "<1" : product.hoursToMake} h by hand
          </span>
        )}
        {soldOut && (
          <span className="absolute inset-x-3 bottom-3 rounded-full bg-ink/80 py-1.5 text-center text-xs text-white">Sold out</span>
        )}
      </Link>

      <div className="mt-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-medium leading-snug">
            <Link href={href} className="hover:underline underline-offset-4">{product.name}</Link>
          </h3>
          <p className="text-sm text-ink-soft">{product.fiber}</p>
        </div>
        <p className="shrink-0 font-medium">
          {varies && <span className="text-xs font-normal text-ink-soft">from </span>}
          {formatPrice(from)}
        </p>
      </div>

      <div className="mt-2 flex gap-1.5" role="radiogroup" aria-label={`${product.name} colours`}>
        {product.colors.map((c) => (
          <button
            key={c.id}
            role="radio"
            aria-checked={c.id === color.id}
            aria-label={c.name}
            title={c.name}
            onClick={() => setColor(c)}
            className={`h-5 w-5 rounded-full border border-ink/15 ring-offset-2 ring-offset-linen transition ${c.id === color.id ? "ring-2 ring-ink" : "hover:scale-110"}`}
            style={{ backgroundColor: c.hex }}
          />
        ))}
      </div>
    </article>
  );
}
