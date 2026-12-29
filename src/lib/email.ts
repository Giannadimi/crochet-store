import "server-only";
import type { OrderDetails, StoredOrder } from "@/lib/orders";
import { fmt, type Lang } from "@/lib/i18n";
import { i18nFor, localizeProduct, MESSAGES } from "@/lib/messages";
import { getStripe } from "@/lib/stripe";
import { formatPrice, siteUrl } from "@/lib/format";
import { findProduct, getColor, getSize, hoursLabel } from "@/lib/products";
import { getOrderProducts, type StockProblem } from "@/lib/catalog";
import { expectedShipBy, formatDate, hasMadeToOrder, stageInfo, trackingUrl } from "@/lib/tracking";

/**
 * Order emails via Resend's REST API (no SDK needed).
 * No-op unless RESEND_API_KEY and EMAIL_FROM are set.
 * EMAIL_FROM must use a domain verified in Resend, e.g. "Jasmine Crochet <orders@yourdomain.com>".
 */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** "Thank you, Anna!", or the version without a name when we don't have one. */
const greet = (withName: string, without: string, name: string | null) =>
  esc(name ? fmt(withName, { name: name.split(" ")[0] }) : without);

/** The language someone checked out in. Stripe keeps it with the payment (see api/checkout). */
async function orderLang(sessionId: string): Promise<Lang> {
  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    return session.metadata?.lang === "el" ? "el" : "en";
  } catch (err) {
    console.warn(`[email] couldn't look up the language of ${sessionId}, using English`, err);
    return "en";
  }
}

const button = (href: string, label: string) =>
  `<a href="${esc(href)}" style="display:inline-block;background:#7a4ff0;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">${esc(label)}</a>`;

const layout = (body: string) => `
  <div style="font-family:Arial,Helvetica,sans-serif;background:#fffbf5;padding:32px;color:#0a3d2c">${body}</div>`;

