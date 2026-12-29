import Link from "next/link";

/** Read a page number from the URL; anything odd means page 1. */
export function parsePage(value: string | string[] | undefined): number {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : 1;
}

export function Pager({ label, page, total, size, href }: {
  label: string;
  page: number;
  total: number;
  size: number;
  href: (page: number) => string;
}) {
  const last = Math.ceil(total / size);
  if (last <= 1) return null;
  const button = "btn-secondary px-4 py-2 text-sm";
  const off = "inline-flex items-center rounded-lg border border-oat px-4 py-2 text-sm font-medium text-ink-soft opacity-50";
  return (
    <nav aria-label={`${label}, pages`} className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-ink-soft">
        {(page - 1) * size + 1}–{Math.min(page * size, total)} of {total}
      </p>
      <div className="flex items-center gap-3">
        {page > 1 ? <Link href={href(page - 1)} className={button}>← Previous</Link> : <span className={off}>← Previous</span>}
        <span className="text-ink-soft">Page {page} of {last}</span>
        {page < last ? <Link href={href(page + 1)} className={button}>Next →</Link> : <span className={off}>Next →</span>}
      </div>
    </nav>
  );
}
