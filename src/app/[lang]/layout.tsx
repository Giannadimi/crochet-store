import type { Metadata, Viewport } from "next";
import "../globals.css";
import { CartProvider } from "@/components/CartProvider";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { I18nProvider } from "@/components/I18nProvider";
import { InstallPrompt } from "@/components/InstallPrompt";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { Stats } from "@/components/Stats";
import { getShopProducts } from "@/lib/catalog";
import { fontVariables } from "@/lib/fonts";
import { LANGS } from "@/lib/i18n";
import { pageI18n, shopMessages } from "@/lib/messages";
import { SITE_ICONS, siteUrl } from "@/lib/format";
import { shareCard } from "@/lib/seo";

type Params = Promise<{ lang: string }>;

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, m } = await pageI18n(params);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: m.meta.title, template: "%s · Jasmine Crochet" },
    description: m.meta.description,
    applicationName: "Jasmine Crochet",
    appleWebApp: { capable: true, title: "Jasmine Crochet", statusBarStyle: "default" },
    formatDetection: { telephone: false },
    icons: SITE_ICONS,
    openGraph: shareCard(lang),
    twitter: { card: "summary_large_image" },
    // Proves to Google Search Console that the shop is ours.
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  };
}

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

export default async function ShopLayout({ children, params }: { children: React.ReactNode; params: Params }) {
  const { lang, m } = await pageI18n(params);
  const products = await getShopProducts(lang);
  return (
    <html lang={lang} data-scroll-behavior="smooth" className={fontVariables}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: captureInstallPrompt }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <I18nProvider lang={lang} messages={shopMessages(lang)}>
          <CartProvider products={products}>
            <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-linen">
              {m.nav.skip}
            </a>
            <Header />
            {/* Room for the floating bar. Full-colour pages pull themselves back up under it. */}
            <div className="h-28 shrink-0" />
            <main id="main" className="flex-1">{children}</main>
            <Footer lang={lang} />
            <CartDrawer />
            <InstallPrompt />
            <ServiceWorkerRegister />
            {process.env.VERCEL && <Stats />}
          </CartProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
