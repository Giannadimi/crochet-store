import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/admin-auth";
import { toDraft } from "@/lib/product-draft";
import { ProductForm } from "../ProductForm";

export const metadata: Metadata = { title: "Add a product" };
export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireStaff("products", "/admin/products/new");
  return (
    <div>
      <Link href="/admin/products" className="text-sm text-ink-soft hover:text-ink">← All products</Link>
      <h1 className="mt-4 font-display text-4xl">Add a product</h1>
      <ProductForm id={null} initial={toDraft()} />
    </div>
  );
}
