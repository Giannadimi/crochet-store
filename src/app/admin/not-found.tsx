import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Not found" };

export default function AdminNotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="font-display text-4xl">We couldn&apos;t find that</h1>
      <p className="mt-3 text-sm text-ink-soft">The link may be wrong, or what it pointed to is no longer there.</p>
      <Link href="/admin" className="btn-primary mt-6">Back to the studio</Link>
    </div>
  );
}
