import Link from "next/link";

/** Title row of the main studio pages. The bar above it is AdminBar. */
export function AdminHeader({ title }: { title: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h1 className="font-display text-4xl">{title}</h1>
      <Link href="/" target="_blank" className="shrink-0 text-sm text-ink-soft hover:text-ink">View shop ↗</Link>
    </div>
  );
}
