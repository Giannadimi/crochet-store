import type { Metadata } from "next";
import { AdminHeader } from "@/components/AdminHeader";
import { requireSignedIn } from "@/lib/admin-auth";
import { ROLES } from "@/lib/roles";
import { PasswordForm } from "./PasswordForm";

export const metadata: Metadata = { title: "My account" };
export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const staff = await requireSignedIn("/admin/account");
  const { saved } = await searchParams;
  return (
    <div>
      <AdminHeader staff={staff} title="My account" current="account" />
      <p className="mt-3 text-sm text-ink-soft">
        {staff.email} · {ROLES[staff.role].label}: {ROLES[staff.role].detail.toLowerCase()}
      </p>
      <section className="mt-8 max-w-md rounded-3xl border border-oat bg-white p-6">
        <h2 className="font-display text-2xl">Change password</h2>
        {staff.mustChangePassword && (
          <p className="mt-3 text-sm">Welcome! Replace your temporary password with one of your own to open the studio.</p>
        )}
        <PasswordForm email={staff.email} temporary={staff.mustChangePassword} saved={saved === "1"} />
      </section>
    </div>
  );
}
