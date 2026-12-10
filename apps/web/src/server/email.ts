import { headers } from "next/headers";

/**
 * Email is optional. Set SMTP_URL (for example
 * smtps://user:pass@smtp.example.com:465) and EMAIL_FROM to send password
 * reset links. Without it, self-hosters reset passwords from the command line.
 */
export function emailEnabled(): boolean {
  return !!process.env.SMTP_URL;
}

export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export async function sendEmail(email: Email): Promise<void> {
  const url = process.env.SMTP_URL;
  if (!url) throw new Error("Email isn't set up: SMTP_URL is missing");
  // Loaded on demand so installs without email never load the mailer.
  const { createTransport } = await import("nodemailer");
  const transport = createTransport(url);
  await transport.sendMail({ from: process.env.EMAIL_FROM ?? "EpicQuest <no-reply@localhost>", ...email });
}

/**
 * The site's public address for links in emails. APP_URL wins; otherwise
 * it's worked out from the request, which is fine behind a trusted proxy.
 */
export async function appUrl(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function passwordResetEmail(to: string, name: string, link: string): Email {
  return {
    to,
    subject: "Reset your EpicQuest password",
    text: `Hi ${name},\n\nSomeone (hopefully you) asked to reset your EpicQuest password. Open this link within an hour to choose a new one:\n\n${link}\n\nIf you didn't ask, ignore this email and your password stays the same.\n`,
    html: `<p>Hi ${escape(name)},</p>
<p>Someone (hopefully you) asked to reset your EpicQuest password. Open this link within an hour to choose a new one:</p>
<p><a href="${escape(link)}">Choose a new password</a></p>
<p>If you didn't ask, ignore this email and your password stays the same.</p>`,
  };
}
