"use client";

import { useActionState } from "react";
import { setupAction } from "@/app/admin/actions";
import { StudioField } from "@/components/StudioField";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/roles";

export function SetupForm() {
  const [state, action, pending] = useActionState(setupAction, undefined);
  return (
    <form action={action} className="mt-6 space-y-4">
      <StudioField
        label="Setup password"
        name="setupPassword"
        type="password"
        autoComplete="off"
        hint="The ADMIN_PASSWORD from the site's settings. You only need it this once."
      />
      <StudioField label="Your name" name="name" autoComplete="name" maxLength={80} defaultValue={state?.name} />
      <StudioField label="Email" name="email" type="email" autoComplete="username" defaultValue={state?.email} />
      <StudioField
        label="Choose a password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        maxLength={MAX_PASSWORD}
        hint={`At least ${MIN_PASSWORD} characters.`}
      />
      <StudioField label="Repeat the password" name="confirm" type="password" autoComplete="new-password" />
      {state?.error && <p role="alert" className="text-sm text-accent-dark">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Creating…" : "Create owner account"}</button>
    </form>
  );
}
