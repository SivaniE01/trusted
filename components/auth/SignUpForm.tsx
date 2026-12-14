"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { authText } from "@/components/auth/AuthCard";
import { errorMessage, verifyCallback } from "@/components/auth/errors";
import { Field, fieldError } from "@/components/auth/Field";
import { useBotCheck } from "@/components/auth/useBotCheck";
import { Turnstile } from "@/components/modals/Turnstile";
import { authClient } from "@/lib/auth/client";
import { signUpSchema } from "@/lib/validation/auth";

type Values = z.input<typeof signUpSchema>;

export function SignUpForm({ next }: { next: string }) {
  const botCheck = useBotCheck();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values, unknown, z.output<typeof signUpSchema>>({ resolver: zodResolver(signUpSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setMessage(null);
    const { error } = await authClient.signUp.email(
      { ...values, callbackURL: verifyCallback(next) },
      botCheck.fetchOptions,
    );
    botCheck.reset();
    if (error) setMessage(errorMessage(error));
    else setSentTo(values.email);
  });

  if (sentTo) {
    return (
      <p className={authText} role="status">
        Check your inbox. We’ve sent an email to <strong className="text-cream">{sentTo}</strong>. Follow the link in it
        to continue.
      </p>
    );
  }

  return (
    <>
      <form className="apply-form" onSubmit={onSubmit} noValidate>
        <Field label="Your name" autoComplete="name" error={errors.name?.message} {...register("name")} />
        <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Field
          label="Password (10 characters or more)"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <Turnstile key={botCheck.widgetKey} {...botCheck.widget} />
        <button className="button button-gold" type="submit" disabled={isSubmitting || botCheck.pending}>
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
        {message && (
          <p role="alert" className={fieldError}>
            {message}
          </p>
        )}
      </form>
      <p className={authText}>
        Already have an account? <Link href={`/sign-in?next=${encodeURIComponent(next)}`}>Sign in</Link>
      </p>
    </>
  );
}
