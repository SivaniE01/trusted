import { clsx } from "clsx";
import { AnchorLink } from "@/components/layout/AnchorLink";
import { site } from "@/lib/content/site";

type Props = { open: boolean; onNavigate: () => void; onAssessment?: () => void };

/** Full-screen mobile navigation (POC #mobile-menu). State lives in Header. */
export function MobileMenu({ open, onNavigate, onAssessment }: Props) {
  return (
    <div className={clsx("mobile-menu", open && "open")} id="mobile-menu" aria-hidden={!open} inert={!open}>
      <nav aria-label="Mobile navigation">
        {site.nav.map((item, i) => (
          <AnchorLink key={item.href} href={`/${item.href}`} onClick={onNavigate}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            {item.label}
          </AnchorLink>
        ))}
        {/* /account sends signed-out visitors to sign in */}
        <a href="/cart" onClick={onNavigate}>
          <span>{String(site.nav.length + 1).padStart(2, "0")}</span>
          Cart
        </a>
        <a href="/account" onClick={onNavigate}>
          <span>{String(site.nav.length + 2).padStart(2, "0")}</span>
          My account
        </a>
      </nav>
      {onAssessment && (
        <button type="button" className="button button-gold" onClick={onAssessment}>
          Free assessment
        </button>
      )}
    </div>
  );
}
