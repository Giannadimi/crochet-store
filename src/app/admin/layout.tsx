import type { Metadata, Viewport } from "next";
import "../globals.css";
import { AdminShell } from "@/components/AdminShell";
import { currentStaff, type Staff } from "@/lib/admin-auth";
import { fontVariables } from "@/lib/fonts";
import { SITE_ICONS } from "@/lib/format";

export const metadata: Metadata = {
  title: { default: "Jasmine's Studio", template: "%s · Jasmine's Studio" },
  robots: { index: false, follow: false },
  icons: SITE_ICONS,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Only decides what the menu shows. Each page and action checks access itself.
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
          {staff ? <AdminShell staff={staff}>{children}</AdminShell> : <main className="px-5 py-8">{children}</main>}
        </div>
      </body>
    </html>
  );
}
