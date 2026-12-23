import "server-only";
import Stripe from "stripe";

let client: Stripe | null = null;

/**
 * Lazily construct the Stripe client so `next build` succeeds without secrets
 * and a missing key fails loudly at request time instead.
 */
export function getStripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client = new Stripe(key, {
    appInfo: { name: "jasmine-crochet-storefront", version: "1.0.0" },
    maxNetworkRetries: 2,
  });
  return client;
}
