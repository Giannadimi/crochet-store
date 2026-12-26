"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { LANG_COOKIE, LANG_NAMES, LANGS, localPath, stripLang, type Lang } from "@/lib/i18n";

/** EN / ΕΛ. Opens the same page in the other language and remembers the choice for a year. */
export function LanguageSwitcher({ className = "", full = false }: { className?: string; full?: boolean }) {
  const { lang, m } = useI18n();
  const path = stripLang(usePathname());
  // The highlight slides as soon as it's tapped, while the other page loads.
  const [shown, setShown] = useState<Lang>(lang);

  useEffect(() => {
    // Coming back with the browser's Back button can restore this page as it was left.
    const reset = () => setShown(lang);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, [lang]);

  return (
    <div
      role="group"
      aria-label={m.nav.language}
      className={`relative grid-cols-2 rounded-full p-1 ${full ? "w-56 bg-white text-[0.9375rem]" : "w-[5.5rem] bg-ink/[0.07] text-[0.8125rem]"} ${className || "grid"}`}
    >
      <span
        aria-hidden
        className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-pink transition-transform duration-300 ease-[cubic-bezier(.3,1.4,.6,1)] motion-reduce:transition-none ${shown === LANGS[1] ? "translate-x-full" : ""}`}
      />
      {LANGS.map((l) => (
        // A plain link: the whole page changes language, so it has to load again.
        <a
          key={l}
          href={localPath(l, path)}
          hrefLang={l}
          lang={l}
          aria-label={LANG_NAMES[l].full}
          aria-current={l === lang ? "true" : undefined}
          onClick={(e) => {
            document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
            // Keep the chosen filter or colour, and the place on the page.
            e.currentTarget.href = localPath(l, path + location.search + location.hash);
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey) setShown(l);
          }}
          className={`relative grid place-items-center rounded-full font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ink ${full ? "h-10" : "h-9"} ${l === shown ? "text-ink" : "text-ink-soft hover:text-ink"}`}
        >
          {full ? LANG_NAMES[l].full : LANG_NAMES[l].short}
        </a>
      ))}
    </div>
  );
}
