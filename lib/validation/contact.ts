import { z } from "zod";
import { CONTACT_INTERESTS } from "@/lib/content/tracks";

/** The contact form's fields: validated in the browser for instant feedback and again on the server. */
export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email").max(200)),
  interest: z.enum(CONTACT_INTERESTS, "Choose what this is about"),
  message: z.string().trim().min(10, "Add a few more details so we can help (10+ characters)").max(2000),
});

export const contactSubmissionSchema = contactSchema.extend({
  turnstileToken: z.string().min(1, "Please complete the security check"),
});

export type ContactInput = z.input<typeof contactSchema>;
