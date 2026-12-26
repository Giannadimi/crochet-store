export const studioInput =
  "mt-1 w-full rounded-xl border border-oat-dark bg-white px-3 py-2.5 outline-none focus:border-accent focus:ring-2 focus:ring-accent/30";

/** A labelled text box in the studio. */
export function StudioField({ label, hint, ...input }: { label: string; hint?: string } & React.ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input required {...input} className={studioInput} />
      {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}
