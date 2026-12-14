import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Brand } from "@/components/layout/Brand";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Sign-in pages: wordmark and one centred panel, without the marketing header. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="px-6 py-6">
        <Brand />
      </header>
      <main className="flex min-h-[80vh] items-start justify-center px-4 pt-6 pb-24">{children}</main>
    </>
  );
}
