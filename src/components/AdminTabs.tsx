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
    <nav aria-label="Studio" className="order-last flex w-full gap-2 md:order-none md:w-auto">
      {TABS.filter((t) => can(role, t.id)).map((t) => {
        const href = `/admin/${t.id}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={t.id}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition ${active ? "border-ink bg-ink text-linen" : "border-oat-dark hover:bg-oat/50"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
