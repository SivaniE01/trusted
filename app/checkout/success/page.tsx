import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RefreshWhilePending } from "@/components/shop/RefreshWhilePending";
import { ShopShell, shopTitle } from "@/components/shop/ShopShell";
import { getDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/session";
import { formatPence } from "@/lib/shop/money";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

export default function SuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  return (
    <ShopShell eyebrow="Your order">
      <Order searchParams={searchParams} />
    </ShopShell>
  );
}

/** Only reports what the webhook recorded: anyone can type this address. */
async function Order({ searchParams }: Pick<PageProps<"/checkout/success">, "searchParams">) {
  const { order: id } = await searchParams;
  const user = await requireUser(typeof id === "string" ? `/checkout/success?order=${id}` : "/account");
  if (typeof id !== "string") notFound();
  const order = await getDb().order.findFirst({ where: { id, userId: user.id }, include: { items: true } });
  if (!order) notFound();

  const paid = order.status === "PAID";
  return (
    <>
      <h1 className={shopTitle}>
        {paid ? "You’re enrolled." : order.status === "PENDING" ? "Confirming your payment…" : "Payment not completed."}
      </h1>
      {order.status === "PENDING" && <RefreshWhilePending />}
      <ul className="mb-4 list-none p-0 text-cream">
        {order.items.map((item) => (
          <li key={item.id}>
            {item.name}: {formatPence(item.pricePence)}
          </li>
        ))}
      </ul>
      <p className="mb-10 text-muted">
        {paid
          ? "We’ve emailed you a confirmation."
          : order.status === "PENDING"
            ? "This usually takes a few seconds. You can safely leave this page; we’ll email you."
            : "You haven’t been charged for this order."}
      </p>
      <Link href={paid ? "/account" : "/cart"} className="button button-gold">
        {paid ? "View my courses" : "Back to cart"}
      </Link>
    </>
  );
}
