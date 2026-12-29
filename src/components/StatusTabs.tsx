import Link from "next/link";
import { LinkPending } from "@/components/LinkPending";

export interface StatusTab {
  id: string;
  label: string;
  count?: number;
}

/** Row of status filters above a studio list. The first tab is the default, so it has no ?status. */
export function StatusTabs({ label, base, tabs, current }: { label: string; base: string; tabs: StatusTab[]; current: string | null }) {
  return (
    <nav aria-label={label} className="-mx-5 mt-5 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none]">
      {tabs.map((t, i) => (
        <Link
          key={t.id}
          href={i === 0 ? base : `${base}?status=${t.id}`}
          aria-current={t.id === current ? "true" : undefined}
          className={`relative shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition ${t.id === current ? "bg-accent text-white" : "text-ink-soft hover:bg-oat hover:text-ink"}`}
        >
          {t.label}
          <LinkPending />
          {t.count !== undefined && <span className="ml-1.5 tabular-nums opacity-70">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** The tab named in the URL, or the first one if it's missing or unknown. */
export const pickTab = <T extends StatusTab>(tabs: readonly T[], value: string | string[] | undefined): T =>
  tabs.find((t) => t.id === value) ?? tabs[0];
