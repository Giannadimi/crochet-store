"use client";

import { useActionState, useState } from "react";
import { updateOrderAction, type UpdateOrderState } from "@/app/admin/actions";
import { STAGE_LABELS } from "@/components/OrderBadge";
import { studioInput } from "@/components/StudioField";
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
  return (
    <form action={action} className="mt-4">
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
      {/* After a failed save, the key remounts the fields with what was typed rather than what is stored. */}
      <Fields
        key={state?.attempt ?? 0}
        savedStage={stage}
        stages={stages}
        start={state?.values ?? { stage, note: "", trackingUrl, notify: true }}
        pending={pending}
      />
    </form>
  );
}

function Fields({ savedStage, stages, start, pending }: {
  savedStage: FulfillmentStage;
  stages: StageInfo[];
  start: UpdateOrderState["values"];
  pending: boolean;
}) {
  const [stage, setStage] = useState(start.stage);
  const [link, setLink] = useState(start.trackingUrl);
  const [notify, setNotify] = useState(start.notify);
  const moved = stage !== savedStage;
  // There's no email for going back to "received".
  const emails = moved && notify && stage !== "received";

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="text-sm font-medium">Stage</legend>
        <div className="mt-2 divide-y divide-oat overflow-hidden rounded-xl border border-oat">
          {stages.map((s) => (
            <label key={s.id} className="flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-linen has-[:checked]:bg-accent/10 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-accent">
              <input type="radio" name="stage" value={s.id} checked={s.id === stage} onChange={() => setStage(s.id)} className="h-4 w-4 shrink-0 accent-accent outline-none" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{STAGE_LABELS[s.id]}</span>
                {s.title !== STAGE_LABELS[s.id] && <span className="block text-xs text-ink-soft">Customer sees “{s.title}”</span>}
              </span>
              {s.id === savedStage && <span className="shrink-0 text-xs font-medium text-accent-dark">Now</span>}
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
          defaultValue={start.note}
          placeholder="e.g. Back panel done, starting the sleeves this weekend!"
          className={studioInput}
        />
        <span className="mt-1 block text-xs text-ink-soft">Shows on their order page. It&apos;s only emailed together with a new stage.</span>
      </label>
      <label className="block">
        <span className="text-sm font-medium">Carrier tracking link</span>
        <input name="trackingUrl" type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className={studioInput} />
        {stage === "shipped" && !link.trim() && (
          <span className="mt-1 block text-xs font-medium text-[#7a4a00]">Without a link, the customer can&apos;t follow the parcel.</span>
        )}
      </label>
      <label className="flex items-center gap-2.5 text-sm">
        <input type="checkbox" name="notify" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-4 w-4 accent-accent" />
        Email the customer when the stage changes
      </label>
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Saving…" : emails ? "Save and email the customer" : "Save"}
      </button>
    </div>
  );
}
