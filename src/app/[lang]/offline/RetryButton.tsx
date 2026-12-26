"use client";

import { useEffect } from "react";
import { useI18n } from "@/components/I18nProvider";

export function RetryButton() {
  const { m } = useI18n();
  // Automatically go back when the connection returns.
  useEffect(() => {
    const onOnline = () => window.location.reload();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  return (
    <button onClick={() => window.location.reload()} className="btn-primary mt-8">
      {m.offline.retry}
    </button>
  );
}
