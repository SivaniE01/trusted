"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { authText } from "@/components/auth/AuthCard";
import { errorMessage, verifyCallback } from "@/components/auth/errors";
import { Field, fieldError } from "@/components/auth/Field";
import { authClient } from "@/lib/auth/client";
import { signInSchema } from "@/lib/validation/auth";

type Values = z.input<typeof signInSchema>;

export function SignInForm({ next }: { next: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values, unknown, z.output<typeof signInSchema>>({ resolver: zodResolver(signInSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setMessage(null);
    /* On success the client follows callbackURL, which forwards to `next`. */
    const { error } = await authClient.signIn.email({ ...values, callbackURL: verifyCallback(next) });
    if (!error) return;
    setMessage(
      error.code === "EMAIL_NOT_VERIFIED"
        ? "Please confirm your email first. We’ve just sent you a new link."
        : errorMessage(error),
    );
  });

  return (
    <>
      <form className="apply-form" onSubmit={onSubmit} noValidate>
        <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <button className="button button-gold" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
        {message && (
          <p role="alert" className={fieldError}>
            {message}
          </p>
        )}
      </form>
      <p className={authText}>
        <Link href="/forgot-password">Forgot your password?</Link>
        <br />
        New here? <Link href={`/sign-up?next=${encodeURIComponent(next)}`}>Create an account</Link>
      </p>
    </>
  );
}
