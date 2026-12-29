"use client";

import { track } from "@vercel/analytics";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { useI18n } from "@/components/I18nProvider";
import { Flower } from "@/components/Flower";
import { ProductPicture } from "@/components/ProductPicture";
import { Rich } from "@/components/Rich";
import { FREE_SHIPPING_THRESHOLD_CENTS, maxQuantity } from "@/lib/products";
import { fmt } from "@/lib/i18n";

export function CartDrawer() {
  const { lines, isOpen, close, subtotalCents, setQuantity, removeItem, remainingFor, itemCount } = useCart();
  const { lang, m, href, price } = useI18n();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Escape to close, lock background scroll, move focus into the panel.
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      previouslyFocused?.focus?.();
    };
  }, [isOpen, close]);

  useEffect(() => setError(null), [lines]);

  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents);
  const progress = Math.min(100, (subtotalCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100);

  async function checkout() {
    track("Start checkout", { items: itemCount });
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Only identifiers + quantities are sent; the server sets every price.
        body: JSON.stringify({
          lang,
          items: lines.map(({ productId, colorId, sizeId, quantity }) => ({ productId, colorId, sizeId, quantity })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? m.basket.unavailable);
      window.location.assign(data.url);
    } catch (err) {
      setError(
        !navigator.onLine
          ? m.basket.offline
          : (err as Error).message,
      );
      setPending(false);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 ${isOpen ? "" : "pointer-events-none"}`}
      aria-hidden={!isOpen}
      inert={!isOpen}
    >
      <div
        onClick={close}
        className={`absolute inset-0 bg-ink/30 backdrop-blur-[2px] transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0"}`}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-linen transition-[translate,box-shadow] duration-300 ease-out ${isOpen ? "translate-x-0 shadow-2xl" : "translate-x-full shadow-none"}`}
      >
        <header className="flex items-center justify-between border-b border-oat px-6 py-5">
          <h2 id="cart-title" className="title-sm">
            {m.basket.title} <span className="font-sans text-sm text-ink-soft">({itemCount})</span>
          </h2>
          <button ref={closeRef} onClick={close} className="rounded-full p-2 hover:bg-oat/60" aria-label={m.basket.close}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        <div className="border-b border-oat px-6 py-4" aria-live="polite">
          <p className="text-sm">
            {remainingForFree > 0 ? (
              <Rich text={m.basket.awayFromFree} vars={{ price: <strong>{price(remainingForFree)}</strong> }} />
            ) : (
              <strong className="flex items-center gap-2"><Flower className="h-4 w-4 text-green" />{m.basket.freeUnlocked}</strong>
            )}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-oat" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label={m.basket.progress}>
            <div className="h-full rounded-full bg-pink transition-[width] duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="title-sm">{m.basket.empty}</p>
            <p className="text-sm text-ink-soft">{m.basket.emptyText}</p>
            <button onClick={close} className="btn-secondary">{m.basket.keepBrowsing}</button>
          </div>
        ) : (
          <ul className="flex-1 divide-y divide-oat overflow-y-auto px-6">
            {lines.map((l) => {
              const canAdd = remainingFor(l.product) > 0;
              return (
                <li key={l.key} className="flex gap-4 py-5">
                  <Link
                    href={href(`/products/${l.product.slug}?color=${l.color.id}`)}
                    onClick={close}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-butter"
                  >
                    <ProductPicture product={l.product} color={l.color} artClassName="p-1.5" decorative />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <Link href={href(`/products/${l.product.slug}?color=${l.color.id}`)} onClick={close} className="font-medium hover:underline">
                        {l.product.name}
                      </Link>
                      <span className="shrink-0 font-medium">{price(l.lineTotalCents)}</span>
                    </div>
                    <p className="text-sm text-ink-soft">
                      {l.color.name}
                      {l.size.id !== "one-size" && ` · ${l.size.label}`}
                      {l.quantity > 1 && ` · ${l.quantity} × ${price(l.unitPriceCents)}`}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-full border-[1.5px] border-ink">
                        <button
                          className="qty-btn"
                          onClick={() => setQuantity(l.key, l.quantity - 1)}
                          aria-label={fmt(m.basket.decrease, { name: l.product.name })}
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">{l.quantity}</span>
                        <button
                          className="qty-btn"
                          onClick={() => setQuantity(l.key, l.quantity + 1)}
                          disabled={!canAdd}
                          aria-label={fmt(m.basket.increase, { name: l.product.name })}
                          title={canAdd ? undefined : fmt(m.basket.limit, { n: maxQuantity(l.product) })}
                        >
                          +
                        </button>
                      </div>
                      <button onClick={() => removeItem(l.key)} className="text-sm text-ink-soft underline-offset-4 hover:underline">
                        {m.basket.remove}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {lines.length > 0 && (
          <footer className="space-y-3 border-t border-oat px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex justify-between">
              <span>{m.basket.subtotal}</span>
              <span className="font-semibold">{price(subtotalCents)}</span>
            </div>
            <p className="text-xs text-ink-soft">{m.basket.note}</p>
            {error && (
              <p role="alert" className="rounded-lg bg-accent/10 px-3 py-2 text-sm text-accent-dark">
                {error}
              </p>
            )}
            <button onClick={checkout} disabled={pending} className="btn-primary w-full">
              {pending ? m.basket.redirecting : m.basket.checkout}
            </button>
            <p className="flex items-center justify-center gap-1.5 text-xs text-ink-soft">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              {m.basket.secure}
            </p>
          </footer>
        )}
      </div>
    </div>
  );
}
