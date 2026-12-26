import type { Metadata } from "next";
import { AdminBar } from "@/components/AdminBar";
import { currentStaff, type Staff } from "@/lib/admin-auth";

export const metadata: Metadata = {
  title: "Jasmine's Studio",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Only decides what the bar shows. Each page and action checks access itself.
  let staff: Staff | null = null;
  try {
    staff = await currentStaff();
  } catch (err) {
    console.error("[admin] couldn't load the signed-in person", err);
  }
  return (
    <div className="studio min-h-dvh">
      <AdminBar staff={staff} />
      <div className="mx-auto max-w-5xl px-5 py-8">{children}</div>
    </div>
  );
}
