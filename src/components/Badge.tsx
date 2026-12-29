const TONES = {
  grey: "bg-oat/70 text-ink-soft",
  green: "bg-green/10 text-green-dark",
  "solid-green": "bg-green text-white",
  amber: "bg-butter/45 text-[#7a4a00]",
  pink: "bg-pink/45 text-[#7d1a58]",
  red: "bg-magenta-deep/10 text-magenta-deep",
};

/** Small status label in the studio. */
export function Badge({ tone = "grey", children }: { tone?: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={`inline-block shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>;
}
