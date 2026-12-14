import "server-only";
import { createElement } from "react";
import type Stripe from "stripe";
import { getDb } from "@/lib/server/db";
import { sendEmail } from "@/lib/server/email";
import { getEnv } from "@/lib/server/env";
import { receiptUrl } from "@/lib/server/stripe";
import { formatPence } from "@/lib/shop/money";
import { OrderEmail } from "@/emails/OrderEmail";

const idOf = (value: string | { id: string } | null) => (typeof value === "string" ? value : (value?.id ?? null));

/**
 * The only code that changes an order's status. Stripe repeats and reorders events, so every update is
 * conditional on the current status and safe to run twice.
 */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      /* "completed" can arrive before a delayed payment method has actually paid */
      if (event.data.object.payment_status === "paid") await markPaid(event.data.object);
      return;
    case "checkout.session.async_payment_failed":
      await closeOrder(event.data.object, "FAILED");
      return;
    case "checkout.session.expired":
      await closeOrder(event.data.object, "EXPIRED");
      return;
    case "charge.refunded":
      await recordRefund(event.data.object);
  }
}

async function closeOrder(session: Stripe.Checkout.Session, status: "FAILED" | "EXPIRED") {
  const id = session.metadata?.orderId;
  if (id) await getDb().order.updateMany({ where: { id, status: "PENDING" }, data: { status } });
}

async function markPaid(session: Stripe.Checkout.Session) {
  const db = getDb();
  const id = session.metadata?.orderId;
  const order = id ? await db.order.findUnique({ where: { id }, include: { items: true, user: true } }) : null;
  if (!order) {
    console.error(`[stripe] paid session ${session.id} has no matching order`);
    return;
  }
  if (session.amount_total !== order.totalPence || session.currency !== "gbp") {
    console.error(
      `[stripe] order ${order.id}: paid ${session.amount_total} ${session.currency}, expected ${order.totalPence} gbp`,
    );
    return;
  }

  /* before the status change: if this fails Stripe retries, and the order isn't marked done yet */
  await db.cartItem.deleteMany({
    where: { userId: order.userId, courseSlug: { in: order.items.map((i) => i.courseSlug) } },
  });

  const paymentIntent = idOf(session.payment_intent);
  const { count } = await db.order.updateMany({
    where: { id: order.id, status: { in: ["PENDING", "FAILED", "EXPIRED"] } },
    data: { status: "PAID", paidAt: new Date(), stripePaymentIntentId: paymentIntent },
  });
  if (count === 0) return; // already handled, so no second email

  if (paymentIntent) {
    const url = await receiptUrl(paymentIntent);
    if (url) await db.order.update({ where: { id: order.id }, data: { receiptUrl: url } });
  }
  await db.lead.updateMany({ where: { email: order.user.email }, data: { status: "ENROLLED" } });

  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const lines = order.items.map((item) => `${item.name}: ${formatPence(item.pricePence)}`);
  const total = formatPence(order.totalPence);
  const notify = getEnv().LEADS_NOTIFY_EMAIL;
  await Promise.all([
    sendEmail({
      to: order.user.email,
      subject: "You’re enrolled — TrustedtrAiner",
      react: createElement(OrderEmail, {
        heading: `You’re enrolled, ${order.user.name.split(" ")[0]}.`,
        body: "Thanks for your payment. Your courses are listed in your account.",
        lines,
        total,
        url: `${siteUrl}/account`,
        action: "View my courses",
      }),
    }),
    notify
      ? sendEmail({
          to: notify,
          subject: `New order: ${total} from ${order.user.name}`,
          replyTo: order.user.email,
          react: createElement(OrderEmail, {
            heading: "New order.",
            body: `${order.user.name} (${order.user.email}) paid for:`,
            lines,
            total,
            url: `${siteUrl}/admin/orders`,
            action: "Open orders",
          }),
        })
      : Promise.resolve(false),
  ]);
}

/** A partial refund is recorded; only a full refund removes access to the courses. */
async function recordRefund(charge: Stripe.Charge) {
  const paymentIntent = idOf(charge.payment_intent);
  if (!paymentIntent) return;
  await getDb().order.updateMany({
    where: { stripePaymentIntentId: paymentIntent, status: { in: ["PAID", "REFUNDED"] } },
    /* amount_refunded is a running total, so repeats don't add up */
    data: { refundedPence: charge.amount_refunded, ...(charge.refunded && { status: "REFUNDED" as const }) },
  });
}
