"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/CartProvider";
import { LOGOS } from "@/lib/brand";

export function Header() {
  const { itemCount, open, hydrated } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-oat/80 bg-linen/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center transition hover:scale-[1.03]" aria-label="Jasmine Crochet home">
          {/* The stamp fills ~48% of its transparent canvas, so it is scaled up inside a round frame. */}
          <span className="block h-16 w-16 overflow-hidden rounded-full">
            <Image {...LOGOS.stampGreen} alt="Jasmine Crochet" sizes="128px" priority className="h-full w-full scale-[1.95] object-contain" />
          </span>
        </Link>

        <nav className="hidden gap-6 text-sm md:flex" aria-label="Main">
          <Link href="/#shop" className="nav-link">Shop all</Link>
          <Link href="/?category=accessories#shop" className="nav-link">Accessories</Link>
          <Link href="/?category=wearables#shop" className="nav-link">Wearables</Link>
          <Link href="/?category=made-to-order#shop" className="nav-link">Made to order</Link>
          <Link href="/#craft" className="nav-link">Our craft</Link>
        </nav>

        <button
          onClick={open}
          className="relative flex items-center gap-2 rounded-full border border-oat-dark bg-white px-4 py-2 text-sm font-medium transition hover:border-ink"
          aria-label={`Open cart${hydrated ? `, ${itemCount} item${itemCount === 1 ? "" : "s"}` : ""}`}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z" />
            <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
          <span className="hidden sm:inline">Basket</span>
          {hydrated && itemCount > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-white">
              {itemCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
