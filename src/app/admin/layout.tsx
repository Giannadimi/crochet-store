import type { Metadata, Viewport } from "next";
import "../globals.css";
import { AdminBar } from "@/components/AdminBar";
import { currentStaff, type Staff } from "@/lib/admin-auth";
import { fontVariables } from "@/lib/fonts";
import { SITE_ICONS } from "@/lib/format";

export const metadata: Metadata = {
  title: "Jasmine's Studio",
  robots: { index: false, follow: false },
  icons: SITE_ICONS,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Only decides what the bar shows. Each page and action checks access itself.
  let staff: Staff | null = null;
  try {
    staff = await currentStaff();
  } catch (err) {
    console.error("[admin] couldn't load the signed-in person", err);
  }
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <div className="studio min-h-dvh">
          <AdminBar staff={staff} />
          <main className="mx-auto max-w-5xl px-5 py-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
