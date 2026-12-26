import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import { ShopIcon, SignOutIcon } from "@/components/ActionIcons";
import { AdminTabs } from "@/components/AdminTabs";
import type { Staff } from "@/lib/admin-auth";
import { LOGOS } from "@/lib/brand";
import { ROLES } from "@/lib/roles";

/** The studio's own app bar. Signed out, it's just the logo. */
export function AdminBar({ staff }: { staff: Staff | null }) {
  return (
    // Two rows on phones, so it only sticks on wider screens.
    <header className="z-40 border-b border-oat bg-white pt-[env(safe-area-inset-top)] md:sticky md:top-0">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-2.5">
        <Link href="/admin" className="flex items-center gap-2" aria-label="Jasmine Crochet studio">
          {/* Only the flower: the stamp is enlarged until its ring of text falls outside the round frame. */}
          <span className="block h-9 w-9 shrink-0 overflow-hidden rounded-full">
            <Image {...LOGOS.stampGreen} alt="" sizes="120px" priority className="h-full w-full scale-[3.2] object-contain" />
          </span>
          <span className="font-semibold">Jasmine's Studio</span>
        </Link>
        {staff && (
          <>
            {/* Someone with a temporary password can't open anything else until they change it. */}
            {!staff.mustChangePassword && <AdminTabs role={staff.role} />}
            <div className="ml-auto flex items-center gap-1">
              <Link href="/" target="_blank" title="View shop" aria-label="View shop" className="icon-btn"><ShopIcon /></Link>
              <Link
                href="/admin/account"
                title={`${staff.name} (${ROLES[staff.role].label})`}
                aria-label={`My account: ${staff.name}, ${ROLES[staff.role].label}`}
                className="icon-btn"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-accent/10 text-xs font-semibold uppercase text-accent-dark">
                  {[...staff.name][0]}
                </span>
              </Link>
              <form action={logoutAction} className="flex">
                <button title="Sign out" aria-label="Sign out" className="icon-btn"><SignOutIcon /></button>
              </form>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
