import type { Metadata } from "next";
import { ProductArt } from "@/components/ProductArt";
import { RetryButton } from "./RetryButton";

export const metadata: Metadata = { title: "You're offline" };
// Precached by the service worker, so it must be fully static.
export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-5 py-24 text-center">
      <ProductArt kind="scrunchie" color="#936FFF" className="h-32 w-32" />
      <h1 className="mt-8 font-display text-4xl">You&apos;re offline</h1>
      <p className="mt-4 text-ink-soft">
        Looks like the connection dropped a stitch. Your basket is saved on this device — reconnect to keep browsing
        and check out.
      </p>
      <RetryButton />
    </div>
  );
}
