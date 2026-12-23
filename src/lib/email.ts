import "server-only";
import type { OrderDetails, StoredOrder } from "@/lib/orders";
import { formatPrice } from "@/lib/format";
import { stageInfo, trackingUrl } from "@/lib/tracking";

/**
 * Order emails via Resend's REST API (no SDK needed).
 * No-op unless RESEND_API_KEY and EMAIL_FROM are set.
 * EMAIL_FROM must use a domain verified in Resend, e.g. "Jasmine Crochet <orders@yourdomain.com>".
 */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const firstName = (name: string | null) => (name ? `, ${esc(name.split(" ")[0])}` : "");

const button = (href: string, label: string) =>
  `<a href="${esc(href)}" style="display:inline-block;background:#7a4ff0;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">${esc(label)}</a>`;

const layout = (body: string) => `
  <div style="font-family:Arial,Helvetica,sans-serif;background:#fffbf5;padding:32px;color:#0a3d2c">${body}</div>`;

/** Returns false when email isn't configured (nothing sent). Throws on API errors. */
async function send(to: string, subject: string, html: string, idempotencyKey: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      // Resend dedupes on this key for 24h, so retries can't double-send.
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  return true;
}

export async function sendOrderConfirmation(order: OrderDetails): Promise<void> {
  if (!order.email) return;

  const rows = order.lines
    .map(
      (l) =>
        `<tr><td style="padding:6px 0">${l.quantity} × ${esc(l.name)}</td><td style="padding:6px 0;text-align:right">${formatPrice(l.unitAmountCents * l.quantity)}</td></tr>`,
    )
    .join("");

  const html = layout(`
    <h1 style="font-weight:700;letter-spacing:-0.5px;margin:0 0 8px;color:#0a3d2c">Thank you${firstName(order.customerName)}!</h1>
    <p style="color:#55705f">Your order is confirmed. Made-to-order pieces are crocheted after you order. Follow along on your order page, and we'll email you at every step.</p>
    <p style="margin:20px 0">${button(trackingUrl(order.trackingToken), "Track your order")}</p>
    <table style="width:100%;font-size:14px;border-top:1px solid #eee7ee;margin-top:16px">${rows}
      <tr><td style="padding:6px 0;color:#55705f">Shipping</td><td style="text-align:right;color:#55705f">${formatPrice(order.amountShippingCents)}</td></tr>
      <tr><td style="padding:8px 0;font-weight:bold">Total</td><td style="text-align:right;font-weight:bold">${formatPrice(order.amountTotalCents)}</td></tr>
    </table>
    <p style="font-size:12px;color:#55705f;margin-top:24px">Order reference: ${esc(order.sessionId.slice(-10))}</p>`);

  await send(order.email, "Your Jasmine Crochet order is confirmed 🧶", html, `order-confirmation/${order.sessionId}`);
}

const STAGE_SUBJECTS: Partial<Record<StoredOrder["stage"], string>> = {
  making: "Your piece is on the hook 🧶",
  packing: "Your order is finished and being packed 🎀",
  shipped: "Your Jasmine Crochet order has shipped 📦",
  delivered: "Your order has been delivered 💜",
};

/** Sent when the maker moves an order to a new stage in /admin. */
export async function sendStageUpdate(order: StoredOrder): Promise<boolean> {
  const subject = STAGE_SUBJECTS[order.stage];
  if (!order.email || !subject) return false;
  const info = stageInfo(order.stage);
  const latest = order.stageHistory.at(-1);
  const note = latest?.stage === order.stage && latest.note ? latest.note : null;

  const html = layout(`
    <p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#c21fd6;margin:0 0 8px">Order update</p>
    <h1 style="font-weight:700;letter-spacing:-0.5px;margin:0 0 8px">${esc(info.title)}</h1>
    <p style="color:#55705f">Hi${firstName(order.customerName)}! ${esc(info.detail)}</p>
    ${note ? `<p style="background:#ffffff;border:1px solid #eee7ee;border-radius:12px;padding:14px 16px;font-style:italic">“${esc(note)}”</p>` : ""}
    <p style="margin:20px 0">${button(trackingUrl(order.trackingToken), "See your order")}</p>
    ${order.stage === "shipped" && order.trackingUrl ? `<p><a href="${esc(order.trackingUrl)}" style="color:#7a4ff0">Track the parcel with the carrier →</a></p>` : ""}`);

  return send(order.email, subject, html, `order-stage/${order.sessionId}/${order.stage}`);
}
