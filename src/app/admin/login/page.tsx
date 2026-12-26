import { redirect } from "next/navigation";
import { adminEnabled, isAdmin, safeReturnPath } from "@/lib/admin-auth";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeReturnPath((await searchParams).next);
  if (await isAdmin()) redirect(next);

  return (
    <div className="mx-auto max-w-sm py-12">
      <p className="eyebrow text-magenta-deep">Studio</p>
      <h1 className="mt-2 font-display text-4xl">Sign in</h1>
      {adminEnabled() ? (
        <LoginForm next={next} />
      ) : (
        <p className="mt-6 rounded-2xl border border-butter bg-butter/30 p-4 text-sm">
          The studio is turned off. Set <code>ADMIN_PASSWORD</code> (at least 8 characters) in your environment
          variables and restart the site.
        </p>
      )}
    </div>
  );
}
