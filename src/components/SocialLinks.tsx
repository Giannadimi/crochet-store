import type { ReactNode } from "react";
import { SOCIALS } from "@/lib/brand";

const ICONS: Record<(typeof SOCIALS)[number]["id"], ReactNode> = {
  instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <circle cx="12" cy="12" r="3.6" />
      <circle cx="16.6" cy="7.4" r="0.6" fill="currentColor" stroke="none" />
    </g>
  ),
  tiktok: <path fill="currentColor" d="M13 3h3a5 5 0 0 0 4 4v3a8 8 0 0 1-4-1.300V15a6 6 0 1 1-6-6h.5v3.100H10A2.900 2.900 0 1 0 13 15z" />,
  facebook: <path fill="currentColor" d="M13.500 21v-7.500H16l.5-3.200h-3V8.300c0-1 .4-1.600 1.700-1.600h1.500V3.900A17 17 0 0 0 14.500 3.700c-2.500 0-4.100 1.500-4.100 4.200v2.400H7.700v3.200h2.700V21z" />,
};

export function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <ul className={className}>
      {SOCIALS.filter((s) => s.url).map(({ id, label, url }) => (
        <li key={id}>
          <a href={url} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-2.5 underline-offset-4 hover:underline">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-green text-butter transition group-hover:bg-ink">
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>{ICONS[id]}</svg>
            </span>
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}
