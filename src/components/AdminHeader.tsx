/** Title row of the main studio pages, with the page's main button (if any) on the right. */
export function AdminHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h1 className="font-display text-4xl">{title}</h1>
      {children}
    </div>
  );
}
