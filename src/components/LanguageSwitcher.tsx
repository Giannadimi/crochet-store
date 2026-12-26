"use client";

import { usePathname } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { LANG_COOKIE, LANG_NAMES, LANGS, localPath, stripLang } from "@/lib/i18n";

/** EN / ΕΛ. Opens the same page in the other language and remembers the choice for a year. */
export function LanguageSwitcher({ className = "", full = false }: { className?: string; full?: boolean }) {
  const { lang, m } = useI18n();
  const path = stripLang(usePathname());
  return (
    <div role="group" aria-label={m.nav.language} className={`flex items-center rounded-full border border-ink/25 p-0.5 text-sm ${className}`}>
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
          }}
          className={`grid h-8 place-items-center rounded-full font-medium transition ${full ? "px-4" : "min-w-9 px-2"} ${l === lang ? "bg-ink text-white" : "hover:bg-butter"}`}
        >
          {full ? LANG_NAMES[l].full : LANG_NAMES[l].short}
        </a>
      ))}
    </div>
  );
}
