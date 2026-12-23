import "server-only";
import type { OrderDetails } from "@/lib/orders";
import { formatPrice } from "@/lib/format";

/**
 * Order confirmation via Resend's REST API (no SDK needed).
 * No-op unless RESEND_API_KEY and EMAIL_FROM are set.
 * EMAIL_FROM must use a domain verified in Resend, e.g. "Jasmine Crochet <orders@yourdomain.com>".
 */
export async function sendOrderConfirmation(order: OrderDetails): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from || !order.email) return;

  const esc = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

  const rows = order.lines
    .map(
      (l) =>
        `<tr><td style="padding:6px 0">${l.quantity} × ${esc(l.name)}</td><td style="padding:6px 0;text-align:right">${formatPrice(l.unitAmountCents * l.quantity)}</td></tr>`,
    )
    .join("");

  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;background:#fffbf5;padding:32px;color:#0a3d2c">
    <h1 style="font-weight:700;letter-spacing:-0.5px;margin:0 0 8px;color:#0a3d2c">Thank you${order.customerName ? `, ${esc(order.customerName.split(" ")[0])}` : ""}!</h1>
    <p style="font-family:Arial,sans-serif;color:#55705f">Your order is confirmed. Made-to-order pieces ship once they're finished — we'll email tracking when yours leaves the studio.</p>
    <table style="width:100%;font-family:Arial,sans-serif;font-size:14px;border-top:1px solid #eee7ee;margin-top:16px">${rows}
      <tr><td style="padding:6px 0;color:#55705f">Shipping</td><td style="text-align:right;color:#55705f">${formatPrice(order.amountShippingCents)}</td></tr>
      <tr><td style="padding:8px 0;font-weight:bold">Total</td><td style="text-align:right;font-weight:bold">${formatPrice(order.amountTotalCents)}</td></tr>
    </table>
    <p style="font-family:Arial,sans-serif;font-size:12px;color:#55705f;margin-top:24px">Order reference: ${esc(order.sessionId.slice(-10))}</p>
  </div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      // Resend dedupes on this key for 24h, so webhook retries can't double-send.
      "Idempotency-Key": `order-confirmation/${order.sessionId}`,
    },
    body: JSON.stringify({
      from,
      to: [order.email],
      subject: "Your Jasmine Crochet order is confirmed 🧶",
      html,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}
