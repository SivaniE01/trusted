"use server";

import { redirect } from "next/navigation";
import { cartFor } from "@/lib/server/courses";
import { getDb } from "@/lib/server/db";
import { getEnv } from "@/lib/server/env";
import { requireUser } from "@/lib/server/session";
import { getStripe, paymentsConfigured } from "@/lib/server/stripe";

/** Turns the cart into a pending order and sends the buyer to Stripe's payment page. */
export async function startCheckout(form: FormData) {
  const user = await requireUser("/cart");
  if (form.get("terms") !== "on") redirect("/cart?problem=terms");
  if (!paymentsConfigured()) redirect("/cart?problem=unavailable");

  /* prices come from the server's content here, never from the form */
  const cart = await cartFor(user.id);
  if (cart.unavailable.length || !cart.lines.length) redirect("/cart?problem=changed");

  const db = getDb();
  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  let url: string | null = null;
  try {
    const stripe = getStripe();

    /* close this buyer's earlier payment pages, so the same cart can't be paid twice from two tabs */
    const open = await db.order.findMany({
      where: { userId: user.id, status: "PENDING", stripeSessionId: { not: null } },
      select: { stripeSessionId: true },
    });
    await Promise.all(open.map((o) => stripe.checkout.sessions.expire(o.stripeSessionId!).catch(() => {})));

    const order = await db.order.create({
      data: {
        userId: user.id,
        totalPence: cart.totalPence,
        items: {
          create: cart.lines.map((line) => ({
            courseSlug: line.slug,
            name: line.name,
            pricePence: line.pricePence,
          })),
        },
      },
      select: { id: true },
    });

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      client_reference_id: order.id,
      metadata: { orderId: order.id },
      line_items: cart.lines.map((line) => ({
        quantity: 1,
        price_data: { currency: "gbp", unit_amount: line.pricePence, product_data: { name: line.name } },
      })),
      success_url: `${siteUrl}/checkout/success?order=${order.id}`,
      cancel_url: `${siteUrl}/cart`,
    });
    await db.order.update({ where: { id: order.id }, data: { stripeSessionId: session.id } });
    url = session.url;
  } catch (error) {
    console.error("[startCheckout] failed", error);
  }
  /* outside the try: redirect() works by throwing */
  redirect(url ?? "/cart?problem=failed");
}
