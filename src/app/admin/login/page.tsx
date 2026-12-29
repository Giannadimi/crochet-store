import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInCard, SignInNotice } from "@/components/SignInCard";
import { adminEnabled, currentStaff, needsOwner, safeReturnPath } from "@/lib/admin-auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

type State = "off" | "ready" | "no-owner" | "unavailable";

async function checkState(): Promise<State> {
  if (!adminEnabled()) return "off";
  try {
    return (await needsOwner()) ? "no-owner" : "ready";
  } catch (err) {
    console.error("[admin] couldn't load staff accounts. Is Supabase set up, and has 0006_staff.sql been run?", err);
    return "unavailable";
  }
}

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeReturnPath((await searchParams).next);
  const state = await checkState();
  if (state === "ready" && (await currentStaff())) redirect(next);

  return (
    <SignInCard title="Sign in" text="Welcome back to Jasmine's Studio.">
      {state === "off" && (
        <SignInNotice>
          The studio is turned off. Set <code>ADMIN_PASSWORD</code> (at least 8 characters) in your environment
          variables and restart the site.
        </SignInNotice>
      )}
      {state === "unavailable" && (
        <SignInNotice>The studio can&apos;t reach its accounts right now. Your account is safe. Try again in a minute.</SignInNotice>
      )}
      {(state === "ready" || state === "no-owner") && <LoginForm next={next} />}
      {state === "no-owner" && (
        <p className="mt-5 border-t border-ink/10 pt-5 text-sm text-ink/75">
          This studio has no accounts yet.{" "}
          <Link href="/admin/setup" className="font-medium text-accent hover:underline">Set up the owner account</Link>
        </p>
      )}
    </SignInCard>
  );
}
