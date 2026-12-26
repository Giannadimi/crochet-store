import { Flower } from "@/components/Flower";

const FACTS = ["Made by hand", "Never by machine", "Free shipping over €60", "Tracked delivery across the EU & UK", "Made in your size and colour"];

/** Moving strip of facts. Screen readers get it once, as a plain list. */
export function Marquee() {
  return (
    <section aria-label="Good to know" className="group overflow-hidden bg-ink py-2.5 text-butter">
      <ul className="sr-only">{FACTS.map((f) => <li key={f}>{f}</li>)}</ul>
      <div aria-hidden className="flex w-max motion-safe:animate-[marquee_45s_linear_infinite] group-hover:[animation-play-state:paused]">
        {[0, 1].map((half) => (
          <div key={half} className="flex shrink-0">
            {[...FACTS, ...FACTS].map((f, i) => (
              <span key={i} className="flex items-center whitespace-nowrap font-display text-base">
                <span className="px-6">{f}</span>
                <Flower className="h-4 w-4 text-pink" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
