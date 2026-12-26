import type { Metadata } from "next";
import Link from "next/link";
import { EyeIcon, PencilIcon } from "@/components/ActionIcons";
import { AdminHeader } from "@/components/AdminHeader";
import { Pager, parsePage } from "@/components/Pager";
import { ProductPicture } from "@/components/ProductPicture";
import { requireStaff } from "@/lib/admin-auth";
import { getAllProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { clampPage } from "@/lib/orders";
import { availabilityLabel, lowestPriceCents } from "@/lib/products";

export const metadata: Metadata = { title: "Studio products" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  await requireStaff("products", "/admin/products");
  const all = await getAllProducts();
  const page = clampPage(parsePage((await searchParams).page), all.length, PAGE_SIZE);

  return (
    <div>
      <AdminHeader title="Products" />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-soft">
          {all.length} products, {all.filter((p) => p.hidden).length} hidden from the shop
        </p>
        <Link href="/admin/products/new" className="btn-primary">+ Add a product</Link>
      </div>

      <ul className="mt-6 divide-y divide-oat overflow-hidden rounded-2xl border border-oat bg-white">
        {all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 hover:bg-linen">
            <Link href={`/admin/products/${p.id}`} className="flex min-w-0 flex-1 basis-64 items-center gap-4">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-cream">
                <ProductPicture product={p} color={p.colors[0]} artClassName="p-1.5" decorative />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words font-medium">{p.name}</span>
                <span className="block text-xs text-ink-soft">
                  {availabilityLabel(p.availability)}
                  {!p.images?.length && " · no photo yet"}
                </span>
              </span>
              <span className="shrink-0 text-right text-sm">
                <span className="block font-medium">{formatPrice(lowestPriceCents(p))}</span>
                {p.hidden ? (
                  <span className="block text-xs text-ink-soft">Hidden</span>
                ) : p.stock === 0 ? (
                  <span className="block text-xs font-semibold text-magenta-deep">Sold out</span>
                ) : (
                  <span className="block text-xs text-ink-soft">{p.stock} available</span>
                )}
              </span>
            </Link>
            <span className="ml-auto flex w-44 shrink-0 items-center justify-end gap-2">
              {/* Hidden products have no page in the shop to look at. */}
              {!p.hidden && (
                <Link href={`/products/${p.slug}`} target="_blank" aria-label={`View ${p.name} in the shop`} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-ink-soft hover:text-ink hover:underline">
                  <EyeIcon /> View
                </Link>
              )}
              <Link href={`/admin/products/${p.id}`} aria-label={`Edit ${p.name}`} className="btn-secondary gap-1.5 px-4 py-2 text-sm">
                <PencilIcon /> Edit
              </Link>
            </span>
          </li>
        ))}
      </ul>
      <Pager label="Products" page={page} total={all.length} size={PAGE_SIZE} href={(n) => `/admin/products?page=${n}`} />
    </div>
  );
}
