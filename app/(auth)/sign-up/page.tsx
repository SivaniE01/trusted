import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { safeNext } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Create account" };

export default function Page({ searchParams }: PageProps<"/sign-up">) {
  return (
    <AuthCard eyebrow="Join the academy" title="Create your account.">
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/sign-up">, "searchParams">) {
  return <SignUpForm next={safeNext((await searchParams).next)} />;
}
