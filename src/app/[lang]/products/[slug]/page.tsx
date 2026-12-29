import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { ProductDetail } from "@/components/ProductDetail";
import { ProductCard } from "@/components/ProductCard";
import { getShopProducts } from "@/lib/catalog";
import { lowestPriceCents, maxQuantity } from "@/lib/products";
import { siteUrl } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import { alternates, pageI18n } from "@/lib/messages";
import { breadcrumbJsonLd, shareCard } from "@/lib/seo";
import { shopPath } from "@/lib/shop";
import { toneAt } from "@/lib/tones";

type Params = Promise<{ lang: string; slug: string }>;

const bySlug = async (lang: Lang, slug: string) => (await getShopProducts(lang)).find((p) => p.slug === slug);

export async function generateStaticParams() {
  return (await getShopProducts("en")).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang } = await pageI18n(params);
  const product = await bySlug(lang, (await params).slug);
  if (!product) return {};
  return {
    title: product.name,
    description: [product.tagline, product.fiber && `${product.fiber}.`].filter(Boolean).join(" ") || product.description.slice(0, 160),
    openGraph: shareCard(lang, product.images?.[0]),
    alternates: alternates(lang, `/products/${product.slug}`),
  };
}

// Doesn't read ?color= here: that would build the page again for every visitor. ProductDetail does it in the browser.
export default async function ProductPage({ params }: { params: Params }) {
  const { lang, m, href } = await pageI18n(params);
  const { slug } = await params;
  const product = await bySlug(lang, slug);
  if (!product) notFound();

  const all = await getShopProducts(lang);
  const tone = all.findIndex((p) => p.id === product.id);
  const related = all.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.id,
    description: product.description,
    ...(product.fiber ? { material: product.fiber } : {}),
    ...(product.images?.length ? { image: product.images.map((src) => new URL(src, siteUrl()).toString()) } : {}),
    brand: { "@type": "Brand", name: "Jasmine Crochet" },
    offers: {
      "@type": "Offer",
      priceCurrency: "EUR",
      price: (lowestPriceCents(product) / 100).toFixed(2),
      availability:
        maxQuantity(product) === 0
          ? "https://schema.org/SoldOut"
          : product.availability.type === "made-to-order"
            ? "https://schema.org/PreOrder"
            : "https://schema.org/InStock",
      url: `${siteUrl()}${href(`/products/${product.slug}`)}`,
    },
  };

  return (
    <>
      <ProductDetail
        product={product}
        tone={toneAt(tone)}
        breadcrumb={
          <nav className="text-sm text-ink-soft" aria-label={m.product.breadcrumb}>
            <Link href={href("/shop")} className="hover:underline">{m.product.shop}</Link>
            <span className="mx-2" aria-hidden>/</span>
            <Link href={href(shopPath(product.category))} className="hover:underline">{m.nav[product.category]}</Link>
          </nav>
        }
      />

      {related.length > 0 && (
        <section className="wrap pt-14 md:pt-20">
          <h2 className="title mb-6 md:mb-8">{m.product.related}</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-5 lg:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} tone={toneAt(tone + i + 1)} />
            ))}
          </div>
        </section>
      )}

      <JsonLd data={jsonLd} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: m.product.shop, path: href(shopPath()) },
          { name: m.nav[product.category], path: href(shopPath(product.category)) },
          { name: product.name, path: href(`/products/${product.slug}`) },
        ])}
      />
    </>
  );
}
