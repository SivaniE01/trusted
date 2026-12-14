"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { authText } from "@/components/auth/AuthCard";
import { errorMessage } from "@/components/auth/errors";
import { Field, fieldError } from "@/components/auth/Field";
import { useBotCheck } from "@/components/auth/useBotCheck";
import { Turnstile } from "@/components/modals/Turnstile";
import { authClient } from "@/lib/auth/client";
import { forgotPasswordSchema } from "@/lib/validation/auth";

type Values = z.input<typeof forgotPasswordSchema>;

export function ForgotPasswordForm() {
  const botCheck = useBotCheck();
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values, unknown, z.output<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setMessage(null);
    const { error } = await authClient.requestPasswordReset(
      { email, redirectTo: "/reset-password" },
      botCheck.fetchOptions,
    );
    botCheck.reset();
    if (error) setMessage(errorMessage(error));
    else setSent(true);
  });

  return (
    <>
      {sent ? (
        <p className={authText} role="status">
          If an account exists for that address, we’ve emailed a link to set a new password.
        </p>
      ) : (
        <form className="apply-form" onSubmit={onSubmit} noValidate>
          <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
          <Turnstile key={botCheck.widgetKey} {...botCheck.widget} />
          <button className="button button-gold" type="submit" disabled={isSubmitting || botCheck.pending}>
            {isSubmitting ? "Sending…" : "Email me a link"}
          </button>
          {message && (
            <p role="alert" className={fieldError}>
              {message}
            </p>
          )}
        </form>
      )}
      <p className={authText}>
        <Link href="/sign-in">Back to sign in</Link>
      </p>
    </>
  );
}
