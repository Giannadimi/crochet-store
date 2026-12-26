import type { Metadata } from "next";
import Link from "next/link";
import { pageI18n } from "@/lib/messages";
import { OpenCartButton } from "./OpenCartButton";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { title: (await pageI18n(params)).m.cancel.title, robots: { index: false } };
}

export default async function CancelPage({ params }: { params: Params }) {
  const { m, href } = await pageI18n(params);
  return (
    <div className="mx-auto max-w-lg px-5 py-16 text-center md:py-20">
      <h1 className="title">{m.cancel.title}</h1>
      <p className="mt-4 text-ink-soft">{m.cancel.text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <OpenCartButton />
        <Link href={href("/")} className="btn-secondary">{m.basket.keepBrowsing}</Link>
      </div>
    </div>
  );
}
