"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { authText } from "@/components/auth/AuthCard";
import { errorMessage } from "@/components/auth/errors";
import { Field, fieldError } from "@/components/auth/Field";
import { authClient } from "@/lib/auth/client";
import { resetPasswordSchema } from "@/lib/validation/auth";

type Values = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(resetPasswordSchema) });

  const onSubmit = handleSubmit(async ({ password }) => {
    setMessage(null);
    const { error } = await authClient.resetPassword({ newPassword: password, token });
    if (error) setMessage(errorMessage(error));
    else setDone(true);
  });

  if (done) {
    return (
      <p className={authText} role="status">
        Your password is changed. <Link href="/sign-in">Sign in</Link>
      </p>
    );
  }

  return (
    <form className="apply-form" onSubmit={onSubmit} noValidate>
      <Field
        label="New password (10 characters or more)"
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <button className="button button-gold" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Save new password"}
      </button>
      {message && (
        <p role="alert" className={fieldError}>
          {message}
        </p>
      )}
    </form>
  );
}
