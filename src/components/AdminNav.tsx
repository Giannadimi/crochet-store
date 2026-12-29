"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { HomeIcon, ParcelIcon, PeopleIcon, TagIcon } from "@/components/ActionIcons";
import { LinkPending } from "@/components/LinkPending";
import { can, type Area, type Role } from "@/lib/roles";

const PAGES: { area?: Area; href: string; label: string; Icon: ComponentType }[] = [
  { href: "/admin", label: "Home", Icon: HomeIcon },
  { area: "orders", href: "/admin/orders", label: "Orders", Icon: ParcelIcon },
  { area: "products", href: "/admin/products", label: "Products", Icon: TagIcon },
  { area: "team", href: "/admin/team", label: "Team", Icon: PeopleIcon },
];

/** The studio's pages this person can open: a list in the side menu, or tabs along the bottom on phones. */
export function AdminNav({ role, variant }: { role: Role; variant: "side" | "bottom" }) {
  const pathname = usePathname();
  const side = variant === "side";
  return (
    <nav aria-label="Studio" className={side ? "grid gap-1" : "flex"}>
      {PAGES.filter((p) => !p.area || can(role, p.area)).map(({ href, label, Icon }) => {
        const active = pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
        const look = side
          ? `gap-3 rounded-lg px-3 py-2.5 text-sm ${active ? "bg-pink text-ink" : "text-brand-cream hover:bg-white/10"}`
          : `min-h-14 flex-1 flex-col justify-center gap-1 text-xs ${active ? "text-ink" : "text-ink-soft"}`;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`relative flex items-center font-medium transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current ${look}`}
          >
            <span className={side ? "contents" : `grid h-7 w-14 place-items-center rounded-full transition ${active ? "bg-pink" : ""}`}><Icon /></span>
            {label}
            <LinkPending />
          </Link>
        );
      })}
    </nav>
  );
}
