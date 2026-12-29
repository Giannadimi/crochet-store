import Image from "next/image";
import Link from "next/link";
import { InstallAppLink } from "@/components/InstallPrompt";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SocialLinks } from "@/components/SocialLinks";
import { LOGOS } from "@/lib/brand";
import { SHOW_LANGUAGE_SWITCHER, type Lang } from "@/lib/i18n";
import { i18nFor } from "@/lib/messages";

const heading = "font-semibold";
const list = "mt-4 space-y-2.5";
const link = "underline-offset-4 hover:underline";

export function Footer({ lang }: { lang: Lang }) {
  const { m, href } = i18nFor(lang);
  const columns = [
    {
      title: m.footer.shopTitle,
      links: [
        [m.footer.allProducts, "/shop"],
        [m.nav.accessories, "/shop/accessories"],
        [m.nav.wearables, "/shop/wearables"],
        [m.nav.madeToOrder, "/shop/made-to-order"],
      ],
    },
    {
      title: m.footer.helpTitle,
      links: (["shipping", "making-times", "tracking", "payment", "care"] as const).map((id) => [m.help[id].title, `/help#${id}`]),
    },
  ];
  return (
    <footer className="mt-16 bg-butter in-[body:has([data-flush])]:mt-0 md:mt-20 md:in-[body:has([data-flush])]:mt-0">
      <div className="wrap">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 text-sm md:grid-cols-4 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr] md:py-14">
          <div className="col-span-2 md:col-span-4 lg:col-span-1">
            {/* The stamp fills under half of its file, so the frame zooms in on it without cutting the text. */}
            <Link href={href("/")} className="block h-36 w-36 overflow-hidden" aria-label={m.nav.home}>
              <Image {...LOGOS.stampGreen} alt="" sizes="288px" className="h-full w-full scale-200" />
            </Link>
            <p className="mt-3 max-w-60">{m.footer.about}</p>
          </div>
          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className={heading}>{c.title}</h2>
              <ul className={list}>
                {c.links.map(([label, path]) => <li key={path}><Link href={href(path)} className={link}>{label}</Link></li>)}
              </ul>
            </nav>
          ))}
          <nav aria-label={m.footer.aboutTitle}>
            <h2 className={heading}>{m.footer.aboutTitle}</h2>
            <ul className={list}>
              <li><Link href={href("/#craft")} className={link}>{m.nav.craft}</Link></li>
              <li><Link href={href("/help#contact")} className={link}>{m.footer.contact}</Link></li>
              <li><InstallAppLink className={`${link} text-left`} /></li>
            </ul>
          </nav>
          <section aria-label={m.footer.followTitle}>
            <h2 className={heading}>{m.footer.followTitle}</h2>
            <SocialLinks className="mt-4 space-y-3" />
          </section>
        </div>
        <div className="flex flex-col items-start gap-4 border-t border-ink/20 py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Jasmine Crochet · {m.footer.secure}</p>
          {SHOW_LANGUAGE_SWITCHER && <LanguageSwitcher full />}
        </div>
      </div>
    </footer>
  );
}
