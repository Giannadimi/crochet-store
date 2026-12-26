import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import type { Staff } from "@/lib/admin-auth";
import { can, ROLES, type Area } from "@/lib/roles";

const TABS: { id: Area; label: string }[] = [
  { id: "orders", label: "Orders" },
  { id: "products", label: "Products" },
  { id: "team", label: "Team" },
];

export function AdminHeader({ staff, title, current }: { staff: Staff; title: string; current: Area | "account" }) {
  // Someone with a temporary password can't open anything else until they change it.
  const tabs = staff.mustChangePassword ? [] : TABS.filter((t) => can(staff.role, t.id));
  return (
    <header>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Studio" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <Link
              key={t.id}
              href={`/admin/${t.id}`}
              aria-current={t.id === current ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${t.id === current ? "border-ink bg-ink text-linen" : "border-oat-dark hover:bg-oat/50"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="flex min-w-0 items-center gap-4">
          <Link href="/admin/account" aria-current={current === "account" ? "page" : undefined} className="min-w-0 text-right text-sm hover:underline">
            <span className="block break-words font-medium">{staff.name}</span>
            <span className="block text-xs text-ink-soft">{ROLES[staff.role].label} · My account</span>
          </Link>
          <form action={logoutAction} className="shrink-0">
            <button className="btn-secondary px-4 py-2 text-sm">Sign out</button>
          </form>
        </div>
      </div>
      <p className="eyebrow mt-8 text-magenta-deep">Studio</p>
      <h1 className="mt-2 font-display text-4xl">{title}</h1>
    </header>
  );
}
