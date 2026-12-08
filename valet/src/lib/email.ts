import "server-only";
import nodemailer from "nodemailer";
import { config } from "./config";

export type Mail = { to: string; subject: string; html: string; text: string; replyTo?: string };

/**
 * EMAIL_PROVIDER:
 *  - "resend": uses RESEND_API_KEY (recommended, send from your own domain)
 *  - "smtp":   uses SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS (e.g. Gmail / Outlook / Zoho with an app password)
 *  - "console": prints emails to the server log (development)
 */
export async function sendMail(mail: Mail): Promise<{ ok: boolean; error?: string }> {
  const provider = process.env.EMAIL_PROVIDER || "console";
  const from = config.emailFrom || `${config.businessName} <${config.businessEmail}>`;
  try {
    if (provider === "resend") {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text, reply_to: mail.replyTo }),
      });
      if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
    } else if (provider === "smtp") {
      const port = Number(process.env.SMTP_PORT || 465);
      const t = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await t.sendMail({ from, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text, replyTo: mail.replyTo });
    } else {
      console.log(`\n=== EMAIL (console) ===\nTo: ${mail.to}\nReply-To: ${mail.replyTo || "-"}\nSubject: ${mail.subject}\n\n${mail.text}\n=======================\n`);
    }
    return { ok: true };
  } catch (e) {
    console.error("Email failed:", e);
    return { ok: false, error: String(e) };
  }
}
