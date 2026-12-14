"use client";

import { clsx } from "clsx";
import { useRef, type MouseEvent, type ReactNode } from "react";

type Props = { slug: string; name: string; featured: boolean; children: ReactNode };

/**
 * Program card: clicking anywhere on it opens the course page. The link inside is what keyboard and screen
 * reader users get. A full page load (not next/link), so the landing page's scroll engine starts clean on return.
 */
export function ProgramCard({ slug, name, featured, children }: Props) {
  const link = useRef<HTMLAnchorElement>(null);
  const onClick = (event: MouseEvent) => {
    if (event.target !== link.current) link.current?.click();
  };
  return (
    <article className={clsx("program-card", featured && "featured")} onClick={onClick}>
      {children}
      <a ref={link} href={`/courses/${slug}`} className="program-apply sr-only">
        View {name}
      </a>
    </article>
  );
}
