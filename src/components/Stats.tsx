"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

/** Private order links and payment ids never leave the shop. Campaign tags (utm_…) are kept. */
export function cleanUrl(address: string): string {
  const url = new URL(address);
  url.pathname = url.pathname.replace(/\/orders\/[^/]+/, "/orders/[token]");
  for (const name of [...url.searchParams.keys()]) if (!name.startsWith("utm_")) url.searchParams.delete(name);
  url.hash = "";
  return url.toString();
}

const clean = <E extends { url: string }>(event: E): E => ({ ...event, url: cleanUrl(event.url) });

/** Visitor numbers and page speed, without cookies. Turned on in the Vercel dashboard. */
export const Stats = () => (
  <>
    <Analytics beforeSend={clean} />
    <SpeedInsights beforeSend={clean} />
  </>
);
