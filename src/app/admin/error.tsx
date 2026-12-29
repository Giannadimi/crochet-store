"use client";

import { useEffect } from "react";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="mx-auto max-w-md py-16 text-center">
      <h1 className="font-display text-4xl">This page couldn&apos;t load</h1>
      <p className="mt-3 text-sm text-ink-soft">It&apos;s usually a short connection problem. Nothing you saved has been lost.</p>
      <button type="button" className="btn-primary mt-6" onClick={() => retry()}>Try again</button>
    </div>
  );
}
