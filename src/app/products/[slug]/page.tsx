import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/ProductDetail";
import { ProductCard } from "@/components/ProductCard";
import { getShopProducts } from "@/lib/catalog";
import { lowestPriceCents, maxQuantity } from "@/lib/products";
import { siteUrl } from "@/lib/format";
import { toneAt } from "@/lib/tones";

type Params = Promise<{ slug: string }>;
type Search = Promise<{ color?: string | string[] }>;

const bySlug = async (slug: string) => (await getShopProducts()).find((p) => p.slug === slug);

export async function generateStaticParams() {
  return (await getShopProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const product = await bySlug((await params).slug);
  if (!product) return {};
  return {
    title: product.name,
    description: [product.tagline, product.fiber && `${product.fiber}.`].filter(Boolean).join(" ") || product.description.slice(0, 160),
    ...(product.images?.[0] ? { openGraph: { images: [product.images[0]] } } : {}),
    alternates: { canonical: `/products/${product.slug}` },
  };
}

export default async function ProductPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { slug } = await params;
  const product = await bySlug(slug);
  if (!product) notFound();
  const color = (await searchParams).color;

  const all = await getShopProducts();
  const tone = all.findIndex((p) => p.id === product.id);
  const related = all.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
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
      url: `${siteUrl()}/products/${product.slug}`,
    },
  };

  return (
    <>
      <ProductDetail
        product={product}
        initialColorId={typeof color === "string" ? color : undefined}
        tone={toneAt(tone)}
        breadcrumb={
          <nav className="text-sm text-ink-soft" aria-label="Breadcrumb">
            <Link href="/#shop" className="hover:underline">Shop</Link>
            <span className="mx-2" aria-hidden>/</span>
            <Link href={`/?category=${product.category}#shop`} className="capitalize hover:underline">{product.category}</Link>
          </nav>
        }
      />

      {related.length > 0 && (
        <section className="wrap pt-14 md:pt-20">
          <h2 className="title mb-6 md:mb-8">More like this</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-5 lg:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} tone={toneAt(tone + i + 1)} />
            ))}
          </div>
        </section>
      )}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
