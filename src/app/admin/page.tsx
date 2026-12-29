import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OrderBadge } from "@/components/OrderBadge";
import { ProductPicture } from "@/components/ProductPicture";
import { StockBadge } from "@/components/StockBadge";
import { requireSignedIn, type Staff } from "@/lib/admin-auth";
import { getAllProducts, getOrderProducts } from "@/lib/catalog";
import { orders } from "@/lib/orders";
import { findProduct, stockStatus } from "@/lib/products";
import { can } from "@/lib/roles";
import { SHOP_TIME_ZONE } from "@/lib/ship-date";
import { formatShortDate, shipDeadline } from "@/lib/tracking";

export const metadata: Metadata = { title: "Home" };
export const dynamic = "force-dynamic";

const LIST = 6;

function greeting(): string {
  const hour = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: SHOP_TIME_ZONE }));
  return hour < 5 || hour >= 18 ? "Good evening" : hour < 12 ? "Good morning" : "Good afternoon";
}

/** What needs attention today. Each part only shows to people whose role includes it. */
export default async function AdminHomePage() {
  const staff: Staff = await requireSignedIn();
  if (staff.mustChangePassword) redirect("/admin/account");
  const [work, stock] = await Promise.all([
    can(staff.role, "orders") ? loadWork() : null,
    can(staff.role, "products") ? loadStock() : null,
  ]);
  const { counts } = work ?? {};
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: SHOP_TIME_ZONE });

  return (
    <div>
      <p className="text-sm text-ink-soft">{today}</p>
      <h1 className="mt-1 break-words font-display text-4xl">{greeting()}, {staff.name.split(" ")[0]}</h1>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {work && <Tile href="/admin/orders" label="Orders to do" value={counts?.open ?? work.total} />}
        {counts && <Tile href="/admin/orders" label="Past ship-by date" value={counts.late} alert />}
        {counts && <Tile href="/admin/orders?status=unpaid" label="Waiting for payment" value={counts.unpaid} />}
        {stock && <Tile href="/admin/products?status=sold-out" label="Sold out" value={stock.soldOut} alert />}
      </div>

      <div className={`mt-6 grid items-start gap-6 ${work && stock ? "xl:grid-cols-[1.5fr_1fr]" : ""}`}>
        {work && (
          <Panel title="Ship next" href="/admin/orders" link="All orders">
            {work.orders.length === 0 ? (
              <Empty title="You're all caught up" text="New orders show up here as soon as they're paid." />
            ) : (
              <ul className="divide-y divide-oat">
                {work.orders.map((o) => {
                  const deadline = shipDeadline(work.catalog, o);
                  const product = findProduct(work.catalog, o.lines[0]?.productId ?? "");
                  const count = o.lines.reduce((n, l) => n + l.quantity, 0);
                  return (
                    <li key={o.sessionId}>
                      <Link href={`/admin/orders/${o.sessionId}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-linen">
                        <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-cream">
                          {product && <ProductPicture product={product} color={product.colors.find((c) => c.id === o.lines[0].colorId) ?? product.colors[0]} artClassName="p-1.5" decorative />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{o.customerName ?? o.email ?? "Customer"}</span>
                          <span className="block truncate text-xs text-ink-soft">
                            {product?.name ?? o.lines[0]?.name}{count > 1 && ` +${count - 1} more`}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <OrderBadge order={o} />
                          {deadline && (
                            <span className={`mt-1 block text-xs ${deadline.late ? "font-semibold text-magenta-deep" : "text-ink-soft"}`}>
                              {deadline.late ? "Late, due" : "Ship by"} {formatShortDate(deadline.date)}
                            </span>
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        )}

        {stock && (
          <Panel title="Running low" href="/admin/products" link="All products">
            {stock.low.length === 0 ? (
              <Empty title="Plenty in stock" text="Products with 3 or fewer left show up here." />
            ) : (
              <ul className="divide-y divide-oat">
                {stock.low.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-linen">
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-cream">
                        <ProductPicture product={p} color={p.colors[0]} artClassName="p-1.5" decorative />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                      <StockBadge product={p} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}

async function loadWork() {
  const [counts, list] = await Promise.all([orders().countOrders(), orders().pageOrders("open", 1, LIST)]);
  return { counts, orders: list.orders, total: list.total, catalog: await getOrderProducts(...list.orders) };
}

async function loadStock() {
  const all = await getAllProducts();
  const low = all.filter((p) => ["low", "sold-out"].includes(stockStatus(p))).sort((a, b) => a.stock - b.stock);
  return { low: low.slice(0, LIST), soldOut: low.filter((p) => p.stock === 0).length };
}

/** `alert`: anything above 0 is a problem, so it turns red. */
function Tile({ href, label, value, alert = false }: { href: string; label: string; value: number; alert?: boolean }) {
  return (
    <Link href={href} className="rounded-xl border border-oat bg-white p-4 transition hover:border-oat-dark hover:shadow-sm focus-visible:outline-2 focus-visible:outline-accent sm:p-5">
      <span className="block text-sm text-ink-soft">{label}</span>
      <span className={`mt-1 block text-3xl font-semibold tabular-nums ${alert && value > 0 ? "text-magenta-deep" : ""}`}>{value}</span>
    </Link>
  );
}

function Panel({ title, href, link, children }: { title: string; href: string; link: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-oat bg-white">
      <div className="flex items-center justify-between gap-4 border-b border-oat px-5 py-3.5">
        <h2 className="font-display text-2xl">{title}</h2>
        <Link href={href} className="text-sm font-medium text-accent hover:underline">{link}</Link>
      </div>
      {children}
    </section>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-ink-soft">{text}</p>
    </div>
  );
}
