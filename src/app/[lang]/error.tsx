"use client";

import { useEffect } from "react";
import { useI18n } from "@/components/I18nProvider";

export default function ShopError({ error, retry }: { error: unknown; retry: () => void }) {
  const { m } = useI18n();
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="mx-auto max-w-md px-5 py-16 text-center md:py-20">
      <h1 className="title">{m.error.title}</h1>
      <p className="mt-4 text-ink-soft">{m.error.text}</p>
      <button type="button" onClick={() => retry()} className="btn-primary mt-8">{m.error.retry}</button>
    </div>
  );
}
