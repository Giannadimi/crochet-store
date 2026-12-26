import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import { AdminTabs } from "@/components/AdminTabs";
import type { Staff } from "@/lib/admin-auth";
import { LOGOS } from "@/lib/brand";
import { ROLES } from "@/lib/roles";

/** The studio's own app bar. Signed out, it's just the logo. */
export function AdminBar({ staff }: { staff: Staff | null }) {
  return (
    // Two rows on phones, so it only sticks on wider screens.
    <header className="z-40 border-b border-oat bg-white pt-[env(safe-area-inset-top)] md:sticky md:top-0">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3">
        <Link href="/admin" className="flex items-center gap-3" aria-label="Jasmine Crochet studio">
          {/* Only the flower: the stamp is enlarged until its ring of text falls outside the round frame. */}
          <span className="block h-12 w-12 shrink-0 overflow-hidden rounded-full">
            <Image {...LOGOS.stampGreen} alt="" sizes="160px" priority className="h-full w-full scale-[3.2] object-contain" />
          </span>
          <span className="eyebrow text-magenta-deep">Studio</span>
        </Link>
        {staff && (
          <>
            {/* Someone with a temporary password can't open anything else until they change it. */}
            {!staff.mustChangePassword && <AdminTabs role={staff.role} />}
            <div className="ml-auto flex min-w-0 items-center gap-4">
              <Link href="/admin/account" className="min-w-0 text-right text-sm hover:underline">
                <span className="block max-w-32 truncate font-medium">{staff.name}</span>
                <span className="block text-xs text-ink-soft">{ROLES[staff.role].label} · My account</span>
              </Link>
              <form action={logoutAction} className="shrink-0">
                <button className="btn-secondary px-4 py-2 text-sm">Sign out</button>
              </form>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
