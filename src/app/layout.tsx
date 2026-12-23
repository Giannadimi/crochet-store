import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { CartDrawer } from "@/components/CartDrawer";
import { Header } from "@/components/Header";
import { InstallAppLink, InstallPrompt } from "@/components/InstallPrompt";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { siteUrl } from "@/lib/format";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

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
  themeColor: "#f7f1e6",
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: captureInstallPrompt }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <CartProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-linen">
            Skip to content
          </a>
          <Header />
          <main id="main" className="flex-1">{children}</main>
          <footer className="mt-24 border-t border-oat bg-cream/60">
            <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 text-sm sm:grid-cols-3">
              <div>
                <p className="font-serif text-lg">Jasmine Crochet</p>
                <p className="mt-2 text-ink-soft">Hand-crocheted in small batches. Every stitch made by a person, not a machine.</p>
              </div>
              <div className="space-y-2">
                <p className="font-medium">Shop</p>
                <Link href="/?category=accessories#shop" className="block text-ink-soft hover:text-ink">Accessories</Link>
                <Link href="/?category=wearables#shop" className="block text-ink-soft hover:text-ink">Wearables</Link>
              </div>
              <div className="space-y-2">
                <p className="font-medium">Help</p>
                <p className="text-ink-soft">Free EU shipping over €60</p>
                <InstallAppLink className="text-ink-soft underline underline-offset-4 hover:text-ink" />
              </div>
            </div>
            <p className="pb-8 text-center text-xs text-ink-soft">© {new Date().getFullYear()} Jasmine Crochet</p>
          </footer>
          <CartDrawer />
          <InstallPrompt />
          <ServiceWorkerRegister />
        </CartProvider>
      </body>
    </html>
  );
}
