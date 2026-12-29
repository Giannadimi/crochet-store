import { NextResponse, type NextRequest } from "next/server";
import { LANG_COOKIE, localPath, stripLang } from "@/lib/i18n";
import { isShopPage, shopPath } from "@/lib/shop";

/**
 * Language in the address: English pages are at "/…" (served from app/[lang] as "en"), Greek at "/el/…".
 * Someone arriving on an English address is sent to Greek if they picked Greek before, or if they
 * haven't picked yet and their browser is set to Greek.
 */
export function proxy(req: NextRequest) {
  const url = req.nextUrl.clone();
  const first = url.pathname.split("/")[1];

  // Categories used to be filters on the home page: keep old links and installed app shortcuts working.
  const category = url.searchParams.get("category");
  if (category && isShopPage(category) && stripLang(url.pathname) === "/") {
    url.pathname = localPath(first === "el" ? "el" : "en", shopPath(category));
    url.searchParams.delete("category");
    return NextResponse.redirect(url, 308);
  }

  if (first === "el") return NextResponse.next();
  if (first === "en") {
    url.pathname = stripLang(url.pathname);
    return NextResponse.redirect(url, 308);
  }

  // Only real page visits: background requests (prefetching, the service worker) get what they asked for.
  if (req.method === "GET" && req.headers.get("sec-fetch-dest") === "document") {
    const picked = req.cookies.get(LANG_COOKIE)?.value;
    const browser = req.headers.get("accept-language")?.trim().toLowerCase() ?? "";
    if (picked === "el" || (!picked && /^el\b/.test(browser))) {
      url.pathname = localPath("el", url.pathname);
      const res = NextResponse.redirect(url, 307);
      res.headers.set("Cache-Control", "no-store");
      return res;
    }
  }
  url.pathname = `/en${url.pathname === "/" ? "" : url.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Everything except the studio, the API, Next.js itself and files (anything with a dot).
  matcher: ["/((?!(?:api|admin|_next|product-images)(?:/|$)|.*\\..*).*)"],
};
