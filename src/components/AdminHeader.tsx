/** Title row of the main studio pages, with the page's search and main button (if any) on the right. */
export function AdminHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <h1 className="font-display text-4xl">{title}</h1>
      {children}
    </div>
  );
}
