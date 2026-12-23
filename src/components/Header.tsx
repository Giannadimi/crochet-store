"use client";

import Link from "next/link";
import { useCart } from "@/components/CartProvider";

export function Header() {
  const { itemCount, open, hydrated } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-oat/70 bg-linen/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2" aria-label="Jasmine Crochet home">
          <svg viewBox="0 0 32 32" className="h-7 w-7 text-terracotta" aria-hidden>
            <circle cx="16" cy="16" r="13" fill="currentColor" />
            <path d="M6 12q10 6 20-2M5 18q11 6 22-3M9 25q8-2 13-14" fill="none" stroke="#F7F1E6" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <span className="font-serif text-xl tracking-tight">Jasmine Crochet</span>
        </Link>

        <nav className="hidden gap-7 text-sm sm:flex" aria-label="Main">
          <Link href="/#shop" className="nav-link">Shop all</Link>
          <Link href="/?category=accessories#shop" className="nav-link">Accessories</Link>
          <Link href="/?category=wearables#shop" className="nav-link">Wearables</Link>
          <Link href="/#craft" className="nav-link">Our craft</Link>
        </nav>

        <button
          onClick={open}
          className="relative flex items-center gap-2 rounded-full border border-oat-dark px-4 py-2 text-sm transition hover:bg-oat/50"
          aria-label={`Open cart${hydrated ? `, ${itemCount} item${itemCount === 1 ? "" : "s"}` : ""}`}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z" />
            <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
          <span className="hidden sm:inline">Basket</span>
          {hydrated && itemCount > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-terracotta px-1 text-[11px] font-semibold text-white">
              {itemCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
