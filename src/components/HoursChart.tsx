"use client";

import Link from "next/link";
import { Flower } from "@/components/Flower";
import { useI18n } from "@/components/I18nProvider";
import type { Product } from "@/lib/products";

// A strand of yarn: one wave, repeated along the bar.
const YARN = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="28" height="20"><path d="M-7 10Q0 0 7 10T21 10T35 10" fill="none" stroke="#ffa2dc" stroke-width="6"/></svg>')}")`;

/** How long each piece takes, as strands of yarn. Uses the hours set on each product. */
export function HoursChart({ products }: { products: Product[] }) {
  const { m, href } = useI18n();
  const rows = [...products].sort((a, b) => b.hoursToMake - a.hoursToMake).slice(0, 7);
  const max = Math.max(...rows.map((p) => p.hoursToMake), 1);
  return (
    <ul>
      {rows.map((p) => (
        <li key={p.id}>
          <Link href={href(`/products/${p.slug}`)} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 border-t border-white/20 py-2.5 text-[0.9375rem] md:grid-cols-[13rem_minmax(0,1fr)_4rem]">
            <span className="font-medium group-hover:underline">{p.name}</span>
            <span className="col-span-2 row-start-2 flex items-center md:col-span-1 md:row-auto">
              <span className="h-5 min-w-7" style={{ width: `${(p.hoursToMake / max) * 100}%`, backgroundImage: YARN }} />
              <Flower className="-ml-1 h-6 w-6 shrink-0 text-butter transition duration-500 group-hover:rotate-180" />
            </span>
            <span className="text-right font-medium tabular-nums">{p.hoursToMake} {m.hours.unit}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
