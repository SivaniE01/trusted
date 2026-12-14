import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard, authText } from "@/components/auth/AuthCard";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Set a new password" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthCard eyebrow="Password reset" title="Set a new password.">
      <Suspense>
        <Reset searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Reset({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token, error } = await searchParams;
  if (error || typeof token !== "string") {
    return (
      <p className={authText}>
        This link is invalid or has expired. <Link href="/forgot-password">Request a new one</Link>
      </p>
    );
  }
  return <ResetPasswordForm token={token} />;
}
