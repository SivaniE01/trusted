import { AnchorLink } from "@/components/layout/AnchorLink";
import type { Metadata } from "next";
import Link from "next/link";
import { PayButton } from "@/components/shop/PayButton";
import { ShopShell, shopTitle } from "@/components/shop/ShopShell";
import { removeFromCart } from "@/lib/actions/cart";
import { startCheckout } from "@/lib/actions/checkout";
import { contactHref } from "@/lib/content/site";
import { cartFor } from "@/lib/server/courses";
import { requireUser } from "@/lib/server/session";
import { formatPence } from "@/lib/shop/money";

export const metadata: Metadata = { title: "Your cart", robots: { index: false, follow: false } };

const PROBLEMS: Record<string, string> = {
  terms: "Please accept the terms to continue.",
  unavailable: "Online payment isn’t switched on yet. Please contact us to enrol.",
  changed: "Your cart changed. Please check it and try again.",
  failed: "We couldn’t open the payment page. You haven’t been charged. Please try again.",
};

export default function CartPage({ searchParams }: PageProps<"/cart">) {
  return (
    <ShopShell eyebrow="Checkout">
      <Cart searchParams={searchParams} />
    </ShopShell>
  );
}

async function Cart({ searchParams }: Pick<PageProps<"/cart">, "searchParams">) {
  const user = await requireUser("/cart");
  const cart = await cartFor(user.id);
  const { problem } = await searchParams;
  const message = typeof problem === "string" ? PROBLEMS[problem] : undefined;

  return (
    <>
      <h1 className={shopTitle}>Your cart</h1>
      {message && (
        <p role="alert" className="mb-6 text-gold-bright">
          {message} {problem === "unavailable" && <a href={contactHref("Enrolment enquiry")}>Email us</a>}
        </p>
      )}
      {cart.unavailable.length > 0 && (
        <p role="alert" className="mb-6 text-gold-bright">
          Removed because it can no longer be bought: {cart.unavailable.join(", ")}.
        </p>
      )}

      {cart.lines.length === 0 ? (
        <p className="text-muted">
          Your cart is empty.{" "}
          <AnchorLink href="/#programs" className="text-gold-bright! underline!">
            Browse courses
          </AnchorLink>
        </p>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
          <ul className="m-0 list-none p-0">
            {cart.lines.map((line) => (
              <li key={line.slug} className="flex flex-wrap items-center gap-4 border-b border-line py-5">
                <Link href={`/courses/${line.slug}`} className="flex-1 text-lg text-cream">
                  {line.name}
                </Link>
                <span className="text-cream">{formatPence(line.pricePence)}</span>
                <form action={removeFromCart}>
                  <input type="hidden" name="slug" value={line.slug} />
                  <button type="submit" className="text-button m-0!" aria-label={`Remove ${line.name}`}>
                    Remove
                  </button>
                </form>
              </li>
            ))}
          </ul>

          <form action={startCheckout} className="h-fit border border-line-gold bg-ink-soft p-7">
            <p className="m-0 flex justify-between text-2xl text-cream">
              <span>Total</span>
              <span>{formatPence(cart.totalPence)}</span>
            </p>
            <label className="my-6 flex items-start gap-3 text-sm text-muted">
              <input type="checkbox" name="terms" required className="mt-1" />
              <span>
                I accept the{" "}
                <a href="/terms" target="_blank" className="text-gold-bright! underline!">
                  terms
                </a>
                .
              </span>
            </label>
            <PayButton />
            <p className="mt-4 mb-0 text-center text-xs text-muted-dark">
              You’ll enter your card on Stripe’s secure page.
            </p>
          </form>
        </div>
      )}
    </>
  );
}
