import type { Metadata, Viewport } from "next";
import { Outfit, Shrikhand } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InstallPrompt } from "@/components/InstallPrompt";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { ShopOnly } from "@/components/ShopOnly";
import { getShopProducts } from "@/lib/catalog";
import { siteUrl } from "@/lib/format";

// Fonts picked to echo the logos: Shrikhand (retro swash script, like the wordmark) for headings,
// Outfit (geometric sans, like the stamp lettering) for everything else.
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
  themeColor: "#ffffff",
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
    <html lang="en" data-scroll-behavior="smooth" className={`${shrikhand.variable} ${outfit.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: captureInstallPrompt }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <CartProvider products={products}>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-linen">
            Skip to content
          </a>
          <ShopOnly>
            <Header />
            {/* Room for the floating bar. Full-colour pages pull themselves back up under it. */}
            <div className="h-28 shrink-0" />
          </ShopOnly>
          <main id="main" className="flex-1">{children}</main>
          <ShopOnly>
            <Footer />
            <CartDrawer />
            <InstallPrompt />
          </ShopOnly>
          <ServiceWorkerRegister />
        </CartProvider>
      </body>
    </html>
  );
}
