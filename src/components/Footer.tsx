import Image from "next/image";
import Link from "next/link";
import { InstallAppLink } from "@/components/InstallPrompt";
import { INSTAGRAM_URL, LOGOS } from "@/lib/brand";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      ["All products", "/#shop"],
      ["Accessories", "/?category=accessories#shop"],
      ["Wearables", "/?category=wearables#shop"],
      ["Made to order", "/?category=made-to-order#shop"],
    ],
  },
  {
    title: "Help",
    links: [
      ["Shipping", "/help#shipping"],
      ["Making times", "/help#making-times"],
      ["Track your order", "/help#tracking"],
      ["Payment", "/help#payment"],
      ["Yarn care", "/help#care"],
    ],
  },
] as const;

const heading = "font-semibold";
const list = "mt-4 space-y-2.5 text-[0.9375rem]";
const link = "underline-offset-4 hover:underline";

export function Footer() {
  return (
    <footer className="mt-24 bg-butter in-[body:has([data-flush])]:mt-0">
      <div className="mx-auto max-w-[90rem] px-5 md:px-10">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-[1.6fr_1fr_1fr_1fr] md:py-16">
          <div className="col-span-2 md:col-span-1">
            {/* The frame trims the empty space above and below the wordmark, never the artwork. */}
            <Link href="/" className="-ml-2 block aspect-[5/4] w-44 overflow-hidden" aria-label="Jasmine Crochet home">
              <Image {...LOGOS.wordmarkPinkGreen} alt="" sizes="220px" className="h-full w-full object-cover" />
            </Link>
            <p className="mt-3 max-w-60 text-[0.9375rem]">Crochet clothes and accessories, handmade in small batches.</p>
          </div>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className={heading}>{c.title}</h2>
              <ul className={list}>
                {c.links.map(([label, href]) => <li key={href}><Link href={href} className={link}>{label}</Link></li>)}
              </ul>
            </nav>
          ))}
          <nav aria-label="About">
            <h2 className={heading}>About</h2>
            <ul className={list}>
              <li><Link href="/#craft" className={link}>Our craft</Link></li>
              <li><Link href="/help#contact" className={link}>Contact</Link></li>
              <li><a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={link}>Instagram</a></li>
              <li><InstallAppLink className={link} /></li>
            </ul>
          </nav>
        </div>
        <div className="flex flex-col gap-1 border-t border-ink/20 py-5 text-sm sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Jasmine Crochet</p>
          <p>Secure payment by Stripe</p>
        </div>
      </div>
    </footer>
  );
}
