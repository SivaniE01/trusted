import { AnchorLink } from "@/components/layout/AnchorLink";
import { Suspense, type ReactNode } from "react";
import { Brand } from "@/components/layout/Brand";

/** Frame for the signed-in buying pages. Children read the session, so they stream in. */
export function ShopShell({ eyebrow, children }: { eyebrow?: string; children: ReactNode }) {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 px-6 py-6">
        <Brand />
        <nav className="flex gap-6 text-sm text-muted" aria-label="Account">
          <AnchorLink href="/#programs">Courses</AnchorLink>
          <a href="/cart">Cart</a>
          <a href="/account">My account</a>
        </nav>
      </header>
      <main className="section-shell pt-8 pb-24">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <Suspense fallback={<p className="mt-6 text-muted">Loading…</p>}>{children}</Suspense>
      </main>
    </>
  );
}

export const shopTitle = "mt-4 mb-8 text-[clamp(32px,5vw,52px)] font-[500] tracking-[-0.05em] text-cream";
