import type { MetadataRoute } from "next";
import { getShopProducts } from "@/lib/catalog";
import { siteUrl } from "@/lib/format";
import { LANGS, localPath } from "@/lib/i18n";
import { SHOP_PAGES, shopPath } from "@/lib/shop";

// Also rebuilt whenever a product is saved in the studio.
export const revalidate = 300;

/** Every page search engines should list, in both languages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getShopProducts("en");
  const paths = ["/", shopPath(), ...SHOP_PAGES.map(shopPath), "/help", ...products.map((p) => `/products/${p.slug}`)];
  const url = (lang: (typeof LANGS)[number], path: string) => siteUrl() + localPath(lang, path);
  return paths.flatMap((path) => {
    const languages = Object.fromEntries(LANGS.map((lang) => [lang, url(lang, path)]));
    return LANGS.map((lang) => ({ url: url(lang, path), alternates: { languages } }));
  });
}
