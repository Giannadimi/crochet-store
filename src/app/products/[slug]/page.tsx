import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/ProductDetail";
import { ProductCard } from "@/components/ProductCard";
import { getProductBySlug, lowestPriceCents, maxQuantity, products } from "@/lib/products";
import { siteUrl } from "@/lib/format";

type Params = Promise<{ slug: string }>;
type Search = Promise<{ color?: string | string[] }>;

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const product = getProductBySlug((await params).slug);
  if (!product) return {};
  return {
    title: product.name,
    description: `${product.tagline} ${product.fiber}.`,
    alternates: { canonical: `/products/${product.slug}` },
  };
}

export default async function ProductPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();
  const color = (await searchParams).color;

  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    material: product.fiber,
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
    <div className="mx-auto max-w-6xl px-5 pt-8">
      <nav className="mb-6 text-sm text-ink-soft" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Shop</Link>
        <span className="mx-2">/</span>
        <Link href={`/?category=${product.category}#shop`} className="capitalize hover:text-ink">{product.category}</Link>
      </nav>

      <ProductDetail product={product} initialColorId={typeof color === "string" ? color : undefined} />

      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="mb-6 font-display text-3xl">You might also like</h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
