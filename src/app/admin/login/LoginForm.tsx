"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/admin/actions";
import { StudioField } from "@/components/StudioField";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="next" value={next} />
      <StudioField label="Email" name="email" type="email" autoComplete="username" defaultValue={state?.email} />
      <StudioField label="Password" name="password" type="password" autoComplete="current-password" />
      {state?.error && <p role="alert" className="text-sm text-accent-dark">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <p className="text-xs text-ink-soft">Forgot your password? Ask the shop owner to reset it.</p>
    </form>
  );
}
