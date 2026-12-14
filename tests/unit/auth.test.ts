// @vitest-environment node
import { memoryAdapter } from "better-auth/adapters/memory";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const sent = vi.hoisted(() => [] as { to: string; subject: string; url: string }[]);

vi.mock("@/lib/server/email", () => ({
  sendEmail: async ({ to, subject, react }: { to: string; subject: string; react: { props: { url: string } } }) => {
    sent.push({ to, subject, url: react.props.url });
    return true;
  },
}));

type Row = Record<string, unknown>;
let store: Record<"user" | "session" | "account" | "verification", Row[]>;
let auth: ReturnType<typeof import("@/lib/server/auth").createAuth>;
let createAuth: typeof import("@/lib/server/auth").createAuth;

const password = "correct-horse-battery";
const signUp = (email: string, extra: Row = {}) =>
  auth.api.signUpEmail({ body: { name: "Test Person", email, password, ...extra } });
const signIn = (email: string) => auth.api.signInEmail({ body: { email, password } });
const verify = () => {
  const link = new URL(sent.at(-1)!.url);
  return auth.handler(new Request(link));
};

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://unused");
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-that-is-long-enough-for-signing-123");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "1x0000000000000000000000000000000AA");
  ({ createAuth } = await import("@/lib/server/auth"));
});

beforeEach(() => {
  sent.length = 0;
  store = { user: [], session: [], account: [], verification: [] };
  auth = createAuth(memoryAdapter(store));
});

describe("accounts", () => {
  it("creates students only: sign-up cannot choose a role or disabled flag", async () => {
    await signUp("a@example.com", { role: "ADMIN" }).catch(() => {});
    await signUp("b@example.com", { disabled: true }).catch(() => {});
    expect(store.user.filter((u) => u.role === "ADMIN" || u.disabled === true)).toEqual([]);

    await signUp("c@example.com");
    expect(store.user.at(-1)).toMatchObject({ role: "STUDENT", disabled: false, emailVerified: false });
  });

  it("refuses sign-in until the email is confirmed", async () => {
    await signUp("a@example.com");
    expect(sent[0]).toMatchObject({ to: "a@example.com" });
    await expect(signIn("a@example.com")).rejects.toMatchObject({ body: { code: "EMAIL_NOT_VERIFIED" } });

    await verify();
    await expect(signIn("a@example.com")).resolves.toMatchObject({ user: { email: "a@example.com" } });
  });

  it("starts no session for a disabled account", async () => {
    await signUp("a@example.com");
    await verify();
    store.session.length = 0;
    store.user[0]!.disabled = true;
    await expect(signIn("a@example.com")).rejects.toThrow();
    expect(store.session).toEqual([]);
  });

  it("tells the real owner when someone signs up with their address again", async () => {
    await signUp("a@example.com");
    await signUp("a@example.com");
    expect(store.user).toHaveLength(1);
    expect(sent.at(-1)!.subject).toMatch(/already have/);
  });

  it("requires the bot check on the public sign-up and password reset endpoints", async () => {
    for (const path of ["/sign-up/email", "/request-password-reset"]) {
      const response = await auth.handler(
        new Request(`http://localhost:3000/api/auth${path}`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: "http://localhost:3000" },
          body: JSON.stringify({ name: "Bot", email: "bot@example.com", password }),
        }),
      );
      expect(response.status).toBe(400);
    }
    expect(store.user).toEqual([]);
  });
});
