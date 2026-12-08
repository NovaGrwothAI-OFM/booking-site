import "server-only";
import type { Booking } from "@prisma/client";
import { config, formatPrice, formatDuration, ServiceSnapshot } from "./config";
import { fmtRange } from "./time";
import { sendMail } from "./email";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b">
<div style="max-width:600px;margin:0 auto;padding:24px">
<div style="background:#0f172a;color:#fff;padding:18px 24px;border-radius:12px 12px 0 0;font-size:18px;font-weight:bold">${esc(config.businessName)}</div>
<div style="background:#fff;padding:24px;border-radius:0 0 12px 12px;line-height:1.5">
<h2 style="margin-top:0">${esc(title)}</h2>${body}</div></div></body></html>`;
}
const row = (k: string, v: string) =>
  `<tr><td style="padding:6px 12px 6px 0;color:#71717a;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0">${v}</td></tr>`;
const button = (href: string, label: string) =>
  `<p><a href="${href}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">${esc(label)}</a></p>`;

function vehicle(b: Booking) {
  return `${b.vehicleYear} ${b.vehicleMake} ${b.vehicleModel}`.trim() + (b.vehicleReg ? ` (${b.vehicleReg})` : "") + (b.vehicleManual ? " [entered manually]" : "");
}
function serviceList(b: Booking) {
  return (b.services as ServiceSnapshot[]).map((s) => `${s.name} — ${s.pricePence != null ? formatPrice(s.pricePence) : b.pricePence != null ? "included in quote" : "quote needed"}`);
}
function wrapLines(b: Booking) {
  if (!b.wrapColour && !b.wrapFinish && !b.wrapParts.length) return [];
  return [`Wrap colour: ${b.wrapColour || "-"}`, `Wrap finish: ${b.wrapFinish || "-"}`, `Parts to wrap: ${b.wrapParts.join(", ") || "-"}`];
}
const links = (b: Booking) => ({
  photos: `${config.siteUrl}/photos/${b.token}`,
  admin: `${config.siteUrl}/admin/bookings/${b.id}`,
  customer: `${config.siteUrl}/booking/${b.token}`,
});

function summaryTable(b: Booking, forOwner: boolean, photoCount: number) {
  const l = links(b);
  let rows = "";
  if (forOwner) {
    rows += row("Customer", esc(b.customerName));
    rows += row("Email", `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>`);
    rows += row("Phone", `<a href="tel:${esc(b.phone)}">${esc(b.phone)}</a>`);
  }
  rows += row("Reference", esc(b.ref));
  rows += row("Vehicle", esc(vehicle(b)));
  rows += row("Services", serviceList(b).map(esc).join("<br>"));
  const w = wrapLines(b);
  if (w.length) rows += row("Wrap details", w.map(esc).join("<br>"));
  rows += row(b.kind === "QUOTE" && b.status !== "CONFIRMED" ? "Preferred time" : "Time", esc(fmtRange(b.start, b.end)) + " (UK time)");
  rows += row("Estimated duration", esc(formatDuration(b.durationMins)));
  rows += row("Price", esc(b.pricePence != null ? formatPrice(b.pricePence) : "To be quoted"));
  if (b.notes) rows += row("Notes", esc(b.notes).replace(/\n/g, "<br>"));
  if (forOwner) rows += row("Photos", photoCount ? `<a href="${l.photos}">View ${photoCount} photo${photoCount > 1 ? "s" : ""}</a>` : "None uploaded");
  return `<table style="border-collapse:collapse;width:100%;font-size:14px">${rows}</table>`;
}
function summaryText(b: Booking, forOwner: boolean, photoCount: number) {
  const l = links(b);
  return [
    ...(forOwner ? [`Customer: ${b.customerName}`, `Email: ${b.email}`, `Phone: ${b.phone}`] : []),
    `Reference: ${b.ref}`,
    `Vehicle: ${vehicle(b)}`,
    `Services:\n  ${serviceList(b).join("\n  ")}`,
    ...wrapLines(b),
    `${b.kind === "QUOTE" && b.status !== "CONFIRMED" ? "Preferred time" : "Time"}: ${fmtRange(b.start, b.end)} (UK time)`,
    `Estimated duration: ${formatDuration(b.durationMins)}`,
    `Price: ${b.pricePence != null ? formatPrice(b.pricePence) : "To be quoted"}`,
    ...(b.notes ? [`Notes: ${b.notes}`] : []),
    ...(forOwner ? [`Photos (${photoCount}): ${l.photos}`] : []),
  ].join("\n");
}

export async function sendNewBookingEmails(b: Booking, photoCount: number) {
  const l = links(b);
  const isQuote = b.kind === "QUOTE";
  const ownerSubject = isQuote
    ? `New quote request: ${b.customerName} – ${b.vehicleMake} ${b.vehicleModel}`
    : `New booking: ${b.customerName} – ${fmtRange(b.start, b.end)}`;
  const intro = isQuote
    ? "<p>A customer has asked for a quote. Their preferred time is <b>not</b> in your diary until you confirm it.</p>"
    : "<p>A new booking has been confirmed and added to your diary.</p>";
  const owner = config.businessEmail
    ? sendMail({
        to: config.businessEmail,
        replyTo: b.email,
        subject: ownerSubject,
        html: layout(isQuote ? "New quote request" : "New booking", intro + summaryTable(b, true, photoCount) + button(l.admin, "Open in dashboard") + `<p style="font-size:13px;color:#71717a">Hit reply to email ${esc(b.customerName)} directly.</p>`),
        text: `${isQuote ? "New quote request" : "New booking"}\n\n${summaryText(b, true, photoCount)}\n\nOpen in dashboard: ${l.admin}\nReply to this email to contact the customer directly.`,
      })
    : Promise.resolve({ ok: false, error: "BUSINESS_EMAIL not set" });

  const custSubject = isQuote
    ? `We've received your quote request (${b.ref})`
    : `Booking confirmed: ${fmtRange(b.start, b.end)}`;
  const custIntro = isQuote
    ? `<p>Hi ${esc(b.customerName.split(" ")[0])},</p><p>Thanks for your quote request. We'll review your photos and details and get back to you with a price. <b>Your preferred date is not confirmed yet</b> — it's pending our approval.</p>`
    : `<p>Hi ${esc(b.customerName.split(" ")[0])},</p><p>Your booking is <b>confirmed</b>. We look forward to seeing you and your car.</p>`;
  const customer = sendMail({
    to: b.email,
    replyTo: config.businessEmail || undefined,
    subject: custSubject,
    html: layout(isQuote ? "Quote request received" : "Booking confirmed", custIntro + summaryTable(b, false, photoCount) + button(l.customer, "View your booking") + contactLine()),
    text: `${isQuote ? "Thanks for your quote request. Your preferred date is pending our approval." : "Your booking is confirmed."}\n\n${summaryText(b, false, photoCount)}\n\nView your booking: ${l.customer}`,
  });
  return Promise.all([owner, customer]);
}

