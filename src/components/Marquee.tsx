import { Flower } from "@/components/Flower";

/** Moving strip of facts. Screen readers get it once, as a plain list. */
export function Marquee({ label, facts }: { label: string; facts: string[] }) {
  return (
    <section aria-label={label} className="group overflow-hidden bg-ink py-2.5 text-butter">
      <ul className="sr-only">{facts.map((f) => <li key={f}>{f}</li>)}</ul>
      <div aria-hidden className="flex w-max motion-safe:animate-[marquee_45s_linear_infinite] group-hover:[animation-play-state:paused]">
        {[0, 1].map((half) => (
          <div key={half} className="flex shrink-0">
            {[...facts, ...facts].map((f, i) => (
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
