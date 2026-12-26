const TONES = {
  grey: "bg-oat/70 text-ink-soft",
  green: "bg-green/10 text-green-dark",
  purple: "bg-accent/10 text-accent-dark",
  amber: "bg-butter/45 text-[#7a4a00]",
  blue: "bg-[#2563eb]/10 text-[#1d4fbf]",
  red: "bg-magenta-deep/10 text-magenta-deep",
};

/** Small status label in the studio. */
export function Badge({ tone = "grey", children }: { tone?: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={`inline-block shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>;
}
