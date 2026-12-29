"use client";

import { useActionState, useEffect, useRef } from "react";
import { ConfirmButton } from "@/components/ConfirmButton";
import { CopyButton } from "@/components/CopyButton";
import { StudioField, studioInput } from "@/components/StudioField";
import { ROLES, type Role } from "@/lib/roles";
import { teamAction } from "./actions";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Hasn't replaced their temporary password yet. */
  waiting: boolean;
}

const roleOptions = Object.entries(ROLES).map(([id, r]) => (
  <option key={id} value={id}>{r.label}</option>
));

export function TeamManager({ members, me }: { members: Member[]; me: string }) {
  const [state, action, pending] = useActionState(teamAction, undefined);
  const attempt = state?.attempt ?? 0;
  // The result, sometimes with a password that's only shown once, is above the button that was pressed.
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (attempt) result.current?.scrollIntoView({ block: "start" });
  }, [attempt]);

  return (
    <>
      <div ref={result} aria-live="polite" className="scroll-mt-24">
        {state?.error && <p className="mt-6 rounded-2xl border border-pink bg-pink/20 p-4 text-sm">{state.error}</p>}
        {state?.notice && (
          <div className="mt-6 rounded-2xl border border-green/30 bg-green/10 p-4 text-sm text-green-dark">
            <p>{state.notice}</p>
            {state.temporary && (
              <>
                <p className="mt-2">
                  Send {state.temporary.name} these details privately. The password is only shown now, and they&apos;ll choose
                  their own when they first sign in.
                </p>
                <p className="mt-2 break-all rounded-xl bg-white p-3 font-mono text-ink">
                  {state.temporary.email}
                  <br />
                  {state.temporary.password}
                </p>
                <CopyButton className="mt-3" label="Copy details" text={`${state.temporary.email}\n${state.temporary.password}`} />
              </>
            )}
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="font-display text-2xl">People ({members.length})</h2>
          <ul className="mt-4 divide-y divide-oat rounded-2xl border border-oat bg-white">
            {members.map((m) => (
              <li key={m.id} className="p-4">
                <p className="break-words font-medium">
                  {m.name} {m.id === me && <span className="font-normal text-ink-soft">(you)</span>}
                </p>
                <p className="break-all text-sm text-ink-soft">{m.email}</p>
                {m.waiting && <p className="text-xs text-ink-soft">Still using a temporary password</p>}
                {m.id === me ? (
                  <p className="mt-2 text-sm">{ROLES[m.role].label}</p>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <form action={action} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={m.id} />
                      <select
                        key={`${m.role}-${attempt}`}
                        name="role"
                        defaultValue={m.role}
                        aria-label={`Role for ${m.name}`}
                        className="rounded-lg border border-oat-dark bg-white px-3 py-2 text-sm"
                      >
                        {roleOptions}
                      </select>
                      <button name="intent" value="role" disabled={pending} className="btn-secondary px-4 py-2 text-sm">Save role</button>
                    </form>
                    <form action={action}>
                      <input type="hidden" name="id" value={m.id} />
                      <ConfirmButton
                        name="intent"
                        value="reset"
                        disabled={pending}
                        className="btn-secondary px-4 py-2 text-sm"
                        title={`Reset ${m.name}'s password?`}
                        text="They'll be signed out, and you'll get a new temporary password to send them."
                        confirm="Reset password"
                      >
                        Reset password
                      </ConfirmButton>
                    </form>
                    <form action={action}>
                      <input type="hidden" name="id" value={m.id} />
                      <ConfirmButton
                        name="intent"
                        value="remove"
                        disabled={pending}
                        className="px-3 py-2 text-sm font-medium text-magenta-deep hover:underline"
                        title={`Remove ${m.name}?`}
                        text="They'll be signed out and won't be able to sign in again."
                        confirm={`Remove ${m.name}`}
                        danger
                      >
                        Remove
                      </ConfirmButton>
                    </form>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="self-start rounded-3xl border border-oat bg-white p-6">
          <h2 className="font-display text-2xl">Add someone</h2>
          <form key={attempt} action={action} className="mt-4 space-y-4">
            <StudioField label="Name" name="name" maxLength={80} autoComplete="off" defaultValue={state?.values?.name} />
            <StudioField label="Email" name="email" type="email" autoComplete="off" defaultValue={state?.values?.email} />
            <label className="block">
              <span className="text-sm font-medium">Role</span>
              <select name="role" defaultValue={state?.values?.role || "orders"} className={studioInput}>{roleOptions}</select>
            </label>
            <dl className="space-y-1 text-xs text-ink-soft">
              {Object.entries(ROLES).map(([id, r]) => (
                <div key={id}>
                  <dt className="inline font-semibold">{r.label}:</dt> <dd className="inline">{r.detail.toLowerCase()}</dd>
                </div>
              ))}
            </dl>
            <button name="intent" value="add" disabled={pending} className="btn-primary w-full">{pending ? "Saving…" : "Add to the team"}</button>
          </form>
        </section>
      </div>
    </>
  );
}
