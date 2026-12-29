import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin-auth";
import { getAllProducts } from "@/lib/catalog";
import { greekTexts } from "@/lib/messages";
import { toDraft } from "@/lib/product-draft";
import { ProductForm } from "../ProductForm";

export const metadata: Metadata = { title: "Edit product" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

export default async function EditProductPage({ params, searchParams }: Props) {
  const { id } = await params;
  await requireStaff("products", `/admin/products/${id}`);
  const product = (await getAllProducts()).find((p) => p.id === id);
  if (!product) notFound();
  const { saved } = await searchParams;
  const where = product.hidden ? "It's hidden from the shop." : "It's live in the shop.";

  return (
    <div>
      <Link href="/admin/products" className="text-sm text-ink-soft hover:text-ink">← Products</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <h1 className="min-w-0 break-words font-display text-4xl">{product.name}</h1>
        {!product.hidden && (
          <Link href={`/products/${product.slug}`} target="_blank" className="btn-secondary px-4 py-2 text-sm">View in shop ↗</Link>
        )}
      </div>
      {/* Remount after each save (`saved` is its time) so the form shows exactly what was stored. */}
      <ProductForm
        key={`${saved}${JSON.stringify(product)}`}
        id={product.id}
        initial={toDraft({ ...product, el: greekTexts(product) })}
        notice={saved ? `${saved === "new" ? "Product added." : "Saved."} ${where}` : null}
      />
    </div>
  );
}
