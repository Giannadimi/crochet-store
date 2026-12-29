"use client";

import { track } from "@vercel/analytics";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useCart } from "@/components/CartProvider";
import { ProductPicture } from "@/components/ProductPicture";
import { StockNote } from "@/components/StockNote";
import { FREE_SHIPPING_THRESHOLD_CENTS, lowestPriceCents, unitPriceCents, type Product, type SizeOption } from "@/lib/products";
import { Flower } from "@/components/Flower";
import { useI18n } from "@/components/I18nProvider";
import { formatWholePrice } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import type { Tone } from "@/lib/tones";

/** Picks the colour in the address (?color=sage). On its own so the rest of the page can be built ahead of time. */
function ColorFromAddress({ onColor }: { onColor: (id: string) => void }) {
  const id = useSearchParams().get("color");
  useLayoutEffect(() => {
    if (id) onColor(id);
    // Only when the address changes, so it never undoes the visitor's own choice.
  }, [id]);
  return null;
}

export function ProductDetail({ product, tone, breadcrumb }: { product: Product; tone: Tone; breadcrumb: ReactNode }) {
  const { lang, m, price: money, hours, hoursStart, availability } = useI18n();
  const { addItem, open, remainingFor, hydrated } = useCart();
  const [color, setColor] = useState(product.colors[0]);
  const oneSize = product.sizes.length === 1;
  // Never chosen for the customer: a wrong size is easy to miss and slow to remake.
  const [size, setSize] = useState<SizeOption | null>(oneSize ? product.sizes[0] : null);
  const [askSize, setAskSize] = useState(false);
  const sizesRef = useRef<HTMLFieldSetElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const [addInView, setAddInView] = useState(true);
  const [qty, setQty] = useState(1);
  const [photo, setPhoto] = useState(0);
  const photos = product.images ?? [];
  const [added, setAdded] = useState(false);

  // Before hydration we don't know what's already in the cart; assume nothing.
  const remaining = hydrated ? remainingFor(product) : Math.min(product.stock, product.maxPerOrder);
  const quantity = Math.max(1, Math.min(qty, remaining));
  const price = size ? unitPriceCents(product, size) : lowestPriceCents(product);
  const priceVaries = !size && product.sizes.some((s) => unitPriceCents(product, s) !== price);

  useEffect(() => {
    const button = addRef.current;
    if (!button) return;
    const observer = new IntersectionObserver(([entry]) => setAddInView(entry.isIntersecting));
    observer.observe(button);
    return () => observer.disconnect();
  }, []);

  function add() {
    if (remaining <= 0) return;
    if (!size) {
      setAskSize(true);
      sizesRef.current?.scrollIntoView({ block: "center" });
      sizesRef.current?.querySelector("input")?.focus({ preventScroll: true });
      return;
    }
    addItem(product, { colorId: color.id, sizeId: size.id, quantity });
    track("Add to basket", { product: product.slug });
    setQty(1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
    open();
  }

  return (
    <div className="-mt-28 grid md:grid-cols-2">
      <Suspense fallback={null}>
        <ColorFromAddress onColor={(id) => setColor((now) => product.colors.find((c) => c.id === id) ?? now)} />
      </Suspense>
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
                aria-label={fmt(m.product.photo, { n: i + 1, total: photos.length })}
                aria-pressed={i === photo}
                className={`relative h-16 w-16 overflow-hidden rounded-2xl border-4 bg-white ${i === photo ? "border-ink" : "border-white"}`}
              >
                <ProductPicture product={product} color={color} photo={i} decorative />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mx-auto w-full max-w-xl px-5 pb-10 pt-7 md:px-10 md:pb-16 md:pt-28">
        {breadcrumb}
        <h1 className="title mt-3">{product.name}</h1>
        {product.tagline && <p className="mt-2 text-ink-soft">{product.tagline}</p>}
        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xl font-semibold">{priceVaries && <span className="text-base font-normal">{m.product.from} </span>}{money(price)}</span>
          <span className="rounded-full bg-butter px-3 py-1 text-xs font-medium">{availability(product.availability)}</span>
        </p>

        {/* Colour */}
        <fieldset className="mt-7">
          <legend className="text-sm font-semibold">
            {m.product.colour} <span className="font-normal text-ink-soft">{color.name}</span>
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
                  className="block h-9 w-9 rounded-full border border-ink/25 ring-offset-2 ring-offset-linen transition peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
                  style={{ backgroundColor: c.hex }}
                />
                <span className="sr-only">{c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* Size / fit */}
        {!oneSize && (
          <fieldset ref={sizesRef} className="mt-6" aria-describedby={askSize && !size ? "size-first" : undefined}>
            <legend className="text-sm font-semibold">{m.product.size}</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <label key={s.id} className="cursor-pointer">
                  <input
                    type="radio"
                    name="size"
                    value={s.id}
                    checked={s.id === size?.id}
                    onChange={() => setSize(s)}
                    className="peer sr-only"
                  />
                  <span className="block min-w-14 rounded-full border-[1.5px] border-ink px-4 py-2.5 text-center text-sm font-medium transition hover:bg-butter peer-checked:bg-ink peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                    {s.label}
                    {s.priceDeltaCents ? <span className="ml-1 opacity-70">+{money(s.priceDeltaCents)}</span> : null}
                  </span>
                </label>
              ))}
            </div>
            {askSize && !size && <p id="size-first" role="alert" className="mt-2 text-sm font-medium text-magenta-deep">{m.product.sizeFirst}</p>}
            {size?.fit && <p className="mt-2 text-sm text-ink-soft">{size.fit}</p>}
          </fieldset>
        )}
        {oneSize && product.dimensions && <p className="mt-6 text-sm text-ink-soft">{fmt(m.product.oneSize, { size: product.dimensions })}</p>}

        {/* Quantity + add */}
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-full border-[1.5px] border-ink">
            <button className="qty-btn h-12 w-12" onClick={() => setQty(quantity - 1)} disabled={quantity <= 1} aria-label={m.product.decrease}>−</button>
            <span className="w-8 text-center tabular-nums" aria-live="polite" aria-label={m.product.quantity}>{quantity}</span>
            <button className="qty-btn h-12 w-12" onClick={() => setQty(quantity + 1)} disabled={quantity >= remaining} aria-label={m.product.increase}>+</button>
          </div>
          <button ref={addRef} onClick={add} disabled={remaining <= 0} className="btn-primary h-12 flex-1 whitespace-nowrap">
            {remaining <= 0
              ? product.stock === 0 ? m.product.soldOut : m.product.limitReached
              : added ? m.product.added : !size ? m.product.chooseSize : fmt(m.product.add, { price: money(price * quantity) })}
          </button>
        </div>
        <div className="mt-3 space-y-1">
          <StockNote product={product} />
          <p className="text-xs text-ink-soft">{fmt(m.product.limit, { n: Math.min(product.stock, product.maxPerOrder) })}</p>
        </div>

        {/* The work behind the price: the clearest difference from mass-made knitwear. */}
        <div className="mt-8 flex items-center gap-4 rounded-3xl bg-pink p-4">
          <span className="relative grid h-18 w-18 shrink-0 place-items-center">
            <Flower outline="#0a3d2c" className="absolute inset-0 h-full w-full text-ink" />
            <span className="relative text-center text-lg font-semibold leading-none text-white">{product.hoursToMake}<span className="text-xs"> {m.hours.unit}</span></span>
          </span>
          <p className="text-sm leading-normal">
            <strong className="block text-base font-semibold">{fmt(m.product.hoursTitle, { hours: hoursStart(product.hoursToMake) })}</strong>
            {m.product.hoursText}
          </p>
        </div>

        <p className="mt-8 whitespace-pre-line leading-relaxed">{product.description}</p>

        <div className="mt-8 divide-y divide-oat-dark border-y border-oat-dark">
          {(product.fiber || product.care.length > 0) && (
          <details className="group py-4" open>
            <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
              {m.product.yarnCare}
              <span className="transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            {product.fiber && <p className="mt-3 text-sm"><span className="text-ink-soft">{m.product.yarn}</span> {product.fiber}</p>}
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {product.care.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </details>
          )}
          <details className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
              {m.product.makingShipping}
              <span className="transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed">
              {product.availability.type === "made-to-order"
                ? fmt(m.product.shipsMade, { hours: hours(product.hoursToMake), min: product.availability.minDays, max: product.availability.maxDays })
                : fmt(m.product.shipsReady, { n: product.availability.shipsWithinDays })}{" "}
              {fmt(m.product.freeShipping, { price: formatWholePrice(FREE_SHIPPING_THRESHOLD_CENTS, lang) })}
            </p>
          </details>
        </div>

        {/* Phones: the price and button stay in reach while the main button is off the screen. */}
        {remaining > 0 && (
          <div
            inert={addInView}
            className={`sticky bottom-0 z-30 -mx-5 mt-8 flex items-center justify-between gap-4 border-t border-oat-dark bg-white px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 transition-opacity md:hidden ${addInView ? "opacity-0" : ""}`}
          >
            <p className="min-w-0 text-sm">
              <span className="block truncate text-ink-soft">{[color.name, !oneSize && size?.label].filter(Boolean).join(" · ")}</span>
              <span className="font-semibold">{priceVaries && <span className="font-normal">{m.product.from} </span>}{money(price * quantity)}</span>
            </p>
            <button onClick={add} className="btn-primary h-12 shrink-0 whitespace-nowrap">
              {added ? m.product.added : size ? m.product.addShort : m.product.chooseSize}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
