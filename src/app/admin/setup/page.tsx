import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInCard } from "@/components/SignInCard";
import { adminEnabled, needsOwner } from "@/lib/admin-auth";
import { SetupForm } from "./SetupForm";

export const metadata: Metadata = { title: "Set up" };
export const dynamic = "force-dynamic";

/** Used once, to create the owner. After that it always leads to the sign-in page. */
export default async function AdminSetupPage() {
  if (!adminEnabled() || !(await needsOwner())) redirect("/admin/login");
  return (
    <SignInCard title="Set up the owner account" text="You only do this once. After that, you sign in with your email and password.">
      <SetupForm />
    </SignInCard>
  );
}
