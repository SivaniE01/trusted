import type { ReactNode } from "react";

/** Heading block + panel shared by the sign-in family of pages. */
export function AuthCard({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <div className="w-full max-w-[520px] border border-line-gold bg-ink-soft/95 p-5 sm:p-12 [&_form]:grid-cols-[minmax(0,1fr)]">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-3 mb-0 text-[clamp(32px,5vw,46px)] leading-[1.05] font-[490] tracking-[-0.05em] text-cream">
        {title}
      </h1>
      {children}
    </div>
  );
}

export const authText = "mt-5 text-sm leading-[1.7] text-muted [&_a]:text-gold-bright! [&_a]:underline!";
