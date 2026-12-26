"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Flower } from "@/components/Flower";
import { useI18n } from "@/components/I18nProvider";
import { ProductCard } from "@/components/ProductCard";
import { INSTAGRAM_URL } from "@/lib/brand";
import { formatWholePrice } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import { lowestPriceCents, type Category, type Product } from "@/lib/products";
import { toneAt } from "@/lib/tones";

/** Categories, plus "made-to-order", which filters on availability across both categories. */
type Filter = "all" | Category | "made-to-order";

const isMadeToOrder = (p: Product) => p.availability.type === "made-to-order";

const FILTERS: Filter[] = ["all", "accessories", "wearables", "made-to-order"];

const FILTER_IDS = new Set<string>(FILTERS);

function matches(p: Product, f: Filter) {
  if (f === "all") return true;
  if (f === "made-to-order") return isMadeToOrder(p);
  return p.category === f;
}

/** Must be rendered inside <Suspense> (it reads search params). */
export function Catalog({ products }: { products: Product[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const { lang, m, href } = useI18n();
  const c = params.get("category");
  const filter: Filter = c && FILTER_IDS.has(c) ? (c as Filter) : "all";

  function choose(f: Filter) {
    const next = new URLSearchParams(params);
    if (f === "all") next.delete("category");
    else next.set("category", f);
    const qs = next.toString();
    router.replace(href(`/${qs ? `?${qs}` : ""}#shop`), { scroll: false });
  }

  const LABELS: Record<Filter, string> = {
    all: m.catalog.all,
    accessories: m.nav.accessories,
    wearables: m.nav.wearables,
    "made-to-order": m.nav.madeToOrder,
  };

  /** Worked out from the products, so it stays right: "€3–€25" for a category, "4–28 days" for made to order. */
  function hint(f: Filter): string {
    if (f === "all") return "";
    if (f === "made-to-order") {
      const times = products.map((p) => p.availability).filter((a) => a.type === "made-to-order");
      if (times.length === 0) return "";
      return fmt(m.catalog.days, { min: Math.min(...times.map((a) => a.minDays)), max: Math.max(...times.map((a) => a.maxDays)) });
    }
    const prices = products.filter((p) => p.category === f).map(lowestPriceCents);
    if (prices.length === 0) return "";
    const [min, max] = [formatWholePrice(Math.min(...prices), lang), formatWholePrice(Math.max(...prices), lang)];
    return min === max ? min : `${min}–${max}`;
  }

  const visible = products.filter((p) => matches(p, filter));

  return (
    <div>
      <h2 className="title">{m.catalog.title}</h2>
      <div className="-mx-5 mb-8 mt-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:mb-10 md:flex-wrap md:px-0" role="tablist" aria-label={m.catalog.filter}>
        {FILTERS.map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => choose(f)}
            className={`shrink-0 rounded-full border-[1.5px] border-ink px-4 py-2 text-sm font-medium transition ${
              filter === f ? "bg-ink text-white" : "hover:bg-butter"
            }`}
          >
            {LABELS[f]}
            {hint(f) && <span className="ml-1.5 font-normal">{hint(f)}</span>}
          </button>
        ))}
      </div>
      {filter === "made-to-order" && (
        <p className="mb-8 max-w-2xl">
          {m.catalog.madeToOrderIntro}
        </p>
      )}
      {visible.length === 0 && <p className="text-ink-soft">{m.catalog.empty}</p>}
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-5 md:gap-y-12 lg:grid-cols-4">
        {visible.map((p, i) => (
          <ProductCard key={p.id} product={p} tone={toneAt(i)} />
        ))}
        {visible.length > 0 && <InstagramTile count={visible.length} />}
      </div>
    </div>
  );
}

/** One extra tile, shown when the last row has room: rows of two on phones, four on wide screens. */
function InstagramTile({ count }: { count: number }) {
  const { m } = useI18n();
  const small = count % 2 === 1 ? "flex" : "hidden";
  const wide = count % 4 ? "lg:flex" : "lg:hidden";
  return (
    <a
      href={INSTAGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`${small} ${wide} group relative min-h-56 flex-col justify-end self-stretch overflow-hidden rounded-3xl bg-magenta p-5 text-ink`}
    >
      <Flower outline="#ffa2dc" className="absolute -right-[28%] -top-[22%] w-[120%] max-w-sm text-butter transition-transform duration-1000 motion-safe:group-hover:rotate-[72deg]" />
      <span className="relative title-sm">{m.catalog.instagram}</span>
      <span className="relative mt-2 break-words text-sm font-medium underline underline-offset-4">@jasmine.crochet.gr</span>
    </a>
  );
}
