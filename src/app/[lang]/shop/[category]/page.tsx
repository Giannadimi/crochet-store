import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopPage, shopPageIntro, shopPageTitle } from "@/components/ShopPage";
import { alternates, pageI18n } from "@/lib/messages";
import { isShopPage, SHOP_PAGES, shopPath } from "@/lib/shop";

type Params = Promise<{ lang: string; category: string }>;

export const generateStaticParams = () => SHOP_PAGES.map((category) => ({ category }));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, m } = await pageI18n(params);
  const { category } = await params;
  if (!isShopPage(category)) return {};
  return { title: shopPageTitle(m, category), description: shopPageIntro(m, category), alternates: alternates(lang, shopPath(category)) };
}

export default async function CategoryPage({ params }: { params: Params }) {
  const { lang } = await pageI18n(params);
  const { category } = await params;
  if (!isShopPage(category)) notFound();
  return <ShopPage lang={lang} page={category} />;
}
