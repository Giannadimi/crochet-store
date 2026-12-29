import type { Metadata } from "next";
import { ShopPage, shopPageIntro } from "@/components/ShopPage";
import { alternates, pageI18n } from "@/lib/messages";
import { shopPath } from "@/lib/shop";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, m } = await pageI18n(params);
  return { title: m.nav.shopAll, description: shopPageIntro(m), alternates: alternates(lang, shopPath()) };
}

export default async function ShopAllPage({ params }: { params: Params }) {
  return <ShopPage lang={(await pageI18n(params)).lang} />;
}
