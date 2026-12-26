"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { can, type Area, type Role } from "@/lib/roles";

const TABS: { id: Area; label: string }[] = [
  { id: "orders", label: "Orders" },
  { id: "products", label: "Products" },
  { id: "team", label: "Team" },
];

export function AdminTabs({ role }: { role: Role }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Jasmine's Studio" className="order-last flex w-full gap-1 md:order-none md:w-auto">
      {TABS.filter((t) => can(role, t.id)).map((t) => {
        const href = `/admin/${t.id}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={t.id}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex-1 rounded-lg px-3 py-1.5 text-center text-sm font-medium transition md:flex-none ${active ? "bg-oat text-ink" : "text-ink-soft hover:text-ink"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
