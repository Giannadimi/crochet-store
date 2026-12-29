import type { Metadata } from "next";
import { LOGOS, SHARE_IMAGE, SOCIALS } from "@/lib/brand";
import { siteUrl } from "@/lib/format";
import type { Lang } from "@/lib/i18n";

/** How a shared link looks. `image`: a photo to show instead of the shop's own picture. */
export const shareCard = (lang: Lang, image?: string): NonNullable<Metadata["openGraph"]> => ({
  type: "website",
  siteName: "Jasmine Crochet",
  locale: lang === "el" ? "el_GR" : "en_GB",
  images: [image ?? SHARE_IMAGE],
});

/** The shop itself, for search engines. */
export const shopJsonLd = (lang: Lang) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "OnlineStore",
      "@id": `${siteUrl()}/#shop`,
      name: "Jasmine Crochet",
      url: siteUrl(),
      logo: siteUrl() + LOGOS.flowerOnCream.src,
      image: siteUrl() + SHARE_IMAGE.url,
      sameAs: SOCIALS.map((s) => s.url).filter(Boolean),
    },
    { "@type": "WebSite", name: "Jasmine Crochet", url: siteUrl(), inLanguage: lang, publisher: { "@id": `${siteUrl()}/#shop` } },
  ],
});

/** "Shop / Wearables / Cardigan" above a search result. Paths already include the language. */
export const breadcrumbJsonLd = (steps: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: steps.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, item: siteUrl() + s.path })),
});
