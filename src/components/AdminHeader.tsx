import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";

const TABS = [
  { id: "orders", label: "Orders", href: "/admin/orders" },
  { id: "products", label: "Products", href: "/admin/products" },
] as const;

export function AdminHeader({ title, current }: { title: string; current: (typeof TABS)[number]["id"] }) {
  return (
    <header>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Studio" className="flex gap-2">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={t.href}
              aria-current={t.id === current ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${t.id === current ? "border-ink bg-ink text-linen" : "border-oat-dark hover:bg-oat/50"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <form action={logoutAction}>
          <button className="btn-secondary px-4 py-2 text-sm">Sign out</button>
        </form>
      </div>
      <p className="eyebrow mt-8 text-magenta-deep">Studio</p>
      <h1 className="mt-2 font-display text-4xl">{title}</h1>
    </header>
  );
}
