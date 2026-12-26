import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit, Shrikhand } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { CartDrawer } from "@/components/CartDrawer";
import { Header } from "@/components/Header";
import { InstallAppLink, InstallPrompt } from "@/components/InstallPrompt";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { ShopOnly } from "@/components/ShopOnly";
import { getShopProducts } from "@/lib/catalog";
import { siteUrl } from "@/lib/format";
import { INSTAGRAM_URL, LOGOS } from "@/lib/brand";

// Fonts picked to echo the logos: Fraunces (soft, "wonky" 70s serif) for headings,
// Shrikhand (retro swash script, like the wordmark) for highlighted words,
// Outfit (geometric sans, like the stamp lettering) for everything else.
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", axes: ["SOFT", "WONK", "opsz"] });
const shrikhand = Shrikhand({ subsets: ["latin"], weight: "400", variable: "--font-shrikhand", display: "swap" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Jasmine Crochet — Handmade crochet clothing & accessories", template: "%s · Jasmine Crochet" },
  description: "Hand-crocheted clothing and accessories, made in small batches. Scrunchies, bucket hats, cardigans and more.",
  applicationName: "Jasmine Crochet",
  appleWebApp: { capable: true, title: "Jasmine Crochet", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: { type: "website", siteName: "Jasmine Crochet" },
};

export const viewport: Viewport = {
  themeColor: "#fffbf5",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Capture `beforeinstallprompt` as early as possible: Chrome can fire it before
// React hydrates, and a missed event means no install button until next visit.
const captureInstallPrompt = `
window.__installPrompt = null;
window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault();
  window.__installPrompt = e;
  window.dispatchEvent(new Event('jasmine-crochet:installable'));
});`;

// Pages are refreshed as soon as a product is saved in the studio; this is a safety net for
// changes made directly in the database.
export const revalidate = 300;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const products = await getShopProducts();
  return (
    <html lang="en" className={`${fraunces.variable} ${shrikhand.variable} ${outfit.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: captureInstallPrompt }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <CartProvider products={products}>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-linen">
            Skip to content
          </a>
          <ShopOnly><Header /></ShopOnly>
          <main id="main" className="flex-1">{children}</main>
          <ShopOnly>
            <footer className="mt-24 bg-ink text-white">
              <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 text-sm sm:grid-cols-[1.4fr_1fr_1fr]">
                <div className="flex items-start gap-5">
                  <div className="h-22 w-22 shrink-0 overflow-hidden">
                    <Image {...LOGOS.stampWhite} alt="" sizes="180px" className="h-full w-full scale-[1.95] object-contain" />
                  </div>
                  <div>
                    <p className="font-display text-lg">Jasmine Crochet</p>
                    <p className="mt-2 max-w-xs text-white/70">Handmade crochet wearables and accessories, made in small batches. Every stitch by hand.</p>
                    <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block font-medium text-pink hover:text-white">
                      @jasmine.crochet.gr
                    </a>
                  </div>
                </div>
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-white/50">Shop</p>
                  <Link href="/?category=accessories#shop" className="block text-white/80 hover:text-white">Accessories</Link>
                  <Link href="/?category=wearables#shop" className="block text-white/80 hover:text-white">Wearables</Link>
                  <Link href="/?category=made-to-order#shop" className="block text-white/80 hover:text-white">Made to order</Link>
                </div>
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-white/50">Help</p>
                  <p className="text-white/80">Free EU shipping over €60</p>
                  <InstallAppLink className="text-white/80 underline underline-offset-4 hover:text-white" />
                </div>
              </div>
              <div className="border-t border-white/10">
                <p className="mx-auto max-w-6xl px-5 py-6 text-xs text-white/50">© {new Date().getFullYear()} Jasmine Crochet. All rights reserved.</p>
              </div>
            </footer>
            <CartDrawer />
            <InstallPrompt />
          </ShopOnly>
          <ServiceWorkerRegister />
        </CartProvider>
      </body>
    </html>
  );
}
