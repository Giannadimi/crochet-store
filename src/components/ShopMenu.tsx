"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Flower } from "@/components/Flower";
import { useI18n } from "@/components/I18nProvider";
import { stripLang } from "@/lib/i18n";
import { CATEGORIES, navLabel, shopPath } from "@/lib/shop";
import { toneAt } from "@/lib/tones";

/** "Shop" in the top bar, with the categories under it. Opens on hover; the arrow opens it by keyboard or touch. */
export function ShopMenu() {
  const { m, href } = useI18n();
  const path = stripLang(usePathname());
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const arrow = useRef<HTMLButtonElement>(null);
  const inShop = [undefined, ...CATEGORIES].some((c) => path === shopPath(c));

  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (box.current?.contains(document.activeElement)) arrow.current?.focus();
      setOpen(false);
    };
    const onPress = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  return (
    <div
      ref={box}
      className="relative flex items-center"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <Link href={href(shopPath())} onClick={() => setOpen(false)} aria-current={path === shopPath() ? "page" : undefined} className={`nav-link decoration-2 ${inShop ? "underline" : ""}`}>
        {m.nav.shop}
      </Link>
      <button
        ref={arrow}
        type="button"
        // A mouse has already opened it by getting here, so a click mustn't close it again.
        onClick={(e) => setOpen((o) => ((e.nativeEvent as PointerEvent).pointerType === "mouse" ? true : !o))}
        aria-expanded={open}
        aria-controls="shop-menu"
        aria-label={m.nav.categories}
        className="grid h-9 w-7 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-accent"
      >
        <svg viewBox="0 0 24 24" className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        // The space above the card belongs to the menu, so it stays open on the way down.
        <div id="shop-menu" className="absolute left-1/2 top-full w-[26rem] -translate-x-1/2 pt-6">
          <div className="rounded-3xl bg-white p-3 shadow-[0_12px_40px_rgba(10,61,44,.2)]">
            <ul className="grid grid-cols-2 gap-3">
              {CATEGORIES.map((id, i) => {
                const tone = toneAt(i);
                return (
                  <li key={id}>
                    <Link
                      href={href(shopPath(id))}
                      onClick={() => setOpen(false)}
                      aria-current={path === shopPath(id) ? "page" : undefined}
                      className="group relative flex h-36 items-end overflow-hidden rounded-2xl p-3.5 font-semibold leading-tight underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-[current]:underline"
                      style={{ backgroundColor: tone.bg, color: tone.text }}
                    >
                      <span aria-hidden className="absolute -right-6 -top-6 block w-32" style={{ color: tone.petals }}>
                        <Flower outline={tone.outline} className="h-full w-full transition-transform duration-700 motion-safe:group-hover:rotate-[72deg]" />
                      </span>
                      <span className="relative">{navLabel(m, id)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link href={href(shopPath())} onClick={() => setOpen(false)} className="mt-2 block rounded-2xl px-3.5 py-3 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent">
              {m.nav.shopAll} <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
