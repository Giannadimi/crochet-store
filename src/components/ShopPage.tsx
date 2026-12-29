import Link from "next/link";
import { Flower } from "@/components/Flower";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/components/ProductGrid";
import { getShopProducts } from "@/lib/catalog";
import type { Lang, Messages } from "@/lib/i18n";
import { i18nFor } from "@/lib/messages";
import { breadcrumbJsonLd } from "@/lib/seo";
import { byCategory, onPage, SHOP_PAGES, shopPath, type ShopPageId } from "@/lib/shop";
import { toneAt } from "@/lib/tones";

export const shopPageTitle = (m: Messages, page?: ShopPageId) =>
  page ? m.nav[page === "made-to-order" ? "madeToOrder" : page] : m.catalog.title;

export const shopPageIntro = (m: Messages, page?: ShopPageId) =>
  !page ? m.hero.intro : page === "made-to-order" ? m.catalog.madeToOrderIntro : m.catalog[`${page}Intro`];

/** One category on a page of its own, or everything when there's no `page`. */
export async function ShopPage({ lang, page }: { lang: Lang; page?: ShopPageId }) {
  const { m, href } = i18nFor(lang);
  const products = onPage(await getShopProducts(lang), page);
  // Each page has its own colour: pink, lilac, butter, and green for everything.
  const tone = toneAt(page ? SHOP_PAGES.indexOf(page) : 3);
  // Pages with both categories on them keep the two apart.
  const groups = page && page !== "made-to-order" ? [] : byCategory(products);

  return (
    <>
      {page && <JsonLd data={breadcrumbJsonLd([{ name: m.product.shop, path: href(shopPath()) }, { name: shopPageTitle(m, page), path: href(shopPath(page)) }])} />}
      <section className="relative -mt-28 overflow-hidden" style={{ backgroundColor: tone.bg, color: tone.text }}>
        <span aria-hidden className="absolute -right-24 -top-10 block w-80 md:right-0 md:w-[26rem]" style={{ color: tone.soft }}>
          <Flower className="h-full w-full" />
        </span>
        <div className="wrap relative pb-8 pt-32 md:pb-10 md:pt-36">
          <h1 className="title-hero">{shopPageTitle(m, page)}</h1>
          <p className="mt-4 max-w-xl leading-relaxed">{shopPageIntro(m, page)}</p>
          <nav aria-label={m.catalog.categories} className="mt-7 flex flex-wrap gap-2">
            {[undefined, ...SHOP_PAGES].map((id) => {
              const current = id === page;
              return (
                <Link
                  key={id ?? "all"}
                  href={href(shopPath(id))}
                  aria-current={current ? "page" : undefined}
                  className={`shrink-0 rounded-full border-[1.5px] px-4 py-2.5 text-sm font-medium ${current ? "" : "border-current underline-offset-4 hover:underline"}`}
                  style={current ? { backgroundColor: tone.text, borderColor: tone.text, color: tone.text === "#ffffff" ? tone.bg : "#ffffff" } : undefined}
                >
                  {id ? shopPageTitle(m, id) : m.catalog.all}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      <div className="wrap space-y-14 pt-10 md:space-y-20 md:pt-14">
        {products.length === 0 && <p className="text-ink-soft">{m.catalog.empty}</p>}
        {groups.map((g) => (
          <section key={g.category}>
            <h2 className="title mb-6 md:mb-8">{m.nav[g.category]}</h2>
            <ProductGrid products={g.products} />
          </section>
        ))}
        {groups.length === 0 && products.length > 0 && <ProductGrid products={products} />}
      </div>
    </>
  );
}
