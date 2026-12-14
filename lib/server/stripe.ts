import "server-only";
import Stripe from "stripe";
import { getEnv } from "@/lib/server/env";

/** Every call to Stripe lives here. */
let client: Stripe | undefined;

export const paymentsConfigured = () => Boolean(getEnv().STRIPE_SECRET_KEY);

export function getStripe(): Stripe {
  const key = getEnv().STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set (see .env.example).");
  client ??= new Stripe(key);
  return client;
}

/** Checks Stripe's signature over the raw body. Throws if it doesn't match. */
export function readEvent(body: string, signature: string): Stripe.Event {
  const secret = getEnv().STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET is not set (see .env.example).");
  /* static helper: verifying needs no API key */
  return Stripe.webhooks.constructEvent(body, signature, secret);
}

/** The hosted receipt for a payment. Nice to have, so a failure is only logged. */
export async function receiptUrl(paymentIntentId: string): Promise<string | null> {
  try {
    const intent = await getStripe().paymentIntents.retrieve(paymentIntentId, { expand: ["latest_charge"] });
    const charge = intent.latest_charge;
    return charge && typeof charge !== "string" ? charge.receipt_url : null;
  } catch (error) {
    console.error(`[stripe] no receipt for ${paymentIntentId}`, error);
    return null;
  }
}
