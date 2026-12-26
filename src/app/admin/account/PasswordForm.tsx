"use client";

import { useActionState } from "react";
import { StudioField } from "@/components/StudioField";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/roles";
import { changePasswordAction } from "./actions";

export function PasswordForm({ email, temporary, saved }: { email: string; temporary: boolean; saved: boolean }) {
  const [state, action, pending] = useActionState(changePasswordAction, undefined);
  return (
    <form action={action} className="mt-5 space-y-4">
      {state ? (
        <p role="alert" className="rounded-2xl border border-pink bg-pink/20 p-4 text-sm">{state.error}</p>
      ) : (
        saved && (
          <p role="status" className="rounded-2xl border border-green/30 bg-green/10 p-4 text-sm text-green-dark">
            Password changed. You&apos;ve been signed out on any other devices.
          </p>
        )
      )}
      {/* Lets password managers save the new password against the right account. */}
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      <StudioField label={temporary ? "Temporary password" : "Current password"} name="current" type="password" autoComplete="current-password" />
      <StudioField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        maxLength={MAX_PASSWORD}
        hint={`At least ${MIN_PASSWORD} characters.`}
      />
      <StudioField label="Repeat the new password" name="confirm" type="password" autoComplete="new-password" />
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Saving…" : "Change password"}</button>
    </form>
  );
}
