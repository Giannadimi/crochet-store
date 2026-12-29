export const studioInput = "studio-input mt-1";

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
