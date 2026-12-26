"use client";

import { useState, type ReactNode } from "react";
import { useCart } from "@/components/CartProvider";
import { ProductPicture } from "@/components/ProductPicture";
import { StockNote } from "@/components/StockNote";
import { availabilityLabel, hoursLabel, unitPriceCents, type Product } from "@/lib/products";
import { Flower } from "@/components/Flower";
import { formatPrice } from "@/lib/format";
import type { Tone } from "@/lib/tones";

export function ProductDetail({ product, initialColorId, tone, breadcrumb }: { product: Product; initialColorId?: string; tone: Tone; breadcrumb: ReactNode }) {
  const { addItem, open, remainingFor, hydrated } = useCart();
  const [color, setColor] = useState(
    product.colors.find((c) => c.id === initialColorId) ?? product.colors[0],
  );
  const [size, setSize] = useState(product.sizes[0]);
  const [qty, setQty] = useState(1);
  const [photo, setPhoto] = useState(0);
  const photos = product.images ?? [];
  const [added, setAdded] = useState(false);

  // Before hydration we don't know what's already in the cart; assume nothing.
  const remaining = hydrated ? remainingFor(product) : Math.min(product.stock, product.maxPerOrder);
  const quantity = Math.max(1, Math.min(qty, remaining));
  const price = unitPriceCents(product, size);
  const oneSize = product.sizes.length === 1;

  function add() {
    if (remaining <= 0) return;
    addItem(product, { colorId: color.id, sizeId: size.id, quantity });
    setQty(1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
    open();
  }

  return (
    <div className="-mt-28 grid md:grid-cols-2">
      {/* Half the screen in the product's colour, right up under the bar. */}
      <div className="relative aspect-square overflow-hidden md:sticky md:top-0 md:aspect-auto md:h-svh md:self-start" style={{ backgroundColor: tone.bg }}>
        {photos.length === 0 && (
          <span className="absolute left-1/2 top-1/2 block aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2 md:w-[max(130%,110svh)]" style={{ color: tone.soft }}>
            <Flower className="h-full w-full motion-safe:animate-[spin_90s_linear_infinite]" />
          </span>
        )}
        <ProductPicture product={product} color={color} photo={photo} artClassName="px-[12%] pb-[6%] pt-24 md:px-[14%] md:pt-20" priority />
        {photos.length > 1 && (
          <div className="absolute inset-x-5 bottom-5 flex flex-wrap gap-2">
            {photos.map((src, i) => (
              <button
                key={src}
                onClick={() => setPhoto(i)}
                aria-label={`Show photo ${i + 1} of ${photos.length}`}
                aria-pressed={i === photo}
                className={`relative h-16 w-16 overflow-hidden rounded-2xl border-4 bg-white ${i === photo ? "border-ink" : "border-white"}`}
              >
                <ProductPicture product={product} color={color} photo={i} decorative />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mx-auto w-full max-w-2xl px-5 pb-10 pt-8 md:px-12 md:pb-20 md:pt-32">
        {breadcrumb}
        <h1 className="mt-4 font-display text-5xl leading-[0.95] md:text-6xl xl:text-7xl">{product.name}</h1>
        {product.tagline && <p className="mt-4 text-xl leading-snug">{product.tagline}</p>}
        <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-3xl font-semibold">{formatPrice(price)}</span>
          <span className="rounded-full bg-butter px-3 py-1 text-sm font-semibold">{availabilityLabel(product.availability)}</span>
        </p>

        {/* Colour */}
        <fieldset className="mt-8">
          <legend className="font-semibold">
            Colour: <span className="font-normal text-ink-soft">{color.name}</span>
          </legend>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {product.colors.map((c) => (
              <label key={c.id} className="cursor-pointer" title={c.name}>
                <input
                  type="radio"
                  name="color"
                  value={c.id}
                  checked={c.id === color.id}
                  onChange={() => setColor(c)}
                  className="peer sr-only"
                />
                <span
                  className="block h-11 w-11 rounded-full border border-ink/25 ring-offset-2 ring-offset-linen transition peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
                  style={{ backgroundColor: c.hex }}
                />
                <span className="sr-only">{c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* Size / fit */}
        {!oneSize && (
          <fieldset className="mt-7">
            <legend className="font-semibold">Size &amp; fit</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <label key={s.id} className="cursor-pointer">
                  <input
                    type="radio"
                    name="size"
                    value={s.id}
                    checked={s.id === size.id}
                    onChange={() => setSize(s)}
                    className="peer sr-only"
                  />
                  <span className="block min-w-16 rounded-full border-2 border-ink px-5 py-2.5 text-center font-semibold transition hover:bg-butter peer-checked:bg-ink peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                    {s.label}
                    {s.priceDeltaCents ? <span className="ml-1 opacity-70">+{formatPrice(s.priceDeltaCents)}</span> : null}
                  </span>
                </label>
              ))}
            </div>
            {size.fit && <p className="mt-2 text-sm text-ink-soft">{size.fit}</p>}
          </fieldset>
        )}
        {oneSize && product.dimensions && <p className="mt-6 text-sm text-ink-soft">Size: {product.dimensions}</p>}

        {/* Quantity + add */}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-full border-2 border-ink">
            <button className="qty-btn h-12 w-12" onClick={() => setQty(quantity - 1)} disabled={quantity <= 1} aria-label="Decrease quantity">−</button>
            <span className="w-8 text-center tabular-nums" aria-live="polite" aria-label="Quantity">{quantity}</span>
            <button className="qty-btn h-12 w-12" onClick={() => setQty(quantity + 1)} disabled={quantity >= remaining} aria-label="Increase quantity">+</button>
          </div>
          <button onClick={add} disabled={remaining <= 0} className="btn-primary h-14 flex-1 whitespace-nowrap text-lg">
            {remaining <= 0
              ? product.stock === 0 ? "Sold out" : "Order limit reached"
              : added ? "Added ✓" : `Add to basket · ${formatPrice(price * quantity)}`}
          </button>
        </div>
        <div className="mt-3 space-y-1">
          <StockNote product={product} />
          <p className="text-xs text-ink-soft">Limit {Math.min(product.stock, product.maxPerOrder)} per order.</p>
        </div>

        {/* The work behind the price: the clearest difference from mass-made knitwear. */}
        <div className="mt-8 flex items-center gap-5 rounded-[1.75rem] bg-pink p-5">
          <span className="relative grid h-24 w-24 shrink-0 place-items-center">
            <Flower outline="#0a3d2c" className="absolute inset-0 h-full w-full text-ink" />
            <span className="relative text-center text-2xl font-semibold leading-none text-white">{product.hoursToMake}<span className="text-base"> h</span></span>
          </span>
          <p className="leading-snug">
            <strong className="block text-lg">{hoursLabel(product.hoursToMake).replace(/^./, (c) => c.toUpperCase())} of hand-crocheting</strong>
            Every stitch is made by hand, never by machine, so no two pieces are exactly alike.
          </p>
        </div>

        <p className="mt-8 whitespace-pre-line text-lg leading-relaxed">{product.description}</p>

        <div className="mt-8 divide-y-2 divide-ink border-y-2 border-ink">
          {(product.fiber || product.care.length > 0) && (
          <details className="group py-4" open>
            <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-semibold">
              Yarn &amp; care
              <span className="transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            {product.fiber && <p className="mt-3 text-sm"><span className="text-ink-soft">Fiber:</span> {product.fiber}</p>}
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {product.care.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </details>
          )}
          <details className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-semibold">
              Making &amp; shipping
              <span className="transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed">
              {product.availability.type === "made-to-order"
                ? `This piece is crocheted by hand after you order (${hoursLabel(product.hoursToMake)} of work). Please allow ${product.availability.minDays}–${product.availability.maxDays} days before it ships, plus 2–7 business days for tracked delivery.`
                : `Ready on the shelf. It ships within ${product.availability.shipsWithinDays} business days by tracked post.`}{" "}
              Free shipping on orders over €60.
            </p>
          </details>
        </div>
      </div>
    </div>
  );
}
