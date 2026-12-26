import type { Metadata } from "next";
import { ProductArt } from "@/components/ProductArt";
import { pageI18n } from "@/lib/messages";
import { RetryButton } from "./RetryButton";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { title: (await pageI18n(params)).m.offline.title };
}
// Precached by the service worker, so it must be fully static.
export const dynamic = "force-static";

export default async function OfflinePage({ params }: { params: Params }) {
  const { m } = await pageI18n(params);
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-5 py-16 text-center md:py-20">
      <ProductArt kind="scrunchie" color="#936FFF" className="h-32 w-32" />
      <h1 className="mt-8 title">{m.offline.title}</h1>
      <p className="mt-4 text-ink-soft">{m.offline.text}</p>
      <RetryButton />
    </div>
  );
}
