"use client";

import { clsx } from "clsx";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnchorLink } from "@/components/layout/AnchorLink";
import { Brand } from "@/components/layout/Brand";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { useModals } from "@/components/modals/ModalProvider";
import { headerState } from "@/lib/actions/cart";
import { site } from "@/lib/content/site";

/** Site header + mobile menu (POC .site-header / .mobile-menu). */
export function Header() {
  const { openAssessment } = useModals();
  const [account, setAccount] = useState({ signedIn: false, cartCount: 0 });
  const pathname = usePathname();

  /* asked from the browser so pages stay static; again on each navigation, e.g. after adding to the cart */
  useEffect(() => {
    let current = true;
    headerState()
      .then((state) => current && setAccount(state))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [pathname]);
  const [menuOpen, setMenuOpen] = useState(false);

  /* lock page scroll while the mobile menu is open; close on Escape */
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <>
      <header className="site-header">
        <Brand />
        <nav className="desktop-nav" aria-label="Main navigation">
          {site.nav.map((item) => (
            <AnchorLink key={item.href} href={`/${item.href}`}>
              {item.label}
            </AnchorLink>
          ))}
        </nav>
        <div className="nav-actions">
          <a href="/cart" className="nav-link-button">
            Cart{account.cartCount > 0 && ` (${account.cartCount})`}
          </a>
          <a href={account.signedIn ? "/account" : "/sign-in"} className="nav-link-button">
            {account.signedIn ? "My account" : "Sign in"}
          </a>
          <button type="button" className="button button-small button-gold" onClick={openAssessment}>
            Free assessment
          </button>
        </div>
        <button
          type="button"
          className={clsx("menu-toggle", menuOpen && "open")}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <i />
          <i />
        </button>
      </header>
      <MobileMenu
        open={menuOpen}
        onNavigate={() => setMenuOpen(false)}
        onAssessment={() => {
          setMenuOpen(false);
          openAssessment();
        }}
      />
    </>
  );
}
