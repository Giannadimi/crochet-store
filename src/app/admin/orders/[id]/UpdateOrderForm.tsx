"use client";

import { useActionState } from "react";
import { updateOrderAction } from "@/app/admin/actions";
import type { FulfillmentStage } from "@/lib/orders";
import type { StageInfo } from "@/lib/tracking";

interface Props {
  sessionId: string;
  stage: FulfillmentStage;
  trackingUrl: string;
  stages: StageInfo[];
  /** Result of the last successful save. Hidden once a newer attempt fails. */
  notice: { text: string; warning: boolean } | null;
}

export function UpdateOrderForm({ sessionId, stage, trackingUrl, stages, notice }: Props) {
  const [state, action, pending] = useActionState(updateOrderAction, undefined);
  // After a failed save, start from what was typed rather than what is stored.
  const values = state?.values ?? { stage, note: "", trackingUrl, notify: true };

  return (
    <form action={action} className="mt-5">
      {state ? (
        <p role="alert" className="mb-5 rounded-2xl border border-pink bg-pink/20 p-4 text-sm">{state.error}</p>
      ) : (
        notice && (
          <p
            role="status"
            className={`mb-5 rounded-2xl border p-4 text-sm ${notice.warning ? "border-butter bg-butter/30" : "border-green/30 bg-green/10 text-green-dark"}`}
          >
            {notice.text}
          </p>
        )
      )}
      <input type="hidden" name="sessionId" value={sessionId} />
      {/* React resets the form after each attempt; the key remounts the fields with the returned values. */}
      <div key={state?.attempt ?? 0} className="space-y-5">
        <fieldset>
          <legend className="text-sm font-medium">Stage</legend>
          <div className="mt-2 grid gap-2">
            {stages.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-oat p-3 has-[:checked]:border-accent has-[:checked]:bg-lavender/10">
                <input type="radio" name="stage" value={s.id} defaultChecked={s.id === values.stage} className="mt-1 accent-[#7a4ff0]" />
                <span>
                  <span className="block font-medium">{s.title}</span>
                  <span className="block text-xs text-ink-soft">{s.detail}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="text-sm font-medium">Note to the customer <span className="font-normal text-ink-soft">(optional)</span></span>
          <textarea
            name="note"
            rows={3}
            maxLength={600}
            defaultValue={values.note}
            placeholder="e.g. Back panel done, starting the sleeves this weekend!"
            className="mt-1 w-full rounded-xl border border-oat-dark px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Carrier tracking link <span className="font-normal text-ink-soft">(when shipped)</span></span>
          <input
            name="trackingUrl"
            type="url"
            defaultValue={values.trackingUrl}
            placeholder="https://"
            className="mt-1 w-full rounded-xl border border-oat-dark px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="notify" defaultChecked={values.notify} className="accent-[#7a4ff0]" />
          Email the customer when the stage changes
        </label>
        <button className="btn-primary w-full" disabled={pending}>{pending ? "Saving…" : "Save update"}</button>
      </div>
    </form>
  );
}
