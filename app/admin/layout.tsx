import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Brand } from "@/components/layout/Brand";
import { STAFF } from "@/lib/admin/access";
import { requireRole } from "@/lib/server/session";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <main className="admin-shell">
      <header className="admin-top">
        <Brand />
        <Suspense fallback={<div className="admin-nav" />}>
          <Nav />
        </Suspense>
      </header>
      {/* pages read the session, so they stream in. Each one checks the role itself: layouts don't re-run. */}
      <Suspense fallback={<p className="admin-lead mt-8">Loading…</p>}>{children}</Suspense>
    </main>
  );
}

async function Nav() {
  const user = await requireRole(STAFF, "/admin");
  return (
    <>
      <nav className="admin-nav" aria-label="Admin">
        <Link href="/admin">Overview</Link>
        <Link href="/admin/leads">Leads</Link>
        <Link href="/admin/assessments">Assessments</Link>
        <Link href="/admin/content">Website content</Link>
        {user.role === "ADMIN" && <Link href="/admin/orders">Orders</Link>}
        {user.role === "ADMIN" && <Link href="/admin/users">Users</Link>}
        <a href="/" target="_blank" rel="noreferrer">
          View website ↗
        </a>
      </nav>
      <SignOutButton />
    </>
  );
}
