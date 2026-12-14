import type Stripe from "stripe";
import { handleStripeEvent } from "@/lib/server/orders";
import { readEvent } from "@/lib/server/stripe";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  let event: Stripe.Event;
  try {
    /* the signature covers the exact bytes, so read text before anything parses it */
    event = readEvent(await request.text(), signature);
  } catch (error) {
    console.error("[stripe] rejected webhook", error);
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    await handleStripeEvent(event);
  } catch (error) {
    console.error(`[stripe] failed to handle ${event.type} ${event.id}`, error);
    return new Response("Try again", { status: 500 }); // Stripe retries
  }
  return new Response("ok");
}
