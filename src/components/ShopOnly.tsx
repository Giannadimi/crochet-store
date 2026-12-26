"use client";

import { usePathname } from "next/navigation";

/** Shop parts of the page (top bar, footer, basket) that the studio at /admin leaves out. */
export function ShopOnly({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return pathname === "/admin" || pathname.startsWith("/admin/") ? null : children;
}
