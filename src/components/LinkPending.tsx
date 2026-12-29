"use client";

import { useLinkStatus } from "next/link";

/** A thin line under a studio tab while its page loads. Put it inside a positioned Link. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  // The delay keeps it from flashing on quick loads.
  return pending ? (
    <span aria-hidden className="absolute inset-x-2 -bottom-0.5 h-0.5 animate-[rise_200ms_150ms_backwards] rounded-full bg-current" />
  ) : null;
}
