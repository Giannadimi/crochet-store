"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { SHOW_INSTALL_EVENT } from "@/components/InstallPrompt";
import { INSTAGRAM_URL, LOGOS } from "@/lib/brand";

const NAV = [
  { href: "/#shop", label: "Shop all" },
  { href: "/?category=accessories#shop", label: "Accessories" },
  { href: "/?category=wearables#shop", label: "Wearables" },
  { href: "/?category=made-to-order#shop", label: "Made to order" },
  { href: "/#craft", label: "Our craft" },
];

export function Header() {
  const { itemCount, open, hydrated } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <header className="sticky top-0 z-40 border-b border-oat/80 bg-linen/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-3 px-5">
        <Link href="/" className="flex items-center transition hover:scale-[1.03]" aria-label="Jasmine Crochet home">
          {/* The stamp fills ~48% of its transparent canvas, so it is scaled up inside a round frame. */}
          <span className="block h-16 w-16 overflow-hidden rounded-full">
            <Image {...LOGOS.stampGreen} alt="Jasmine Crochet" sizes="128px" priority className="h-full w-full scale-[1.95] object-contain" />
          </span>
        </Link>

        <nav className="hidden gap-6 text-sm md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="nav-link">{n.label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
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

          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="grid h-10 w-10 place-items-center rounded-full border border-oat-dark bg-white transition hover:border-ink md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h10" />}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <Suspense fallback={null}>
          <MobileMenu onClose={closeMenu} />
        </Suspense>
      )}
    </header>
  );
}

/** Full-width drop-down menu for phones and small tablets. */
function MobileMenu({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const first = useRef<HTMLAnchorElement>(null);
  const start = useRef(`${pathname}?${params}`);

  // Close on navigation (covers same-page hash/filter links), on Escape, and lock page scroll.
  useEffect(() => {
    if (`${pathname}?${params}` !== start.current) onClose();
  }, [pathname, params, onClose]);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <>
      <nav
        id="mobile-menu"
        aria-label="Main"
        className="absolute inset-x-0 top-full border-b border-oat bg-linen shadow-xl animate-[rise_.2s_ease-out] md:hidden"
      >
        <ul className="mx-auto max-w-6xl px-5 py-4">
          {NAV.map((n, i) => (
            <li key={n.href}>
              <Link
                ref={i === 0 ? first : undefined}
                href={n.href}
                onClick={onClose}
                className="flex items-center justify-between border-b border-oat py-4 font-display text-2xl"
              >
                {n.label}
                <span aria-hidden className="text-base text-ink-soft">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 pb-6 text-sm">
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-accent">
            @jasmine.crochet.gr
          </a>
          <button
            onClick={() => {
              onClose();
              window.dispatchEvent(new Event(SHOW_INSTALL_EVENT));
            }}
            className="text-ink-soft underline underline-offset-4"
          >
            Install the app
          </button>
        </div>
      </nav>
    </>
  );
}
