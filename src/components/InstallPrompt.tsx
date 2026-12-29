"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { Rich } from "@/components/Rich";

/** Chromium-only event; not in lib.dom.d.ts. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface Window {
    /** Captured by the inline script in layout.tsx, which can run before React hydrates. */
    __installPrompt?: BeforeInstallPromptEvent | null;
  }
}

const DISMISS_KEY = "jasmine-crochet:install-dismissed-at";
const DISMISS_DAYS = 14;
export const SHOW_INSTALL_EVENT = "jasmine-crochet:show-install";

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIOS() {
  const ua = navigator.userAgent;
  // iPadOS 13+ reports itself as "Macintosh"; detect it by touch support.
  return /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function recentlyDismissed() {
  const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
  return Date.now() - at < DISMISS_DAYS * 86_400_000;
}

export function InstallPrompt() {
  const { m } = useI18n();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [mode, setMode] = useState<"hidden" | "native" | "ios">("hidden");

  useEffect(() => {
    if (isStandalone()) return;

    const showIfAllowed = (force = false) => {
      // Never over a product by itself: it would cover the Add to basket button on phones.
      if (!force && (recentlyDismissed() || location.pathname.includes("/products/"))) return;
      const evt = window.__installPrompt ?? null;
      if (evt) {
        setDeferred(evt);
        setMode("native");
      } else if (isIOS()) {
        setMode("ios");
      }
    };

    // Event may already have fired before hydration.
    const t = setTimeout(() => showIfAllowed(), 2500);

    const onAvailable = () => showIfAllowed();
    const onInstalled = () => {
      window.__installPrompt = null;
      setMode("hidden");
    };
    const onManual = () => showIfAllowed(true);

    window.addEventListener("jasmine-crochet:installable", onAvailable);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener(SHOW_INSTALL_EVENT, onManual);
    return () => {
      clearTimeout(t);
      window.removeEventListener("jasmine-crochet:installable", onAvailable);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener(SHOW_INSTALL_EVENT, onManual);
    };
  }, []);

  const dismiss = useCallback(() => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setMode("hidden");
  }, []);

  const install = useCallback(async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    // A prompt event can only be used once.
    window.__installPrompt = null;
    setDeferred(null);
    if (outcome === "dismissed") dismiss();
    else setMode("hidden");
  }, [deferred, dismiss]);

  if (mode === "hidden") return null;

  return (
    <div
      role="dialog"
      aria-labelledby="install-title"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md animate-[rise_.35s_ease-out] rounded-2xl border border-oat-dark bg-cream p-4 shadow-xl sm:inset-x-auto sm:right-5"
    >
      <div className="flex gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
        <div className="flex-1">
          <p id="install-title" className="font-medium">{m.install.title}</p>
          {mode === "native" ? (
            <p className="text-sm text-ink-soft">{m.install.text}</p>
          ) : (
            <p className="text-sm text-ink-soft">
              <Rich
                text={m.install.ios}
                vars={{
                  icon: (
                    <svg viewBox="0 0 24 24" className="inline h-4 w-4 -translate-y-0.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
                    </svg>
                  ),
                  share: <strong>{m.install.share}</strong>,
                  add: <strong>{m.install.add}</strong>,
                }}
              />
            </p>
          )}
        </div>
        <button onClick={dismiss} aria-label={m.install.dismiss} className="-m-1 self-start rounded-full p-1 text-ink-soft hover:bg-oat/60">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      {mode === "native" && (
        <div className="mt-3 flex justify-end gap-2">
          <button onClick={dismiss} className="btn-secondary px-4 py-2 text-sm">{m.install.later}</button>
          <button onClick={install} className="btn-primary px-4 py-2 text-sm">{m.install.install}</button>
        </div>
      )}
    </div>
  );
}

/** Footer link that re-opens the banner even after it was dismissed. */
export function InstallAppLink({ className = "" }: { className?: string }) {
  const { m } = useI18n();
  return (
    <button className={className} onClick={() => window.dispatchEvent(new Event(SHOW_INSTALL_EVENT))}>
      {m.install.link}
    </button>
  );
}
