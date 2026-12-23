import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <h1 className="font-display text-4xl">Dropped a stitch</h1>
      <p className="mt-4 text-ink-soft">We couldn&apos;t find that page.</p>
      <Link href="/" className="btn-primary mt-8">Back to the shop</Link>
    </div>
  );
}
