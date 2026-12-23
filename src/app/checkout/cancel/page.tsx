import type { Metadata } from "next";
import Link from "next/link";
import { OpenCartButton } from "./OpenCartButton";

export const metadata: Metadata = { title: "Checkout canceled", robots: { index: false } };

export default function CancelPage() {
  return (
    <div className="mx-auto max-w-lg px-5 py-24 text-center">
      <h1 className="font-display text-4xl">Checkout canceled</h1>
      <p className="mt-4 text-ink-soft">
        No payment was taken. Your basket is still saved on this device whenever you&apos;re ready.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <OpenCartButton />
        <Link href="/" className="btn-secondary">Keep browsing</Link>
      </div>
    </div>
  );
}