function contactLine() {
  const bits = [config.businessEmail && `email ${esc(config.businessEmail)}`, config.businessPhone && `call ${esc(config.businessPhone)}`].filter(Boolean);
  return `<p style="font-size:13px;color:#71717a">Questions or need to change something? Just reply to this email${bits.length ? " or " + bits.join(" / ") : ""}.</p>`;
}

export async function sendStatusEmail(b: Booking, kind: "confirmed" | "rescheduled" | "cancelled" | "quoted" | "declined", message = "") {
  const l = links(b);
  const first = esc(b.customerName.split(" ")[0]);
  const msg = message ? `<p style="background:#f4f4f5;padding:12px;border-radius:8px">${esc(message).replace(/\n/g, "<br>")}</p>` : "";
  const map = {
    confirmed: { s: `Booking confirmed: ${fmtRange(b.start, b.end)}`, t: "Booking confirmed", p: `<p>Hi ${first},</p><p>Good news — your booking is <b>confirmed</b> for <b>${esc(fmtRange(b.start, b.end))}</b> (UK time).</p>` },
    rescheduled: { s: `Your booking has moved: ${fmtRange(b.start, b.end)}`, t: "Booking rescheduled", p: `<p>Hi ${first},</p><p>Your booking has been moved to <b>${esc(fmtRange(b.start, b.end))}</b> (UK time).</p>` },
    cancelled: { s: `Booking cancelled (${b.ref})`, t: "Booking cancelled", p: `<p>Hi ${first},</p><p>Your booking ${esc(b.ref)} has been cancelled.</p>` },
    declined: { s: `About your quote request (${b.ref})`, t: "Quote request", p: `<p>Hi ${first},</p><p>Thanks for your enquiry. Unfortunately we aren't able to take this job on.</p>` },
    quoted: { s: `Your quote: ${formatPrice(b.pricePence)} (${b.ref})`, t: "Your quote is ready", p: `<p>Hi ${first},</p><p>Thanks for your patience. Your quote is <b style="font-size:18px">${esc(formatPrice(b.pricePence))}</b>.</p><p>Proposed time: <b>${esc(fmtRange(b.start, b.end))}</b> (UK time).</p>` },
  }[kind];
  const cta = kind === "quoted" ? button(l.customer, "Accept quote & book") : kind === "cancelled" || kind === "declined" ? "" : button(l.customer, "View your booking");
  return sendMail({
    to: b.email,
    replyTo: config.businessEmail || undefined,
    subject: map.s,
    html: layout(map.t, map.p + msg + summaryTable(b, false, 0) + cta + contactLine()),
    text: `${map.t}\n\n${message ? message + "\n\n" : ""}${summaryText(b, false, 0)}\n\n${kind === "quoted" ? "Accept your quote: " : "View your booking: "}${l.customer}`,
  });
}

/** Tell the owner when a customer accepts a quote. */
export async function sendQuoteAcceptedEmail(b: Booking) {
  if (!config.businessEmail) return;
  return sendMail({
    to: config.businessEmail,
    replyTo: b.email,
    subject: `Quote accepted: ${b.customerName} – ${fmtRange(b.start, b.end)}`,
    html: layout("Quote accepted", `<p>${esc(b.customerName)} accepted your quote and the job is now in your diary.</p>` + summaryTable(b, true, 0) + button(links(b).admin, "Open in dashboard")),
    text: `${b.customerName} accepted your quote.\n\n${summaryText(b, true, 0)}\n\n${links(b).admin}`,
  });
}
