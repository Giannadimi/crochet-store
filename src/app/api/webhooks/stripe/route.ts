import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { orders, type OrderDetails, type OrderLine, type OrderStatus } from "@/lib/orders";
import { getProducts, takeOrderStock } from "@/lib/catalog";
import type { Lang } from "@/lib/i18n";
import { findProduct } from "@/lib/products";
import { sendNewOrderNotification, sendOrderConfirmation } from "@/lib/email";
import { expectedShipBy, trackingToken } from "@/lib/tracking";

// Signature verification needs the exact raw bytes and Node's crypto.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[webhook] STRIPE_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }
  if (!signature) return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });

  // Raw body — do NOT use req.json(); re-serialising breaks the signature.
  const payload = await req.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, secret);
  } catch (err) {
    console.warn("[webhook] signature verification failed:", (err as Error).message);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Idempotency: Stripe delivers at-least-once and may retry or send duplicates.
  if (!(await orders().claimEvent(event.id, event.type))) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object;
        // Delayed methods (SEPA, bank transfer) complete with payment_status "unpaid"
        // and later send async_payment_succeeded/failed.
        const status: OrderStatus =
          session.payment_status === "unpaid" ? "pending_payment" : "paid";
        await recordOrder(session.id, status);
        break;
      }
      case "checkout.session.async_payment_failed": {
        await recordOrder(event.data.object.id, "payment_failed");
        break;
      }
      default:
        // Unhandled event types are acknowledged so Stripe stops retrying them.
        break;
    }
  } catch (err) {
    console.error(`[webhook] failed to process ${event.type} ${event.id}`, err);
    await orders().releaseEvent(event.id).catch(() => undefined);
    // 5xx => Stripe retries with backoff for up to 3 days.
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

async function recordOrder(sessionId: string, status: OrderStatus) {
  const stripe = getStripe();
  // Re-fetch with line items so we record exactly what Stripe charged.
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["line_items.data.price.product"],
  });

  // The studio is in English, so orders keep the English product names whatever language was used.
  const bought = (session.line_items?.data ?? []).map((li) => {
    const product = li.price?.product;
    const meta: Stripe.Metadata =
      product && typeof product === "object" && !("deleted" in product && product.deleted)
        ? (product as Stripe.Product).metadata
        : {};
    return { li, meta };
  });
  const catalog = await getProducts(bought.map(({ meta }) => meta.productId ?? "")).catch(() => []);
  const lines: OrderLine[] = bought.map(({ li, meta }) => {
    return {
      productId: meta.productId ?? "unknown",
      colorId: meta.colorId ?? "unknown",
      sizeId: meta.sizeId ?? "unknown",
      name: findProduct(catalog, meta.productId ?? "")?.name ?? li.description ?? "Item",
      quantity: li.quantity ?? 1,
      unitAmountCents: li.price?.unit_amount ?? 0,
    };
  });

  const shipping = session.collected_information?.shipping_details ?? null;
  const address = shipping?.address ?? session.customer_details?.address ?? null;

  const details: OrderDetails = {
    sessionId: session.id,
    trackingToken: trackingToken(session.id),
    email: session.customer_details?.email ?? null,
    customerName: shipping?.name ?? session.customer_details?.name ?? null,
    amountTotalCents: session.amount_total ?? 0,
    amountShippingCents: session.total_details?.amount_shipping ?? 0,
    currency: session.currency ?? "eur",
    shippingAddress: address ? { ...address } : null,
    lines,
  };

  const store = orders();
  await store.saveOrder(details);
  if (status === "pending_payment") return;

  // Atomic transition: only one delivery (completed vs async_payment_succeeded,
  // or concurrent retries) wins, so fulfilment runs exactly once.
  const transitioned = await store.transitionStatus(
    session.id,
    status,
    // Without the products the date would come out as today. Left empty, it's worked out when shown.
    catalog.length > 0 ? expectedShipBy(catalog, { paidAt: new Date().toISOString(), lines }) : null,
  );
  if (transitioned && status === "paid") await fulfil(details, session.metadata?.lang === "el" ? "el" : "en");
}

async function fulfil(order: OrderDetails, lang: Lang) {
  console.info(
    `[webhook] order ${order.sessionId} paid:`,
    order.lines.map((l) => `${l.quantity}x ${l.productId}/${l.colorId}/${l.sizeId}`).join(", "),
  );
  // The status is already "paid" at this point, so failures below are logged rather than
  // retried — make anything critical idempotent and safe to re-run from your admin tooling.
  const stockProblems = await takeOrderStock(order.lines);
  // Show the new stock in the shop straight away.
  revalidatePath("/", "layout");
  try {
    await sendOrderConfirmation(order, lang);
  } catch (err) {
    console.error(`[webhook] confirmation email failed for ${order.sessionId}`, err);
  }
  try {
    await sendNewOrderNotification(order, stockProblems);
  } catch (err) {
    console.error(`[webhook] new-order email to the shop failed for ${order.sessionId}`, err);
  }
}
