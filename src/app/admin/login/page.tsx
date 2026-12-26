import { redirect } from "next/navigation";
import { adminEnabled, currentStaff, needsOwner, safeReturnPath } from "@/lib/admin-auth";
import { LoginForm } from "./LoginForm";
import { SetupForm } from "./SetupForm";

export const dynamic = "force-dynamic";

type View = "off" | "login" | "setup" | "unavailable";

async function pickView(): Promise<View> {
  if (!adminEnabled()) return "off";
  try {
    return (await needsOwner()) ? "setup" : "login";
  } catch (err) {
    console.error("[admin] couldn't load staff accounts. Has supabase/migrations/0006_staff.sql been run?", err);
    return "unavailable";
  }
}

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeReturnPath((await searchParams).next);
  const view = await pickView();
  if (view === "login" && (await currentStaff())) redirect(next);

  return (
    <div className="mx-auto max-w-sm py-12">
      <p className="eyebrow text-magenta-deep">Studio</p>
      <h1 className="mt-2 font-display text-4xl">{view === "setup" ? "Create the owner account" : "Sign in"}</h1>
      {view === "login" && <LoginForm next={next} />}
      {view === "setup" && <SetupForm />}
      {view === "off" && (
        <p className="mt-6 rounded-2xl border border-butter bg-butter/30 p-4 text-sm">
          The studio is turned off. Set <code>ADMIN_PASSWORD</code> (at least 8 characters) in your environment
          variables and restart the site.
        </p>
      )}
      {view === "unavailable" && (
        <p className="mt-6 rounded-2xl border border-butter bg-butter/30 p-4 text-sm">
          The studio accounts couldn&apos;t be loaded. Try again in a minute. If this is a new setup, run{" "}
          <code>supabase/migrations/0006_staff.sql</code> first.
        </p>
      )}
    </div>
  );
}
