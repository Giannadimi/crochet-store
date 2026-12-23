"use client";

import { useEffect } from "react";

/**
 * Registers /sw.js in production. In development the SW would cache stale
 * Next.js dev chunks, so it is skipped unless NEXT_PUBLIC_ENABLE_SW_IN_DEV=true.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const enabled =
      process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_ENABLE_SW_IN_DEV === "true";
    if (!enabled) return;

    const register = () =>
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch((err) => console.warn("Service worker registration failed", err));

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  return null;
}
