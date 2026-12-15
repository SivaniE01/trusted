import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ leadCreate: vi.fn(), sendEmail: vi.fn(), verifyTurnstile: vi.fn() }));

vi.mock("@/lib/server/db", () => ({ getDb: () => ({ lead: { create: mocks.leadCreate } }) }));
vi.mock("@/lib/server/email", () => ({ sendEmail: mocks.sendEmail }));
vi.mock("@/lib/server/turnstile", () => ({ verifyTurnstile: mocks.verifyTurnstile }));
vi.mock("@/lib/server/requestInfo", () => ({ getClientIp: async () => "203.0.113.9" }));
vi.mock("@/lib/server/env", () => ({
  getEnv: () => ({
    NEXT_PUBLIC_SITE_URL: "https://example.test/",
    LEADS_NOTIFY_EMAIL: "team@example.test",
    SMTP_USER: "smtp@example.test",
  }),
}));

import { submitContact } from "@/lib/actions/submitContact";
import { resetRateLimits } from "@/lib/server/rateLimit";
import { contactSchema } from "@/lib/validation/contact";

const valid = {
  name: "Ada Lovelace",
  email: "Ada@Example.com ",
  interest: "Team training",
  message: "We'd like to train 20 engineers.",
  turnstileToken: "tok",
};

beforeEach(() => {
  vi.clearAllMocks();
  resetRateLimits();
  mocks.verifyTurnstile.mockResolvedValue(true);
  mocks.leadCreate.mockResolvedValue({ id: "lead_1" });
  mocks.sendEmail.mockResolvedValue(true);
});

describe("contactSchema", () => {
  it("normalises the email and accepts every topic", () => {
    const parsed = contactSchema.parse(valid);
    expect(parsed.email).toBe("ada@example.com");
  });

  it.each([
    ["short name", { name: "A" }],
    ["bad email", { email: "not-an-email" }],
    ["unknown topic", { interest: "Something else" }],
    ["short message", { message: "hi" }],
    ["huge message", { message: "x".repeat(2001) }],
  ])("rejects %s", (_label, patch) => {
    expect(contactSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });
});

describe("submitContact", () => {
  it("saves a lead with the message, emails the team and confirms to the visitor", async () => {
    const result = await submitContact(valid);
    expect(result).toEqual({ ok: true, data: null });
    expect(mocks.leadCreate).toHaveBeenCalledWith({
      data: {
        name: "Ada Lovelace",
        email: "ada@example.com",
        track: "Team training",
        message: "We'd like to train 20 engineers.",
        source: "Contact form",
      },
      select: { id: true },
    });
    expect(mocks.sendEmail).toHaveBeenCalledTimes(2);
    expect(mocks.sendEmail.mock.calls[0]![0]).toMatchObject({
      to: "team@example.test",
      replyTo: "ada@example.com",
      subject: "New enquiry: Team training from Ada Lovelace",
    });
    expect(mocks.sendEmail.mock.calls[1]![0]).toMatchObject({ to: "ada@example.com" });
  });

  it("falls back to the SMTP account when no notify address is set", async () => {
    vi.resetModules();
    vi.doMock("@/lib/server/env", () => ({
      getEnv: () => ({
        NEXT_PUBLIC_SITE_URL: "https://example.test",
        LEADS_NOTIFY_EMAIL: "",
        SMTP_USER: "smtp@example.test",
      }),
    }));
    const { submitContact: fresh } = await import("@/lib/actions/submitContact");
    await fresh(valid);
    expect(mocks.sendEmail.mock.calls[0]![0]).toMatchObject({ to: "smtp@example.test" });
    vi.doUnmock("@/lib/server/env");
  });

  it("strips line breaks from the name used in the email subject", async () => {
    await submitContact({ ...valid, name: "Ada\r\nBcc: evil@example.test" });
    expect(mocks.sendEmail.mock.calls[0]![0].subject).not.toMatch(/[\r\n]/);
  });

  it("rejects invalid input without saving anything", async () => {
    const result = await submitContact({ ...valid, message: "short" });
    expect(result.ok).toBe(false);
    expect(mocks.leadCreate).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("rejects a failed security check", async () => {
    mocks.verifyTurnstile.mockResolvedValue(false);
    const result = await submitContact(valid);
    expect(result).toMatchObject({ ok: false, message: expect.stringMatching(/security check/i) });
    expect(mocks.leadCreate).not.toHaveBeenCalled();
  });

  it("rate-limits repeated submissions from one address", async () => {
    for (let i = 0; i < 5; i++) await submitContact(valid);
    const sixth = await submitContact(valid);
    expect(sixth).toMatchObject({ ok: false, message: expect.stringMatching(/too many/i) });
  });

  it("still succeeds when only the database save fails, because the team was emailed", async () => {
    mocks.leadCreate.mockRejectedValue(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await submitContact(valid)).toEqual({ ok: true, data: null });
  });

  it("still succeeds when only the email fails, because the lead was saved", async () => {
    mocks.sendEmail.mockResolvedValue(false);
    expect(await submitContact(valid)).toEqual({ ok: true, data: null });
  });

  it("reports failure when both the save and the email fail", async () => {
    mocks.leadCreate.mockRejectedValue(new Error("db down"));
    mocks.sendEmail.mockResolvedValue(false);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await submitContact(valid);
    expect(result.ok).toBe(false);
  });
});
