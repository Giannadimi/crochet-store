import Image from "next/image";
import { LOGOS } from "@/lib/brand";

/** The centred card for signing in and first-time setup. */
export function SignInCard({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-sm py-6 sm:py-14">
      {/* The same cream as the logo's own background, so the flower sits straight on the card. */}
      <div className="rounded-xl bg-brand-cream p-5 shadow-sm sm:p-8">
        <div className="text-center">
          <Image {...LOGOS.flowerOnCream} alt="Jasmine Crochet" sizes="192px" priority className="mx-auto -mb-1 -mt-4 h-24 w-24" />
          <h1 className="mt-4 font-display text-4xl">{title}</h1>
          {text && <p className="mt-1.5 text-sm text-ink/75">{text}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function SignInNotice({ children }: { children: React.ReactNode }) {
  return <p className="mt-5 rounded-xl border border-butter bg-butter/30 p-4 text-sm">{children}</p>;
}