/** Returns false when email isn't configured (nothing sent). Throws on API errors. */
async function send(
  to: string | string[],
  subject: string,
  html: string,
  idempotencyKey: string,
  replyTo?: string | null,
): Promise<boolean> {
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
    body: JSON.stringify({
      from,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  return true;
}

export async function sendOrderConfirmation(order: OrderDetails, lang: Lang): Promise<void> {
  if (!order.email) return;
  const { m, price } = i18nFor(lang);
  const catalog = lang === "en" ? [] : (await getOrderProducts(order)).map((p) => localizeProduct(p, lang));

  const rows = order.lines
    .map(
      (l) =>
        `<tr><td style="padding:6px 0">${l.quantity} × ${esc(findProduct(catalog, l.productId)?.name ?? l.name)}</td><td style="padding:6px 0;text-align:right">${price(l.unitAmountCents * l.quantity)}</td></tr>`,
    )
    .join("");

  const html = layout(`
    <h1 style="font-weight:700;letter-spacing:-0.5px;margin:0 0 8px;color:#0a3d2c">${greet(m.email.confirmTitleName, m.email.confirmTitle, order.customerName)}</h1>
    <p style="color:#55705f">${esc(m.email.confirmText)}</p>
    <p style="margin:20px 0">${button(trackingUrl(order.trackingToken, lang), m.email.track)}</p>
    <table style="width:100%;font-size:14px;border-top:1px solid #eee7ee;margin-top:16px">${rows}
      <tr><td style="padding:6px 0;color:#55705f">${esc(m.email.shipping)}</td><td style="text-align:right;color:#55705f">${price(order.amountShippingCents)}</td></tr>
      <tr><td style="padding:8px 0;font-weight:bold">${esc(m.email.total)}</td><td style="text-align:right;font-weight:bold">${price(order.amountTotalCents)}</td></tr>
    </table>
    <p style="font-size:12px;color:#55705f;margin-top:24px">${esc(fmt(m.email.reference, { ref: order.sessionId.slice(-8).toUpperCase() }))}</p>`);

  await send(order.email, m.email.confirmSubject, html, `order-confirmation/${order.sessionId}`);
}

/** "no-template": this stage has no email (moving back to "received"). */
export type StageEmailResult = "sent" | "not-configured" | "no-address" | "no-template";

/** Sent when the maker moves an order to a new stage in /admin. Throws on API errors. */
export async function sendStageUpdate(order: StoredOrder): Promise<StageEmailResult> {
  if (order.stage === "received") return "no-template";
  if (!order.email) return "no-address";
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return "not-configured";
  const lang = await orderLang(order.sessionId);
  const m = MESSAGES[lang];
  const info = stageInfo(order.stage, lang);
  const latest = order.stageHistory.at(-1);
  const note = latest?.stage === order.stage && latest.note ? latest.note : null;

  const html = layout(`
    <p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#c21fd6;margin:0 0 8px">${esc(m.email.updateLabel)}</p>
    <h1 style="font-weight:700;letter-spacing:-0.5px;margin:0 0 8px">${esc(info.title)}</h1>
    <p style="color:#55705f">${greet(m.email.hiName, m.email.hi, order.customerName)} ${esc(info.detail)}</p>
    ${note ? `<p style="background:#ffffff;border:1px solid #eee7ee;border-radius:12px;padding:14px 16px;font-style:italic">“${esc(note)}”</p>` : ""}
    <p style="margin:20px 0">${button(trackingUrl(order.trackingToken, lang), m.email.seeOrder)}</p>
    ${order.stage === "shipped" && order.trackingUrl ? `<p><a href="${esc(order.trackingUrl)}" style="color:#7a4ff0">${esc(m.email.trackParcel)} →</a></p>` : ""}`);

  // Keyed on the stage event, so returning to a stage later the same day still sends.
  const key = `order-stage/${order.sessionId}/${order.stage}/${latest?.at ?? order.updatedAt}`;
  return (await send(order.email, m.email.subjects[order.stage], html, key)) ? "sent" : "not-configured";
}

/** Who gets the "new order" email: ORDER_NOTIFY_EMAIL, comma-separated for several people. */
function shopOwnerEmails(): string[] {
  return (process.env.ORDER_NOTIFY_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
}

/** Sent to the shop owner when an order is paid: what to make and where it goes. */
export async function sendNewOrderNotification(order: OrderDetails, stockProblems: StockProblem[] = []): Promise<boolean> {
  const to = shopOwnerEmails();
  if (to.length === 0) return false;

  const catalog = await getOrderProducts(order);
  const madeToOrder = hasMadeToOrder(catalog, order.lines);
  const shipBy = expectedShipBy(catalog, { paidAt: new Date().toISOString(), lines: order.lines });
  const totalHours = order.lines.reduce(
    (sum, l) => sum + (findProduct(catalog, l.productId)?.hoursToMake ?? 0) * l.quantity,
    0,
  );
  const ref = order.sessionId.slice(-8).toUpperCase();

  const rows = order.lines
    .map((l) => {
      const p = findProduct(catalog, l.productId);
      const color = p && getColor(p, l.colorId);
      const size = p && getSize(p, l.sizeId);
      const toMake = p?.availability.type === "made-to-order";
      const meta = [color?.name ?? l.colorId, size?.label ?? l.sizeId].filter(Boolean).join(" · ");
      return `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #eee7ee">
          <strong>${l.quantity} × ${esc(l.name)}</strong>
          ${toMake ? '<span style="background:#ede6ff;color:#5a33c9;border-radius:999px;padding:2px 8px;font-size:11px;margin-left:6px">to make</span>' : ""}
          <div style="color:#55705f;font-size:13px">${esc(meta)}${p ? ` · ${esc(hoursLabel(p.hoursToMake * l.quantity))}` : ""}</div>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #eee7ee;text-align:right;vertical-align:top">${formatPrice(l.unitAmountCents * l.quantity)}</td>
      </tr>`;
    })
    .join("");

  const a = order.shippingAddress;
  const addressLines = [
    order.customerName,
    a?.line1,
    a?.line2,
    [a?.postal_code, a?.city].filter(Boolean).join(" "),
    a?.state,
    a?.country,
  ].filter((s): s is string => Boolean(s));

  const html = layout(`
    <p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#c21fd6;margin:0 0 8px">New order · ${esc(ref)}</p>
    <h1 style="font-weight:700;letter-spacing:-0.5px;margin:0 0 8px">${formatPrice(order.amountTotalCents)} from ${esc(order.customerName ?? "a customer")} 🎉</h1>
    <p style="color:#55705f;margin:0">
      ${madeToOrder ? "Has pieces to crochet" : "Ready to ship"}${totalHours ? ` · ${esc(hoursLabel(totalHours))} of work` : ""}${shipBy ? ` · ship by <strong style="color:#0a3d2c">${esc(formatDate(shipBy))}</strong>` : ""}
    </p>
    ${stockProblems
      .map(
        (p) =>
          `<p style="background:#ffdd9f;border-radius:12px;padding:12px 16px;margin:16px 0 0"><strong>Check ${esc(p.name)}:</strong> ${
            p.kind === "short"
              ? "this order has more than you had left. You may need to make another or write to the customer."
              : "its stock couldn't be updated. Please correct the number in the studio."
          }</p>`,
      )
      .join("")}
    <table style="width:100%;font-size:14px;margin-top:20px;border-collapse:collapse">${rows}
      <tr><td style="padding:8px 0;color:#55705f">Shipping paid</td><td style="text-align:right;color:#55705f">${formatPrice(order.amountShippingCents)}</td></tr>
      <tr><td style="padding:4px 0;font-weight:bold">Total</td><td style="text-align:right;font-weight:bold">${formatPrice(order.amountTotalCents)}</td></tr>
    </table>
    <h2 style="font-size:14px;text-transform:uppercase;letter-spacing:1.5px;margin:24px 0 6px">Ship to</h2>
    <p style="margin:0;line-height:1.5">${addressLines.map(esc).join("<br>") || "No address collected"}</p>
    ${order.email ? `<p style="margin:8px 0 0;color:#55705f">${esc(order.email)} · reply to this email to write to them</p>` : ""}
    <p style="margin:24px 0 0">${button(`${siteUrl()}/admin/orders/${encodeURIComponent(order.sessionId)}`, "Open in the studio")}</p>`);

  return send(
    to,
    `🧶 New order ${ref}: ${formatPrice(order.amountTotalCents)}${madeToOrder ? " (to make)" : ""}`,
    html,
    `order-new/${order.sessionId}`,
    order.email,
  );
}
