// @vitest-environment node
import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SECTIONS, type Item } from "@/lib/content/editable";

const db = vi.hoisted(() => ({
  cartItem: { findMany: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn(), count: vi.fn() },
  orderItem: { findMany: vi.fn() },
  order: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  lead: { updateMany: vi.fn() },
}));
const state = vi.hoisted(() => ({
  user: null as null | { id: string; email: string; role: string },
  courses: { items: [] as unknown[], failed: false },
}));
const sessions = vi.hoisted(() => ({ create: vi.fn(), expire: vi.fn() }));
const sendEmail = vi.hoisted(() => vi.fn(async () => true));

vi.mock("@/lib/server/db", () => ({ getDb: () => db }));
vi.mock("@/lib/server/email", () => ({ sendEmail }));
vi.mock("@/lib/server/content", () => ({ readSection: async () => state.courses, getSection: async () => [] }));
vi.mock("@/lib/server/env", () => ({
  getEnv: () => ({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000", LEADS_NOTIFY_EMAIL: "team@example.com" }),
}));
vi.mock("@/lib/server/session", () => ({
  getCurrentUser: async () => state.user,
  requireUser: async () => {
    if (!state.user) throw new Error("redirect:/sign-in");
    return state.user;
  },
}));
vi.mock("@/lib/server/stripe", () => ({
  paymentsConfigured: () => true,
  getStripe: () => ({ checkout: { sessions } }),
  receiptUrl: async () => "https://pay.stripe.com/receipt",
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));

const { addToCart } = await import("@/lib/actions/cart");
const { startCheckout } = await import("@/lib/actions/checkout");
const { cartFor } = await import("@/lib/server/courses");
const { handleStripeEvent } = await import("@/lib/server/orders");

const courses = (change: (item: Item) => Item = (item) => item) => SECTIONS.programs.defaults.map(change);
const accepted = () => {
  const form = new FormData();
  form.set("terms", "on");
  return form;
};

beforeEach(() => {
  vi.clearAllMocks();
  state.user = { id: "u1", email: "buyer@example.com", role: "STUDENT" };
  state.courses = { items: courses(), failed: false };
  db.cartItem.findMany.mockResolvedValue([{ courseSlug: "python-for-ai" }, { courseSlug: "ai-practitioner" }]);
  db.orderItem.findMany.mockResolvedValue([]);
  db.order.findMany.mockResolvedValue([]);
  db.order.create.mockResolvedValue({ id: "order_1" });
  sessions.create.mockResolvedValue({ id: "cs_1", url: "https://checkout.stripe.com/pay/cs_1" });
});

describe("cart", () => {
  it("asks signed-out visitors to sign in and stores nothing", async () => {
    state.user = null;
    await expect(addToCart("python-for-ai")).resolves.toEqual({ ok: false, signIn: true });
    expect(db.cartItem.upsert).not.toHaveBeenCalled();
  });

  it("refuses unpriced, hidden, unknown and already-bought courses", async () => {
    state.courses.items = courses((c) => (c.slug === "ai-practitioner" ? { ...c, visible: false } : c));
    for (const slug of ["ai-leadership", "ai-practitioner", "no-such-course"]) {
      await expect(addToCart(slug)).resolves.toMatchObject({ ok: false, signIn: false });
    }
    db.orderItem.findMany.mockResolvedValue([{ courseSlug: "python-for-ai" }]);
    await expect(addToCart("python-for-ai")).resolves.toMatchObject({ ok: false });
    expect(db.cartItem.upsert).not.toHaveBeenCalled();
  });

  it("prices from the current content and drops what can't be bought any more", async () => {
    state.courses.items = courses((c) => ({
      ...c,
      priceGbp: c.slug === "python-for-ai" ? 300 : c.priceGbp,
      visible: c.slug !== "ai-practitioner",
    }));
    const cart = await cartFor("u1");
    expect(cart).toMatchObject({ totalPence: 30_000, unavailable: ["AI Practitioner"] });
    expect(db.cartItem.deleteMany).toHaveBeenCalledWith({
      where: { userId: "u1", courseSlug: { in: ["ai-practitioner"] } },
    });
  });

  it("never charges the fallback prices when the saved ones can't be read", async () => {
    state.courses.failed = true;
    await expect(cartFor("u1")).rejects.toThrow();
  });
});

describe("checkout", () => {
  it("needs the terms accepted", async () => {
    await expect(startCheckout(new FormData())).rejects.toThrow("redirect:/cart?problem=terms");
    expect(db.order.create).not.toHaveBeenCalled();
  });

  it("charges the server's prices, whatever the form says, and goes to Stripe", async () => {
    const form = accepted();
    form.set("total", "1");
    await expect(startCheckout(form)).rejects.toThrow("redirect:https://checkout.stripe.com/pay/cs_1");
    expect(db.order.create.mock.calls[0]![0].data.totalPence).toBe(64_800);
    expect(
      sessions.create.mock.calls[0]![0].line_items.map(
        (l: Stripe.Checkout.SessionCreateParams.LineItem) => l.price_data!.unit_amount,
      ),
    ).toEqual([24_900, 39_900]);
  });

  it("closes earlier payment pages first", async () => {
    db.order.findMany.mockResolvedValue([{ stripeSessionId: "cs_old" }]);
    sessions.expire.mockResolvedValue({});
    await expect(startCheckout(accepted())).rejects.toThrow("redirect:https");
    expect(sessions.expire).toHaveBeenCalledWith("cs_old");
  });

  it("returns to the cart if Stripe fails", async () => {
    sessions.create.mockRejectedValue(new Error("stripe down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(startCheckout(accepted())).rejects.toThrow("redirect:/cart?problem=failed");
  });
});

const order = {
  id: "order_1",
  userId: "u1",
  totalPence: 24_900,
  user: { name: "Bea Buyer", email: "buyer@example.com" },
  items: [{ courseSlug: "python-for-ai", name: "Python for AI", pricePence: 24_900 }],
};
const paidEvent = (extra: object = {}) =>
  ({
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_1",
        payment_status: "paid",
        amount_total: 24_900,
        currency: "gbp",
        payment_intent: "pi_1",
        metadata: { orderId: "order_1" },
        ...extra,
      },
    },
  }) as unknown as Stripe.Event;

describe("Stripe events", () => {
  beforeEach(() => {
    db.order.findUnique.mockResolvedValue(order);
    db.order.updateMany.mockResolvedValue({ count: 1 });
  });

  it("marks a paid order, empties those items from the cart and emails buyer and team", async () => {
    await handleStripeEvent(paidEvent());
    expect(db.order.updateMany.mock.calls[0]![0].data).toMatchObject({ status: "PAID", stripePaymentIntentId: "pi_1" });
    expect(db.cartItem.deleteMany).toHaveBeenCalled();
    expect(sendEmail).toHaveBeenCalledTimes(2);
  });

  it("sends nothing twice when Stripe repeats itself", async () => {
    db.order.updateMany.mockResolvedValue({ count: 0 });
    await handleStripeEvent(paidEvent());
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("ignores unpaid sessions and amounts that don't match the order", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await handleStripeEvent(paidEvent({ payment_status: "unpaid" }));
    await handleStripeEvent(paidEvent({ amount_total: 100 }));
    await handleStripeEvent(paidEvent({ currency: "usd" }));
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  it("removes access on a full refund only", async () => {
    const refund = (refunded: boolean, amount_refunded: number) =>
      ({
        type: "charge.refunded",
        data: { object: { payment_intent: "pi_1", refunded, amount_refunded } },
      }) as unknown as Stripe.Event;
    await handleStripeEvent(refund(false, 1000));
    expect(db.order.updateMany.mock.calls[0]![0].data).toEqual({ refundedPence: 1000 });
    await handleStripeEvent(refund(true, 24_900));
    expect(db.order.updateMany.mock.calls[1]![0].data).toEqual({ refundedPence: 24_900, status: "REFUNDED" });
  });
});

describe("webhook endpoint", () => {
  const secret = "whsec_test_secret";
  const payload = JSON.stringify({ id: "evt_1", object: "event", type: "ping", data: { object: {} } });

  it("accepts only requests signed with our secret", async () => {
    vi.resetModules();
    vi.doUnmock("@/lib/server/stripe");
    vi.doMock("@/lib/server/env", () => ({ getEnv: () => ({ STRIPE_WEBHOOK_SECRET: secret }) }));
    const { POST } = await import("@/app/api/stripe/webhook/route");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const send = (header?: string) =>
      POST(
        new Request("http://localhost/api/stripe/webhook", {
          method: "POST",
          headers: header ? { "stripe-signature": header } : {},
          body: payload,
        }),
      );

    expect((await send()).status).toBe(400);
    expect((await send(Stripe.webhooks.generateTestHeaderString({ payload, secret: "whsec_wrong" }))).status).toBe(400);
    expect((await send(Stripe.webhooks.generateTestHeaderString({ payload, secret }))).status).toBe(200);
  });
});
