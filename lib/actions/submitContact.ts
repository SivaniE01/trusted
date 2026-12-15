"use server";

import { createElement } from "react";
import { z } from "zod";
import { ContactEmail } from "@/emails/ContactEmail";
import type { ActionResult } from "@/lib/actions/types";
import { contactSubmissionSchema } from "@/lib/validation/contact";
import { getDb } from "@/lib/server/db";
import { sendEmail } from "@/lib/server/email";
import { getEnv } from "@/lib/server/env";
import { formRateLimit } from "@/lib/server/rateLimit";
import { getClientIp } from "@/lib/server/requestInfo";
import { verifyTurnstile } from "@/lib/server/turnstile";

const FAILED = "We couldn't send your message just now. Please try again in a moment.";

/**
 * The website's receiving channel: validate → rate-limit → Turnstile → save a Lead (Admin → Leads) →
 * email the team, and confirm to the visitor. The message counts as received if it was saved OR emailed,
 * so a database or mail outage alone never loses an enquiry.
 */
export async function submitContact(input: unknown): Promise<ActionResult> {
  const parsed = contactSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: z.flattenError(parsed.error).fieldErrors };
  }
  const { name, email, interest, message, turnstileToken } = parsed.data;

  const ip = await getClientIp();
  if (!formRateLimit(`contact:${ip}`).ok) {
    return { ok: false, errors: {}, message: "Too many requests. Please try again in a few minutes." };
  }
  if (!(await verifyTurnstile(turnstileToken, ip))) {
    return { ok: false, errors: {}, message: "Security check failed. Please try again." };
  }

  let leadId: string | null = null;
  try {
    const lead = await getDb().lead.create({
      data: { name, email, track: interest, message, source: "Contact form" },
      select: { id: true },
    });
    leadId = lead.id;
  } catch (error) {
    console.error("[submitContact] failed to save lead", error);
  }

  const env = getEnv();
  const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  /* falls back to the sending Gmail account so enquiries still reach someone before LEADS_NOTIFY_EMAIL is set */
  const notify = env.LEADS_NOTIFY_EMAIL || env.SMTP_USER;
  const oneLineName = name.replace(/\s+/g, " ");

  const notified = notify
    ? await sendEmail({
        to: notify,
        subject: `New enquiry: ${interest} from ${oneLineName}`,
        replyTo: email,
        react: createElement(ContactEmail, {
          heading: "New enquiry.",
          body: "Someone sent a message through the contact form. Reply to this email to answer them directly.",
          details: [
            ["Name", name],
            ["Email", email],
            ["Topic", interest],
          ],
          message,
          ...(leadId && { url: `${siteUrl}/admin/leads/${leadId}`, action: "Open in Leads" }),
        }),
      })
    : false;

  if (!leadId && !notified) return { ok: false, errors: {}, message: FAILED };

  await sendEmail({
    to: email,
    subject: "We've got your message — TrustedtrAiner",
    react: createElement(ContactEmail, {
      heading: `Thanks, ${name.split(" ")[0]}.`,
      body: "We've received your message and will reply by email. Here's what you sent us:",
      details: [["Topic", interest]],
      message,
    }),
  });

  return { ok: true, data: null };
}
