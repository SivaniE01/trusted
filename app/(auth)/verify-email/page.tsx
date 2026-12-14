import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard, authText } from "@/components/auth/AuthCard";
import { isStaff } from "@/lib/admin/access";
import { DEFAULT_AFTER_SIGN_IN, safeNext } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/server/session";

export const metadata: Metadata = { title: "Confirm your email" };

/** Where sign-in and confirmation links land: signed-in visitors go straight on. */
export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <AuthCard eyebrow="Your account" title="Email confirmation.">
      <Suspense fallback={<p className={authText}>Checking your link…</p>}>
        <Result searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Result({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const { next, error } = await searchParams;
  const target = safeNext(next);
  const user = error ? null : await getCurrentUser();
  /* the team goes straight to the portal unless they were on their way somewhere else */
  if (user) redirect(target === DEFAULT_AFTER_SIGN_IN && isStaff(user.role) ? "/admin" : target);
  const signIn = `/sign-in?next=${encodeURIComponent(target)}`;
  return (
    <p className={authText}>
      {error ? "This link is invalid or has expired. Sign in and we’ll send you a new one. " : "You can now sign in. "}
      <Link href={signIn}>Sign in</Link>
    </p>
  );
}
