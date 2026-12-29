import Form from "next/form";
import Link from "next/link";
import { SearchIcon } from "@/components/ActionIcons";

/** Search box above a studio list. Opens the list with ?q=…, so results can be bookmarked. */
export function StudioSearch({ action, label, value }: { action: string; label: string; value: string }) {
  return (
    <Form action={action} role="search" className="flex w-full items-center gap-3 sm:w-72">
      <span className="relative min-w-0 flex-1">
        <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-ink-soft"><SearchIcon /></span>
        <input key={value} type="search" name="q" defaultValue={value} aria-label={label} placeholder={label} maxLength={100} className="studio-input pl-10!" />
      </span>
      {value && <Link href={action} className="shrink-0 text-sm font-medium text-accent hover:underline">Clear</Link>}
    </Form>
  );
}

/** The search text in the URL, tidied up. */
export const parseSearch = (value: string | string[] | undefined) => (typeof value === "string" ? value.trim().slice(0, 100) : "");
