"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { Flower } from "@/components/Flower";
import { useI18n } from "@/components/I18nProvider";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ShopMenu } from "@/components/ShopMenu";
import { SHOW_INSTALL_EVENT } from "@/components/InstallPrompt";
import { INSTAGRAM_URL } from "@/lib/brand";
import { fmt, SHOW_LANGUAGE_SWITCHER, stripLang, type ShopMessages } from "@/lib/i18n";
import { CATEGORIES, navLabel, shopPath } from "@/lib/shop";

/** Next to "Shop", which has the categories under it. */
const LINKS = [
  { path: shopPath("made-to-order"), label: (m: ShopMessages) => m.nav.madeToOrder },
  { path: "/#craft", label: (m: ShopMessages) => m.nav.craft },
];

export function Header() {
  const { itemCount, open, hydrated } = useCart();
  const { m, href } = useI18n();
  const path = stripLang(usePathname());
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    // Takes no height itself, so colour blocks can run underneath it.
    <header className="sticky top-0 z-40 h-0">
      <div className="relative z-10 mx-3 flex h-16 translate-y-[calc(0.75rem+env(safe-area-inset-top))] items-center justify-between gap-3 rounded-full bg-white pl-3 pr-2 text-ink shadow-[0_2px_16px_rgba(10,61,44,.14)] md:mx-auto md:max-w-5xl">
        <Link href={href("/")} className="group flex items-center gap-2.5" aria-label={m.nav.home}>
          <Flower className="h-10 w-10 text-green transition-transform duration-700 motion-safe:group-hover:rotate-[72deg]" />
          <span className="whitespace-nowrap font-display text-lg leading-none max-[374px]:text-sm sm:text-xl">Jasmine Crochet</span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex xl:gap-8" aria-label={m.nav.main}>
          <ShopMenu />
          {LINKS.map((l) => (
            <Link key={l.path} href={href(l.path)} aria-current={path === l.path ? "page" : undefined} className="nav-link whitespace-nowrap decoration-2 aria-[current]:underline">
              {l.label(m)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {SHOW_LANGUAGE_SWITCHER && <LanguageSwitcher className="hidden sm:grid" />}
          <button
            onClick={open}
            className="relative flex items-center gap-2 rounded-full bg-ink px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent"
            aria-label={fmt(m.basket.open, { n: hydrated ? itemCount : 0 })}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            <span className="hidden sm:inline">{m.basket.button}</span>
            {hydrated && itemCount > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-pink px-1 text-xs font-semibold text-ink">
                {itemCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="grid h-11 w-11 place-items-center rounded-full transition hover:bg-pink lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? m.nav.closeMenu : m.nav.openMenu}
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
  const { m, href } = useI18n();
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
        aria-label={m.nav.main}
        className="fixed inset-0 flex flex-col justify-between overflow-y-auto bg-pink pt-28 lg:hidden"
      >
        <ul className="px-6">
          <li>
            <Link ref={first} href={href(shopPath())} onClick={onClose} className="block py-2 font-display text-[2.25rem] leading-tight">
              {m.nav.shop}
            </Link>
            <ul className="mb-4 mt-1 border-l-2 border-ink pl-5">
              {CATEGORIES.map((id) => (
                <li key={id}>
                  <Link href={href(shopPath(id))} onClick={onClose} className="block py-2.5 text-xl font-medium leading-tight">
                    {navLabel(m, id)}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
          {LINKS.map((l) => (
            <li key={l.path}>
              <Link href={href(l.path)} onClick={onClose} className="block py-2 font-display text-[2.25rem] leading-tight">
                {l.label(m)}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-5 px-6 pb-8 pt-8 text-[0.9375rem] font-medium">
          {SHOW_LANGUAGE_SWITCHER && <div className="w-full"><LanguageSwitcher full className="grid sm:hidden" /></div>}
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            @jasmine.crochet.gr
          </a>
          <button
            onClick={() => {
              onClose();
              window.dispatchEvent(new Event(SHOW_INSTALL_EVENT));
            }}
            className="underline underline-offset-4"
          >
            {m.install.link}
          </button>
        </div>
      </nav>
    </>
  );
}
