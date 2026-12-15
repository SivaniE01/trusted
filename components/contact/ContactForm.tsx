"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Field, fieldError } from "@/components/auth/Field";
import { Turnstile } from "@/components/modals/Turnstile";
import { submitContact } from "@/lib/actions/submitContact";
import { CONTACT_INTERESTS, type ContactInterest } from "@/lib/content/tracks";
import { contactSchema, type ContactInput } from "@/lib/validation/contact";

/** The contact form. Submissions land in Admin → Leads and in the team's inbox (see submitContact). */
export function ContactForm({ defaultInterest }: { defaultInterest: ContactInterest }) {
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  /* Turnstile tokens are single-use: remount the widget after every attempt */
  const [attempt, setAttempt] = useState(0);
  const [token, setToken] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", interest: defaultInterest, message: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setMessage(null);
    if (!token) {
      setMessage("The security check is still finishing. Give it a moment, then send again.");
      return;
    }
    const result = await submitContact({ ...values, turnstileToken: token });
    setToken("");
    setAttempt((n) => n + 1);
    if (result.ok) {
      setSent(true);
      return;
    }
    for (const [field, errs] of Object.entries(result.errors)) {
      const first = errs?.[0];
      if (first && field in values) setError(field as keyof ContactInput, { message: first });
    }
    setMessage(result.message ?? "We couldn't send that. Check the form and try again.");
  });

  if (sent) {
    return (
      <div role="status" className="py-6 text-center">
        <div className="success-mark mx-auto">✓</div>
        <h2 className="m-0 text-3xl font-[490] tracking-[-0.04em] text-cream">Message received.</h2>
        <p className="mx-auto mt-4 max-w-[38ch] text-[15px] leading-[1.7] text-muted">
          Thanks for reaching out. A copy is on its way to your inbox, and we&apos;ll reply to you there.
        </p>
      </div>
    );
  }

  return (
    <form className="apply-form" onSubmit={onSubmit} noValidate>
      <Field label="Name" autoComplete="name" error={errors.name?.message} {...register("name")} />
      <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <label>
        I&apos;m getting in touch about
        <select aria-invalid={Boolean(errors.interest)} {...register("interest")}>
          {CONTACT_INTERESTS.map((interest) => (
            <option key={interest}>{interest}</option>
          ))}
        </select>
        {errors.interest && <span className={fieldError}>{errors.interest.message}</span>}
      </label>
      <label>
        How can we help?
        <textarea
          rows={5}
          placeholder="Tell us about your goals, your team or the role you're hiring for."
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "message-error" : undefined}
          {...register("message")}
        />
        {errors.message && (
          <span id="message-error" className={fieldError}>
            {errors.message.message}
          </span>
        )}
      </label>
      {/* bot check runs in the background while the visitor types */}
      <Turnstile key={attempt} onToken={setToken} />
      <button className="button button-gold" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : "Send message"}
      </button>
      {message && (
        <p role="alert" className={fieldError}>
          {message}
        </p>
      )}
      <small>
        We&apos;ll only use your details to reply. Read our <Link href="/privacy">privacy policy</Link>.
      </small>
    </form>
  );
}
