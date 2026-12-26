import type { Metadata } from "next";
import Link from "next/link";
import { EyeIcon, PencilIcon } from "@/components/ActionIcons";
import { AdminHeader } from "@/components/AdminHeader";
import { Badge } from "@/components/Badge";
import { Pager, parsePage } from "@/components/Pager";
import { ProductPicture } from "@/components/ProductPicture";
import { pickTab, StatusTabs } from "@/components/StatusTabs";
import { requireStaff } from "@/lib/admin-auth";
import { getAllProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { clampPage } from "@/lib/orders";
import { availabilityLabel, lowestPriceCents, type Product } from "@/lib/products";

export const metadata: Metadata = { title: "Studio products" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;
/** This many or fewer left counts as low stock. */
const LOW_STOCK = 3;

type Status = "in-stock" | "low" | "sold-out" | "hidden";

function statusOf(p: Product): Status {
  if (p.hidden) return "hidden";
  if (p.stock === 0) return "sold-out";
  return p.stock <= LOW_STOCK ? "low" : "in-stock";
}

function StatusBadge({ product: p }: { product: Product }) {
  switch (statusOf(p)) {
    case "hidden":
      return <Badge>Hidden</Badge>;
    case "sold-out":
      return <Badge tone="red">Sold out</Badge>;
    case "low":
      return <Badge tone="amber">Only {p.stock} left</Badge>;
    default:
      return <Badge tone="green">{p.stock} in stock</Badge>;
  }
}

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ status?: string | string[]; page?: string | string[] }> }) {
  await requireStaff("products", "/admin/products");
  const all = await getAllProducts();
  const q = await searchParams;
  const count = (status: Status) => all.filter((p) => statusOf(p) === status).length;
  const tabs = [
    { id: "all", label: "All", count: all.length },
    { id: "in-stock", label: "In stock", count: count("in-stock") },
    { id: "low", label: "Low stock", count: count("low") },
    { id: "sold-out", label: "Sold out", count: count("sold-out") },
    { id: "hidden", label: "Hidden", count: count("hidden") },
  ];
  const tab = pickTab(tabs, q.status);
  const shown = tab.id === "all" ? all : all.filter((p) => statusOf(p) === tab.id);
  const page = clampPage(parsePage(q.page), shown.length, PAGE_SIZE);

  return (
    <div>
      <AdminHeader title="Products">
        <Link href="/admin/products/new" className="btn-primary">Add product</Link>
      </AdminHeader>
      <StatusTabs label="Product status" base="/admin/products" tabs={tabs} current={tab.id} />

      {shown.length === 0 && (
        <p className="mt-4 rounded-2xl border border-oat bg-white px-4 py-12 text-center text-sm text-ink-soft">No products here.</p>
      )}
      <ul className="mt-4 divide-y divide-oat overflow-hidden empty:hidden rounded-2xl border border-oat bg-white">
        {shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((p) => (
          <li key={p.id} className="flex items-center gap-1 pr-2 transition hover:bg-linen sm:pr-3">
            <Link href={`/admin/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-3 sm:gap-4 sm:pl-4">
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cream">
                <ProductPicture product={p} color={p.colors[0]} artClassName="p-1.5" decorative />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-medium">{p.name}</span>
                <span className="block text-xs text-ink-soft">
                  {formatPrice(lowestPriceCents(p))}
                  <span className="hidden sm:inline"> · {availabilityLabel(p.availability)}</span>
                </span>
              </span>
              {!p.images?.length && <span className="hidden sm:flex"><Badge>No photo</Badge></span>}
              <StatusBadge product={p} />
            </Link>
            {/* Hidden products have no page in the shop to look at. The gap keeps the icons lined up. */}
            {p.hidden ? (
              <span className="w-10 shrink-0" />
            ) : (
              <Link href={`/products/${p.slug}`} target="_blank" title="View in shop" aria-label={`View ${p.name} in the shop`} className="icon-btn">
                <EyeIcon />
              </Link>
            )}
            <Link href={`/admin/products/${p.id}`} title="Edit" aria-label={`Edit ${p.name}`} className="icon-btn">
              <PencilIcon />
            </Link>
          </li>
        ))}
      </ul>
      <Pager label="Products" page={page} total={shown.length} size={PAGE_SIZE} href={(n) => `/admin/products?status=${tab.id}&page=${n}`} />
    </div>
  );
}
