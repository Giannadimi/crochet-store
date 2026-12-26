"use client";

import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import { ProductPicture } from "@/components/ProductPicture";
import { AvailabilityBadge, StockNote } from "@/components/AvailabilityBadge";
import { hoursLabel, unitPriceCents, type Product } from "@/lib/products";
import { ClockIcon } from "@/components/ClockIcon";
import { formatPrice } from "@/lib/format";

export function ProductDetail({ product, initialColorId }: { product: Product; initialColorId?: string }) {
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
    <div className="grid gap-10 md:grid-cols-2 md:gap-14">
      <div className="md:sticky md:top-24 md:self-start">
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-cream">
          <ProductPicture product={product} color={color} photo={photo} artClassName="p-[10%]" priority />
        </div>
        {photos.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {photos.map((src, i) => (
              <button
                key={src}
                onClick={() => setPhoto(i)}
                aria-label={`Show photo ${i + 1} of ${photos.length}`}
                aria-pressed={i === photo}
                className={`relative h-16 w-16 overflow-hidden rounded-xl bg-cream ring-offset-2 ring-offset-linen ${i === photo ? "ring-2 ring-ink" : "hover:opacity-80"}`}
              >
                <ProductPicture product={product} color={color} photo={i} decorative />
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <AvailabilityBadge product={product} />
        <h1 className="mt-4 font-display text-4xl leading-tight md:text-5xl">{product.name}</h1>
        {product.tagline && <p className="mt-2 text-lg text-ink-soft">{product.tagline}</p>}
        <p className="mt-5 text-2xl font-medium">{formatPrice(price)}</p>

        {/* The work behind the price: the clearest difference from mass-made knitwear. */}
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-pink/60 bg-pink/15 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white">
            <ClockIcon className="h-5 w-5 text-magenta-deep" />
          </span>
          <div>
            <p className="font-semibold">
              {hoursLabel(product.hoursToMake).replace(/^./, (c) => c.toUpperCase())} of hand-crocheting
            </p>
            <p className="mt-0.5 text-sm text-ink-soft">
              Every stitch is made by hand, never by machine, so no two pieces are exactly alike.
            </p>
          </div>
        </div>

        {/* Colour */}
        <fieldset className="mt-8">
          <legend className="text-sm font-medium">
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
                  className="block h-9 w-9 rounded-full border border-ink/15 ring-offset-2 ring-offset-linen transition peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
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
            <legend className="text-sm font-medium">Size &amp; fit</legend>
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
                  <span className="block min-w-14 rounded-full border border-oat-dark px-4 py-2 text-center text-sm transition peer-checked:border-ink peer-checked:bg-ink peer-checked:text-linen peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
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
          <div className="flex items-center rounded-full border border-oat-dark">
            <button className="qty-btn h-12 w-12" onClick={() => setQty(quantity - 1)} disabled={quantity <= 1} aria-label="Decrease quantity">−</button>
            <span className="w-8 text-center tabular-nums" aria-live="polite" aria-label="Quantity">{quantity}</span>
            <button className="qty-btn h-12 w-12" onClick={() => setQty(quantity + 1)} disabled={quantity >= remaining} aria-label="Increase quantity">+</button>
          </div>
          <button onClick={add} disabled={remaining <= 0} className="btn-primary h-12 flex-1">
            {remaining <= 0
              ? product.stock === 0 ? "Sold out" : "Order limit reached"
              : added ? "Added ✓" : `Add to basket — ${formatPrice(price * quantity)}`}
          </button>
        </div>
        <div className="mt-3 space-y-1">
          <StockNote product={product} />
          <p className="text-xs text-ink-soft">Limit {Math.min(product.stock, product.maxPerOrder)} per order.</p>
        </div>

        <p className="mt-8 whitespace-pre-line leading-relaxed">{product.description}</p>

        <div className="mt-8 divide-y divide-oat border-y border-oat">
          {(product.fiber || product.care.length > 0) && (
          <details className="group py-4" open>
            <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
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
            <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
              Making &amp; shipping
              <span className="transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed">
              {product.availability.type === "made-to-order"
                ? `This piece is crocheted by hand after you order (${hoursLabel(product.hoursToMake)} of work). Please allow ${product.availability.minDays}–${product.availability.maxDays} days before it ships, plus 2–7 business days for tracked delivery.`
                : `Ready on the shelf — ships within ${product.availability.shipsWithinDays} business days by tracked post.`}{" "}
              Free shipping on orders over €60.
            </p>
          </details>
        </div>
      </div>
    </div>
  );
}
