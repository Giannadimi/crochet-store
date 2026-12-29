import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import { ShopIcon, SignOutIcon } from "@/components/ActionIcons";
import { AdminNav } from "@/components/AdminNav";
import type { Staff } from "@/lib/admin-auth";
import { LOGOS } from "@/lib/brand";
import { ROLES } from "@/lib/roles";

const Logo = () => (
  <Link href="/admin" className="flex items-center gap-2.5" aria-label="Jasmine's Studio, home">
    {/* Enlarged a little: the file has wide cream margins. */}
    <span className="block h-9 w-9 shrink-0 overflow-hidden rounded-full">
      <Image {...LOGOS.flowerOnCream} alt="" sizes="96px" priority className="h-full w-full scale-[1.3]" />
    </span>
    <span className="font-semibold">Jasmine&apos;s Studio</span>
  </Link>
);

const Initial = ({ name }: { name: string }) => (
  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pink text-xs font-semibold uppercase text-ink">{[...name][0]}</span>
);

const SignOut = ({ onGreen = false }: { onGreen?: boolean }) => (
  <form action={logoutAction} className="flex">
    <button title="Sign out" aria-label="Sign out" className={`icon-btn ${onGreen ? "text-inherit! hover:bg-white/10!" : ""}`}><SignOutIcon /></button>
  </form>
);

/** Frame around every studio page: a side menu on computers; a top bar and bottom tabs on phones and tablets. */
export function AdminShell({ staff, children }: { staff: Staff; children: React.ReactNode }) {
  // Someone with a temporary password can't open anything else until they change it.
  const nav = !staff.mustChangePassword;
  return (
    <div className="lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col overflow-y-auto bg-green p-4 text-brand-cream lg:flex">
        <div className="px-2 pb-6 pt-1"><Logo /></div>
        {nav && <AdminNav role={staff.role} variant="side" />}
        <div className="mt-auto pt-6">
          <Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition hover:bg-white/10">
            <ShopIcon /> View shop
          </Link>
          <div className="mt-3 flex items-center gap-1 border-t border-white/20 pt-3">
            <Link href="/admin/account" title="My account" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-2 transition hover:bg-white/10">
              <Initial name={staff.name} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{staff.name}</span>
                <span className="block text-xs opacity-80">{ROLES[staff.role].label}</span>
              </span>
            </Link>
            <SignOut onGreen />
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-oat bg-white px-5 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] lg:hidden">
        <Logo />
        <div className="flex items-center">
          <Link href="/" target="_blank" title="View shop" aria-label="View shop" className="icon-btn"><ShopIcon /></Link>
          <Link href="/admin/account" title="My account" aria-label={`My account: ${staff.name}, ${ROLES[staff.role].label}`} className="icon-btn"><Initial name={staff.name} /></Link>
          <SignOut />
        </div>
      </header>

      <main className={`mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pb-12 lg:pt-10 ${nav ? "pb-28" : "pb-12"}`}>{children}</main>

      {nav && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-oat bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
          <AdminNav role={staff.role} variant="bottom" />
        </div>
      )}
    </div>
  );
}
