import { NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  CURRENCY,
  FLAT_SHIPPING_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  MAX_CART_LINES,
  availabilityLabel,
  findProduct,
  getColor,
  getSize,
  maxQuantity,
  unitPriceCents,
} from "@/lib/products";
import { getAllProducts } from "@/lib/catalog";
import { getStripe } from "@/lib/stripe";
import { siteUrl } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SHIPPING_COUNTRIES: Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[] = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT",
  "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "GB", "CH", "NO",
];

class CartError extends Error {}

interface IncomingLine {
  productId: string;
  colorId: string;
  sizeId: string;
  quantity: number;
}

/** Parse untrusted JSON into cart lines. Only ids + quantity are accepted — never prices. */
function parseLines(body: unknown): IncomingLine[] {
  const items = (body as { items?: unknown })?.items;
  if (!Array.isArray(items) || items.length === 0) throw new CartError("Your cart is empty.");
  if (items.length > MAX_CART_LINES) throw new CartError("Too many items in one order.");

  return items.map((raw) => {
    const r = raw as Record<string, unknown>;
    const { productId, colorId, sizeId, quantity } = r;
    if (
      typeof productId !== "string" ||
      typeof colorId !== "string" ||
      typeof sizeId !== "string" ||
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      throw new CartError("Invalid cart item.");
    }
    return { productId, colorId, sizeId, quantity };
  });
}

export async function POST(req: Request) {
  let lines: IncomingLine[];
  try {
    lines = parseLines(await req.json());
  } catch (err) {
    const message = err instanceof CartError ? err.message : "Invalid request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  // Re-price and validate every line against the server-side catalog.
  const perProductQty = new Map<string, number>();
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  let subtotal = 0;
  let longestLeadTime = 0;

  try {
    // Always read the latest prices and stock, never a cached copy.
    const catalog = await getAllProducts();
    for (const line of lines) {
      const product = findProduct(catalog, line.productId);
      if (!product || product.hidden) throw new CartError("An item in your cart is no longer available.");
      const color = getColor(product, line.colorId);
      const size = getSize(product, line.sizeId);
      if (!color || !size) throw new CartError(`Please re-select options for ${product.name}.`);

      const total = (perProductQty.get(product.id) ?? 0) + line.quantity;
      const limit = maxQuantity(product);
      if (total > limit) {
        throw new CartError(
          limit === 0
            ? `${product.name} is sold out.`
            : `You can order at most ${limit} × ${product.name}.`,
        );
      }
      perProductQty.set(product.id, total);

      const a = product.availability;
      longestLeadTime = Math.max(longestLeadTime, a.type === "made-to-order" ? a.maxDays : a.shipsWithinDays);

      const unit = unitPriceCents(product, size);
      subtotal += unit * line.quantity;

      const variant = [color.name, size.id === "one-size" ? null : size.label].filter(Boolean).join(" · ");
      lineItems.push({
        quantity: line.quantity,
        price_data: {
          currency: CURRENCY,
          unit_amount: unit,
          product_data: {
            name: product.name,
            description: `${variant} — ${availabilityLabel(product.availability)}`,
            // Read back in the webhook to know exactly what to make/ship.
            metadata: { productId: product.id, colorId: color.id, sizeId: size.id },
          },
        },
      });
    }
  } catch (err) {
    if (err instanceof CartError) return NextResponse.json({ error: err.message }, { status: 409 });
    throw err;
  }

  const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD_CENTS;

  const base = siteUrl(new URL(req.url).origin);

  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      success_url: `${base}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/checkout/cancel`,
      shipping_address_collection: { allowed_countries: SHIPPING_COUNTRIES },
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: freeShipping ? "Free tracked shipping" : "Tracked shipping",
            fixed_amount: { amount: freeShipping ? 0 : FLAT_SHIPPING_CENTS, currency: CURRENCY },
            delivery_estimate: {
              minimum: { unit: "business_day", value: longestLeadTime + 2 },
              maximum: { unit: "business_day", value: longestLeadTime + 7 },
            },
          },
        },
      ],
      phone_number_collection: { enabled: true },
      billing_address_collection: "auto",
      allow_promotion_codes: true,
      // Sessions hold no stock; expire unpaid ones after 30 minutes.
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      metadata: { source: "pwa-storefront" },
    });

    if (!session.url) throw new Error("Stripe did not return a Checkout URL");
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[checkout] failed to create session", err);
    return NextResponse.json(
      { error: "We couldn't start checkout. Please try again in a moment." },
      { status: 502 },
    );
  }
}
